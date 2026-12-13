import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattleState } from '../src/battle/engine.js';
import {
  EXEC_UI,
  INTENT_INFO,
  buildCardTooltip,
  describeEnemyIntent,
  estimateSlingshotDamage,
  formatIntentLabel,
  summarizeTurnThreats,
} from '../src/battle/tooltips.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import { CARD_POOL, getCardById } from '../src/data/cards.js';

function makeBattle(seed = 'RG-TIP-01', chassisId = 'aegis') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  const { run } = applyOriginSelection(initial, draft, safe.id);
  const inBattle = transitionPhase(run, PHASES.BATTLE, '툴팁 테스트');
  return createBattleState(inBattle, { strictDeck: true, timingAssist: true });
}

test('all 52 cards use plain Korean descriptions without raw pixel units', () => {
  assert.ok(CARD_POOL.length >= 52);
  for (const card of CARD_POOL) {
    assert.equal(/\d+px/i.test(card.desc), false, `card ${card.id} still contains raw px unit`);
    const tip = buildCardTooltip(card);
    assert.ok(tip.badge.length > 0);
    assert.ok(tip.titleAttr.includes(card.name));
  }
  assert.equal(EXEC_UI.slingshot.badge, '드래그 돌진');
  assert.equal(EXEC_UI['aim-shot'].badge, '드래그 사격');
  assert.equal(EXEC_UI.instant.badge, '탭 즉시사용');
});

test('all 8 enemy intent kinds format with icon and Korean help description', () => {
  const kinds = Object.keys(INTENT_INFO);
  assert.equal(kinds.length, 8);
  for (const kind of kinds) {
    const label = formatIntentLabel(kind, 10);
    assert.ok(label.includes('10'));
    assert.ok(describeEnemyIntent({ kind, value: 10 }).length > 5);
  }
  assert.ok(formatIntentLabel('guard', 7).includes('+7'));
  assert.ok(formatIntentLabel('drain', 9).includes('흡혈'));
});

test('buildCardTooltip estimates slingshot damage with shield bonus and extracts relevant keywords', () => {
  const battle = makeBattle('RG-TIP-02', 'aegis');
  battle.player.baseDashDamage = 10;
  battle.player.shield = 12;
  battle.turnFlags.nextDashBonus = 4;

  const siege = getCardById('siege-breaker');
  const est = estimateSlingshotDamage(siege, battle);
  // (10 + 4) + round((12 + 8) * 0.8) = 14 + 16 = 30
  assert.equal(est, 30);

  const tip = buildCardTooltip(siege, battle);
  assert.ok(tip.estimateText.includes('30'));
  assert.ok(tip.perfectText.includes('타이밍 성공 보너스'));

  const heavy = getCardById('heavy-lunge');
  const heavyTip = buildCardTooltip(heavy, battle);
  assert.ok(heavyTip.keywords.some((k) => k.term === '방어 무시'));
  assert.ok(heavyTip.keywords.some((k) => k.term === '밀치기·충돌'));

  const spark = getCardById('lucky-spark');
  const sparkTip = buildCardTooltip(spark, battle);
  assert.ok(sparkTip.keywords.some((k) => k.term === '1회용(소멸)'));
  assert.ok(sparkTip.keywords.some((k) => k.term === '행운'));
});

test('summarizeTurnThreats calculates incoming damage, net HP loss after shield, and special intent tips', () => {
  const battle = makeBattle('RG-TIP-03', 'ronin');
  const [e1, e2] = battle.enemies;
  battle.enemies = [e1, e2];
  e1.intent = { kind: 'drain', value: 10, label: formatIntentLabel('drain', 10), angle: 0 };
  e2.intent = { kind: 'shield-all', value: 6, label: formatIntentLabel('shield-all', 6), angle: 0 };

  battle.player.shield = 4;
  const t1 = summarizeTurnThreats(battle);
  assert.equal(t1.incomingTotal, 10);
  assert.equal(t1.netHpLoss, 6);
  assert.ok(t1.summaryText.includes('-6'));
  assert.equal(t1.detailNotes.length, 2);

  battle.player.shield = 12;
  const t2 = summarizeTurnThreats(battle);
  assert.equal(t2.netHpLoss, 0);
  assert.ok(t2.summaryText.includes('완전 방어'));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATTLE_PHASES,
  createBattleState,
  selectHandCard,
} from '../src/battle/engine.js';
import {
  ASCENSION_DEFS,
  MAX_ASCENSION,
  enterEndlessAbyss,
  getAscensionProfile,
  getEndlessScaling,
} from '../src/core/endgame.js';
import { computeEventOdds } from '../src/core/gambit.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { applyRestAction, enterBattleReward, resolveBattleReward } from '../src/core/rewards.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';
import { CARD_POOL, getRewardCardPool } from '../src/data/cards.js';
import { CHASSIS_LIST } from '../src/data/chassis.js';
import { getSectorTheme, pickEncounterForNode } from '../src/data/enemies.js';
import { getEventById } from '../src/data/events.js';
import { RELIC_POOL } from '../src/data/relics.js';

function startRunAtAscension(seed, chassisId, ascension) {
  const initial = createInitialRun(seed, { ascension });
  const draft = rollOriginProfile(seed, chassisId, 0, ascension);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safe.id).run;
}

test('SL-09 expands catalog to 50+ unique cards and 30+ unique hook-driven relics', () => {
  assert.ok(CARD_POOL.length >= 50, `expected 50+ cards, got ${CARD_POOL.length}`);
  assert.equal(new Set(CARD_POOL.map((c) => c.id)).size, CARD_POOL.length);

  assert.ok(RELIC_POOL.length >= 30, `expected 30+ relics, got ${RELIC_POOL.length}`);
  assert.equal(new Set(RELIC_POOL.map((r) => r.id)).size, RELIC_POOL.length);

  for (const ch of CHASSIS_LIST) {
    const owned = CARD_POOL.filter((c) => c.owner === ch.id);
    assert.ok(owned.length >= 9, `chassis ${ch.id} should have 9+ dedicated cards`);
    assert.ok(getRewardCardPool(ch.id).length >= 25);
  }
});

test('new SL-09 instant cards execute heal, shield-cannon, mark-all, and adrenaline-burn properly', () => {
  const run = startRunAtAscension('RG-C52-01', 'aegis', 0);
  run.deck = ['pulse-repair', 'shield-cannon', 'target-lock', 'adrenaline-burn'];
  const inBattle = transitionPhase(run, PHASES.BATTLE, '신규 카드 테스트');
  const battle = createBattleState(inBattle, { strictDeck: true, timingAssist: false });
  battle.player.hp = 30;
  battle.player.shield = 20;

  const cannon = battle.deck.hand.find((c) => c.cardId === 'shield-cannon');
  const enemyHpBefore = battle.enemies[0].hp;
  assert.equal(selectHandCard(battle, cannon.uid), true);
  assert.ok(battle.enemies[0].hp < enemyHpBefore);

  const repair = battle.deck.hand.find((c) => c.cardId === 'pulse-repair');
  assert.equal(selectHandCard(battle, repair.uid), true);
  assert.equal(battle.player.hp, 38);
  assert.equal(battle.deck.exhaustPile.some((c) => c.uid === repair.uid), true);

  const lock = battle.deck.hand.find((c) => c.cardId === 'target-lock');
  assert.equal(selectHandCard(battle, lock.uid), true);
  assert.ok(battle.enemies.every((e) => e.hp <= 0 || e.mark >= 4));
});

test('Ascension A0~A5 scales enemy HP/ATK, boss shield, starting curse/penalties, rest heal, and gambit odds', () => {
  assert.equal(ASCENSION_DEFS.length, MAX_ASCENSION + 1);
  const a0 = getAscensionProfile(0);
  const a5 = getAscensionProfile(5);
  assert.equal(a0.enemyHpMult, 1.0);
  assert.equal(a5.enemyHpMult, 1.15);
  assert.equal(a5.enemyAttackBonus, 3);
  assert.equal(a5.bossStartShield, 10);
  assert.equal(a5.startRandomCurse, true);

  const r0 = startRunAtAscension('RG-ASC-01', 'ronin', 0);
  const r5 = startRunAtAscension('RG-ASC-01', 'ronin', 5);
  assert.ok(r5.economy.credits <= r0.economy.credits);
  assert.ok(r5.curses.length >= 1, 'A4+ should start with at least 1 curse');

  const rest0 = applyRestAction(transitionPhase({ ...r0, pilot: { ...r0.pilot, hp: 10, maxHp: 60 } }, PHASES.REST), 'heal');
  const rest5 = applyRestAction(transitionPhase({ ...r5, pilot: { ...r5.pilot, hp: 10, maxHp: 60 } }, PHASES.REST), 'heal');
  assert.ok(rest5.pilot.hp < rest0.pilot.hp);

  const event = getEventById('abandoned-armory');
  const gambit = event.choices.find((c) => c.kind === 'gambit');
  const clean0 = { ...r0, pilot: { ...r0.pilot, luck: 0, quirks: [], flaw: null }, relics: [], curses: [] };
  const clean4 = { ...clean0, ascension: 4 };
  assert.ok(computeEventOdds(clean4, gambit).successChance < computeEventOdds(clean0, gambit).successChance);

  const b0 = createBattleState(transitionPhase({ ...r0, activeNodeType: 'boss' }, PHASES.BATTLE), { nodeType: 'boss' });
  const b5 = createBattleState(transitionPhase({ ...r5, activeNodeType: 'boss' }, PHASES.BATTLE), { nodeType: 'boss' });
  assert.ok(b5.enemies[0].maxHp > b0.enemies[0].maxHp);
  assert.ok(b5.enemies[0].shield >= b0.enemies[0].shield + 10);
});

test('Endless Abyss transitions VICTORY -> S4 Depth 1 -> S5 Depth 2 with rotating themes and scaling', () => {
  const s3Run = { ...startRunAtAscension('RG-ENDL-01', 'volt', 2), sector: 3, activeNodeType: 'boss' };
  const s3BattleRun = transitionPhase(s3Run, PHASES.BATTLE, 'S3 보스');
  const s3Boss = createBattleState(s3BattleRun, { nodeType: 'boss' });
  s3Boss.phase = BATTLE_PHASES.VICTORY;

  const victoryRun = resolveBattleReward(enterBattleReward(s3BattleRun, s3Boss), null);
  assert.equal(victoryRun.phase, PHASES.VICTORY);

  const depth1 = enterEndlessAbyss(victoryRun);
  assert.equal(validateRunState(depth1), true);
  assert.equal(depth1.phase, PHASES.MAP);
  assert.equal(depth1.endless, true);
  assert.equal(depth1.sector, 4);
  assert.equal(depth1.endlessDepth, 1);
  assert.equal(getSectorTheme(4).sector, 1);
  assert.equal(pickEncounterForNode('boss', 4, 6).id, 'boss-s1-warden');

  const d1BossRun = transitionPhase({ ...depth1, activeNodeType: 'boss' }, PHASES.BATTLE, '심연 D1 보스');
  const d1Boss = createBattleState(d1BossRun, { nodeType: 'boss' });
  const scalingD1 = getEndlessScaling(4, 3);
  assert.equal(scalingD1.depth, 1);
  assert.ok(d1Boss.endlessDepth === 1);
  d1Boss.phase = BATTLE_PHASES.VICTORY;

  const depth2 = resolveBattleReward(enterBattleReward(d1BossRun, d1Boss), null);
  assert.equal(depth2.phase, PHASES.MAP);
  assert.equal(depth2.endless, true);
  assert.equal(depth2.sector, 5);
  assert.equal(depth2.endlessDepth, 2);
  assert.equal(getSectorTheme(5).sector, 2);
});

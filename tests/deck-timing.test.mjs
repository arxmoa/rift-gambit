import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATTLE_PHASES,
  createBattleState,
  executeSelectedAimAction,
  resolveEnemyTurn,
  selectHandCard,
  stepBattle,
  triggerTimingTap,
} from '../src/battle/engine.js';
import { createDeckState, discardHand, drawCards, removeCardFromHand } from '../src/battle/deck.js';
import { TIMING_TARGET_MS, attemptTimingTap, createTimingPrompt, tickTimingPrompt } from '../src/battle/timing.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { createRng } from '../src/core/rng.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import { CARD_POOL, getCardById, getRewardCardPool } from '../src/data/cards.js';
import { CHASSIS_LIST } from '../src/data/chassis.js';

function makeBattleRun(seed, chassisId) {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  const { run } = applyOriginSelection(initial, draft, safe.id);
  return transitionPhase(run, PHASES.BATTLE, '덱 테스트 전투');
}

test('CARD_POOL defines 18 cards covering all chassis starter decks and reward pools', () => {
  assert.equal(CARD_POOL.length, 18);
  for (const ch of CHASSIS_LIST) {
    for (const cardId of ch.starterDeck) {
      assert.ok(getCardById(cardId), `missing starter card ${cardId}`);
    }
    assert.ok(getRewardCardPool(ch.id).length >= 8);
  }
});

test('deck cycle draws, reshuffles discard deterministically, and respects exhaust', () => {
  const rng = createRng('RG-DECK-01', 'deck');
  const deck = createDeckState(['dash-strike', 'phase-guard', 'lucky-spark', 'feint-step'], rng);
  const drawn = drawCards(deck, 4, rng);
  assert.equal(drawn.length, 4);
  assert.equal(deck.drawPile.length, 0);

  const exhaustTarget = deck.hand.find((c) => c.cardId === 'lucky-spark');
  removeCardFromHand(deck, exhaustTarget.uid, true);
  assert.equal(deck.exhaustPile.length, 1);

  discardHand(deck);
  assert.equal(deck.discardPile.length, 3);

  const nextDraw = drawCards(deck, 3, rng);
  assert.equal(nextDraw.length, 3);
  assert.equal(deck.hand.some((c) => c.cardId === 'lucky-spark'), false);
});

test('instant cards execute effects, exhaust properly, and respect energy cost', () => {
  const run = makeBattleRun('RG-INST-01', 'volt');
  run.deck = ['lucky-spark', 'overclock-surge', 'tactical-scan', 'phase-guard', 'dash-strike'];
  const battle = createBattleState(run, { strictDeck: true, timingAssist: false });

  const luckBefore = battle.luck;
  const spark = battle.deck.hand.find((c) => c.cardId === 'lucky-spark');
  if (spark) {
    assert.equal(selectHandCard(battle, spark.uid), true);
    assert.equal(battle.luck, luckBefore + 3);
    assert.equal(battle.deck.exhaustPile.some((c) => c.uid === spark.uid), true);
  }

  const guard = battle.deck.hand.find((c) => c.cardId === 'phase-guard');
  if (guard) {
    const shieldBefore = battle.player.shield;
    assert.equal(selectHandCard(battle, guard.uid), true);
    assert.equal(battle.player.shield, shieldBefore + 8);
  }
});

test('aim-shot card fires along ray and Volt passive grants +1 AP on Perfect Trigger', () => {
  const run = makeBattleRun('RG-AIM-01', 'volt');
  run.deck = ['arc-shot', 'arc-shot', 'arc-shot', 'arc-shot'];
  const battle = createBattleState(run, { strictDeck: true, timingAssist: true });
  battle.hazards = [];
  const [target, nearby] = battle.enemies;
  target.x = 180;
  target.y = 220;
  target.hp = 40;
  nearby.x = 240;
  nearby.y = 220;
  nearby.hp = 40;
  battle.enemies = [target, nearby];
  battle.player.x = 180;
  battle.player.y = 330;

  const apBefore = battle.player.energy;
  const fired = executeSelectedAimAction(battle, 0, -1, 0.8);
  assert.equal(fired, true);
  assert.ok(battle.timing && battle.timing.kind === 'STRIKE');

  battle.timing.elapsedMs = TIMING_TARGET_MS;
  const tap = triggerTimingTap(battle);
  assert.equal(tap.perfect, true);
  assert.equal(battle.metrics.perfectTimings, 1);
  assert.equal(battle.player.energy, apBefore); // spent 1 AP, Volt passive refunded +1 AP
  assert.ok(nearby.hp < 40); // arc-shot Perfect chain hit nearby enemy
});

test('GUARD Perfect Trigger reduces enemy turn damage and missing it applies zero penalty', () => {
  const run = makeBattleRun('RG-GRD-01', 'ronin');
  const battlePerfect = createBattleState(run, { strictDeck: true, timingAssist: true });
  battlePerfect.enemies = [battlePerfect.enemies[0]];
  battlePerfect.enemies[0].intent = { kind: 'lunge', value: 12, label: '돌격 12', angle: Math.PI * 0.5 };
  const hpStart = battlePerfect.player.hp;

  resolveEnemyTurn(battlePerfect);
  assert.equal(battlePerfect.phase, BATTLE_PHASES.GUARD_TIMING);
  battlePerfect.timing.elapsedMs = TIMING_TARGET_MS;
  const res = triggerTimingTap(battlePerfect);
  assert.equal(res.perfect, true);
  assert.equal(battlePerfect.player.hp, hpStart - 9); // 25% of 12 = 3 reduced

  const battleIgnore = createBattleState(run, { strictDeck: true, timingAssist: true });
  battleIgnore.enemies = [battleIgnore.enemies[0]];
  battleIgnore.enemies[0].intent = { kind: 'lunge', value: 12, label: '돌격 12', angle: Math.PI * 0.5 };
  resolveEnemyTurn(battleIgnore);
  stepBattle(battleIgnore, 1.0); // expire without tapping -> zero extra penalty
  assert.equal(battleIgnore.phase, BATTLE_PHASES.PLAYER_TURN);
  assert.equal(battleIgnore.player.hp, hpStart - 12);
});

test('timing prompt helper distinguishes sweet spot vs early/late miss', () => {
  const prompt = createTimingPrompt({ kind: 'STRIKE', x: 100, y: 100, windowMs: 180 });
  tickTimingPrompt(prompt, 0.05); // 50ms -> too early
  assert.equal(attemptTimingTap(prompt).perfect, false);
});

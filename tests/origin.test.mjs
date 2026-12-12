import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyOriginSelection,
  computeGambitChance,
  rollOriginProfile,
} from '../src/core/origin.js';
import { PHASES, createInitialRun, validateRunState } from '../src/core/run-state.js';
import { CHASSIS_LIST } from '../src/data/chassis.js';

test('CHASSIS_LIST defines 3 distinct playable chassis with starter decks', () => {
  assert.equal(CHASSIS_LIST.length, 3);
  const ids = new Set(CHASSIS_LIST.map((c) => c.id));
  assert.deepEqual([...ids], ['ronin', 'volt', 'aegis']);
  for (const c of CHASSIS_LIST) {
    assert.ok(c.starterDeck.length >= 8);
  }
});

test('rollOriginProfile is deterministic and changes cleanly on reroll', () => {
  const r1 = rollOriginProfile('RG-ORIG-01', 'ronin', 0);
  const r2 = rollOriginProfile('RG-ORIG-01', 'ronin', 0);
  const rerolled = rollOriginProfile('RG-ORIG-01', 'ronin', 1);

  assert.deepEqual(r1, r2);
  assert.equal(r1.quirks.length, 2);
  assert.notEqual(r1.quirks[0], r1.quirks[1]);
  assert.ok(['S', 'A', 'B'].includes(r1.grade));
  assert.notEqual(JSON.stringify(r1.stats) + r1.flawId, JSON.stringify(rerolled.stats) + rerolled.flawId);
});

test('rollOriginProfile always offers safe, tradeoff, and gambit pacts', () => {
  for (const chassis of CHASSIS_LIST) {
    const draft = rollOriginProfile('RG-PACT-77', chassis.id, 0);
    assert.deepEqual(
      draft.pacts.map((p) => p.kind),
      ['safe', 'tradeoff', 'gambit']
    );
    assert.equal(draft.pacts[0].effectiveChance, 1);
    assert.ok(draft.pacts[2].effectiveChance >= 0.15 && draft.pacts[2].effectiveChance <= 0.95);
  }
});

test('computeGambitChance applies luck scaling and clamps bounds', () => {
  assert.equal(computeGambitChance(0.6, 5), 0.65);
  assert.equal(computeGambitChance(0.6, 50), 0.95);
  assert.equal(computeGambitChance(0.2, -30), 0.15);
});

test('applyOriginSelection confirms safe pact and transitions ORIGIN_ROLL -> MAP', () => {
  const initial = createInitialRun('RG-SAFE-01', { now: '2026-12-13T01:00:00.000Z' });
  const draft = rollOriginProfile(initial.seed, 'aegis', 0);
  const safePact = draft.pacts.find((p) => p.kind === 'safe');

  const { run, pactOutcome } = applyOriginSelection(initial, draft, safePact.id);
  assert.equal(validateRunState(run), true);
  assert.equal(run.phase, PHASES.MAP);
  assert.equal(run.pilot.chassisId, 'aegis');
  assert.equal(run.deck.length, 8);
  assert.equal(pactOutcome.success, true);
});

test('applyOriginSelection purge-flaw tradeoff removes starting flaw cleanly', () => {
  const initial = createInitialRun('RG-PURGE-09');
  const draft = rollOriginProfile(initial.seed, 'ronin', 0);
  const { run } = applyOriginSelection(initial, draft, 'pact-purge-flaw');

  assert.equal(validateRunState(run), true);
  assert.equal(run.pilot.flaw, null);
  assert.equal(run.phase, PHASES.MAP);
});

test('applyOriginSelection resolves gambit pact across both success and misfortune outcomes', () => {
  let sawSuccess = false;
  let sawFail = false;

  for (let i = 0; i < 40 && (!sawSuccess || !sawFail); i += 1) {
    const seed = `RG-GMB-${String(i).padStart(4, '0')}`;
    const initial = createInitialRun(seed);
    const draft = rollOriginProfile(seed, 'volt', 0);
    const gambitPact = draft.pacts.find((p) => p.kind === 'gambit');
    const { run, pactOutcome } = applyOriginSelection(initial, draft, gambitPact.id);

    assert.equal(validateRunState(run), true);
    assert.ok(run.pilot.hp >= 1);
    if (pactOutcome.success) {
      sawSuccess = true;
      assert.equal(run.stats.gambitsWon, 1);
    } else {
      sawFail = true;
      assert.equal(run.stats.gambitsLost, 1);
      assert.ok(run.curses.length >= 1);
    }
  }

  assert.equal(sawSuccess, true);
  assert.equal(sawFail, true);
});

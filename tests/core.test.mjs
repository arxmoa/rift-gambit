import assert from 'node:assert/strict';
import test from 'node:test';
import { HOOK_EVENTS, runHook } from '../src/core/hooks.js';
import { createRng, generateSeed, sanitizeSeed } from '../src/core/rng.js';
import {
  PHASES,
  adjustAlignment,
  canTransition,
  createInitialRun,
  transitionPhase,
  validateRunState,
} from '../src/core/run-state.js';

test('sanitizeSeed normalizes input and strips symbols', () => {
  assert.equal(sanitizeSeed('  rg-12$ab! '), 'RG-12AB');
  assert.equal(sanitizeSeed(''), '');
});

test('generateSeed returns expected RG-XXXX-XXXX pattern', () => {
  const seed = generateSeed(() => 0);
  assert.match(seed, /^RG-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
});

test('createRng is deterministic and isolates named streams', () => {
  const a1 = createRng('RG-SEED-01', 'map');
  const a2 = createRng('RG-SEED-01', 'map');
  const other = createRng('RG-SEED-01', 'event');

  const seq1 = [a1.int(1, 1000), a1.int(1, 1000), a1.int(1, 1000)];
  const seq2 = [a2.int(1, 1000), a2.int(1, 1000), a2.int(1, 1000)];
  const seqOther = [other.int(1, 1000), other.int(1, 1000), other.int(1, 1000)];

  assert.deepEqual(seq1, seq2);
  assert.notDeepEqual(seq1, seqOther);
});

test('weightedPick and shuffle behave deterministically', () => {
  const r1 = createRng('RG-TEST-99', 'origin');
  const r2 = createRng('RG-TEST-99', 'origin');
  const pool = [
    { id: 'common', weight: 70 },
    { id: 'rare', weight: 25 },
    { id: 'mythic', weight: 5 },
  ];

  assert.equal(r1.weightedPick(pool).id, r2.weightedPick(pool).id);
  assert.deepEqual(r1.shuffle([1, 2, 3, 4, 5]), r2.shuffle([1, 2, 3, 4, 5]));
});

test('RunState initializes validly and enforces FSM transitions', () => {
  const run = createInitialRun('rg-core-1', { now: '2026-12-13T00:00:00.000Z' });
  assert.equal(validateRunState(run), true);
  assert.equal(run.seed, 'RG-CORE-1');
  assert.equal(run.phase, PHASES.ORIGIN_ROLL);

  assert.equal(canTransition(PHASES.ORIGIN_ROLL, PHASES.MAP), true);
  assert.equal(canTransition(PHASES.ORIGIN_ROLL, PHASES.VICTORY), false);

  const inMap = transitionPhase(run, PHASES.MAP, '맵 진입');
  assert.equal(inMap.phase, PHASES.MAP);
  assert.equal(inMap.chronicle.length, 2);

  assert.throws(() => transitionPhase(run, PHASES.VICTORY), /Illegal phase transition/);
});

test('adjustAlignment updates 3 chronicle axes without mutating input', () => {
  const run = createInitialRun('RG-ALIGN-1');
  const next = adjustAlignment(run, { order: 2, rift: 1 }, '선택 완료');
  assert.deepEqual(run.alignment, { order: 0, chaos: 0, rift: 0 });
  assert.deepEqual(next.alignment, { order: 2, chaos: 0, rift: 1 });
});

test('runHook executes modifiers in priority order and collects trigger logs', () => {
  const late = {
    id: 'late',
    name: '후순위 배율',
    priority: 200,
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: ctx.damage * 2 }, log: '피해 2배' };
      },
    },
  };
  const early = {
    id: 'early',
    name: '선순위 보너스',
    priority: 10,
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: ctx.damage + 5 }, log: '피해 +5' };
      },
    },
  };

  const result = runHook(HOOK_EVENTS.ON_DASH_COMPUTE, { damage: 10 }, [late, early]);
  assert.equal(result.payload.damage, 30);
  assert.deepEqual(
    result.triggered.map((t) => t.sourceId),
    ['early', 'late']
  );
});

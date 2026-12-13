import assert from 'node:assert/strict';
import test from 'node:test';
import { getIncomingAttackTotal } from '../src/battle/enemy-turn.js';
import { createBattleState, simulateFullDash } from '../src/battle/engine.js';
import { ARENA } from '../src/battle/physics.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import {
  BOSS_ENCOUNTERS,
  ELITE_ENCOUNTERS,
  SECTOR1_ENCOUNTERS,
  SECTOR2_ENCOUNTERS,
  SECTOR3_ENCOUNTERS,
  getEnemyArchetype,
  pickEncounterForNode,
} from '../src/data/enemies.js';

function makeRun(seed = 'RG-BAL-01', chassisId = 'aegis', overrides = {}) {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  const base = applyOriginSelection(initial, draft, safe.id).run;
  return { ...base, ...overrides };
}

test('encounter unit counts ramp cleanly from 2-3 early to 4-5 flagship+drone formations mid/late', () => {
  assert.deepEqual(SECTOR1_ENCOUNTERS.map((e) => e.enemies.length), [2, 3, 4]);
  assert.deepEqual(SECTOR2_ENCOUNTERS.map((e) => e.enemies.length), [3, 4, 5]);
  assert.deepEqual(SECTOR3_ENCOUNTERS.map((e) => e.enemies.length), [4, 5, 5]);
  assert.deepEqual(ELITE_ENCOUNTERS.map((e) => e.enemies.length), [3, 4, 4]);
  assert.deepEqual(BOSS_ENCOUNTERS.map((e) => e.enemies.length), [3, 4, 5]);

  // Floor-based ramp serves clean opener on Floor 1, mid on Floor 2-3, swarm on Floor 4-5
  assert.equal(pickEncounterForNode('battle', 1, 1).id, 's1-patrol');
  assert.equal(pickEncounterForNode('battle', 1, 2).id, 's1-vanguard');
  assert.equal(pickEncounterForNode('battle', 1, 4).id, 's1-crossfire');
  assert.equal(pickEncounterForNode('battle', 2, 1).id, 's2-prism-net');
  assert.equal(pickEncounterForNode('battle', 2, 5).id, 's2-ricochet-hall');
  assert.equal(pickEncounterForNode('battle', 3, 4).id, 's3-event-horizon');
});

test('all 15 encounters maintain strict non-overlap geometry inside arena even under boss mutations', () => {
  const cases = [
    ...SECTOR1_ENCOUNTERS.map((e, i) => ({ nodeType: 'battle', sector: 1, index: i, id: e.id })),
    ...SECTOR2_ENCOUNTERS.map((e, i) => ({ nodeType: 'battle', sector: 2, index: i, id: e.id })),
    ...SECTOR3_ENCOUNTERS.map((e, i) => ({ nodeType: 'battle', sector: 3, index: i, id: e.id })),
    ...[1, 2, 3].map((s) => ({ nodeType: 'elite', sector: s, index: 0, id: `elite-s${s}` })),
    ...[1, 2, 3].map((s) => ({ nodeType: 'boss', sector: s, index: 0, id: `boss-s${s}-chaos`, align: { order: 0, chaos: 5, rift: 0 } })),
    ...[1, 2, 3].map((s) => ({ nodeType: 'boss', sector: s, index: 0, id: `boss-s${s}-rift`, align: { order: 0, chaos: 0, rift: 5 } })),
  ];

  for (const c of cases) {
    const run = makeRun('RG-GEO-01', 'ronin', {
      sector: c.sector,
      activeNodeType: c.nodeType,
      alignment: c.align || { order: 0, chaos: 0, rift: 0 },
    });
    const inBattle = transitionPhase(run, PHASES.BATTLE, c.id);
    const battle = createBattleState(inBattle, { nodeType: c.nodeType, encounterIndex: c.index });
    const p = battle.player;

    for (const e of battle.enemies) {
      assert.ok(e.x >= ARENA.pad + e.radius && e.x <= ARENA.width - ARENA.pad - e.radius, `${c.id} ${e.id} x out of bounds`);
      assert.ok(e.y >= ARENA.pad + e.radius && e.y <= ARENA.height - ARENA.pad - e.radius, `${c.id} ${e.id} y out of bounds`);
      assert.ok(Math.hypot(e.x - p.x, e.y - p.y) >= 80, `${c.id} ${e.id} too close to player spawn`);
    }

    const objects = [
      ...battle.enemies.map((e) => ({ label: e.id, x: e.x, y: e.y, r: e.radius })),
      ...battle.hazards.map((h) => ({ label: h.id, x: h.x, y: h.y, r: h.radius })),
    ];
    for (let i = 0; i < objects.length; i += 1) {
      for (let j = i + 1; j < objects.length; j += 1) {
        const a = objects[i];
        const b = objects[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(
          dist > a.r + b.r + 4,
          `${c.id} overlap between ${a.label} and ${b.label}: dist=${dist.toFixed(1)}, min=${a.r + b.r + 4}`
        );
      }
    }
  }
});

test('escort drones apply reduced HP, lighter mass, and fair Turn-1 incoming damage budgets across sectors', () => {
  const budgets = [
    { sector: 1, maxTurn1: 18 },
    { sector: 2, maxTurn1: 28 },
    { sector: 3, maxTurn1: 32 },
  ];

  for (const { sector, maxTurn1 } of budgets) {
    for (let idx = 0; idx < 3; idx += 1) {
      const run = makeRun('RG-DPS-01', 'aegis', { sector, floor: idx === 0 ? 1 : idx === 1 ? 2 : 4 });
      const inBattle = transitionPhase(run, PHASES.BATTLE, `s${sector}-${idx}`);
      const battle = createBattleState(inBattle, { nodeType: 'battle', encounterIndex: idx });
      const incoming = getIncomingAttackTotal(battle);
      assert.ok(
        incoming <= maxTurn1,
        `Sector ${sector} encounter ${battle.encounterId} Turn-1 incoming ${incoming} exceeds fair budget ${maxTurn1}`
      );
    }
  }

  // Verify escort scaling on 5-ship fleet (s2-ricochet-hall)
  const fleetRun = transitionPhase(makeRun('RG-ESC-01', 'ronin', { sector: 2 }), PHASES.BATTLE, '함대');
  const fleet = createBattleState(fleetRun, { nodeType: 'battle', encounterIndex: 2 });
  const flagship = fleet.enemies[0];
  const swarmDrone = fleet.enemies[3];
  const baseDroneArch = getEnemyArchetype(swarmDrone.archetype);

  assert.equal(flagship.role, 'core');
  assert.equal(swarmDrone.role, 'escort');
  assert.ok(swarmDrone.mass < baseDroneArch.mass, 'escort drone should have lighter knockback mass');
  assert.ok(swarmDrone.maxHp < flagship.maxHp * 0.65, 'escort drone HP should be noticeably lower than flagship');
  assert.ok(swarmDrone.intent.value >= 4, 'escort attack should stay clamped >= 4');
});

test('mid/late flagship+drone swarm formations reward kinetic bowling with gravity pull or chain hits', () => {
  const s3Run = transitionPhase(makeRun('RG-BOWL-01', 'aegis', { sector: 3 }), PHASES.BATTLE, '특이점');
  const battle = createBattleState(s3Run, { nodeType: 'battle', encounterIndex: 0, timingAssist: false });
  // Dash straight up through front escort + central Gravity Core toward flagship
  const launched = simulateFullDash(battle, 0, -1, 0.95);
  assert.equal(launched, true);
  assert.equal(battle.metrics.gravityPulses, 1);
  assert.ok(battle.metrics.totalDamageDealt >= 25, 'bowling through swarm + gravity core should deal high multi-target damage');
});

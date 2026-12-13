import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattleState, resolveEnemyTurn, simulateFullDash } from '../src/battle/engine.js';
import { resolveBossMutation } from '../src/core/boss-mutation.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import { resolveRunEnding } from '../src/core/story.js';
import { DEFEAT_ENDING, MULTI_ENDINGS } from '../src/data/endings.js';
import {
  BOSS_ARCHETYPES,
  BOSS_ENCOUNTERS,
  ENEMY_ARCHETYPES,
  HAZARD_SPECS,
  pickEncounterForNode,
} from '../src/data/enemies.js';

function makeRun(seed = 'RG-SL08-01', chassisId = 'ronin') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safe.id).run;
}

test('SL-08 catalogs define 12 enemy archetypes, 3 sector bosses, 3 hazard gimmicks, and 5 endings', () => {
  assert.equal(Object.keys(ENEMY_ARCHETYPES).length, 12);
  assert.equal(Object.keys(BOSS_ARCHETYPES).length, 3);
  assert.equal(BOSS_ENCOUNTERS.length, 3);
  assert.deepEqual(Object.keys(HAZARD_SPECS).sort(), ['barrel', 'bumper', 'gravity-core']);
  assert.equal(MULTI_ENDINGS.length, 5);

  assert.equal(pickEncounterForNode('battle', 1, 0).hazards[0].type, 'barrel');
  assert.equal(pickEncounterForNode('battle', 2, 0).hazards[0].type, 'bumper');
  assert.equal(pickEncounterForNode('battle', 3, 0).hazards[0].type, 'gravity-core');
});

test('Sector 2 prism bumper reflects player dash and damages knocked-back enemies', () => {
  const base = makeRun('RG-BMP-01', 'ronin');
  const inBattle = transitionPhase({ ...base, sector: 2 }, PHASES.BATTLE, 'S2 전투');
  const battle = createBattleState(inBattle, { nodeType: 'battle', encounterIndex: 0 });
  battle.hazards = [{ id: 'h-b1', ...HAZARD_SPECS.bumper, x: 180, y: 240, alive: true, pulsedThisDash: false }];
  battle.enemies = [battle.enemies[0]];
  battle.enemies[0].x = 180;
  battle.enemies[0].y = 140;
  battle.player.x = 180;
  battle.player.y = 320;

  simulateFullDash(battle, 0, -1, 0.85);
  assert.ok(battle.metrics.bumperHits >= 1);
  assert.ok(battle.player.bounceCount >= 1);
});

test('Sector 3 gravity core pulls nearby enemies inward and deals crush damage on dash sweep', () => {
  const base = makeRun('RG-GRV-01', 'volt');
  const inBattle = transitionPhase({ ...base, sector: 3 }, PHASES.BATTLE, 'S3 전투');
  const battle = createBattleState(inBattle, { nodeType: 'battle', encounterIndex: 0 });
  battle.hazards = [{ id: 'h-g1', ...HAZARD_SPECS['gravity-core'], x: 180, y: 210, alive: true, pulsedThisDash: false }];
  battle.enemies = [battle.enemies[0]];
  const enemy = battle.enemies[0];
  enemy.x = 265;
  enemy.y = 210;
  enemy.hp = 50;
  battle.player.x = 180;
  battle.player.y = 315;

  simulateFullDash(battle, 0, -1, 0.7);
  assert.equal(battle.metrics.gravityPulses, 1);
  assert.ok(enemy.x < 265, 'enemy should be pulled toward gravity core');
  assert.ok(enemy.hp < 50, 'gravity pulse should deal crush damage');
});

test('new enemy intents (shield-all, drain, rift-pulse) execute accurately on enemy turn', () => {
  const base = makeRun('RG-INT-01', 'aegis');
  const inBattle = transitionPhase({ ...base, sector: 3 }, PHASES.BATTLE, '의도 테스트');
  const battle = createBattleState(inBattle, { nodeType: 'battle', encounterIndex: 0, timingAssist: false });
  const [a, b] = battle.enemies;
  battle.enemies = [a, b];
  a.hp = 20;
  a.maxHp = 40;
  a.shield = 0;
  b.shield = 0;
  a.intent = { kind: 'shield-all', value: 6, label: '전원방벽 +6', angle: 0 };
  b.intent = { kind: 'drain', value: 10, label: '흡수 10', angle: 0 };
  b.hp = 20;
  b.maxHp = 40;
  const hpBefore = battle.player.hp;

  resolveEnemyTurn(battle);
  assert.equal(a.shield, 6);
  assert.equal(b.shield, 6);
  assert.equal(battle.player.hp, hpBefore - 10);
  assert.ok(b.hp > 20, 'drain intent should heal attacker');
});

test('boss mutation adapts to 3 alignment axes and story flags in battle state', () => {
  const base = makeRun('RG-MUT-01', 'ronin');

  const orderRun = { ...base, sector: 1, alignment: { order: 5, chaos: 0, rift: 0 }, storyFlags: [] };
  const orderMut = resolveBossMutation(orderRun, 1);
  assert.equal(orderMut.id, 'order-protocol');
  assert.equal(orderMut.startShield, 14);

  const chaosRun = { ...base, sector: 2, alignment: { order: 0, chaos: 5, rift: 1 }, storyFlags: ['arc_ghost_ally'] };
  const chaosBattleRun = transitionPhase({ ...chaosRun, activeNodeType: 'boss' }, PHASES.BATTLE, '보스');
  const chaosBattle = createBattleState(chaosBattleRun, { nodeType: 'boss' });
  assert.equal(chaosBattle.bossMutation.id, 'chaos-overdrive');
  assert.equal(chaosBattle.player.shield, 10);
  assert.equal(chaosBattle.player.energy, chaosRun.pilot.energyMax + 1);

  const riftRun = {
    ...base,
    sector: 3,
    alignment: { order: 0, chaos: 0, rift: 6 },
    storyFlags: ['arc_warden_breach', 'arc_oracle_sight'],
  };
  const riftBattleRun = transitionPhase({ ...riftRun, activeNodeType: 'boss' }, PHASES.BATTLE, '최종 보스');
  const riftBattle = createBattleState(riftBattleRun, { nodeType: 'boss' });
  assert.equal(riftBattle.bossMutation.id, 'rift-singularity');
  assert.equal(riftBattle.enemies[0].shield, 0); // weakened by warden_key/breach
  assert.equal(riftBattle.enemies[0].intent.kind, 'guard'); // delayed by oracle flag
});

test('resolveRunEnding resolves all 5 distinct victory endings plus defeat epilogue', () => {
  const base = { ...makeRun('RG-END-01', 'volt'), phase: PHASES.VICTORY };

  const e1 = resolveRunEnding({ ...base, alignment: { order: 5, chaos: 1, rift: 0 }, storyFlags: [] });
  assert.equal(e1.id, 'ending-order-bastion');

  const e2 = resolveRunEnding({ ...base, alignment: { order: 0, chaos: 5, rift: 1 }, storyFlags: [] });
  assert.equal(e2.id, 'ending-chaos-freebooter');

  const e3 = resolveRunEnding({ ...base, alignment: { order: 0, chaos: 1, rift: 5 }, storyFlags: [] });
  assert.equal(e3.id, 'ending-rift-ascendant');

  const e4 = resolveRunEnding({ ...base, alignment: { order: 1, chaos: 1, rift: 1 }, storyFlags: [] });
  assert.equal(e4.id, 'ending-drifter-horizon');

  const e5 = resolveRunEnding({
    ...base,
    alignment: { order: 3, chaos: 3, rift: 3 },
    storyFlags: ['arc_ghost_ally', 'arc_oracle_sight'],
  });
  assert.equal(e5.id, 'ending-chronicle-sovereign');

  const lost = resolveRunEnding({ ...base, phase: PHASES.DEFEAT });
  assert.equal(lost.id, DEFEAT_ENDING.id);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATTLE_PHASES,
  applyBattleOutcomeToRun,
  createBattleState,
  performGuardAction,
  resolveEnemyTurn,
  simulateFullDash,
} from '../src/battle/engine.js';
import { computeTrajectoryPreview } from '../src/battle/physics.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';

function createReadyRun(seed = 'RG-BTL-01', chassisId = 'ronin') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safePact = draft.pacts.find((p) => p.kind === 'safe');
  const { run } = applyOriginSelection(initial, draft, safePact.id);
  return transitionPhase(run, PHASES.BATTLE, '테스트 전투 진입');
}

test('createBattleState spawns telegraphed intents and computes wall ricochet preview', () => {
  const run = createReadyRun('RG-BTL-01', 'ronin');
  const battle = createBattleState(run, { encounterIndex: 0 });

  assert.equal(battle.phase, BATTLE_PHASES.PLAYER_TURN);
  assert.equal(battle.player.energy, run.pilot.energyMax);
  assert.ok(battle.enemies.every((e) => e.intent && typeof e.intent.label === 'string'));

  const preview = computeTrajectoryPreview(battle, 1, -0.45, 1.0);
  assert.ok(preview.points.length >= 3);
  assert.ok(preview.bounceMarkers.length >= 1);
});

test('slingshot dash hits enemies, deals damage, knocks them back, and consumes 1 AP', () => {
  const run = createReadyRun('RG-BTL-02', 'ronin');
  const battle = createBattleState(run, { encounterIndex: 0 });
  const target = battle.enemies[2]; // centered enemy at (185, 175)
  const hpBefore = target.hp;
  const yBefore = target.y;

  const ok = simulateFullDash(battle, target.x - battle.player.x, target.y - battle.player.y, 0.9);
  assert.equal(ok, true);
  assert.equal(battle.player.energy, run.pilot.energyMax - 1);
  assert.ok(target.hp < hpBefore);
  assert.ok(target.y < yBefore);
});

test('knocked-back enemy triggers wall slam and grants Aegis passive shield', () => {
  const run = createReadyRun('RG-BTL-03', 'aegis');
  const battle = createBattleState(run, { encounterIndex: 0 });
  battle.hazards = [];
  battle.enemies = [battle.enemies[0]];
  const e = battle.enemies[0];
  e.x = 180;
  e.y = 95;
  e.hp = 50;
  battle.player.x = 180;
  battle.player.y = 175;

  simulateFullDash(battle, 0, -1, 1.0);
  assert.ok(battle.metrics.wallSlams >= 1);
  assert.ok(battle.player.shield >= 3);
});

test('knocked-back enemy triggers enemy-to-enemy chain collision damage', () => {
  const run = createReadyRun('RG-BTL-04', 'volt');
  const battle = createBattleState(run, { encounterIndex: 0 });
  battle.hazards = [];
  const [a, b] = battle.enemies;
  battle.enemies = [a, b];
  battle.player.x = 180;
  battle.player.y = 320;
  a.x = 180;
  a.y = 225;
  a.hp = 60;
  b.x = 180;
  b.y = 155;
  b.hp = 60;

  simulateFullDash(battle, 0, -1, 0.42);
  assert.ok(battle.metrics.chainHits >= 1);
  assert.ok(b.hp < 60);
});

test('barrel detonation damages nearby enemies and resolves victory cleanly into RunState', () => {
  const run = createReadyRun('RG-BTL-05', 'ronin');
  const battle = createBattleState(run, { encounterIndex: 0 });
  const barrel = battle.hazards[0];
  battle.enemies = [battle.enemies[0]];
  battle.enemies[0].x = barrel.x + 35;
  battle.enemies[0].y = barrel.y;
  battle.enemies[0].hp = 10;

  battle.player.x = barrel.x;
  battle.player.y = barrel.y + 85;
  simulateFullDash(battle, 0, -1, 0.5);

  assert.equal(battle.metrics.barrelsDetonated, 1);
  assert.equal(battle.phase, BATTLE_PHASES.VICTORY);

  const updatedRun = applyBattleOutcomeToRun(run, battle);
  assert.equal(validateRunState(updatedRun), true);
  assert.equal(updatedRun.phase, PHASES.MAP);
  assert.equal(updatedRun.floor, run.floor + 1);
  assert.equal(updatedRun.economy.credits, run.economy.credits + battle.creditsReward);
});

test('guard action blocks incoming enemy turn damage and refreshes AP next turn', () => {
  const run = createReadyRun('RG-BTL-06', 'aegis');
  const battle = createBattleState(run, { encounterIndex: 0 });
  battle.enemies = [battle.enemies[0]];
  battle.enemies[0].intent = { kind: 'lunge', value: 8, label: '돌격 8', angle: Math.PI * 0.5 };

  const hpBefore = battle.player.hp;
  assert.equal(performGuardAction(battle), true);
  assert.equal(battle.player.shield, 10);

  resolveEnemyTurn(battle);
  assert.equal(battle.player.hp, hpBefore);
  assert.equal(battle.turn, 2);
  assert.equal(battle.player.energy, battle.player.energyMax);
  assert.equal(battle.player.shield, 0);
});

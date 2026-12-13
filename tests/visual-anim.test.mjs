import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATTLE_PHASES,
  createBattleState,
  executeSelectedAimAction,
  resolveEnemyTurn,
  stepBattle,
} from '../src/battle/engine.js';
import { computeTrajectoryPreview } from '../src/battle/physics.js';
import { computeKnockbackPreview } from '../src/battle/renderer.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import { getCardById } from '../src/data/cards.js';
import { BOSS_ARCHETYPES, ENEMY_ARCHETYPES } from '../src/data/enemies.js';

function makeRun(seed = 'RG-VIS-01', chassisId = 'volt') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safe.id).run;
}

test('enemy and boss radius hierarchy clearly distinguishes drones, elites, and capital bosses', () => {
  assert.ok(ENEMY_ARCHETYPES.stalker.radius <= 14);
  assert.ok(ENEMY_ARCHETYPES.splitter.radius <= 14);
  assert.ok(ENEMY_ARCHETYPES.reaver.radius >= 22);
  assert.ok(ENEMY_ARCHETYPES['aegis-elite'].radius >= 22);
  assert.ok(ENEMY_ARCHETYPES['abyss-executor'].radius >= 22);

  for (const boss of Object.values(BOSS_ARCHETYPES)) {
    assert.ok(boss.radius >= 30, `boss ${boss.id} should be capital-ship scale (>=30)`);
    assert.equal(boss.shipClass, 'boss');
  }
});

test('animateEnemyTurn plays enemies sequentially with lunge offsets and sniper beam FX', () => {
  const run = transitionPhase(makeRun('RG-ANIM-01', 'ronin'), PHASES.BATTLE, '연출 테스트');
  const battle = createBattleState(run, { timingAssist: false, animateEnemyTurn: true });
  const [e1, e2] = battle.enemies;
  battle.enemies = [e1, e2];
  e1.intent = { kind: 'lunge', value: 6, label: '⚔ 돌격 6', angle: 0 };
  e2.intent = { kind: 'snipe', value: 7, label: '🎯 저격 7', angle: 0 };
  const hpStart = battle.player.hp;

  resolveEnemyTurn(battle);
  assert.equal(battle.phase, BATTLE_PHASES.ENEMY_TURN);
  assert.ok(battle.enemyTurnQueue, 'animated enemy turn should create a step queue');
  assert.equal(battle.player.hp, hpStart, 'damage should not apply instantaneously on frame 0');

  // Step halfway through first enemy windup: lunge offset moves, damage not yet applied
  stepBattle(battle, 0.05);
  assert.ok(Math.hypot(e1.animOffsetX, e1.animOffsetY) > 0);
  assert.equal(battle.player.hp, hpStart);

  // Step past first enemy hit, before second enemy hit
  stepBattle(battle, 0.08);
  assert.equal(battle.player.hp, hpStart - 6);
  assert.equal(battle.phase, BATTLE_PHASES.ENEMY_TURN);

  // Finish first enemy recoil and step through second enemy snipe
  stepBattle(battle, 0.14);
  stepBattle(battle, 0.13);
  assert.equal(battle.player.hp, hpStart - 13);
  assert.ok(battle.fx.beams.length >= 1, 'snipe enemy should emit laser beam FX');

  // Finish recoil and return to PLAYER_TURN
  stepBattle(battle, 0.2);
  assert.equal(battle.phase, BATTLE_PHASES.PLAYER_TURN);
  assert.equal(battle.enemyTurnQueue, null);
});

test('aim-shot card emits laser beam FX and chain beam FX on splash hits', () => {
  const run = transitionPhase(makeRun('RG-BEAM-01', 'volt'), PHASES.BATTLE, '빔 테스트');
  run.deck = ['chain-discharge', 'chain-discharge', 'chain-discharge', 'chain-discharge'];
  const battle = createBattleState(run, { strictDeck: true, timingAssist: false });
  battle.hazards = [];
  const [e1, e2] = battle.enemies;
  e1.x = 180;
  e1.y = 200;
  e1.hp = 40;
  e2.x = 240;
  e2.y = 200;
  e2.hp = 40;
  battle.enemies = [e1, e2];
  battle.player.x = 180;
  battle.player.y = 330;

  assert.equal(executeSelectedAimAction(battle, 0, -1, 0.8), true);
  assert.ok(battle.fx.beams.length >= 2, 'primary shot beam + splash chain beam should be queued');
});

test('computeKnockbackPreview predicts knockback arrow direction and detects wall slam', () => {
  const run = transitionPhase(makeRun('RG-KBP-01', 'aegis'), PHASES.BATTLE, '넉백 프리뷰');
  const battle = createBattleState(run, { strictDeck: true, timingAssist: false });
  battle.hazards = [];
  const enemy = battle.enemies[0];
  enemy.x = 320;
  enemy.y = 220;
  enemy.mass = 1.0;
  battle.enemies = [enemy];
  battle.player.x = 180;
  battle.player.y = 220;

  const preview = computeTrajectoryPreview(battle, 1, 0, 0.9);
  assert.equal(preview.lockedEnemyIds.includes(enemy.id), true);

  const arrows = computeKnockbackPreview(battle, preview, getCardById('ram-bash'));
  assert.equal(arrows.length, 1);
  assert.ok(arrows[0].x2 > arrows[0].x1, 'arrow should point right in dash direction');
  assert.equal(arrows[0].wallHit, true, 'enemy near right wall should flag wallHit');
});

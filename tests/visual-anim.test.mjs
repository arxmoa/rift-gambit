import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BATTLE_PHASES,
  createBattleState,
  executeSelectedAimAction,
  launchSlingshotDash,
  resolveEnemyTurn,
  stepBattle,
} from '../src/battle/engine.js';
import { computeTrajectoryPreview } from '../src/battle/physics.js';
import { computeKnockbackPreview } from '../src/battle/renderer.js';
import { PHYSICS_HOOKS, dealDamageToEnemy } from '../src/battle/resolver.js';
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

test('animateEnemyTurn plays enemies sequentially with lunge offsets, sniper beam FX, and red damage vignette', () => {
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
  assert.equal(battle.fx.vignette, 0);

  stepBattle(battle, 0.05);
  assert.ok(Math.hypot(e1.animOffsetX, e1.animOffsetY) > 0);
  assert.equal(battle.player.hp, hpStart);

  stepBattle(battle, 0.08);
  assert.equal(battle.player.hp, hpStart - 6);
  assert.ok(battle.fx.vignette > 0.5, 'HP damage should trigger red edge vignette');
  assert.equal(battle.phase, BATTLE_PHASES.ENEMY_TURN);

  stepBattle(battle, 0.14);
  stepBattle(battle, 0.13);
  assert.equal(battle.player.hp, hpStart - 13);
  assert.ok(battle.fx.beams.length >= 1, 'snipe enemy should emit laser beam FX');

  stepBattle(battle, 0.2);
  assert.equal(battle.phase, BATTLE_PHASES.PLAYER_TURN);
  assert.equal(battle.enemyTurnQueue, null);

  // Vignette decays cleanly back to 0
  stepBattle(battle, 0.6);
  assert.equal(battle.fx.vignette, 0);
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

test('Phase 1 VFX: dash spawns afterimages, kills & barrels emit rotating hull debris, and low-HP ships emit smoke', () => {
  const run = transitionPhase(makeRun('RG-VFX1-01', 'ronin'), PHASES.BATTLE, 'Phase1 VFX');
  const battle = createBattleState(run, { timingAssist: false });

  // 1) Afterimage ghosts during slingshot dash
  assert.equal(launchSlingshotDash(battle, 0, -1, 0.9), true);
  assert.ok(battle.fx.afterimages.length >= 1, 'dash launch should spawn an afterimage ghost');
  stepBattle(battle, 0.04);
  stepBattle(battle, 0.04);
  assert.ok(battle.fx.afterimages.length >= 2, 'sustained dash should emit spaced afterimages');

  // 2) Enemy kill & barrel detonation spawn rotating metallic debris shards
  const target = battle.enemies[0];
  const debrisBefore = battle.fx.debris.length;
  dealDamageToEnemy(battle, target, target.hp + 50);
  assert.ok(battle.fx.debris.length >= debrisBefore + 9, 'destroying enemy should emit hull debris shards');

  const barrel = battle.hazards.find((h) => h.type === 'barrel' && h.alive);
  if (barrel) {
    const beforeBarrel = battle.fx.debris.length;
    PHYSICS_HOOKS.onHazardTrigger(battle, barrel);
    assert.ok(battle.fx.debris.length >= beforeBarrel + 10, 'barrel blast should emit debris shards');
  }

  // 3) Low-HP (<=35%) ships emit smoke/spark particles during tickFx
  const smokeBattle = createBattleState(run, { timingAssist: false });
  smokeBattle.player.hp = Math.floor(smokeBattle.player.maxHp * 0.25);
  smokeBattle.enemies[0].hp = Math.floor(smokeBattle.enemies[0].maxHp * 0.2);
  assert.equal(smokeBattle.fx.smoke.length, 0);
  stepBattle(smokeBattle, 0.18);
  assert.ok(smokeBattle.fx.smoke.length >= 2, 'low-HP player and enemy should emit smoke/sparks');

  // 4) Fully blocked hit should NOT trigger red damage vignette
  smokeBattle.fx.vignette = 0;
  smokeBattle.player.shield = 50;
  smokeBattle.enemies = [smokeBattle.enemies[0]];
  smokeBattle.enemies[0].intent = { kind: 'lunge', value: 8, label: '⚔ 돌격 8', angle: 0 };
  resolveEnemyTurn(smokeBattle);
  assert.equal(smokeBattle.fx.vignette, 0, 'fully blocked damage must not flash red vignette');
});

import { createRng } from '../core/rng.js';
import { getChassisById } from '../data/chassis.js';
import { SECTOR1_ENCOUNTERS, getEnemyArchetype } from '../data/enemies.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { addPopup, addRing, createFxState, logBattle, tickFx } from './fx.js';
import { ARENA, PHYSICS, clamp, getBarrelSpec, stepKineticPhysics } from './physics.js';
import { PHYSICS_HOOKS, applyBattleOutcomeToRun } from './resolver.js';

export { applyBattleOutcomeToRun };

export const BATTLE_PHASES = Object.freeze({
  PLAYER_TURN: 'PLAYER_TURN',
  ANIMATING: 'ANIMATING',
  ENEMY_TURN: 'ENEMY_TURN',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT',
});

function collectHookSources(run) {
  const out = [];
  for (const id of run.pilot.quirks || []) {
    const q = getQuirkById(id);
    if (q) out.push(q);
  }
  if (run.pilot.flaw) {
    const f = getFlawById(run.pilot.flaw);
    if (f) out.push(f);
  }
  return out;
}

export function planEnemyIntents(state) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const arch = getEnemyArchetype(e.archetype);
    const kind = arch.intentCycle[(state.turn - 1 + e.cycleOffset) % arch.intentCycle.length];
    const ang = Math.atan2(p.y - e.y, p.x - e.x);

    if (kind === 'guard') {
      e.intent = { kind: 'guard', value: arch.guardGain, label: `방어 +${arch.guardGain}`, angle: ang };
    } else if (kind === 'reposition') {
      const dmg = Math.max(4, arch.attackDamage - 2);
      e.intent = { kind: 'reposition', value: dmg, label: `기동 ${dmg}`, angle: ang };
    } else {
      const name = kind === 'snipe' ? '저격' : kind === 'slam' ? '강타' : '돌격';
      e.intent = { kind, value: arch.attackDamage, label: `${name} ${arch.attackDamage}`, angle: ang };
    }
  }
}

export function createBattleState(run, options = {}) {
  const encounterIndex = Number.isInteger(options.encounterIndex)
    ? options.encounterIndex % SECTOR1_ENCOUNTERS.length
    : run.floor % SECTOR1_ENCOUNTERS.length;
  const encounter = SECTOR1_ENCOUNTERS[encounterIndex];
  const rng = createRng(run.seed, `battle:s${run.sector}:f${run.floor}:${encounter.id}`);
  const chassis = getChassisById(run.pilot.chassisId) || getChassisById('ronin');

  const enemies = encounter.enemies.map((spec, idx) => {
    const arch = getEnemyArchetype(spec.archetype);
    return {
      id: `e-${idx + 1}`,
      archetype: arch.id,
      name: arch.name,
      shape: arch.shape,
      x: spec.x,
      y: spec.y,
      vx: 0,
      vy: 0,
      radius: arch.radius,
      mass: arch.mass,
      color: arch.color,
      hp: arch.maxHp,
      maxHp: arch.maxHp,
      shield: 0,
      hitFlash: 0,
      cycleOffset: idx,
      intent: null,
    };
  });

  const hazards = encounter.hazards.map((spec, idx) => {
    const barrel = getBarrelSpec();
    return {
      id: `h-${idx + 1}`,
      type: barrel.type,
      x: spec.x,
      y: spec.y,
      radius: barrel.radius,
      blastRadius: barrel.blastRadius,
      blastDamage: barrel.blastDamage,
      blastKnockback: barrel.blastKnockback,
      color: barrel.color,
      alive: true,
    };
  });

  const state = {
    encounterId: encounter.id,
    encounterName: encounter.name,
    creditsReward: encounter.creditsReward,
    phase: BATTLE_PHASES.PLAYER_TURN,
    turn: 1,
    rng,
    chassisId: chassis.id,
    hookSources: collectHookSources(run),
    player: {
      x: ARENA.width * 0.5,
      y: ARENA.height - 74,
      vx: 0,
      vy: 0,
      angle: -Math.PI * 0.5,
      radius: 14,
      hp: run.pilot.hp,
      maxHp: run.pilot.maxHp,
      shield: 0,
      energy: run.pilot.energyMax,
      energyMax: run.pilot.energyMax,
      baseDashDamage: run.pilot.baseDashDamage || 10,
      maxBounces: run.pilot.maxBounces || 1,
      dashTimer: 0,
      bouncesLeft: 0,
      bounceCount: 0,
      dashHitIds: new Set(),
      trail: [],
      hitFlash: 0,
    },
    enemies,
    hazards,
    pairCooldowns: new Map(),
    fx: createFxState(),
    metrics: {
      bankShots: 0,
      wallSlams: 0,
      chainHits: 0,
      barrelsDetonated: 0,
      totalDamageDealt: 0,
    },
    logs: [`[${encounter.name}] 교전 개시! 적 의도를 확인하고 슬링샷으로 돌진하세요.`],
  };

  planEnemyIntents(state);
  return state;
}

export function launchSlingshotDash(state, dirX, dirY, power) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN) return false;
  if (state.player.energy < 1 || power < PHYSICS.minPower) return false;

  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const speed = PHYSICS.dashSpeedBase + clamp(power, 0, 1) * PHYSICS.dashSpeedScale;

  const p = state.player;
  p.energy -= 1;
  p.vx = nx * speed;
  p.vy = ny * speed;
  p.angle = Math.atan2(ny, nx);
  p.dashTimer = PHYSICS.dashDurationBase + clamp(power, 0, 1) * PHYSICS.dashDurationScale;
  p.bouncesLeft = p.maxBounces;
  p.bounceCount = 0;
  p.dashHitIds.clear();
  p.trail = [{ x: p.x, y: p.y }];
  state.phase = BATTLE_PHASES.ANIMATING;
  addRing(state, p.x, p.y, 32, '#22d3ee', 2);
  return true;
}

export function performGuardAction(state) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN || state.player.energy < 1) return false;
  const gain = state.chassisId === 'aegis' ? 10 : 8;
  state.player.energy -= 1;
  state.player.shield += gain;
  addRing(state, state.player.x, state.player.y, 44, '#34d399', 3);
  addPopup(state, state.player.x, state.player.y - 20, `방어 +${gain}`, '#34d399', 14);
  logBattle(state, `전술 방어 전개 (+${gain} 방어막)`);
  return true;
}

export function stepBattle(state, rawDt) {
  tickFx(state, rawDt);
  if (state.fx.hitstop > 0) {
    state.fx.hitstop = Math.max(0, state.fx.hitstop - rawDt);
    return;
  }
  if (state.phase !== BATTLE_PHASES.ANIMATING) return;

  const moving = stepKineticPhysics(state, rawDt, PHYSICS_HOOKS);
  state.player.trail.push({ x: state.player.x, y: state.player.y });
  if (state.player.trail.length > 16) state.player.trail.shift();

  const aliveCount = state.enemies.filter((e) => e.hp > 0).length;
  if (aliveCount === 0) {
    state.phase = BATTLE_PHASES.VICTORY;
    logBattle(state, `전투 승리! +${state.creditsReward} 크레딧 획득`);
    return;
  }

  if (!moving) {
    state.phase = BATTLE_PHASES.PLAYER_TURN;
    planEnemyIntents(state);
  }
}

export function resolveEnemyTurn(state) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN) return false;
  state.phase = BATTLE_PHASES.ENEMY_TURN;
  const p = state.player;

  for (const e of state.enemies) {
    if (e.hp <= 0 || !e.intent) continue;
    const arch = getEnemyArchetype(e.archetype);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;

    if (e.intent.kind === 'guard') {
      e.shield += e.intent.value;
      addRing(state, e.x, e.y, 34, '#a78bfa', 2.5);
      addPopup(state, e.x, e.y - 18, `방어 +${e.intent.value}`, '#c4b5fd', 12);
    } else {
      const step = Math.min(arch.moveRange, Math.max(0, dist - (e.radius + p.radius + 18)));
      if (e.intent.kind !== 'snipe') {
        e.x = clamp(e.x + (dx / dist) * step, ARENA.pad + e.radius, ARENA.width - ARENA.pad - e.radius);
        e.y = clamp(e.y + (dy / dist) * step, ARENA.pad + e.radius, ARENA.height - ARENA.pad - e.radius);
      }
      let dmg = e.intent.value;
      if (p.shield > 0) {
        const block = Math.min(p.shield, dmg);
        p.shield -= block;
        dmg -= block;
      }
      if (dmg > 0) {
        p.hp = Math.max(0, p.hp - dmg);
        p.hitFlash = 0.25;
        state.fx.shake = Math.max(state.fx.shake, 10);
        addPopup(state, p.x, p.y - 18, `-${dmg}`, '#fb7185', 14);
        logBattle(state, `${e.name}의 ${e.intent.label} 적중 (-${dmg} HP)`);
      } else {
        addPopup(state, p.x, p.y - 18, 'BLOCKED', '#34d399', 13);
        logBattle(state, `${e.name}의 공격을 방어막으로 완전 차단!`);
      }
    }
  }

  if (p.hp <= 0) {
    state.phase = BATTLE_PHASES.DEFEAT;
    logBattle(state, '기체 대파. 신호 두절.');
    return true;
  }

  state.turn += 1;
  p.energy = p.energyMax;
  p.shield = 0;
  state.phase = BATTLE_PHASES.PLAYER_TURN;
  planEnemyIntents(state);
  return true;
}

export function simulateFullDash(state, dirX, dirY, power, maxSteps = 240) {
  const launched = launchSlingshotDash(state, dirX, dirY, power);
  if (!launched) return false;
  for (let i = 0; i < maxSteps && state.phase === BATTLE_PHASES.ANIMATING; i += 1) {
    state.fx.hitstop = 0;
    stepBattle(state, PHYSICS.fixedDt);
  }
  return true;
}

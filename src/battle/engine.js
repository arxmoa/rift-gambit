import { HOOK_EVENTS, runHook } from '../core/hooks.js';
import { createRng } from '../core/rng.js';
import { PHASES, addChronicleEntry, transitionPhase } from '../core/run-state.js';
import { getChassisById } from '../data/chassis.js';
import {
  SECTOR1_ENCOUNTERS,
  getEnemyArchetype,
} from '../data/enemies.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { ARENA, PHYSICS, clamp, getBarrelSpec, stepKineticPhysics } from './physics.js';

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

function addPopup(state, x, y, text, color = '#f8fafc', size = 13) {
  state.fx.popups.push({ x, y, vy: -36, text, color, size, life: 0.85, maxLife: 0.85 });
}

function addRing(state, x, y, maxR, color, width = 3) {
  state.fx.rings.push({ x, y, r: 6, maxR, color, width, life: 0.34, maxLife: 0.34 });
}

function addParticles(state, x, y, color, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + state.rng.next() * 0.4;
    const sp = 70 + state.rng.next() * 190;
    state.fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 2 + state.rng.next() * 2.2,
      color,
      life: 0.35 + state.rng.next() * 0.3,
      maxLife: 0.65,
    });
  }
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
      e.intent = { kind: 'reposition', value: arch.attackDamage - 2, label: `기동 ${arch.attackDamage - 2}`, angle: ang };
    } else {
      e.intent = {
        kind,
        value: arch.attackDamage,
        label: `${kind === 'snipe' ? '저격' : kind === 'slam' ? '강타' : '돌격'} ${arch.attackDamage}`,
        angle: ang,
      };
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
    fx: {
      hitstop: 0,
      shake: 0,
      particles: [],
      rings: [],
      popups: [],
      slashes: [],
    },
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

function logBattle(state, text) {
  state.logs.push(text);
  if (state.logs.length > 12) state.logs.shift();
}

function dealDamageToEnemy(state, enemy, rawAmount, tag = '') {
  if (enemy.hp <= 0) return 0;
  let dmg = Math.max(1, Math.round(rawAmount));
  if (enemy.shield > 0) {
    const absorbed = Math.min(enemy.shield, dmg);
    enemy.shield -= absorbed;
    dmg -= absorbed;
  }
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.hitFlash = 0.16;
  state.metrics.totalDamageDealt += dmg;

  addPopup(state, enemy.x, enemy.y - enemy.radius - 6, tag ? `${tag} -${dmg}` : `-${dmg}`, enemy.color, tag ? 13 : 12);
  addParticles(state, enemy.x, enemy.y, enemy.color, enemy.hp <= 0 ? 16 : 8);

  if (enemy.hp <= 0) {
    addRing(state, enemy.x, enemy.y, 52, enemy.color, 3);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.065);
    state.fx.shake = Math.max(state.fx.shake, 9);
    logBattle(state, `${enemy.name} 격파!`);
  }
  return dmg;
}

const PHYSICS_HOOKS = {
  onPlayerBounce(state, x, y) {
    addRing(state, x, y, 36, '#fbbf24', 2.5);
    addParticles(state, x, y, '#fbbf24', 8);
    state.fx.shake = Math.max(state.fx.shake, 4.5);
  },

  onDashHitEnemy(state, enemy, dashAng) {
    const p = state.player;
    const baseBounceBonus = state.chassisId === 'ronin' ? 0.25 : 0.15;
    const hookRes = runHook(
      HOOK_EVENTS.ON_DASH_COMPUTE,
      { damage: p.baseDashDamage, bounceBonus: baseBounceBonus, bounces: p.bounceCount },
      state.hookSources
    );
    const mult = 1 + p.bounceCount * hookRes.payload.bounceBonus;
    const dmg = Math.round(hookRes.payload.damage * mult);

    if (p.bounceCount > 0) state.metrics.bankShots += 1;
    const tag = p.bounceCount > 0 ? 'BANK!' : '';
    dealDamageToEnemy(state, enemy, dmg, tag);

    const kb = PHYSICS.playerKnockback / enemy.mass;
    enemy.vx += Math.cos(dashAng) * kb;
    enemy.vy += Math.sin(dashAng) * kb;

    state.fx.slashes.push({ x: enemy.x, y: enemy.y, angle: dashAng, color: '#22d3ee', life: 0.2, maxLife: 0.2 });
    state.fx.hitstop = Math.max(state.fx.hitstop, p.bounceCount > 0 ? 0.06 : 0.04);
    state.fx.shake = Math.max(state.fx.shake, p.bounceCount > 0 ? 8 : 5);
  },

  onEnemyWallSlam(state, enemy) {
    state.metrics.wallSlams += 1;
    const hookRes = runHook(HOOK_EVENTS.ON_COLLISION, { impactDamage: PHYSICS.wallSlamDamage }, state.hookSources);
    dealDamageToEnemy(state, enemy, hookRes.payload.impactDamage, 'WALL SLAM');
    addRing(state, enemy.x, enemy.y, 40, '#f472b6', 2.5);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.04);
    state.fx.shake = Math.max(state.fx.shake, 6);

    if (state.chassisId === 'aegis') {
      state.player.shield += 3;
      addPopup(state, state.player.x, state.player.y - 22, '방어 +3', '#34d399', 12);
    }
  },

  onEnemyChainCollision(state, a, b) {
    state.metrics.chainHits += 1;
    const hookRes = runHook(HOOK_EVENTS.ON_COLLISION, { impactDamage: PHYSICS.chainHitDamage }, state.hookSources);
    const dmg = hookRes.payload.impactDamage;
    dealDamageToEnemy(state, a, dmg, 'CHAIN');
    dealDamageToEnemy(state, b, dmg, 'CHAIN');
    addRing(state, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 48, '#fbbf24', 3);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.055);
    state.fx.shake = Math.max(state.fx.shake, 8);
    logBattle(state, `연쇄 충돌! ${a.name} ↔ ${b.name} (${dmg} 피해)`);

    if (state.chassisId === 'aegis') {
      state.player.shield += 3;
      addPopup(state, state.player.x, state.player.y - 22, '방어 +3', '#34d399', 12);
    }
  },

  onHazardTrigger(state, hazard) {
    if (!hazard.alive) return;
    hazard.alive = false;
    state.metrics.barrelsDetonated += 1;
    addRing(state, hazard.x, hazard.y, hazard.blastRadius, '#fb923c', 4.5);
    addParticles(state, hazard.x, hazard.y, '#fb923c', 22);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.075);
    state.fx.shake = Math.max(state.fx.shake, 12);
    logBattle(state, `플라즈마 배럴 기폭! 범위 ${hazard.blastDamage} 피해`);

    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - hazard.x;
      const dy = e.y - hazard.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= hazard.blastRadius + e.radius) {
        dealDamageToEnemy(state, e, hazard.blastDamage, 'BLAST');
        e.vx += (dx / dist) * (hazard.blastKnockback / e.mass);
        e.vy += (dy / dist) * (hazard.blastKnockback / e.mass);
      }
    }
  },
};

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
  const fx = state.fx;
  if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - rawDt * 30);
  if (state.player.hitFlash > 0) state.player.hitFlash = Math.max(0, state.player.hitFlash - rawDt);
  for (const e of state.enemies) {
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - rawDt);
  }

  for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
    const pt = fx.particles[i];
    pt.x += pt.vx * rawDt;
    pt.y += pt.vy * rawDt;
    pt.vx *= Math.pow(0.08, rawDt);
    pt.vy *= Math.pow(0.08, rawDt);
    pt.life -= rawDt;
    if (pt.life <= 0) fx.particles.splice(i, 1);
  }
  for (let i = fx.rings.length - 1; i >= 0; i -= 1) {
    const rg = fx.rings[i];
    rg.life -= rawDt;
    rg.r = rg.maxR * (1 - Math.pow(Math.max(0, rg.life / rg.maxLife), 2));
    if (rg.life <= 0) fx.rings.splice(i, 1);
  }
  for (let i = fx.popups.length - 1; i >= 0; i -= 1) {
    const pop = fx.popups[i];
    pop.y += pop.vy * rawDt;
    pop.life -= rawDt;
    if (pop.life <= 0) fx.popups.splice(i, 1);
  }
  for (let i = fx.slashes.length - 1; i >= 0; i -= 1) {
    fx.slashes[i].life -= rawDt;
    if (fx.slashes[i].life <= 0) fx.slashes.splice(i, 1);
  }

  if (fx.hitstop > 0) {
    fx.hitstop = Math.max(0, fx.hitstop - rawDt);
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
      if (e.intent.kind === 'lunge' || e.intent.kind === 'slam' || e.intent.kind === 'reposition') {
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

export function applyBattleOutcomeToRun(run, battle, now = new Date().toISOString()) {
  const isVictory = battle.phase === BATTLE_PHASES.VICTORY;
  let next = {
    ...run,
    floor: isVictory ? run.floor + 1 : run.floor,
    pilot: {
      ...run.pilot,
      hp: Math.max(0, battle.player.hp),
      shield: 0,
    },
    economy: {
      ...run.economy,
      credits: run.economy.credits + (isVictory ? battle.creditsReward : 0),
    },
    stats: {
      ...run.stats,
      turns: run.stats.turns + battle.turn,
      battlesWon: run.stats.battlesWon + (isVictory ? 1 : 0),
      bankShots: run.stats.bankShots + battle.metrics.bankShots,
    },
    updatedAt: now,
  };

  if (isVictory) {
    next = addChronicleEntry(
      next,
      `[${battle.encounterName}] 격파 (${battle.turn}턴 · 도탄 ${battle.metrics.bankShots} · 연쇄 ${battle.metrics.chainHits}) +${battle.creditsReward} CR`,
      'BATTLE',
      now
    );
    next = transitionPhase(next, PHASES.REWARD, '전투 보상 정산 완료.', now);
    next = transitionPhase(next, PHASES.MAP, `섹터 ${next.sector}-${next.floor} 분기 맵으로 이동했습니다.`, now);
  } else {
    next = transitionPhase(next, PHASES.DEFEAT, `[${battle.encounterName}] 교전에서 기체가 파괴되었습니다.`, now);
  }

  return next;
}

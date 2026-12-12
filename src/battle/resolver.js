import { HOOK_EVENTS, runHook } from '../core/hooks.js';
import { PHASES, addChronicleEntry, transitionPhase } from '../core/run-state.js';
import { addParticles, addPopup, addRing, addSlash, logBattle } from './fx.js';
import { PHYSICS } from './physics.js';

export function dealDamageToEnemy(state, enemy, rawAmount, tag = '') {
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

  const label = tag ? `${tag} -${dmg}` : `-${dmg}`;
  addPopup(state, enemy.x, enemy.y - enemy.radius - 6, label, enemy.color, tag ? 13 : 12);
  addParticles(state, enemy.x, enemy.y, enemy.color, enemy.hp <= 0 ? 16 : 8);

  if (enemy.hp <= 0) {
    addRing(state, enemy.x, enemy.y, 52, enemy.color, 3);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.065);
    state.fx.shake = Math.max(state.fx.shake, 9);
    logBattle(state, `${enemy.name} 격파!`);
  }
  return dmg;
}

export const PHYSICS_HOOKS = Object.freeze({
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
    dealDamageToEnemy(state, enemy, dmg, p.bounceCount > 0 ? 'BANK!' : '');

    const kb = PHYSICS.playerKnockback / enemy.mass;
    enemy.vx += Math.cos(dashAng) * kb;
    enemy.vy += Math.sin(dashAng) * kb;

    addSlash(state, enemy.x, enemy.y, dashAng, '#22d3ee');
    state.fx.hitstop = Math.max(state.fx.hitstop, p.bounceCount > 0 ? 0.06 : 0.04);
    state.fx.shake = Math.max(state.fx.shake, p.bounceCount > 0 ? 8 : 5);
  },

  onEnemyWallSlam(state, enemy) {
    state.metrics.wallSlams += 1;
    const hookRes = runHook(
      HOOK_EVENTS.ON_COLLISION,
      { impactDamage: PHYSICS.wallSlamDamage },
      state.hookSources
    );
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
    const hookRes = runHook(
      HOOK_EVENTS.ON_COLLISION,
      { impactDamage: PHYSICS.chainHitDamage },
      state.hookSources
    );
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
});

export function applyBattleOutcomeToRun(run, battle, now = new Date().toISOString()) {
  const isVictory = battle.phase === 'VICTORY';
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

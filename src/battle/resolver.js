import { HOOK_EVENTS, runHook } from '../core/hooks.js';
import { PHASES, addChronicleEntry, transitionPhase } from '../core/run-state.js';
import { getCardById } from '../data/cards.js';
import { drawCards } from './deck.js';
import { addDebris, addParticles, addPopup, addRing, addSlash, logBattle, queueSound } from './fx.js';
import { ARENA, PHYSICS, clamp } from './physics.js';
import { createTimingPrompt } from './timing.js';

export function dealDamageToEnemy(state, enemy, rawAmount, tag = '', opts = {}) {
  if (enemy.hp <= 0) return 0;
  let dmg = Math.max(1, Math.round(rawAmount));
  if (enemy.mark > 0) { dmg += enemy.mark; enemy.mark = 0; }
  if (enemy.vulnerable > 0) dmg += enemy.vulnerable;

  if (!opts.ignoreShield && enemy.shield > 0) {
    const absorbed = Math.min(enemy.shield, dmg);
    enemy.shield -= absorbed;
    dmg -= absorbed;
  }
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.hitFlash = 0.16;
  state.metrics.totalDamageDealt += dmg;

  const label = tag ? `${tag} -${dmg}` : `-${dmg}`;
  const popSize = opts.popupSize || (tag ? 13 : 12);
  const popColor = opts.popupColor || enemy.color;
  addPopup(state, enemy.x, enemy.y - enemy.radius - 6, label, popColor, popSize);
  addParticles(state, enemy.x, enemy.y, enemy.color, enemy.hp <= 0 ? 16 : 8);

  if (enemy.hp <= 0) {
    const isBoss = enemy.tier === 'boss';
    addDebris(state, enemy.x, enemy.y, enemy.color, isBoss ? 16 : 9, isBoss ? 1.35 : 1);
    addRing(state, enemy.x, enemy.y, isBoss ? 86 : 52, enemy.color, isBoss ? 4.2 : 3);
    addRing(state, enemy.x, enemy.y, isBoss ? 54 : 32, '#f8fafc', 2.2);
    state.fx.hitstop = Math.max(state.fx.hitstop, isBoss ? 0.095 : 0.065);
    state.fx.shake = Math.max(state.fx.shake, isBoss ? 14 : 9);
    logBattle(state, `${enemy.name} 격파!`);
  }
  return dmg;
}

function applyCollisionPlayerShield(state, hookShield) {
  const aegisGain =
    state.chassisId === 'aegis'
      ? 3 + (state.turnFlags ? state.turnFlags.collisionShieldBonus : 0)
      : 0;
  const total = aegisGain + (hookShield || 0);
  if (total > 0) {
    state.player.shield += total;
    addPopup(state, state.player.x, state.player.y - 22, `방어 +${total}`, '#34d399', 12);
  }
}

function nextImpactComboStep(state) {
  if (!state.activeAction) return 0;
  const step = state.activeAction.impactCombo || 0;
  state.activeAction.impactCombo = step + 1;
  return step;
}

export const PHYSICS_HOOKS = Object.freeze({
  onPlayerBounce(state, x, y) {
    addRing(state, x, y, 36, '#fbbf24', 2.5);
    addParticles(state, x, y, '#fbbf24', 8);
    state.fx.shake = Math.max(state.fx.shake, 4.5);
    queueSound(state, 'bounce', Math.max(0, (state.player.bounceCount || 1) - 1));

    const act = state.activeAction;
    if (act) {
      act.lastBouncePos = { x, y };
      if (act.bounceAoeDamage > 0) {
        addRing(state, x, y, 160, '#22d3ee', 2.5);
        for (const e of state.enemies) {
          if (e.hp > 0) dealDamageToEnemy(state, e, act.bounceAoeDamage, '반향');
        }
      }
    }
  },

  onDashHitEnemy(state, enemy, dashAng) {
    const p = state.player;
    const act = state.activeAction || {};
    const baseBounceBonus = (state.chassisId === 'ronin' ? 0.25 : 0.15) + (act.bounceBonusAdd || 0);
    const rawBase =
      (p.baseDashDamage + (act.damageFlat || 0) + (act.nextDashBonus || 0)) * (act.damageMult || 1) +
      (act.shieldDamageBonus || 0);

    const hookRes = runHook(
      HOOK_EVENTS.ON_DASH_COMPUTE,
      { damage: rawBase, bounceBonus: baseBounceBonus, bounces: p.bounceCount },
      state.hookSources
    );
    const mult = 1 + p.bounceCount * hookRes.payload.bounceBonus;
    let dmg = Math.round(hookRes.payload.damage * mult);
    if (p.bounceCount > 0 && act.bankedDamageBonus) dmg += act.bankedDamageBonus;

    if (p.bounceCount > 0) state.metrics.bankShots += 1;
    const tag = p.bounceCount >= 2 ? `${p.bounceCount}도탄!` : p.bounceCount > 0 ? '도탄!' : '';
    dealDamageToEnemy(state, enemy, dmg, tag, {
      ignoreShield: Boolean(act.ignoreShield),
      popupSize: p.bounceCount >= 2 ? 15 : undefined,
      popupColor: p.bounceCount >= 2 ? '#fde047' : undefined,
    });
    queueSound(state, 'hit', p.bounceCount || 0);

    if (act.markOnHit && enemy.hp > 0) {
      enemy.mark = Math.max(enemy.mark || 0, act.markOnHit);
      addPopup(state, enemy.x, enemy.y - enemy.radius - 18, `표식+${act.markOnHit}`, '#fde047', 11);
    }
    if (act.vulnerableOnHit && enemy.hp > 0) {
      enemy.vulnerable = (enemy.vulnerable || 0) + act.vulnerableOnHit;
      addPopup(state, enemy.x, enemy.y - enemy.radius - 28, `취약+${act.vulnerableOnHit}`, '#f472b6', 11);
    }

    const kb = (PHYSICS.playerKnockback * (act.knockbackMult || 1)) / enemy.mass;
    enemy.vx += Math.cos(dashAng) * kb;
    enemy.vy += Math.sin(dashAng) * kb;

    addSlash(state, enemy.x, enemy.y, dashAng, '#22d3ee');
    state.fx.hitstop = Math.max(state.fx.hitstop, p.bounceCount > 0 ? 0.06 : 0.04);
    state.fx.shake = Math.max(state.fx.shake, p.bounceCount > 0 ? 8 : 5);

    if (state.timingAssist && act.cardId && !act.timingPrompted) {
      const card = getCardById(act.cardId);
      if (card && card.perfect) {
        act.timingPrompted = true;
        state.timing = createTimingPrompt({
          kind: 'STRIKE',
          x: enemy.x,
          y: enemy.y,
          windowMs: state.perfectWindowMs,
          payload: { cardId: card.id, targetId: enemy.id, dashAngle: dashAng },
        });
      }
    }
  },

  onEnemyWallSlam(state, enemy) {
    state.metrics.wallSlams += 1;
    const bonus = state.turnFlags ? state.turnFlags.collisionDamageBonus : 0;
    const hookRes = runHook(
      HOOK_EVENTS.ON_COLLISION,
      { impactDamage: PHYSICS.wallSlamDamage + bonus, shieldPlayer: 0 },
      state.hookSources
    );
    dealDamageToEnemy(state, enemy, hookRes.payload.impactDamage, '벽충돌');
    addRing(state, enemy.x, enemy.y, 40, '#f472b6', 2.5);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.04);
    state.fx.shake = Math.max(state.fx.shake, 6);
    queueSound(state, 'collision', nextImpactComboStep(state));
    applyCollisionPlayerShield(state, hookRes.payload.shieldPlayer);
  },

  onEnemyChainCollision(state, a, b) {
    state.metrics.chainHits += 1;
    if (state.activeAction) {
      state.activeAction.chainCount = (state.activeAction.chainCount || 0) + 1;
    }
    const chainN = state.activeAction?.chainCount || 1;
    const tag = chainN >= 2 ? `${chainN}연쇄!` : '연쇄충돌';
    const bonus = state.turnFlags ? state.turnFlags.collisionDamageBonus : 0;
    const hookRes = runHook(
      HOOK_EVENTS.ON_COLLISION,
      { impactDamage: PHYSICS.chainHitDamage + bonus, shieldPlayer: 0 },
      state.hookSources
    );
    const dmg = hookRes.payload.impactDamage;
    const opts = chainN >= 2 ? { popupSize: 15, popupColor: '#fde047' } : {};
    dealDamageToEnemy(state, a, dmg, tag, opts);
    dealDamageToEnemy(state, b, dmg, tag, opts);
    addRing(state, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 48, '#fbbf24', 3);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.055);
    state.fx.shake = Math.max(state.fx.shake, 8);
    queueSound(state, 'collision', nextImpactComboStep(state));
    logBattle(state, `${tag} ${a.name} ↔ ${b.name} (${dmg} 피해)`);
    applyCollisionPlayerShield(state, hookRes.payload.shieldPlayer);
  },

  onBumperBounce(state, hazard, actor, enemy) {
    state.metrics.bumperHits = (state.metrics.bumperHits || 0) + 1;
    addRing(state, hazard.x, hazard.y, 46, '#22d3ee', 3.5);
    addParticles(state, hazard.x, hazard.y, '#22d3ee', 12);
    state.fx.shake = Math.max(state.fx.shake, 6);

    if (actor === 'player') {
      queueSound(state, 'bounce', Math.max(0, (state.player.bounceCount || 1) - 1));
      addPopup(state, hazard.x, hazard.y - 20, '범퍼 가속!', '#67e8f9', 13);
      logBattle(state, '프리즘 범퍼 반사! 도탄 보너스 +1 & 가속');
      return;
    }
    queueSound(state, 'collision', nextImpactComboStep(state));
    if (enemy && enemy.hp > 0) {
      const bonus = state.turnFlags ? state.turnFlags.collisionDamageBonus : 0;
      const hookRes = runHook(
        HOOK_EVENTS.ON_COLLISION,
        { impactDamage: (hazard.shockDamage || 6) + bonus, shieldPlayer: 0 },
        state.hookSources
      );
      dealDamageToEnemy(state, enemy, hookRes.payload.impactDamage, '범퍼충격');
      applyCollisionPlayerShield(state, hookRes.payload.shieldPlayer);
    }
  },

  onGravityPulse(state, hazard) {
    state.metrics.gravityPulses = (state.metrics.gravityPulses || 0) + 1;
    const pullR = hazard.pullRadius || 118;
    const dmg = hazard.pulseDamage || 5;
    addRing(state, hazard.x, hazard.y, pullR, '#a78bfa', 4);
    addParticles(state, hazard.x, hazard.y, '#c084fc', 16);
    state.fx.shake = Math.max(state.fx.shake, 8);
    queueSound(state, 'collision', nextImpactComboStep(state));
    logBattle(state, `중력 코어 펄스! 반경 내 적 수렴 + ${dmg} 압궤 피해`);

    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = hazard.x - e.x;
      const dy = hazard.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= pullR + e.radius) {
        const step = Math.min(hazard.pullStep || 42, Math.max(0, dist - (hazard.radius + e.radius + 4)));
        e.x = clamp(e.x + (dx / dist) * step, ARENA.pad + e.radius, ARENA.width - ARENA.pad - e.radius);
        e.y = clamp(e.y + (dy / dist) * step, ARENA.pad + e.radius, ARENA.height - ARENA.pad - e.radius);
        e.vx += (dx / dist) * (170 / e.mass);
        e.vy += (dy / dist) * (170 / e.mass);
        dealDamageToEnemy(state, e, dmg, '중력압궤');
      }
    }
  },

  onHazardTrigger(state, hazard) {
    if (!hazard.alive) return;
    if (hazard.type === 'gravity-core') {
      PHYSICS_HOOKS.onGravityPulse(state, hazard);
      return;
    }
    if (hazard.type !== 'barrel') return;
    hazard.alive = false;
    state.metrics.barrelsDetonated += 1;
    addDebris(state, hazard.x, hazard.y, '#fb923c', 10, 1.05);
    addRing(state, hazard.x, hazard.y, hazard.blastRadius, '#fb923c', 4.5);
    addRing(state, hazard.x, hazard.y, hazard.blastRadius * 0.6, '#fef08a', 2.4);
    addParticles(state, hazard.x, hazard.y, '#fb923c', 22);
    state.fx.hitstop = Math.max(state.fx.hitstop, 0.075);
    state.fx.shake = Math.max(state.fx.shake, 12);
    queueSound(state, 'explosion');
    logBattle(state, `플라즈마 배럴 폭발! 주변 적 ${hazard.blastDamage} 피해`);

    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = e.x - hazard.x;
      const dy = e.y - hazard.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist <= hazard.blastRadius + e.radius) {
        dealDamageToEnemy(state, e, hazard.blastDamage, '폭발');
        e.vx += (dx / dist) * (hazard.blastKnockback / e.mass);
        e.vy += (dy / dist) * (hazard.blastKnockback / e.mass);
      }
    }
  },
});

export function finalizeActiveAction(state) {
  const act = state.activeAction;
  if (!act) return;

  if (act.drawPerBounce && state.player.bounceCount > 0) {
    drawCards(state.deck, act.drawPerBounce * state.player.bounceCount, state.rng);
    logBattle(state, `도탄 보너스로 카드 ${act.drawPerBounce * state.player.bounceCount}장 뽑기`);
  }
  if (act.echoBlastDamage && act.lastBouncePos) {
    const { x, y } = act.lastBouncePos;
    addRing(state, x, y, 115, '#22d3ee', 4);
    for (const e of state.enemies) {
      if (e.hp > 0 && Math.hypot(e.x - x, e.y - y) <= 115 + e.radius) {
        dealDamageToEnemy(state, e, act.echoBlastDamage, '잔상폭발');
      }
    }
  }
  state.activeAction = null;
}

export function applyBattleOutcomeToRun(run, battle, now = new Date().toISOString()) {
  const isVictory = battle.phase === 'VICTORY';
  let next = {
    ...run,
    floor: isVictory ? run.floor + 1 : run.floor,
    pilot: { ...run.pilot, hp: Math.max(0, battle.player.hp), shield: 0 },
    economy: { ...run.economy, credits: run.economy.credits + (isVictory ? battle.creditsReward : 0) },
    stats: {
      ...run.stats,
      turns: run.stats.turns + battle.turn,
      battlesWon: run.stats.battlesWon + (isVictory ? 1 : 0),
      bankShots: run.stats.bankShots + battle.metrics.bankShots,
      perfectTimings: run.stats.perfectTimings + battle.metrics.perfectTimings,
    },
    updatedAt: now,
  };

  if (isVictory) {
    next = addChronicleEntry(
      next,
      `[${battle.encounterName}] 격파 (${battle.turn}턴 · 타이밍 ${battle.metrics.perfectTimings} · 도탄 ${battle.metrics.bankShots}) +${battle.creditsReward} CR`,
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

import { HOOK_EVENTS, runHook } from '../core/hooks.js';
import { computeGambitChance } from '../core/origin.js';
import { getCardById } from '../data/cards.js';
import { drawCards, findCardInHand, pickFirstActionCardUid, removeCardFromHand } from './deck.js';
import { addBeam, addParticles, addPopup, addRing, addSlash, logBattle, queueSound } from './fx.js';
import { ARENA, PHYSICS, clamp, distToSegmentSq } from './physics.js';
import { dealDamageToEnemy } from './resolver.js';
import { createTimingPrompt } from './timing.js';

export function grantVoltPerfectEnergy(state) {
  if (state.chassisId !== 'volt' || state.turnFlags.voltPassiveUsed) return;
  state.turnFlags.voltPassiveUsed = true;
  state.player.energy += 1;
  addPopup(state, state.player.x, state.player.y - 34, '과전류 +1 AP!', '#fbbf24', 13);
  logBattle(state, '볼트 패시브 [과전류 증폭] 발동! 에너지 +1 AP');
}

export function computeAimShotPreview(state, dirX, dirY, cardDef) {
  const p = state.player;
  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const endX = clamp(p.x + nx * 460, ARENA.pad, ARENA.width - ARENA.pad);
  const endY = clamp(p.y + ny * 460, ARENA.pad, ARENA.height - ARENA.pad);
  const pierce = cardDef?.params?.pierce || 1;

  const hits = [];
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const hitR = e.radius + 10;
    if (distToSegmentSq(e.x, e.y, p.x, p.y, endX, endY) <= hitR * hitR) {
      hits.push({ id: e.id, dist: Math.hypot(e.x - p.x, e.y - p.y) });
    }
  }
  hits.sort((a, b) => a.dist - b.dist);

  const lockedHazardIds = [];
  for (const h of state.hazards) {
    if (!h.alive) continue;
    const hitR = h.radius + 10;
    if (distToSegmentSq(h.x, h.y, p.x, p.y, endX, endY) <= hitR * hitR) {
      lockedHazardIds.push(h.id);
    }
  }

  return {
    points: [{ x: p.x, y: p.y }, { x: endX, y: endY }],
    bounceMarkers: [],
    lockedEnemyIds: hits.slice(0, pierce).map((h) => h.id),
    lockedHazardIds,
  };
}

function dealAoeDamage(state, amount, tag = '광역') {
  if (!amount || amount <= 0) return;
  for (const e of state.enemies) {
    if (e.hp > 0) dealDamageToEnemy(state, e, amount, tag);
  }
}

export function playInstantCard(state, cardUid) {
  if (state.phase !== 'PLAYER_TURN') return false;
  const inst = findCardInHand(state.deck, cardUid);
  if (!inst) return false;
  const card = getCardById(inst.cardId);
  if (!card || card.exec !== 'instant' || state.player.energy < card.cost) return false;

  const p = state.player;
  const pm = card.params || {};
  p.energy -= card.cost;
  removeCardFromHand(state.deck, cardUid, Boolean(card.exhaust));

  if (pm.loseHp) {
    p.hp = Math.max(1, p.hp - pm.loseHp);
    addPopup(state, p.x, p.y - 16, `체력 -${pm.loseHp}`, '#fb7185', 13);
  }
  if (pm.heal) {
    const nextHp = Math.min(p.maxHp, p.hp + pm.heal);
    const actual = nextHp - p.hp;
    p.hp = nextHp;
    if (actual > 0) addPopup(state, p.x, p.y - 32, `회복 +${actual}`, '#4ade80', 13);
  }
  if (pm.shield) {
    p.shield += pm.shield;
    addRing(state, p.x, p.y, 44, '#34d399', 2.8);
    addPopup(state, p.x, p.y - 20, `방어 +${pm.shield}`, '#34d399', 13);
    queueSound(state, 'guard');
  }
  if (pm.energyGain) {
    p.energy += pm.energyGain;
    addPopup(state, p.x, p.y - 34, `+${pm.energyGain} AP`, '#fbbf24', 13);
  }
  if (pm.luckGain) {
    state.luck += pm.luckGain;
    addPopup(state, p.x, p.y - 30, `행운 +${pm.luckGain}`, '#a78bfa', 13);
  }
  if (pm.nextDashBonus) state.turnFlags.nextDashBonus += pm.nextDashBonus;
  if (pm.collisionShieldBonus) state.turnFlags.collisionShieldBonus += pm.collisionShieldBonus;
  if (pm.collisionDamageBonus) state.turnFlags.collisionDamageBonus += pm.collisionDamageBonus;
  if (pm.draw) drawCards(state.deck, pm.draw, state.rng);

  if (pm.markAll) {
    for (const e of state.enemies) {
      if (e.hp > 0) e.mark = Math.max(e.mark || 0, pm.markAll);
    }
  }
  if (pm.shieldRatioDamage && p.shield > 0) {
    const dmg = Math.max(2, Math.round(p.shield * pm.shieldRatioDamage));
    addRing(state, p.x, p.y, 170, '#34d399', 4);
    dealAoeDamage(state, dmg, '방패충격');
    queueSound(state, 'collision');
  }

  if (pm.pullCenter) {
    const cx = ARENA.width * 0.5;
    const cy = ARENA.height * 0.44;
    addRing(state, cx, cy, pm.vulnerableCenterRadius || 115, '#a78bfa', 3.5);
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const dx = cx - e.x;
      const dy = cy - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const pull = Math.min(pm.pullCenter, dist * 0.75);
      e.x = clamp(e.x + (dx / dist) * pull, ARENA.pad + e.radius, ARENA.width - ARENA.pad - e.radius);
      e.y = clamp(e.y + (dy / dist) * pull, ARENA.pad + e.radius, ARENA.height - ARENA.pad - e.radius);
      if (pm.aoeDamage) dealDamageToEnemy(state, e, pm.aoeDamage, '수렴');
      if (Math.hypot(e.x - cx, e.y - cy) <= (pm.vulnerableCenterRadius || 115)) {
        e.vulnerable = (e.vulnerable || 0) + 3;
      }
    }
    queueSound(state, 'collision');
  } else if (pm.aoeDamage) {
    addRing(state, p.x, p.y, 150, '#fbbf24', 3);
    dealAoeDamage(state, pm.aoeDamage, '방전');
    queueSound(state, 'hit');
  }

  if (pm.gambitChance) {
    const base = computeGambitChance(pm.gambitChance, state.luck);
    const hookRes = runHook(HOOK_EVENTS.ON_GAMBIT_ROLL, { successChance: base }, state.hookSources);
    const ok = state.rng.chance(hookRes.payload.successChance);
    const pct = Math.round(hookRes.payload.successChance * 100);
    if (ok) {
      if (pm.winEnergy) p.energy += pm.winEnergy;
      if (pm.winDraw) drawCards(state.deck, pm.winDraw, state.rng);
      if (pm.winAoeDamage) dealAoeDamage(state, pm.winAoeDamage, '대박!');
      addPopup(state, p.x, p.y - 26, `확률 성공(${pct}%)!`, '#fbbf24', 14);
      queueSound(state, 'perfect');
      logBattle(state, `[${card.name}] 확률 성공(${pct}%)!`);
    } else {
      if (pm.loseAoeDamage) dealAoeDamage(state, pm.loseAoeDamage, '빗맞음');
      if (pm.loseShield) p.shield += pm.loseShield;
      if (pm.loseLuck) state.luck += pm.loseLuck;
      addPopup(state, p.x, p.y - 26, `안전 보정(${pct}%)`, '#94a3b8', 13);
      queueSound(state, 'guard');
      logBattle(state, `[${card.name}] 빗나감(${pct}%) → 안전 효과 발동`);
    }
  } else {
    logBattle(state, `[${card.name}] 사용`);
  }

  if (state.enemies.every((e) => e.hp <= 0)) {
    state.phase = 'VICTORY';
    queueSound(state, 'victory');
    logBattle(state, `전투 승리! +${state.creditsReward} 크레딧 획득`);
    return true;
  }

  if (!findCardInHand(state.deck, state.selectedCardUid)) {
    state.selectedCardUid = pickFirstActionCardUid(state.deck, state.player.energy);
  }
  return true;
}

export function fireAimShotCard(state, cardUid, dirX, dirY, hazardHook) {
  if (state.phase !== 'PLAYER_TURN') return false;
  const inst = findCardInHand(state.deck, cardUid);
  if (!inst) return false;
  const card = getCardById(inst.cardId);
  if (!card || card.exec !== 'aim-shot' || state.player.energy < card.cost) return false;

  const p = state.player;
  const pm = card.params || {};
  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const ang = Math.atan2(ny, nx);

  p.energy -= card.cost;
  p.angle = ang;
  removeCardFromHand(state.deck, cardUid, Boolean(card.exhaust));

  if (pm.shieldGain) {
    p.shield += pm.shieldGain;
    addPopup(state, p.x, p.y - 22, `방어 +${pm.shieldGain}`, '#34d399', 13);
  }

  const endX = clamp(p.x + nx * 460, ARENA.pad, ARENA.width - ARENA.pad);
  const endY = clamp(p.y + ny * 460, ARENA.pad, ARENA.height - ARENA.pad);
  addBeam(state, p.x, p.y, endX, endY, pm.ignoreShield ? '#38bdf8' : '#fbbf24', (pm.pierce || 1) > 1 ? 7 : 5.5, 0.26);
  addSlash(state, (p.x + endX) * 0.5, (p.y + endY) * 0.5, ang, '#fbbf24');
  queueSound(state, 'hit');

  const candidates = state.enemies
    .filter((e) => e.hp > 0 && distToSegmentSq(e.x, e.y, p.x, p.y, endX, endY) <= Math.pow(e.radius + 10, 2))
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));

  const primaryTargets = candidates.slice(0, pm.pierce || 1);
  const overflowTarget = candidates[pm.pierce || 1] || null;

  for (const target of primaryTargets) {
    dealDamageToEnemy(state, target, pm.damage || 8, '사격', { ignoreShield: Boolean(pm.ignoreShield) });
    if (pm.markOnHit && target.hp > 0) target.mark = Math.max(target.mark || 0, pm.markOnHit);
    if (pm.vulnerableOnHit && target.hp > 0) target.vulnerable = (target.vulnerable || 0) + pm.vulnerableOnHit;
    const kb = (pm.knockback || 180) / target.mass;
    target.vx += nx * kb;
    target.vy += ny * kb;
    if (pm.splashRadius && pm.splashDamage) {
      addRing(state, target.x, target.y, pm.splashRadius, '#fbbf24', 3);
      for (const other of state.enemies) {
        if (other.hp <= 0 || other.id === target.id) continue;
        if (Math.hypot(other.x - target.x, other.y - target.y) <= pm.splashRadius + other.radius) {
          addBeam(state, target.x, target.y, other.x, other.y, '#fde047', 4, 0.22);
          dealDamageToEnemy(state, other, pm.splashDamage, '연쇄');
          if (pm.vulnerableOnHit && other.hp > 0) other.vulnerable = (other.vulnerable || 0) + pm.vulnerableOnHit;
        }
      }
    }
  }

  for (const h of state.hazards) {
    if (!h.alive) continue;
    if (distToSegmentSq(h.x, h.y, p.x, p.y, endX, endY) <= Math.pow(h.radius + 10, 2)) {
      hazardHook(state, h);
    }
  }

  state.phase = 'ANIMATING';
  state.activeAction = { cardId: card.id, exec: 'aim-shot', perfectTriggered: false };

  const firstHit = primaryTargets[0];
  if (state.timingAssist && firstHit && card.perfect) {
    state.timing = createTimingPrompt({
      kind: 'STRIKE',
      x: firstHit.x,
      y: firstHit.y,
      windowMs: state.perfectWindowMs,
      payload: {
        cardId: card.id,
        targetId: firstHit.id,
        overflowTargetId: overflowTarget ? overflowTarget.id : null,
        dirX: nx,
        dirY: ny,
      },
    });
  }

  if (!findCardInHand(state.deck, state.selectedCardUid)) {
    state.selectedCardUid = pickFirstActionCardUid(state.deck, state.player.energy);
  }
  logBattle(state, `[${card.name}] 발사!`);
  return true;
}

export function applyStrikePerfectBonus(state, timing) {
  const payload = timing.payload || {};
  const card = getCardById(payload.cardId);
  if (!card || !card.perfect) return;

  const hookRes = runHook(HOOK_EVENTS.ON_PERFECT_TIMING, { bonusMult: 1 }, state.hookSources);
  const mult = hookRes.payload.bonusMult || 1;
  const pf = card.perfect;
  const target = state.enemies.find((e) => e.id === payload.targetId);

  state.metrics.perfectTimings += 1;
  grantVoltPerfectEnergy(state);
  addRing(state, timing.x, timing.y, 64, '#fde047', 4);
  addParticles(state, timing.x, timing.y, '#fde047', 16);
  addPopup(state, timing.x, timing.y - 24, '타이밍 성공!', '#fde047', 15);
  queueSound(state, 'perfect');

  if (pf.damageMultBonus && target && target.hp > 0) {
    const extra = Math.max(2, Math.round(state.player.baseDashDamage * pf.damageMultBonus * mult));
    dealDamageToEnemy(state, target, extra, '치명');
  }
  if (pf.knockbackBonus && target && target.hp > 0) {
    const ang = payload.dashAngle ?? state.player.angle;
    target.vx += Math.cos(ang) * (PHYSICS.playerKnockback * pf.knockbackBonus / target.mass);
    target.vy += Math.sin(ang) * (PHYSICS.playerKnockback * pf.knockbackBonus / target.mass);
  }
  if (pf.shieldOnHit) {
    const gain = Math.round(pf.shieldOnHit * mult);
    state.player.shield += gain;
    addPopup(state, state.player.x, state.player.y - 24, `방어 +${gain}`, '#34d399', 13);
  }
  if (pf.energyGain) {
    state.player.energy += pf.energyGain;
    addPopup(state, state.player.x, state.player.y - 36, `+${pf.energyGain} AP`, '#fbbf24', 13);
  }
  if (pf.draw) drawCards(state.deck, pf.draw, state.rng);
  if (pf.bounceBonusAdd && state.activeAction) {
    state.activeAction.bounceBonusAdd = (state.activeAction.bounceBonusAdd || 0) + pf.bounceBonusAdd * mult;
  }
  if (pf.collisionDamageBonus) state.turnFlags.collisionDamageBonus += Math.round(pf.collisionDamageBonus * mult);
  if (pf.drawPerBounce && state.activeAction) state.activeAction.drawPerBounce = pf.drawPerBounce;
  if (pf.echoBlastDamage && state.activeAction) {
    state.activeAction.echoBlastDamage = Math.round(pf.echoBlastDamage * mult);
  }
  if (pf.chainDamage && target) {
    const next = state.enemies
      .filter((e) => e.hp > 0 && e.id !== target.id)
      .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y))[0];
    if (next && Math.hypot(next.x - target.x, next.y - target.y) <= (pf.chainRange || 140)) {
      addBeam(state, target.x, target.y, next.x, next.y, '#fde047', 4.5, 0.24);
      dealDamageToEnemy(state, next, Math.round(pf.chainDamage * mult), '감전');
    }
  }
  if (pf.extraPierceDamage && payload.overflowTargetId) {
    const second = state.enemies.find((e) => e.id === payload.overflowTargetId && e.hp > 0);
    if (second) {
      if (target) addBeam(state, target.x, target.y, second.x, second.y, '#38bdf8', 4.5, 0.22);
      dealDamageToEnemy(state, second, Math.round(pf.extraPierceDamage * mult), '관통');
    }
  }
  if (pf.extraSplashDamage && target) {
    const rad = card.params?.splashRadius || 130;
    for (const other of state.enemies) {
      if (other.hp <= 0 || other.id === target.id) continue;
      if (Math.hypot(other.x - target.x, other.y - target.y) <= rad + other.radius) {
        addBeam(state, target.x, target.y, other.x, other.y, '#fbbf24', 3.5, 0.2);
        dealDamageToEnemy(state, other, Math.round(pf.extraSplashDamage * mult), '과충전');
      }
    }
  }
  if (pf.luckGain) state.luck += pf.luckGain;
}

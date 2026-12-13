import { HOOK_EVENTS, runHook } from '../core/hooks.js';
import { getEnemyArchetype } from '../data/enemies.js';
import { grantVoltPerfectEnergy } from './card-actions.js';
import { TURN_DRAW_COUNT, discardHand, drawCards, pickFirstActionCardUid } from './deck.js';
import { addBeam, addPopup, addRing, logBattle, queueSound, triggerDamageVignette } from './fx.js';
import { ARENA, clamp } from './physics.js';
import { formatIntentLabel } from './tooltips.js';

const NON_ATTACK_INTENTS = new Set(['guard', 'shield-all']);
const ENEMY_STEP_WINDUP = 0.11;
const ENEMY_STEP_TOTAL = 0.25;

export function createTurnFlags() {
  return {
    voltPassiveUsed: false,
    nextDashBonus: 0,
    collisionShieldBonus: 0,
    collisionDamageBonus: 0,
  };
}

export function applyTurnStartHooks(state) {
  const res = runHook(
    HOOK_EVENTS.ON_TURN_START,
    { turn: state.turn, shieldGain: 0, energyGain: 0, extraDraw: 0 },
    state.hookSources
  );
  const p = state.player;
  const totalShield = (res.payload.shieldGain || 0) + (state.storyTurnShield || 0);
  if (totalShield > 0) {
    p.shield += totalShield;
    addPopup(state, p.x, p.y - 26, `방어 +${totalShield}`, '#34d399', 12);
  }
  if (res.payload.energyGain > 0) {
    p.energy += res.payload.energyGain;
    addPopup(state, p.x, p.y - 38, `+${res.payload.energyGain} AP`, '#fbbf24', 13);
  }
  if (res.triggered.length > 0) {
    logBattle(state, `턴 개시 효과: ${res.triggered.map((t) => t.log).join(', ')}`);
  }
  return res.payload.extraDraw || 0;
}

export function planEnemyIntents(state) {
  const p = state.player;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const arch = getEnemyArchetype(e.archetype);
    const cycle = e.intentCycle || arch.intentCycle;
    let kind = cycle[(state.turn - 1 + e.cycleOffset) % cycle.length];
    if (state.turn === 1 && e.openingGuard) kind = 'guard';

    const ang = Math.atan2(p.y - e.y, p.x - e.x);
    const atk = Math.max(4, arch.attackDamage + (e.attackBonus || 0));

    if (kind === 'guard') {
      const value = arch.guardGain;
      e.intent = { kind: 'guard', value, label: formatIntentLabel('guard', value), angle: ang };
    } else if (kind === 'shield-all') {
      const value = Math.max(4, Math.round(arch.guardGain * 0.85));
      e.intent = { kind: 'shield-all', value, label: formatIntentLabel('shield-all', value), angle: ang };
    } else if (kind === 'reposition') {
      const value = Math.max(4, atk - 2);
      e.intent = { kind: 'reposition', value, label: formatIntentLabel('reposition', value), angle: ang };
    } else {
      e.intent = { kind, value: atk, label: formatIntentLabel(kind, atk), angle: ang };
    }
  }
}

export function getIncomingAttackTotal(state) {
  return state.enemies.reduce(
    (sum, e) => (e.hp > 0 && e.intent && !NON_ATTACK_INTENTS.has(e.intent.kind) ? sum + e.intent.value : sum),
    0
  );
}

function executeSingleEnemyIntent(state, e, ctx) {
  if (!e || e.hp <= 0 || !e.intent) return;
  const p = state.player;
  const arch = getEnemyArchetype(e.archetype);
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const k = e.intent.kind;

  if (k === 'guard') {
    e.shield += e.intent.value;
    addRing(state, e.x, e.y, 34, '#a78bfa', 2.5);
    queueSound(state, 'guard');
    return;
  }
  if (k === 'shield-all') {
    addRing(state, e.x, e.y, 88, '#38bdf8', 3);
    for (const ally of state.enemies) {
      if (ally.hp > 0) ally.shield += e.intent.value;
    }
    addPopup(state, e.x, e.y - 20, `전원방어 +${e.intent.value}`, '#38bdf8', 12);
    queueSound(state, 'guard');
    return;
  }

  const step = Math.min(arch.moveRange, Math.max(0, dist - (e.radius + p.radius + 18)));
  if (k !== 'snipe' && k !== 'drain' && k !== 'rift-pulse') {
    e.x = clamp(e.x + (dx / dist) * step, ARENA.pad + e.radius, ARENA.width - ARENA.pad - e.radius);
    e.y = clamp(e.y + (dy / dist) * step, ARENA.pad + e.radius, ARENA.height - ARENA.pad - e.radius);
  } else {
    const beamCol = k === 'snipe' ? '#fbbf24' : k === 'drain' ? '#e879f9' : '#c084fc';
    addBeam(state, e.x, e.y, p.x, p.y, beamCol, k === 'snipe' ? 5 : 6.5, 0.24);
  }

  let dmg = e.intent.value;
  if (ctx.reductionPool > 0) {
    const cut = Math.min(ctx.reductionPool, dmg);
    dmg -= cut;
    ctx.reductionPool -= cut;
  }
  if (p.shield > 0) {
    const block = Math.min(p.shield, dmg);
    p.shield -= block;
    dmg -= block;
  }
  if (dmg > 0) {
    const dmgHook = runHook(HOOK_EVENTS.ON_DAMAGE_TAKEN, { damage: dmg }, state.hookSources);
    dmg = Math.max(0, Math.round(dmgHook.payload.damage));
  }
  if (dmg > 0) {
    ctx.tookDamage = true;
    p.hp = Math.max(0, p.hp - dmg);
    p.hitFlash = 0.25;
    state.fx.shake = Math.max(state.fx.shake, 10);
    triggerDamageVignette(state, dmg >= 10 ? 0.95 : 0.7);
    addPopup(state, p.x, p.y - 18, `-${dmg}`, '#fb7185', 14);
    if (ctx.playPerStepSfx) queueSound(state, 'player-hit');
    if (k === 'drain') {
      const heal = Math.max(3, Math.ceil(dmg * 0.5));
      e.hp = Math.min(e.maxHp, e.hp + heal);
      addPopup(state, e.x, e.y - 20, `흡혈 +${heal}`, '#e879f9', 12);
    }
  } else {
    ctx.blockedHit = true;
    addPopup(state, p.x, p.y - 18, '완전방어!', '#34d399', 13);
    if (ctx.playPerStepSfx) queueSound(state, 'guard');
  }

  if (k === 'rift-pulse') {
    const cx = ARENA.width * 0.5;
    const cy = ARENA.height * 0.5;
    const pdx = cx - p.x;
    const pdy = cy - p.y;
    const pdist = Math.hypot(pdx, pdy) || 1;
    const pull = Math.min(28, pdist * 0.4);
    p.x = clamp(p.x + (pdx / pdist) * pull, ARENA.pad + p.radius, ARENA.width - ARENA.pad - p.radius);
    p.y = clamp(p.y + (pdy / pdist) * pull, ARENA.pad + p.radius, ARENA.height - ARENA.pad - p.radius);
    addRing(state, e.x, e.y, 120, '#c084fc', 3.5);
  }
}

function concludeEnemyTurn(state) {
  for (const e of state.enemies) {
    e.animOffsetX = 0;
    e.animOffsetY = 0;
  }
  state.enemyTurnQueue = null;

  const p = state.player;
  if (p.hp <= 0) {
    state.phase = 'DEFEAT';
    queueSound(state, 'defeat');
    logBattle(state, '기체 대파. 신호 두절.');
    return true;
  }

  state.turn += 1;
  p.energy = p.energyMax;
  p.shield = 0;
  state.turnFlags = createTurnFlags();
  const extraDraw = applyTurnStartHooks(state);
  discardHand(state.deck);
  drawCards(state.deck, Math.max(1, TURN_DRAW_COUNT + extraDraw), state.rng);
  state.selectedCardUid = pickFirstActionCardUid(state.deck, p.energy);
  state.phase = 'PLAYER_TURN';
  planEnemyIntents(state);
  return true;
}

export function stepEnemyTurnSequence(state, rawDt) {
  const q = state.enemyTurnQueue;
  if (!q) return concludeEnemyTurn(state);

  while (q.index < q.ids.length) {
    const e = state.enemies.find((item) => item.id === q.ids[q.index]);
    if (!e || e.hp <= 0 || !e.intent) {
      q.index += 1;
      q.timer = 0;
      q.acted = false;
      continue;
    }

    q.timer += rawDt;
    const dx = state.player.x - e.x;
    const dy = state.player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    const isMelee = !NON_ATTACK_INTENTS.has(e.intent.kind) && e.intent.kind !== 'snipe' && e.intent.kind !== 'drain' && e.intent.kind !== 'rift-pulse';

    if (!q.acted) {
      const ratio = Math.min(1, q.timer / ENEMY_STEP_WINDUP);
      const lungeDist = isMelee ? 16 * ratio : -5 * ratio;
      e.animOffsetX = (dx / dist) * lungeDist;
      e.animOffsetY = (dy / dist) * lungeDist;

      if (q.timer >= ENEMY_STEP_WINDUP) {
        q.acted = true;
        executeSingleEnemyIntent(state, e, q);
        if (state.player.hp <= 0) return concludeEnemyTurn(state);
      }
      return false;
    }

    const recoilRatio = 1 - Math.min(1, (q.timer - ENEMY_STEP_WINDUP) / (ENEMY_STEP_TOTAL - ENEMY_STEP_WINDUP));
    e.animOffsetX *= recoilRatio;
    e.animOffsetY *= recoilRatio;

    if (q.timer >= ENEMY_STEP_TOTAL) {
      e.animOffsetX = 0;
      e.animOffsetY = 0;
      q.index += 1;
      q.timer = 0;
      q.acted = false;
    }
    return false;
  }

  return concludeEnemyTurn(state);
}

export function finishEnemyTurn(state, justGuard = false) {
  state.timing = null;
  state.phase = 'ENEMY_TURN';
  const p = state.player;
  const totalAttack = getIncomingAttackTotal(state);
  const reductionPool = justGuard && totalAttack > 0 ? Math.max(2, Math.round(totalAttack * 0.25)) : 0;

  if (justGuard && totalAttack > 0) {
    state.metrics.perfectTimings += 1;
    grantVoltPerfectEnergy(state);
    addRing(state, p.x, p.y, 58, '#fde047', 4);
    addPopup(state, p.x, p.y - 28, `완벽방어 -${reductionPool}`, '#fde047', 14);
    queueSound(state, 'perfect');
    logBattle(state, `완벽 방어 성공! 받는 피해 ${reductionPool} 경감`);
  }

  const actingIds = state.enemies.filter((e) => e.hp > 0 && e.intent).map((e) => e.id);
  if (state.animateEnemyTurn && actingIds.length > 0) {
    state.enemyTurnQueue = {
      ids: actingIds,
      index: 0,
      timer: 0,
      acted: false,
      reductionPool,
      tookDamage: false,
      blockedHit: false,
      playPerStepSfx: true,
    };
    return true;
  }

  const ctx = { reductionPool, tookDamage: false, blockedHit: false, playPerStepSfx: false };
  for (const e of state.enemies) {
    executeSingleEnemyIntent(state, e, ctx);
  }
  if (ctx.tookDamage) queueSound(state, 'player-hit');
  else if (ctx.blockedHit) queueSound(state, 'guard');

  return concludeEnemyTurn(state);
}

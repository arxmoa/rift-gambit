import { HOOK_EVENTS, runHook } from '../core/hooks.js';
import { getEnemyArchetype } from '../data/enemies.js';
import { grantVoltPerfectEnergy } from './card-actions.js';
import { TURN_DRAW_COUNT, discardHand, drawCards, pickFirstActionCardUid } from './deck.js';
import { addPopup, addRing, logBattle } from './fx.js';
import { ARENA, clamp } from './physics.js';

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
  if (res.payload.shieldGain > 0) {
    p.shield += res.payload.shieldGain;
    addPopup(state, p.x, p.y - 26, `방어 +${res.payload.shieldGain}`, '#34d399', 12);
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

export function getIncomingAttackTotal(state) {
  return state.enemies.reduce(
    (sum, e) => (e.hp > 0 && e.intent && e.intent.kind !== 'guard' ? sum + e.intent.value : sum),
    0
  );
}

export function finishEnemyTurn(state, justGuard = false) {
  state.timing = null;
  state.phase = 'ENEMY_TURN';
  const p = state.player;
  const totalAttack = getIncomingAttackTotal(state);
  let reductionPool = justGuard && totalAttack > 0 ? Math.max(2, Math.round(totalAttack * 0.25)) : 0;

  if (justGuard && totalAttack > 0) {
    state.metrics.perfectTimings += 1;
    grantVoltPerfectEnergy(state);
    addRing(state, p.x, p.y, 58, '#fde047', 4);
    addPopup(state, p.x, p.y - 28, `JUST GUARD -${reductionPool}`, '#fde047', 14);
    logBattle(state, `저스트 가드 성공! 받는 피해 ${reductionPool} 경감`);
  }

  for (const e of state.enemies) {
    if (e.hp <= 0 || !e.intent) continue;
    const arch = getEnemyArchetype(e.archetype);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (e.intent.kind === 'guard') {
      e.shield += e.intent.value;
      addRing(state, e.x, e.y, 34, '#a78bfa', 2.5);
      continue;
    }
    const step = Math.min(arch.moveRange, Math.max(0, dist - (e.radius + p.radius + 18)));
    if (e.intent.kind !== 'snipe') {
      e.x = clamp(e.x + (dx / dist) * step, ARENA.pad + e.radius, ARENA.width - ARENA.pad - e.radius);
      e.y = clamp(e.y + (dy / dist) * step, ARENA.pad + e.radius, ARENA.height - ARENA.pad - e.radius);
    }
    let dmg = e.intent.value;
    if (reductionPool > 0) {
      const cut = Math.min(reductionPool, dmg);
      dmg -= cut;
      reductionPool -= cut;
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
      p.hp = Math.max(0, p.hp - dmg);
      p.hitFlash = 0.25;
      state.fx.shake = Math.max(state.fx.shake, 10);
      addPopup(state, p.x, p.y - 18, `-${dmg}`, '#fb7185', 14);
    } else {
      addPopup(state, p.x, p.y - 18, 'BLOCKED', '#34d399', 13);
    }
  }

  if (p.hp <= 0) {
    state.phase = 'DEFEAT';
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

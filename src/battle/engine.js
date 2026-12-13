import { createRng } from '../core/rng.js';
import { getCardById } from '../data/cards.js';
import { getChassisById } from '../data/chassis.js';
import { getEnemyArchetype, pickEncounterForNode } from '../data/enemies.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { applyStrikePerfectBonus, fireAimShotCard, playInstantCard } from './card-actions.js';
import {
  TURN_DRAW_COUNT,
  createDeckState,
  drawCards,
  findCardInHand,
  pickFirstActionCardUid,
  removeCardFromHand,
} from './deck.js';
import {
  createTurnFlags,
  finishEnemyTurn,
  getIncomingAttackTotal,
  planEnemyIntents,
} from './enemy-turn.js';
import { addPopup, addRing, createFxState, logBattle, tickFx } from './fx.js';
import { ARENA, PHYSICS, clamp, getBarrelSpec, stepKineticPhysics } from './physics.js';
import { PHYSICS_HOOKS, applyBattleOutcomeToRun, finalizeActiveAction } from './resolver.js';
import {
  TIMING_SLOW_SCALE,
  attemptTimingTap,
  createTimingPrompt,
  tickTimingPrompt,
} from './timing.js';

export { applyBattleOutcomeToRun, finishEnemyTurn, planEnemyIntents, playInstantCard };

export const BATTLE_PHASES = Object.freeze({
  PLAYER_TURN: 'PLAYER_TURN',
  ANIMATING: 'ANIMATING',
  GUARD_TIMING: 'GUARD_TIMING',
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

export function createBattleState(run, options = {}) {
  const nodeType = options.nodeType || run.activeNodeType || 'battle';
  const encounter = pickEncounterForNode(
    nodeType,
    run.sector || 1,
    run.floor || 0,
    Number.isInteger(options.encounterIndex) ? options.encounterIndex : null
  );
  const sectorScale = 1 + Math.max(0, (run.sector || 1) - 1) * 0.25;
  const rng = createRng(run.seed, `battle:s${run.sector}:f${run.floor}:${encounter.id}`);
  const chassis = getChassisById(run.pilot.chassisId) || getChassisById('ronin');
  const cardIds = run.deck && run.deck.length ? run.deck : chassis.starterDeck;
  const deck = createDeckState(cardIds, rng.fork('deck'));
  drawCards(deck, TURN_DRAW_COUNT, rng);

  const enemies = encounter.enemies.map((spec, i) => {
    const arch = getEnemyArchetype(spec.archetype);
    const scaledHp = Math.round(arch.maxHp * sectorScale);
    return {
      id: `e-${i + 1}`,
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
      hp: scaledHp,
      maxHp: scaledHp,
      shield: 0,
      mark: 0,
      vulnerable: 0,
      hitFlash: 0,
      cycleOffset: i,
      intent: null,
    };
  });

  const hazards = encounter.hazards.map((spec, i) => ({
    id: `h-${i + 1}`,
    ...getBarrelSpec(),
    x: spec.x,
    y: spec.y,
    alive: true,
  }));

  const state = {
    encounterId: encounter.id,
    encounterName: encounter.name,
    nodeType,
    creditsReward: Math.round(encounter.creditsReward * (1 + Math.max(0, (run.sector || 1) - 1) * 0.15)),
    phase: BATTLE_PHASES.PLAYER_TURN,
    turn: 1,
    rng,
    chassisId: chassis.id,
    hookSources: collectHookSources(run),
    timingAssist: Boolean(options.timingAssist),
    strictDeck: Boolean(options.strictDeck),
    perfectWindowMs: run.pilot.perfectWindowMs || 180,
    luck: run.pilot.luck || 0,
    deck,
    selectedCardUid: pickFirstActionCardUid(deck, run.pilot.energyMax),
    activeAction: null,
    timing: null,
    turnFlags: createTurnFlags(),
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
    metrics: { bankShots: 0, wallSlams: 0, chainHits: 0, barrelsDetonated: 0, totalDamageDealt: 0, perfectTimings: 0 },
    logs: [`[${encounter.name}] 교전 개시! 카드를 선택하고 조준하거나 즉시 사용하세요.`],
  };

  planEnemyIntents(state);
  return state;
}

export function getSelectedCardDef(state) {
  if (!state.selectedCardUid) return null;
  const inst = findCardInHand(state.deck, state.selectedCardUid);
  return inst ? getCardById(inst.cardId) : null;
}

export function selectHandCard(state, cardUid) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN) return false;
  const inst = findCardInHand(state.deck, cardUid);
  if (!inst) return false;
  const card = getCardById(inst.cardId);
  if (!card || state.player.energy < card.cost) return false;
  if (card.exec === 'instant') return playInstantCard(state, cardUid);
  state.selectedCardUid = cardUid;
  return true;
}

export function launchSlingshotDash(state, dirX, dirY, power, explicitCardUid = null) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN || power < PHYSICS.minPower) return false;
  const p = state.player;
  const targetUid = explicitCardUid || state.selectedCardUid;
  const inst = targetUid ? findCardInHand(state.deck, targetUid) : null;
  const card = inst ? getCardById(inst.cardId) : null;

  let cost = 1;
  let activeAction = { cardId: 'dash-strike', exec: 'slingshot', nextDashBonus: state.turnFlags.nextDashBonus };

  if (card && card.exec === 'slingshot') {
    if (p.energy < card.cost) return false;
    cost = card.cost;
    const pm = card.params || {};
    if (pm.shieldBeforeDash) {
      p.shield += pm.shieldBeforeDash;
      addPopup(state, p.x, p.y - 22, `방어 +${pm.shieldBeforeDash}`, '#34d399', 13);
    }
    activeAction = {
      cardId: card.id,
      exec: 'slingshot',
      damageMult: pm.damageMult || 1,
      damageFlat: pm.damageFlat || 0,
      knockbackMult: pm.knockbackMult || 1,
      ignoreShield: Boolean(pm.ignoreShield),
      markOnHit: pm.markOnHit || 0,
      bankedDamageBonus: pm.bankedDamageBonus || 0,
      bounceAoeDamage: pm.bounceAoeDamage || 0,
      shieldDamageBonus: pm.shieldDamageRatio ? Math.round(p.shield * pm.shieldDamageRatio) : 0,
      nextDashBonus: state.turnFlags.nextDashBonus,
      timingPrompted: false,
    };
    removeCardFromHand(state.deck, inst.uid, Boolean(card.exhaust));
    p.bouncesLeft = p.maxBounces + (pm.bonusBounces || 0);
  } else {
    if (state.strictDeck || p.energy < 1) return false;
    p.bouncesLeft = p.maxBounces;
  }

  const len = Math.hypot(dirX, dirY) || 1;
  const speed = PHYSICS.dashSpeedBase + clamp(power, 0, 1) * PHYSICS.dashSpeedScale;
  p.energy -= cost;
  state.turnFlags.nextDashBonus = 0;
  p.vx = (dirX / len) * speed;
  p.vy = (dirY / len) * speed;
  p.angle = Math.atan2(p.vy, p.vx);
  p.dashTimer = PHYSICS.dashDurationBase + clamp(power, 0, 1) * PHYSICS.dashDurationScale;
  p.bounceCount = 0;
  p.dashHitIds.clear();
  p.trail = [{ x: p.x, y: p.y }];
  state.activeAction = activeAction;
  state.phase = BATTLE_PHASES.ANIMATING;
  addRing(state, p.x, p.y, 32, '#22d3ee', 2);

  if (!findCardInHand(state.deck, state.selectedCardUid)) {
    state.selectedCardUid = pickFirstActionCardUid(state.deck, p.energy);
  }
  return true;
}

export function executeSelectedAimAction(state, dirX, dirY, power) {
  const card = getSelectedCardDef(state);
  if (card && card.exec === 'aim-shot') {
    if (power < PHYSICS.minPower) return false;
    return fireAimShotCard(state, state.selectedCardUid, dirX, dirY, PHYSICS_HOOKS.onHazardTrigger);
  }
  return launchSlingshotDash(state, dirX, dirY, power, state.selectedCardUid);
}

export function performGuardAction(state) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN || state.player.energy < 1) return false;
  const guardInst = state.deck.hand.find((c) => c.cardId === 'phase-guard');
  if (guardInst && state.strictDeck) return playInstantCard(state, guardInst.uid);
  const gain = state.chassisId === 'aegis' ? 10 : 8;
  state.player.energy -= 1;
  state.player.shield += gain;
  addRing(state, state.player.x, state.player.y, 44, '#34d399', 3);
  addPopup(state, state.player.x, state.player.y - 20, `방어 +${gain}`, '#34d399', 14);
  return true;
}

export function resolveEnemyTurn(state) {
  if (state.phase !== BATTLE_PHASES.PLAYER_TURN) return false;
  if (state.timingAssist && getIncomingAttackTotal(state) > 0) {
    state.phase = BATTLE_PHASES.GUARD_TIMING;
    state.timing = createTimingPrompt({
      kind: 'GUARD',
      x: state.player.x,
      y: state.player.y,
      windowMs: state.perfectWindowMs,
    });
    return true;
  }
  return finishEnemyTurn(state, false);
}

export function triggerTimingTap(state) {
  if (!state.timing || state.timing.resolved) return { resolved: false, perfect: false };
  const active = state.timing;
  const res = attemptTimingTap(active);
  state.timing = null;
  if (active.kind === 'STRIKE') {
    if (res.perfect) applyStrikePerfectBonus(state, active);
  } else if (active.kind === 'GUARD') {
    finishEnemyTurn(state, res.perfect);
  }
  return res;
}

export function stepBattle(state, rawDt) {
  tickFx(state, rawDt);
  if (state.phase === BATTLE_PHASES.GUARD_TIMING && state.timing) {
    if (tickTimingPrompt(state.timing, rawDt) === 'expired') finishEnemyTurn(state, false);
    return;
  }
  if (state.fx.hitstop > 0) {
    state.fx.hitstop = Math.max(0, state.fx.hitstop - rawDt);
    return;
  }
  if (state.phase !== BATTLE_PHASES.ANIMATING) return;

  let simDt = rawDt;
  if (state.timing && !state.timing.resolved) {
    if (tickTimingPrompt(state.timing, rawDt) === 'expired') state.timing = null;
    else simDt = rawDt * TIMING_SLOW_SCALE;
  }

  const moving = stepKineticPhysics(state, simDt, PHYSICS_HOOKS);
  state.player.trail.push({ x: state.player.x, y: state.player.y });
  if (state.player.trail.length > 16) state.player.trail.shift();

  if (state.enemies.every((e) => e.hp <= 0)) {
    state.timing = null;
    finalizeActiveAction(state);
    state.phase = BATTLE_PHASES.VICTORY;
    logBattle(state, `전투 승리! +${state.creditsReward} 크레딧 획득`);
    return;
  }

  if (!moving && !state.timing) {
    finalizeActiveAction(state);
    state.phase = BATTLE_PHASES.PLAYER_TURN;
    if (!findCardInHand(state.deck, state.selectedCardUid)) {
      state.selectedCardUid = pickFirstActionCardUid(state.deck, state.player.energy);
    }
    planEnemyIntents(state);
  }
}

export function simulateFullDash(state, dirX, dirY, power, maxSteps = 240) {
  const launched = launchSlingshotDash(state, dirX, dirY, power);
  if (!launched) return false;
  for (let i = 0; i < maxSteps && state.phase === BATTLE_PHASES.ANIMATING; i += 1) {
    state.fx.hitstop = 0;
    state.timing = null;
    stepBattle(state, PHYSICS.fixedDt);
  }
  return true;
}

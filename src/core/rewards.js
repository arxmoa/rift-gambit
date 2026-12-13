import { getCardById, getRewardCardPool } from '../data/cards.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';
import { HOOK_EVENTS, runHook } from './hooks.js';
import { generateSectorMap } from './map-gen.js';
import { computeGambitChance } from './origin.js';
import { createRng } from './rng.js';
import { PHASES, addChronicleEntry, adjustAlignment, transitionPhase } from './run-state.js';

export const SKIP_REWARD_CREDITS = 15;
export const MIN_DECK_SIZE = 4;

export function generateCardChoices(seed, streamKey, chassisId, count = 3) {
  const pool = getRewardCardPool(chassisId);
  const rng = createRng(seed, streamKey);
  return rng
    .shuffle(pool)
    .slice(0, Math.min(count, pool.length))
    .map((c) => c.id);
}

export function enterBattleReward(run, battle, now = new Date().toISOString()) {
  const isVictory = battle.phase === 'VICTORY';
  let next = {
    ...run,
    pilot: { ...run.pilot, hp: Math.max(0, battle.player.hp), shield: 0 },
    economy: {
      ...run.economy,
      credits: run.economy.credits + (isVictory ? battle.creditsReward : 0),
    },
    stats: {
      ...run.stats,
      turns: run.stats.turns + battle.turn,
      battlesWon: run.stats.battlesWon + (isVictory ? 1 : 0),
      bankShots: run.stats.bankShots + battle.metrics.bankShots,
      perfectTimings: run.stats.perfectTimings + battle.metrics.perfectTimings,
    },
    updatedAt: now,
  };

  if (!isVictory) {
    return transitionPhase(
      next,
      PHASES.DEFEAT,
      `[${battle.encounterName}] 교전에서 기체가 파괴되었습니다.`,
      now
    );
  }

  const isBossVictory = battle.nodeType === 'boss' || run.activeNodeType === 'boss';
  const cardChoices = generateCardChoices(
    run.seed,
    `reward:s${run.sector}:f${run.floor}:${battle.encounterId}`,
    run.pilot.chassisId,
    3
  );

  next = {
    ...next,
    pendingReward: {
      encounterName: battle.encounterName,
      credits: battle.creditsReward,
      cardChoices,
      isBossVictory,
      turns: battle.turn,
      perfectTimings: battle.metrics.perfectTimings,
      bankShots: battle.metrics.bankShots,
    },
  };

  next = addChronicleEntry(
    next,
    `[${battle.encounterName}] 격파 (${battle.turn}턴 · Perfect ${battle.metrics.perfectTimings}) +${battle.creditsReward} CR`,
    'BATTLE',
    now
  );
  return transitionPhase(next, PHASES.REWARD, '전투 보상을 선택하세요.', now);
}

function finishRewardTransition(run, now) {
  const isBoss = Boolean(run.pendingReward && run.pendingReward.isBossVictory);
  const cleared = { ...run, pendingReward: null, activeNodeType: null, updatedAt: now };

  if (!isBoss) {
    return transitionPhase(cleared, PHASES.MAP, '보상 정산을 마치고 분기 맵으로 복귀했습니다.', now);
  }

  if (cleared.sector >= cleared.maxSectors) {
    return transitionPhase(
      cleared,
      PHASES.VICTORY,
      '최종 섹터 보스 격파! 차원 균열 제압에 성공했습니다.',
      now
    );
  }

  const nextSector = cleared.sector + 1;
  const heal = Math.min(12, cleared.pilot.maxHp - cleared.pilot.hp);
  const advanced = {
    ...cleared,
    sector: nextSector,
    floor: 0,
    pilot: { ...cleared.pilot, hp: cleared.pilot.hp + heal },
    map: generateSectorMap(cleared.seed, nextSector),
  };

  return transitionPhase(
    advanced,
    PHASES.MAP,
    `섹터 ${nextSector} 돌입! 기체 긴급 수복 (+${heal} HP).`,
    now
  );
}

export function resolveBattleReward(run, cardId = null, now = new Date().toISOString()) {
  if (run.phase !== PHASES.REWARD || !run.pendingReward) {
    throw new Error('No pending battle reward to resolve');
  }

  let next = run;
  if (cardId) {
    if (!run.pendingReward.cardChoices.includes(cardId)) {
      throw new Error(`Card ${cardId} is not in pending reward choices`);
    }
    const card = getCardById(cardId);
    next = { ...run, deck: [...run.deck, cardId] };
    next = addChronicleEntry(next, `전술 카드 [${card ? card.name : cardId}] 획득.`, 'REWARD', now);
  } else {
    next = {
      ...run,
      economy: { ...run.economy, credits: run.economy.credits + SKIP_REWARD_CREDITS },
    };
    next = addChronicleEntry(next, `카드 보상 스킵 → +${SKIP_REWARD_CREDITS} CR 전환.`, 'REWARD', now);
  }

  return finishRewardTransition(next, now);
}

export function applyRestAction(run, action, payload = {}, now = new Date().toISOString()) {
  if (run.phase !== PHASES.REST) {
    throw new Error(`Cannot apply rest action in phase ${run.phase}`);
  }

  let next = { ...run, activeNodeType: null };
  if (action === 'heal') {
    const amount = Math.max(10, Math.round(run.pilot.maxHp * 0.35));
    const nextHp = Math.min(run.pilot.maxHp, run.pilot.hp + amount);
    const actual = nextHp - run.pilot.hp;
    next = { ...next, pilot: { ...run.pilot, hp: nextHp } };
    next = addChronicleEntry(next, `정비 거점 긴급 수리: HP +${actual} (${nextHp}/${run.pilot.maxHp})`, 'REST', now);
  } else if (action === 'reinforce') {
    const nextMax = run.pilot.maxHp + 6;
    const nextHp = Math.min(nextMax, run.pilot.hp + 6);
    next = { ...next, pilot: { ...run.pilot, maxHp: nextMax, hp: nextHp } };
    next = addChronicleEntry(next, `프레임 보강 완료: 최대 HP +6 (${nextHp}/${nextMax})`, 'REST', now);
  } else if (action === 'purge') {
    const idx = Number(payload.deckIndex);
    if (run.deck.length <= MIN_DECK_SIZE || !Number.isInteger(idx) || idx < 0 || idx >= run.deck.length) {
      throw new Error('Invalid deck purge selection');
    }
    const removedId = run.deck[idx];
    const card = getCardById(removedId);
    const nextDeck = run.deck.filter((_, i) => i !== idx);
    next = { ...next, deck: nextDeck };
    next = addChronicleEntry(next, `덱 정제: [${card ? card.name : removedId}] 제거 (덱 ${nextDeck.length}장)`, 'REST', now);
  } else {
    throw new Error(`Unknown rest action: ${action}`);
  }

  return transitionPhase(next, PHASES.MAP, '정비를 마치고 분기 맵으로 복귀했습니다.', now);
}

export function buildLightShopStock(run) {
  const cardIds = generateCardChoices(
    run.seed,
    `shop:s${run.sector}:f${run.floor}`,
    run.pilot.chassisId,
    3
  );
  const priceByRarity = { common: 45, uncommon: 65, rare: 90, starter: 40 };
  return cardIds.map((id) => {
    const card = getCardById(id);
    return {
      cardId: id,
      price: priceByRarity[card?.rarity] || 50,
    };
  });
}

export function buyShopItem(run, item, now = new Date().toISOString()) {
  if (run.phase !== PHASES.SHOP) throw new Error('Not in SHOP phase');
  if (item.kind === 'heal') {
    const cost = 35;
    if (run.economy.credits < cost) return { run, ok: false };
    const nextHp = Math.min(run.pilot.maxHp, run.pilot.hp + 15);
    let next = {
      ...run,
      pilot: { ...run.pilot, hp: nextHp },
      economy: { ...run.economy, credits: run.economy.credits - cost },
    };
    next = addChronicleEntry(next, `상점 긴급 수복 구매 (-${cost} CR, HP ${nextHp}/${run.pilot.maxHp})`, 'SHOP', now);
    return { run: next, ok: true };
  }
  if (item.kind === 'card') {
    if (run.economy.credits < item.price) return { run, ok: false };
    const card = getCardById(item.cardId);
    let next = {
      ...run,
      deck: [...run.deck, item.cardId],
      economy: { ...run.economy, credits: run.economy.credits - item.price },
    };
    next = addChronicleEntry(next, `상점에서 [${card ? card.name : item.cardId}] 구매 (-${item.price} CR)`, 'SHOP', now);
    return { run: next, ok: true };
  }
  return { run, ok: false };
}

export function resolveQuickEvent(run, mode, now = new Date().toISOString()) {
  if (run.phase !== PHASES.EVENT) throw new Error('Not in EVENT phase');

  if (mode === 'safe') {
    let next = {
      ...run,
      activeNodeType: null,
      economy: { ...run.economy, credits: run.economy.credits + 28 },
    };
    next = adjustAlignment(next, { order: 1 }, '안전 회수 프로토콜 실행: +28 CR, 질서 +1', now);
    return {
      run: transitionPhase(next, PHASES.MAP, '신호 탐사를 마치고 분기 맵으로 복귀했습니다.', now),
      summary: '안전 회수 완료 (+28 CR, 질서 +1)',
    };
  }

  const hookSources = [
    ...(run.pilot.quirks || []).map((id) => getQuirkById(id)).filter(Boolean),
    ...(run.pilot.flaw ? [getFlawById(run.pilot.flaw)].filter(Boolean) : []),
  ];
  const base = computeGambitChance(0.65, run.pilot.luck);
  const hooked = runHook(HOOK_EVENTS.ON_GAMBIT_ROLL, { successChance: base }, hookSources);
  const rng = createRng(run.seed, `event:s${run.sector}:f${run.floor}`);
  const ok = rng.chance(hooked.payload.successChance);
  const pct = Math.round(hooked.payload.successChance * 100);

  if (ok) {
    const bonusCard = generateCardChoices(run.seed, `event-card:s${run.sector}:f${run.floor}`, run.pilot.chassisId, 1)[0];
    const card = getCardById(bonusCard);
    let next = {
      ...run,
      activeNodeType: null,
      deck: bonusCard ? [...run.deck, bonusCard] : run.deck,
      economy: { ...run.economy, credits: run.economy.credits + 35 },
      stats: { ...run.stats, gambitsWon: run.stats.gambitsWon + 1 },
    };
    next = adjustAlignment(next, { chaos: 1 }, `확률 신호 해독(${pct}%) 대성공! [${card?.name || bonusCard}] +35 CR, 혼돈 +1`, now);
    return {
      run: transitionPhase(next, PHASES.MAP, '신호 탐사를 마치고 분기 맵으로 복귀했습니다.', now),
      summary: `대성공(${pct}%)! 카드 [${card?.name}] + 35 CR`,
    };
  }

  const dmg = 8;
  const nextHp = Math.max(1, run.pilot.hp - dmg);
  let next = {
    ...run,
    activeNodeType: null,
    pilot: { ...run.pilot, hp: nextHp },
    stats: { ...run.stats, gambitsLost: run.stats.gambitsLost + 1 },
  };
  next = adjustAlignment(next, { rift: 1 }, `확률 신호 해독(${pct}%) 역류! HP -${dmg}, 심연 +1`, now);
  return {
    run: transitionPhase(next, PHASES.MAP, '역류 피해를 수습하고 분기 맵으로 복귀했습니다.', now),
    summary: `역류 발생(${pct}%)! HP -${dmg}, 심연 +1`,
  };
}

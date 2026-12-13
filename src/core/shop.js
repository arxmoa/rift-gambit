import { getCardById } from '../data/cards.js';
import { getCurseById } from '../data/curses.js';
import { getRelicById, pickRandomRelic } from '../data/relics.js';
import { MIN_DECK_SIZE, generateCardChoices } from './rewards.js';
import { createRng } from './rng.js';
import { PHASES, addChronicleEntry } from './run-state.js';

export const SHOP_HEAL_COST = 35;
export const SHOP_HEAL_AMOUNT = 18;
export const SHOP_DECK_PURGE_COST = 60;

const FIELD_UPGRADES = Object.freeze([
  {
    id: 'upg-dash',
    name: '추진 노즐 튜닝',
    price: 65,
    desc: '기본 돌진 피해 +1 (영구)',
    apply(pilot) {
      return { ...pilot, baseDashDamage: (pilot.baseDashDamage || 10) + 1 };
    },
  },
  {
    id: 'upg-timing',
    name: '시공 예측 프로세서',
    price: 55,
    desc: '원탭 Perfect 타이밍 창 +20ms (영구)',
    apply(pilot) {
      return { ...pilot, perfectWindowMs: Math.min(320, (pilot.perfectWindowMs || 180) + 20) };
    },
  },
  {
    id: 'upg-luck',
    name: '확률 편향 디코더',
    price: 60,
    desc: '행운(Luck) +4 (영구)',
    apply(pilot) {
      return { ...pilot, luck: Math.min(30, (pilot.luck || 0) + 4) };
    },
  },
]);

export function buildShopInventory(run) {
  const rng = createRng(run.seed, `shop-inv:s${run.sector}:f${run.floor}`);
  const cardIds = generateCardChoices(
    run.seed,
    `shop:s${run.sector}:f${run.floor}`,
    run.pilot.chassisId,
    3
  );
  const priceByRarity = { common: 45, uncommon: 65, rare: 90, starter: 40 };
  const cards = cardIds.map((cardId) => {
    const card = getCardById(cardId);
    return { cardId, price: priceByRarity[card?.rarity] || 50 };
  });

  const relics = [];
  const pickedIds = [...(run.relics || [])];
  for (let i = 0; i < 2; i += 1) {
    const relic = pickRandomRelic(rng, pickedIds);
    if (!relic) break;
    pickedIds.push(relic.id);
    relics.push({ relicId: relic.id, price: relic.price });
  }

  const upgrade = rng.pick(FIELD_UPGRADES);

  return {
    cards,
    relics,
    upgrade,
    heal: { price: SHOP_HEAL_COST, amount: SHOP_HEAL_AMOUNT },
    deckPurgePrice: SHOP_DECK_PURGE_COST,
  };
}

export function purchaseShopItem(run, action, now = new Date().toISOString()) {
  if (run.phase !== PHASES.SHOP) {
    throw new Error(`Cannot purchase outside SHOP phase (current: ${run.phase})`);
  }

  if (action.kind === 'card') {
    if (run.economy.credits < action.price) return { run, ok: false };
    const card = getCardById(action.cardId);
    let next = {
      ...run,
      deck: [...run.deck, action.cardId],
      economy: { ...run.economy, credits: run.economy.credits - action.price },
    };
    next = addChronicleEntry(next, `상점 카드 [${card ? card.name : action.cardId}] 구매 (-${action.price} CR)`, 'SHOP', now);
    return { run: next, ok: true };
  }

  if (action.kind === 'relic') {
    const relic = getRelicById(action.relicId);
    if (!relic || run.relics.includes(relic.id) || run.economy.credits < action.price) {
      return { run, ok: false };
    }
    let next = {
      ...run,
      relics: [...run.relics, relic.id],
      economy: { ...run.economy, credits: run.economy.credits - action.price },
    };
    next = addChronicleEntry(next, `상점 유물 [${relic.name}] 구매 (-${action.price} CR)`, 'SHOP', now);
    return { run: next, ok: true };
  }

  if (action.kind === 'upgrade') {
    const upg = FIELD_UPGRADES.find((u) => u.id === action.upgradeId);
    if (!upg || run.economy.credits < upg.price) return { run, ok: false };
    let next = {
      ...run,
      pilot: upg.apply(run.pilot),
      economy: { ...run.economy, credits: run.economy.credits - upg.price },
    };
    next = addChronicleEntry(next, `상점 기체 강화 [${upg.name}] 적용 (-${upg.price} CR)`, 'SHOP', now);
    return { run: next, ok: true };
  }

  if (action.kind === 'heal') {
    if (run.economy.credits < SHOP_HEAL_COST || run.pilot.hp >= run.pilot.maxHp) {
      return { run, ok: false };
    }
    const nextHp = Math.min(run.pilot.maxHp, run.pilot.hp + SHOP_HEAL_AMOUNT);
    let next = {
      ...run,
      pilot: { ...run.pilot, hp: nextHp },
      economy: { ...run.economy, credits: run.economy.credits - SHOP_HEAL_COST },
    };
    next = addChronicleEntry(next, `상점 긴급 수복 (-${SHOP_HEAL_COST} CR, HP ${nextHp}/${run.pilot.maxHp})`, 'SHOP', now);
    return { run: next, ok: true };
  }

  if (action.kind === 'purge-curse') {
    const curse = getCurseById(action.curseId);
    if (!curse || !run.curses.includes(curse.id) || run.economy.credits < curse.purgeCost) {
      return { run, ok: false };
    }
    let next = {
      ...run,
      curses: run.curses.filter((id) => id !== curse.id),
      economy: { ...run.economy, credits: run.economy.credits - curse.purgeCost },
    };
    next = addChronicleEntry(next, `상점 저주 정화 [${curse.name}] 제거 (-${curse.purgeCost} CR)`, 'SHOP', now);
    return { run: next, ok: true };
  }

  if (action.kind === 'purge-card') {
    const idx = Number(action.deckIndex);
    if (
      run.economy.credits < SHOP_DECK_PURGE_COST ||
      run.deck.length <= MIN_DECK_SIZE ||
      !Number.isInteger(idx) ||
      idx < 0 ||
      idx >= run.deck.length
    ) {
      return { run, ok: false };
    }
    const removedId = run.deck[idx];
    const card = getCardById(removedId);
    let next = {
      ...run,
      deck: run.deck.filter((_, i) => i !== idx),
      economy: { ...run.economy, credits: run.economy.credits - SHOP_DECK_PURGE_COST },
    };
    next = addChronicleEntry(next, `상점 덱 정제 [${card ? card.name : removedId}] 제거 (-${SHOP_DECK_PURGE_COST} CR)`, 'SHOP', now);
    return { run: next, ok: true };
  }

  return { run, ok: false };
}

import { getCardById, getRewardCardPool } from '../data/cards.js';
import { getCurseById } from '../data/curses.js';
import { getRelicById, getRelicPool } from '../data/relics.js';
import { MIN_DECK_SIZE } from './rewards.js';
import { createRng } from './rng.js';
import { addChronicleEntry } from './run-state.js';

export const SHOP_DECK_PURGE_PRICE = 50;
export const SHOP_HEAL_PRICE = 35;
export const SHOP_HEAL_AMOUNT = 18;

export const SHOP_UPGRADES = Object.freeze([
  { id: 'upg-dash', name: '추진 코어 튜닝', price: 85, desc: '기본 돌진 피해 +2 (영구)', field: 'baseDashDamage', delta: 2 },
  { id: 'upg-bounce', name: '반발 안정기 장착', price: 95, desc: '최대 벽 도탄 +1회 (영구)', field: 'maxBounces', delta: 1 },
  { id: 'upg-luck', name: '확률 교정 모듈', price: 80, desc: '행운(Luck) +4 (영구)', field: 'luck', delta: 4 },
  { id: 'upg-timing', name: '시공 예측 프로세서', price: 75, desc: 'Perfect 타이밍 창 +20ms (영구)', field: 'perfectWindowMs', delta: 20 },
]);

export function cardPrice(card) {
  if (!card) return 60;
  if (card.rarity === 'rare') return 90;
  if (card.rarity === 'uncommon') return 68;
  return 50;
}

export function buildShopInventory(run) {
  const rng = createRng(run.seed, `shop-inv:s${run.sector}:f${run.floor}`);
  const storyMode = Boolean(run.storyMode);
  const cardPool = getRewardCardPool(run.pilot.chassisId, { storyMode });
  const cards = rng
    .shuffle(cardPool)
    .slice(0, 3)
    .map((c) => ({ cardId: c.id, price: cardPrice(c) }));

  const ownedRelics = new Set(run.relics || []);
  const relicCandidates = getRelicPool({ storyMode }).filter((r) => !ownedRelics.has(r.id));
  const relics = rng
    .shuffle(relicCandidates)
    .slice(0, 2)
    .map((r) => ({ relicId: r.id, price: r.price }));

  const upgradePool = storyMode
    ? SHOP_UPGRADES.filter((u) => u.id !== 'upg-timing')
    : SHOP_UPGRADES;
  const upgrade = rng.pick(upgradePool);

  return {
    cards,
    relics,
    upgrade,
    heal: { price: SHOP_HEAL_PRICE, amount: SHOP_HEAL_AMOUNT },
    deckPurgePrice: SHOP_DECK_PURGE_PRICE,
  };
}

export function purchaseShopItem(run, action, now = new Date().toISOString()) {
  const cr = run.economy.credits;

  if (action.kind === 'card') {
    const card = getCardById(action.cardId);
    const price = action.price || cardPrice(card);
    if (!card || cr < price) return { ok: false, run, message: '크레딧 부족' };
    let next = {
      ...run,
      economy: { ...run.economy, credits: cr - price },
      deck: [...run.deck, card.id],
    };
    next = addChronicleEntry(next, `상점 구매: 카드 [${card.name}] (-${price} CR)`, 'SHOP', now);
    return { ok: true, run: next, message: `[${card.name}] 획득` };
  }

  if (action.kind === 'relic') {
    const relic = getRelicById(action.relicId);
    const price = action.price || (relic ? relic.price : 120);
    if (!relic || cr < price || run.relics.includes(relic.id)) {
      return { ok: false, run, message: '구매 불가' };
    }
    let next = {
      ...run,
      economy: { ...run.economy, credits: cr - price },
      relics: [...run.relics, relic.id],
    };
    next = addChronicleEntry(next, `상점 구매: 유물 [${relic.name}] (-${price} CR)`, 'SHOP', now);
    return { ok: true, run: next, message: `유물 [${relic.name}] 장착` };
  }

  if (action.kind === 'upgrade') {
    const upg = SHOP_UPGRADES.find((u) => u.id === action.upgradeId);
    if (!upg || cr < upg.price) return { ok: false, run, message: '크레딧 부족' };
    const nextVal = (run.pilot[upg.field] || 0) + upg.delta;
    const clampedVal =
      upg.field === 'luck'
        ? Math.min(30, nextVal)
        : upg.field === 'perfectWindowMs'
          ? Math.min(320, nextVal)
          : nextVal;
    let next = {
      ...run,
      economy: { ...run.economy, credits: cr - upg.price },
      pilot: { ...run.pilot, [upg.field]: clampedVal },
    };
    next = addChronicleEntry(next, `상점 강화: [${upg.name}] (-${upg.price} CR)`, 'SHOP', now);
    return { ok: true, run: next, message: `[${upg.name}] 완료` };
  }

  if (action.kind === 'heal') {
    if (cr < SHOP_HEAL_PRICE || run.pilot.hp >= run.pilot.maxHp) {
      return { ok: false, run, message: '회복 불가' };
    }
    const nextHp = Math.min(run.pilot.maxHp, run.pilot.hp + SHOP_HEAL_AMOUNT);
    let next = {
      ...run,
      economy: { ...run.economy, credits: cr - SHOP_HEAL_PRICE },
      pilot: { ...run.pilot, hp: nextHp },
    };
    next = addChronicleEntry(
      next,
      `상점 긴급 수복: HP +${nextHp - run.pilot.hp} (-${SHOP_HEAL_PRICE} CR)`,
      'SHOP',
      now
    );
    return { ok: true, run: next, message: `HP +${nextHp - run.pilot.hp}` };
  }

  if (action.kind === 'purge-curse') {
    const curse = getCurseById(action.curseId);
    if (!curse || !run.curses.includes(curse.id) || cr < curse.purgeCost) {
      return { ok: false, run, message: '정화 불가' };
    }
    let next = {
      ...run,
      economy: { ...run.economy, credits: cr - curse.purgeCost },
      curses: run.curses.filter((id) => id !== curse.id),
    };
    next = addChronicleEntry(next, `저주 정화: [${curse.name}] (-${curse.purgeCost} CR)`, 'SHOP', now);
    return { ok: true, run: next, message: `[${curse.name}] 제거` };
  }

  if (action.kind === 'purge-card') {
    const idx = Number(action.deckIndex);
    if (
      cr < SHOP_DECK_PURGE_PRICE ||
      run.deck.length <= MIN_DECK_SIZE ||
      !Number.isInteger(idx) ||
      idx < 0 ||
      idx >= run.deck.length
    ) {
      return { ok: false, run, message: '제거 불가' };
    }
    const removed = getCardById(run.deck[idx]);
    let next = {
      ...run,
      economy: { ...run.economy, credits: cr - SHOP_DECK_PURGE_PRICE },
      deck: run.deck.filter((_, i) => i !== idx),
    };
    next = addChronicleEntry(
      next,
      `상점 덱 제거: [${removed ? removed.name : run.deck[idx]}] (-${SHOP_DECK_PURGE_PRICE} CR)`,
      'SHOP',
      now
    );
    return { ok: true, run: next, message: '카드 제거 완료' };
  }

  return { ok: false, run, message: '알 수 없는 항목' };
}

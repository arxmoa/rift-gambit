import { BASE_CARDS } from './cards-base.js';
import { EXTRA_CHASSIS_CARDS } from './cards-chassis.js';
import { EXTRA_COMMON_CARDS } from './cards-common.js';

export const CARD_POOL = Object.freeze([
  ...BASE_CARDS,
  ...EXTRA_COMMON_CARDS,
  ...EXTRA_CHASSIS_CARDS,
]);

const CARD_MAP = new Map(CARD_POOL.map((card) => [card.id, Object.freeze(card)]));

export function getCardById(id) {
  return CARD_MAP.get(id) || null;
}

export function getRewardCardPool(chassisId) {
  return CARD_POOL.filter(
    (c) => c.rarity !== 'starter' && (c.owner === 'common' || c.owner === chassisId)
  );
}

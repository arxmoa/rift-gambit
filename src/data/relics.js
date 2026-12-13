import { BASE_RELICS } from './relics-base.js';
import { EXTRA_RELICS } from './relics-extra.js';

export const RELIC_POOL = Object.freeze([...BASE_RELICS, ...EXTRA_RELICS]);

const RELIC_MAP = new Map(RELIC_POOL.map((r) => [r.id, Object.freeze(r)]));

export function getRelicById(id) {
  return RELIC_MAP.get(id) || null;
}

export function pickRandomRelic(rng, ownedIds = [], rarityFilter = null) {
  const owned = new Set(ownedIds);
  const candidates = RELIC_POOL.filter(
    (r) => !owned.has(r.id) && (!rarityFilter || r.rarity === rarityFilter)
  );
  if (candidates.length === 0) return null;
  return rng.pick(candidates);
}

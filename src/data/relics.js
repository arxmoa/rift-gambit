import { BASE_RELICS } from './relics-base.js';
import { EXTRA_RELICS } from './relics-extra.js';

export const RELIC_POOL = Object.freeze([...BASE_RELICS, ...EXTRA_RELICS]);

// 스토리 모드 전용 직관적 핵심 유물 20종
// (제외: 반동/페널티 3종, 타이밍 전용 2종, 턴 주기 조건 2종, 특정 노드 조건 3종)
export const STORY_CORE_RELIC_IDS = Object.freeze(
  new Set([
    // 기본 핵심 12종
    'void-compass',
    'lucky-prism',
    'momentum-coil',
    'ricochet-lens',
    'shatter-gauntlet',
    'aegis-capacitor',
    'kinetic-dynamo',
    'scrap-magnet',
    'reactive-plating',
    'gambler-monocle',
    'kinetic-siphon',
    'tactical-chip',
    // 확장 핵심 8종
    'prism-gyro',
    'titan-bumper',
    'abyssal-lens',
    'nano-mesh',
    'obsidian-hull',
    'gravity-anchor',
    'fate-thread',
    'singularity-crown',
  ])
);

const RELIC_MAP = new Map(RELIC_POOL.map((r) => [r.id, Object.freeze(r)]));

export function getRelicById(id) {
  return RELIC_MAP.get(id) || null;
}

export function isStoryCoreRelic(id) {
  return STORY_CORE_RELIC_IDS.has(id);
}

export function getRelicPool(options = {}) {
  const storyMode = Boolean(options && options.storyMode);
  if (!storyMode) return RELIC_POOL;
  return RELIC_POOL.filter((r) => STORY_CORE_RELIC_IDS.has(r.id));
}

export function pickRandomRelic(rng, ownedIds = [], rarityFilter = null, options = {}) {
  const owned = new Set(ownedIds);
  const candidates = getRelicPool(options).filter(
    (r) => !owned.has(r.id) && (!rarityFilter || r.rarity === rarityFilter)
  );
  if (candidates.length === 0) return null;
  return rng.pick(candidates);
}

import { BASE_CARDS } from './cards-base.js';
import { EXTRA_CHASSIS_CARDS } from './cards-chassis.js';
import { EXTRA_COMMON_CARDS } from './cards-common.js';

export const CARD_POOL = Object.freeze([
  ...BASE_CARDS,
  ...EXTRA_COMMON_CARDS,
  ...EXTRA_CHASSIS_CARDS,
]);

export const STORY_CORE_CARD_IDS = Object.freeze(
  new Set([
    // 공용 핵심 10종 (공격 6 · 방어/회복/유틸 4)
    'quick-jab',
    'heavy-lunge',
    'kinetic-shot',
    'vector-snipe',
    'shrapnel-cone',
    'omega-thrust',
    'tactical-scan',
    'shock-brace',
    'pulse-repair',
    'gravity-pull',
    // 로닌(카인) 전용 핵심 5종
    'blade-mirror',
    'smoke-reposition',
    'crimson-arc',
    'iaido-stance',
    'phantom-ricochet',
    // 볼트(세라) 전용 핵심 5종
    'spark-bolt',
    'static-barrier',
    'rail-overdrive',
    'chain-discharge',
    'storm-singularity',
    // 이지스(바르크) 전용 핵심 6종
    'bulwark-slam',
    'iron-bastion',
    'kinetic-bunker',
    'reactive-shell',
    'titan-charge',
    'citadel-nova',
  ])
);

const CARD_MAP = new Map(CARD_POOL.map((card) => [card.id, Object.freeze(card)]));

export function getCardById(id) {
  return CARD_MAP.get(id) || null;
}

export function isStoryCoreCard(id) {
  return STORY_CORE_CARD_IDS.has(id);
}

export function getRewardCardPool(chassisId, options = {}) {
  const storyMode = Boolean(options && options.storyMode);
  return CARD_POOL.filter(
    (c) =>
      c.rarity !== 'starter' &&
      (c.owner === 'common' || c.owner === chassisId) &&
      (!storyMode || STORY_CORE_CARD_IDS.has(c.id))
  );
}

export function pickBalancedStoryChoices(pool, rng, count = 3, chassisId = null) {
  if (!Array.isArray(pool) || pool.length === 0 || count <= 0) return [];
  const shuffled = rng.shuffle(pool);
  if (count < 3 || shuffled.length <= count) {
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }

  const picked = [];
  const usedIds = new Set();
  const takeFirst = (predicate) => {
    const found = shuffled.find((c) => !usedIds.has(c.id) && predicate(c));
    if (!found) return false;
    usedIds.add(found.id);
    picked.push(found);
    return true;
  };

  // 1) 직관적인 공격 카드 (드래그 돌진 / 드래그 사격)
  takeFirst((c) => c.exec === 'slingshot' || c.exec === 'aim-shot');
  // 2) 방어 · 회복 · 유틸 카드 (탭 즉시사용)
  takeFirst((c) => c.exec === 'instant');
  // 3) 기체 전용 핵심 카드 (없으면 와일드카드)
  if (chassisId) {
    takeFirst((c) => c.owner === chassisId);
  }
  while (picked.length < count) {
    if (!takeFirst(() => true)) break;
  }

  return picked;
}

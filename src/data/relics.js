import { HOOK_EVENTS } from '../core/hooks.js';

export const RELIC_POOL = Object.freeze([
  {
    id: 'void-compass',
    name: '공허 나침반',
    rarity: 'rare',
    price: 155,
    priority: 40,
    summary: '확률 이벤트 성공률 +10% · 노드 진입 시 +8 CR',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: { successChance: Math.min(0.95, (ctx.successChance || 0.5) + 0.1) },
          log: '공허 나침반 성공률 +10%',
        };
      },
      [HOOK_EVENTS.ON_NODE_ENTER](ctx) {
        return { patch: { creditsDelta: (ctx.creditsDelta || 0) + 8 }, log: '공허 나침반 +8 CR' };
      },
    },
  },
  {
    id: 'lucky-prism',
    name: '행운의 프리즘',
    rarity: 'common',
    price: 95,
    priority: 50,
    summary: '확률 판정 성공률 +8%',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: { successChance: Math.min(0.95, (ctx.successChance || 0.5) + 0.08) },
          log: '행운의 프리즘 +8%',
        };
      },
    },
  },
  {
    id: 'momentum-coil',
    name: '운동량 코일',
    rarity: 'common',
    price: 95,
    priority: 50,
    summary: '기본 돌진 피해 +2',
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: (ctx.damage || 0) + 2 }, log: '운동량 코일 피해 +2' };
      },
    },
  },
  {
    id: 'ricochet-lens',
    name: '굴절 렌즈',
    rarity: 'uncommon',
    price: 125,
    priority: 55,
    summary: '벽 도탄 피해 배율 +15%',
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return {
          patch: { bounceBonus: (ctx.bounceBonus || 0) + 0.15 },
          log: '굴절 렌즈 도탄 +15%',
        };
      },
    },
  },
  {
    id: 'shatter-gauntlet',
    name: '파쇄 건틀릿',
    rarity: 'common',
    price: 95,
    priority: 50,
    summary: '벽 충돌 및 적 연쇄 충돌 피해 +3',
    hooks: {
      [HOOK_EVENTS.ON_COLLISION](ctx) {
        return { patch: { impactDamage: (ctx.impactDamage || 0) + 3 }, log: '파쇄 건틀릿 +3' };
      },
    },
  },
  {
    id: 'chrono-diode',
    name: '시공 다이오드',
    rarity: 'uncommon',
    price: 120,
    priority: 50,
    summary: '원탭 Perfect Trigger 보너스 배율 +20%',
    hooks: {
      [HOOK_EVENTS.ON_PERFECT_TIMING](ctx) {
        return { patch: { bonusMult: (ctx.bonusMult || 1) + 0.2 }, log: '시공 다이오드 +20%' };
      },
    },
  },
  {
    id: 'aegis-capacitor',
    name: '이지스 축전기',
    rarity: 'common',
    price: 100,
    priority: 50,
    summary: '매 턴 시작 시 방어막 +3',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        return { patch: { shieldGain: (ctx.shieldGain || 0) + 3 }, log: '이지스 축전기 방어 +3' };
      },
    },
  },
  {
    id: 'kinetic-dynamo',
    name: '키네틱 발전기',
    rarity: 'rare',
    price: 165,
    priority: 45,
    summary: '전투 1턴 시작 시 에너지 +1 AP',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if (ctx.turn !== 1) return null;
        return { patch: { energyGain: (ctx.energyGain || 0) + 1 }, log: '키네틱 발전기 +1 AP' };
      },
    },
  },
  {
    id: 'scrap-magnet',
    name: '고철 자석',
    rarity: 'common',
    price: 90,
    priority: 50,
    summary: '맵 노드 진입마다 크레딧 +10',
    hooks: {
      [HOOK_EVENTS.ON_NODE_ENTER](ctx) {
        return { patch: { creditsDelta: (ctx.creditsDelta || 0) + 10 }, log: '고철 자석 +10 CR' };
      },
    },
  },
  {
    id: 'reactive-plating',
    name: '반응 장갑판',
    rarity: 'uncommon',
    price: 130,
    priority: 60,
    summary: '적 공격으로 받는 체력 피해 -2 (최소 1)',
    hooks: {
      [HOOK_EVENTS.ON_DAMAGE_TAKEN](ctx) {
        if ((ctx.damage || 0) <= 1) return null;
        return { patch: { damage: Math.max(1, ctx.damage - 2) }, log: '반응 장갑판 -2' };
      },
    },
  },
  {
    id: 'gambler-monocle',
    name: '승부사의 단안경',
    rarity: 'rare',
    price: 150,
    priority: 45,
    summary: '확률 대성공 확률 +12% · 성공률 +5%',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: {
            successChance: Math.min(0.95, (ctx.successChance || 0.5) + 0.05),
            critChance: (ctx.critChance || 0.12) + 0.12,
          },
          log: '단안경 대성공 +12%',
        };
      },
    },
  },
  {
    id: 'kinetic-siphon',
    name: '충격 흡수기',
    rarity: 'uncommon',
    price: 125,
    priority: 55,
    summary: '벽/연쇄 충돌 발생 시 방어막 +2 획득',
    hooks: {
      [HOOK_EVENTS.ON_COLLISION](ctx) {
        return { patch: { shieldPlayer: (ctx.shieldPlayer || 0) + 2 }, log: '충격 흡수 방어 +2' };
      },
    },
  },
  {
    id: 'tactical-chip',
    name: '전술 연산 칩',
    rarity: 'rare',
    price: 160,
    priority: 45,
    summary: '전투 1턴 시작 시 카드 1장 추가 드로우',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if (ctx.turn !== 1) return null;
        return { patch: { extraDraw: (ctx.extraDraw || 0) + 1 }, log: '전술 칩 +1 드로우' };
      },
    },
  },
  {
    id: 'loaded-die',
    name: '조작된 주사위',
    rarity: 'uncommon',
    price: 120,
    priority: 55,
    summary: '확률 성공률 +12% · 대신 대성공 확률 -4%',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: {
            successChance: Math.min(0.95, (ctx.successChance || 0.5) + 0.12),
            critChance: Math.max(0.03, (ctx.critChance || 0.12) - 0.04),
          },
          log: '조작된 주사위 +12%',
        };
      },
    },
  },
  {
    id: 'rift-heart',
    name: '균열의 심장',
    rarity: 'rare',
    price: 155,
    priority: 40,
    summary: '돌진 피해 +4 · 대신 적에게 받는 피해 +1',
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: (ctx.damage || 0) + 4 }, log: '균열의 심장 피해 +4' };
      },
      [HOOK_EVENTS.ON_DAMAGE_TAKEN](ctx) {
        if ((ctx.damage || 0) <= 0) return null;
        return { patch: { damage: ctx.damage + 1 }, log: '균열 반동 +1' };
      },
    },
  },
]);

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

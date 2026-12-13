import { HOOK_EVENTS } from '../core/hooks.js';

export const CURSE_POOL = Object.freeze([
  {
    id: 'static-echo',
    name: '정적 메아리',
    purgeCost: 55,
    priority: 120,
    summary: 'Perfect 보너스 -15% · 확률 성공률 -4%',
    hooks: {
      [HOOK_EVENTS.ON_PERFECT_TIMING](ctx) {
        return {
          patch: { bonusMult: Math.max(0.5, (ctx.bonusMult || 1) - 0.15) },
          log: '정적 메아리 -15%',
        };
      },
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: { successChance: Math.max(0.1, (ctx.successChance || 0.5) - 0.04) },
          log: '정적 메아리 -4%',
        };
      },
    },
  },
  {
    id: 'rift-strain',
    name: '균열 피로',
    purgeCost: 60,
    priority: 120,
    summary: '적 공격으로 받는 체력 피해 +2',
    hooks: {
      [HOOK_EVENTS.ON_DAMAGE_TAKEN](ctx) {
        if ((ctx.damage || 0) <= 0) return null;
        return { patch: { damage: ctx.damage + 2 }, log: '균열 피로 피해 +2' };
      },
    },
  },
  {
    id: 'overheat-loop',
    name: '과열 회로',
    purgeCost: 65,
    priority: 120,
    summary: '기본 돌진 피해 -2',
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: Math.max(3, (ctx.damage || 0) - 2) }, log: '과열 회로 피해 -2' };
      },
    },
  },
  {
    id: 'jinx-mark',
    name: '불길한 낙인',
    purgeCost: 55,
    priority: 120,
    summary: '확률 판정 성공률 -10%',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: { successChance: Math.max(0.1, (ctx.successChance || 0.5) - 0.1) },
          log: '불길한 낙인 -10%',
        };
      },
    },
  },
  {
    id: 'lead-shackle',
    name: '납 족쇄',
    purgeCost: 50,
    priority: 120,
    summary: '벽/연쇄 충돌 피해 -2',
    hooks: {
      [HOOK_EVENTS.ON_COLLISION](ctx) {
        return {
          patch: { impactDamage: Math.max(1, (ctx.impactDamage || 0) - 2) },
          log: '납 족쇄 충돌 -2',
        };
      },
    },
  },
  {
    id: 'credit-leech',
    name: '크레딧 기생충',
    purgeCost: 50,
    priority: 120,
    summary: '맵 노드 진입마다 크레딧 -8 유출',
    hooks: {
      [HOOK_EVENTS.ON_NODE_ENTER](ctx) {
        return {
          patch: { creditsDelta: (ctx.creditsDelta || 0) - 8 },
          log: '크레딧 기생충 -8 CR',
        };
      },
    },
  },
  {
    id: 'fragile-seal',
    name: '취약한 봉인',
    purgeCost: 60,
    priority: 120,
    summary: '받는 피해 +1 · 확률 대성공 확률 -8%',
    hooks: {
      [HOOK_EVENTS.ON_DAMAGE_TAKEN](ctx) {
        if ((ctx.damage || 0) <= 0) return null;
        return { patch: { damage: ctx.damage + 1 }, log: '취약한 봉인 +1' };
      },
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: { critChance: Math.max(0.02, (ctx.critChance || 0.12) - 0.08) },
          log: '취약한 봉인 대성공 -8%',
        };
      },
    },
  },
  {
    id: 'entropy-fog',
    name: '엔트로피 안개',
    purgeCost: 70,
    priority: 120,
    summary: '전투 1턴 시작 드로우 -1장',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if (ctx.turn !== 1) return null;
        return { patch: { extraDraw: (ctx.extraDraw || 0) - 1 }, log: '엔트로피 안개 -1 드로우' };
      },
    },
  },
]);

const CURSE_MAP = new Map(CURSE_POOL.map((c) => [c.id, Object.freeze(c)]));

export function getCurseById(id) {
  return CURSE_MAP.get(id) || null;
}

export function pickRandomCurse(rng, ownedIds = []) {
  const owned = new Set(ownedIds);
  const candidates = CURSE_POOL.filter((c) => !owned.has(c.id));
  if (candidates.length === 0) return rng.pick(CURSE_POOL);
  return rng.pick(candidates);
}

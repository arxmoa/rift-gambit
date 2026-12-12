import { HOOK_EVENTS } from '../core/hooks.js';

export const QUIRK_POOL = Object.freeze([
  {
    id: 'ricochet-savant',
    name: '도탄 연산자',
    tier: 'rare',
    weight: 12,
    summary: '최대 벽 반사 +1회 · 도탄 시 피해 보너스 +15%',
    statMods: { maxBounces: 1 },
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { bounceBonus: (ctx.bounceBonus || 0) + 0.15 }, log: '도탄 보너스 +15%' };
      },
    },
  },
  {
    id: 'kinetic-edge',
    name: '운동량 칼날',
    tier: 'common',
    weight: 22,
    summary: '기본 돌진 피해 +2 · 적 충돌 연쇄 피해 +2',
    statMods: { baseDashDamage: 2 },
    hooks: {
      [HOOK_EVENTS.ON_COLLISION](ctx) {
        return { patch: { impactDamage: (ctx.impactDamage || 0) + 2 }, log: '충돌 피해 +2' };
      },
    },
  },
  {
    id: 'chrono-reflex',
    name: '초감각 반사신경',
    tier: 'common',
    weight: 20,
    summary: '원탭 타이밍 판정 창 +40ms · 성공 보너스 +15%',
    statMods: { perfectWindowMs: 40 },
    hooks: {
      [HOOK_EVENTS.ON_PERFECT_TIMING](ctx) {
        return { patch: { bonusMult: (ctx.bonusMult || 1) + 0.15 }, log: 'Perfect 보너스 +15%' };
      },
    },
  },
  {
    id: 'gambler-instinct',
    name: '승부사의 직감',
    tier: 'rare',
    weight: 14,
    summary: '행운 +8 · 확률 이벤트 성공률 +6%',
    statMods: { luck: 8 },
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return { patch: { successChance: Math.min(0.95, (ctx.successChance || 0.5) + 0.06) }, log: '성공률 +6%' };
      },
    },
  },
  {
    id: 'reinforced-hull',
    name: '복합 장갑판',
    tier: 'common',
    weight: 22,
    summary: '최대 체력 +10',
    statMods: { maxHp: 10 },
    hooks: {},
  },
  {
    id: 'scavenger-core',
    name: '잔해 회수기',
    tier: 'common',
    weight: 20,
    summary: '시작 크레딧 +35',
    statMods: { credits: 35 },
    hooks: {},
  },
  {
    id: 'overclock-capacitor',
    name: '과충전 축전기',
    tier: 'rare',
    weight: 10,
    summary: '최대 에너지 +1 · 대신 최대 체력 -6',
    statMods: { energyMax: 1, maxHp: -6 },
    hooks: {},
  },
  {
    id: 'rift-resonator',
    name: '차원 공명기',
    tier: 'rare',
    weight: 14,
    summary: '심연 +1 · 기본 돌진 피해 +1 · 심연 축적 시 추가 피해',
    statMods: { baseDashDamage: 1 },
    alignmentMods: { rift: 1 },
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: (ctx.damage || 0) + 2 }, log: '차원 공명 피해 +2' };
      },
    },
  },
  {
    id: 'precision-gyro',
    name: '정밀 자이로',
    tier: 'common',
    weight: 18,
    summary: '질서 +1 · 타이밍 창 +25ms · 돌진 피해 +1',
    statMods: { perfectWindowMs: 25, baseDashDamage: 1 },
    alignmentMods: { order: 1 },
    hooks: {},
  },
  {
    id: 'chaos-spark',
    name: '혼돈 점화기',
    tier: 'common',
    weight: 18,
    summary: '혼돈 +1 · 행운 +5 · 시작 크레딧 +20',
    statMods: { luck: 5, credits: 20 },
    alignmentMods: { chaos: 1 },
    hooks: {},
  },
]);

export const FLAW_POOL = Object.freeze([
  {
    id: 'cracked-chassis',
    name: '균열 장갑',
    weight: 20,
    summary: '최대 체력 -8',
    statMods: { maxHp: -8 },
    hooks: {},
  },
  {
    id: 'unstable-gyro',
    name: '불안정 자이로',
    weight: 18,
    summary: '원탭 타이밍 판정 창 -35ms',
    statMods: { perfectWindowMs: -35 },
    hooks: {},
  },
  {
    id: 'cursed-dice',
    name: '불운의 주사위',
    weight: 16,
    summary: '행운 -6 · 확률 이벤트 성공률 -5%',
    statMods: { luck: -6 },
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return { patch: { successChance: Math.max(0.1, (ctx.successChance || 0.5) - 0.05) }, log: '불운 -5%' };
      },
    },
  },
  {
    id: 'debt-ledger',
    name: '용병단 채무',
    weight: 18,
    summary: '시작 크레딧 -35',
    statMods: { credits: -35 },
    hooks: {},
  },
  {
    id: 'rift-leak',
    name: '차원 누수',
    weight: 14,
    summary: '심연 +2 · 시작 저주 [정적 메아리] 보유',
    statMods: {},
    alignmentMods: { rift: 2 },
    grantCurse: 'static-echo',
    hooks: {},
  },
  {
    id: 'heavy-thruster',
    name: '과중 추력기',
    weight: 14,
    summary: '기본 돌진 피해 -1 · 대신 최대 체력 +4',
    statMods: { baseDashDamage: -1, maxHp: 4 },
    hooks: {},
  },
]);

export const NEOW_PACT_POOL = Object.freeze([
  {
    id: 'pact-supply',
    kind: 'safe',
    tag: '확정 보급',
    name: '전술 보급품 수령',
    desc: '크레딧 +50 · 최대 체력 +6',
    effect: { credits: 50, maxHp: 6, hp: 6 },
  },
  {
    id: 'pact-tune',
    kind: 'safe',
    tag: '확정 조율',
    name: '연방 정밀 조율',
    desc: '행운 +6 · 질서 +1 · 타이밍 창 +20ms',
    effect: { luck: 6, perfectWindowMs: 20, alignment: { order: 1 } },
  },
  {
    id: 'pact-blood-power',
    kind: 'tradeoff',
    tag: '리스크 거래',
    name: '혈액 과출력 직결',
    desc: '현재 체력 -12 · 기본 돌진 피해 +3 · 혼돈 +1',
    effect: { hp: -12, baseDashDamage: 3, alignment: { chaos: 1 } },
  },
  {
    id: 'pact-purge-flaw',
    kind: 'tradeoff',
    tag: '결함 정화',
    name: '초기 결함 긴급 절제',
    desc: '크레딧 -45 · 초기 결함 효과 제거 · 질서 +1',
    effect: { credits: -45, purgeFlaw: true, alignment: { order: 1 } },
  },
  {
    id: 'pact-rift-bet',
    kind: 'gambit',
    tag: '확률 도박',
    name: '공허 금고 강제 개방',
    baseChance: 0.65,
    desc: '성공: 유물 [공허 나침반] + 크레딧 +40 / 불행: 체력 -10 + 저주 [균열 피로]',
    onSuccess: { relic: 'void-compass', credits: 40, alignment: { rift: 1 } },
    onFail: { hp: -10, curse: 'rift-strain', alignment: { rift: 2 } },
  },
  {
    id: 'pact-lucky-core',
    kind: 'gambit',
    tag: '확률 도박',
    name: '불안정 리액터 점화',
    baseChance: 0.6,
    desc: '성공: 최대 에너지 +1 + 혼돈 +1 / 불행: 최대 체력 -10 + 저주 [과열 회로]',
    onSuccess: { energyMax: 1, alignment: { chaos: 1 } },
    onFail: { maxHp: -10, curse: 'overheat-loop', alignment: { chaos: 2 } },
  },
]);

export function getQuirkById(id) {
  return QUIRK_POOL.find((q) => q.id === id) || null;
}

export function getFlawById(id) {
  return FLAW_POOL.find((f) => f.id === id) || null;
}

export function getPactById(id) {
  return NEOW_PACT_POOL.find((p) => p.id === id) || null;
}

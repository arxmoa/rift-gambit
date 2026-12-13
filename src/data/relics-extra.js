import { HOOK_EVENTS } from '../core/hooks.js';

export const EXTRA_RELICS = Object.freeze([
  {
    id: 'prism-gyro',
    name: '프리즘 자이로',
    rarity: 'uncommon',
    price: 130,
    priority: 52,
    summary: '도탄 1회 이상일 때 돌진 피해 추가 +4',
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        if ((ctx.bounces || 0) <= 0) return null;
        return { patch: { damage: (ctx.damage || 0) + 4 }, log: '프리즘 자이로 +4' };
      },
    },
  },
  {
    id: 'titan-bumper',
    name: '거신 반발판',
    rarity: 'rare',
    price: 150,
    priority: 48,
    summary: '충돌 피해 +4 · 충돌 시 방어막 +2',
    hooks: {
      [HOOK_EVENTS.ON_COLLISION](ctx) {
        return {
          patch: {
            impactDamage: (ctx.impactDamage || 0) + 4,
            shieldPlayer: (ctx.shieldPlayer || 0) + 2,
          },
          log: '거신 반발판 +4/방어+2',
        };
      },
    },
  },
  {
    id: 'clockwork-pendulum',
    name: '시계태엽 진자',
    rarity: 'rare',
    price: 165,
    priority: 46,
    summary: '매 3턴마다 시작 에너지 +1 AP & 방어막 +4',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if ((ctx.turn || 1) % 3 !== 0) return null;
        return {
          patch: {
            energyGain: (ctx.energyGain || 0) + 1,
            shieldGain: (ctx.shieldGain || 0) + 4,
          },
          log: '진자 공명 +1 AP/방어+4',
        };
      },
    },
  },
  {
    id: 'abyssal-lens',
    name: '심연의 렌즈',
    rarity: 'rare',
    price: 155,
    priority: 44,
    summary: '확률 대성공 +15% · 도탄 피해 배율 +10%',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: { critChance: (ctx.critChance || 0.12) + 0.15 },
          log: '심연 렌즈 대성공 +15%',
        };
      },
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return {
          patch: { bounceBonus: (ctx.bounceBonus || 0) + 0.1 },
          log: '심연 렌즈 도탄 +10%',
        };
      },
    },
  },
  {
    id: 'nano-mesh',
    name: '나노 재생망',
    rarity: 'common',
    price: 100,
    priority: 52,
    summary: '전투 1턴 방어막 +7',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if (ctx.turn !== 1) return null;
        return { patch: { shieldGain: (ctx.shieldGain || 0) + 7 }, log: '나노 재생망 방어 +7' };
      },
    },
  },
  {
    id: 'merchant-sigil',
    name: '암시장 인장',
    rarity: 'uncommon',
    price: 120,
    priority: 50,
    summary: '사건(?) 또는 상점 노드 진입 시 +22 CR',
    hooks: {
      [HOOK_EVENTS.ON_NODE_ENTER](ctx) {
        if (ctx.nodeType !== 'event' && ctx.nodeType !== 'shop') return null;
        return { patch: { creditsDelta: (ctx.creditsDelta || 0) + 22 }, log: '암시장 인장 +22 CR' };
      },
    },
  },
  {
    id: 'perfect-metronome',
    name: '정밀 메트로놈',
    rarity: 'rare',
    price: 160,
    priority: 45,
    summary: '원탭 Perfect 보너스 배율 +35%',
    hooks: {
      [HOOK_EVENTS.ON_PERFECT_TIMING](ctx) {
        return { patch: { bonusMult: (ctx.bonusMult || 1) + 0.35 }, log: '메트로놈 +35%' };
      },
    },
  },
  {
    id: 'obsidian-hull',
    name: '흑요석 외장',
    rarity: 'rare',
    price: 165,
    priority: 58,
    summary: '적 공격 피해 -3 (최소 1) · 1턴 드로우 -0',
    hooks: {
      [HOOK_EVENTS.ON_DAMAGE_TAKEN](ctx) {
        if ((ctx.damage || 0) <= 1) return null;
        return { patch: { damage: Math.max(1, ctx.damage - 3) }, log: '흑요석 외장 -3' };
      },
    },
  },
  {
    id: 'bounty-transponder',
    name: '현상금 송신기',
    rarity: 'uncommon',
    price: 115,
    priority: 50,
    summary: '엘리트·보스 노드 진입 시 +30 CR',
    hooks: {
      [HOOK_EVENTS.ON_NODE_ENTER](ctx) {
        if (ctx.nodeType !== 'elite' && ctx.nodeType !== 'boss') return null;
        return { patch: { creditsDelta: (ctx.creditsDelta || 0) + 30 }, log: '현상금 송신기 +30 CR' };
      },
    },
  },
  {
    id: 'turbo-capacitor',
    name: '터보 축전기',
    rarity: 'uncommon',
    price: 135,
    priority: 50,
    summary: '매 2턴마다 카드 1장 추가 드로우',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if ((ctx.turn || 1) % 2 !== 0) return null;
        return { patch: { extraDraw: (ctx.extraDraw || 0) + 1 }, log: '터보 축전기 +1 드로우' };
      },
    },
  },
  {
    id: 'gravity-anchor',
    name: '중력 닻',
    rarity: 'common',
    price: 95,
    priority: 55,
    summary: '벽/연쇄 충돌 피해 +2 · 매 턴 방어막 +2',
    hooks: {
      [HOOK_EVENTS.ON_COLLISION](ctx) {
        return { patch: { impactDamage: (ctx.impactDamage || 0) + 2 }, log: '중력 닻 +2' };
      },
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        return { patch: { shieldGain: (ctx.shieldGain || 0) + 2 }, log: '중력 닻 방어 +2' };
      },
    },
  },
  {
    id: 'fate-thread',
    name: '운명의 실타래',
    rarity: 'uncommon',
    price: 125,
    priority: 50,
    summary: '확률 성공률 +6% · 대성공 +6%',
    hooks: {
      [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
        return {
          patch: {
            successChance: Math.min(0.95, (ctx.successChance || 0.5) + 0.06),
            critChance: (ctx.critChance || 0.12) + 0.06,
          },
          log: '운명의 실타래 +6%/+6%',
        };
      },
    },
  },
  {
    id: 'glass-amplifier',
    name: '유리 증폭기',
    rarity: 'uncommon',
    price: 130,
    priority: 45,
    summary: '돌진 피해 +5 · 대신 받는 체력 피해 +2',
    hooks: {
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: (ctx.damage || 0) + 5 }, log: '유리 증폭기 +5' };
      },
      [HOOK_EVENTS.ON_DAMAGE_TAKEN](ctx) {
        if ((ctx.damage || 0) <= 0) return null;
        return { patch: { damage: ctx.damage + 2 }, log: '유리 반동 +2' };
      },
    },
  },
  {
    id: 'vanguard-emblem',
    name: '선봉대 휘장',
    rarity: 'common',
    price: 100,
    priority: 50,
    summary: '전투 노드 진입 시 +12 CR · 돌진 피해 +1',
    hooks: {
      [HOOK_EVENTS.ON_NODE_ENTER](ctx) {
        if (ctx.nodeType !== 'battle' && ctx.nodeType !== 'elite') return null;
        return { patch: { creditsDelta: (ctx.creditsDelta || 0) + 12 }, log: '선봉대 휘장 +12 CR' };
      },
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: (ctx.damage || 0) + 1 }, log: '선봉대 휘장 +1' };
      },
    },
  },
  {
    id: 'singularity-crown',
    name: '특이점 왕관',
    rarity: 'rare',
    price: 185,
    priority: 40,
    summary: '1턴 에너지 +1 AP · 1턴 드로우 +1 · 돌진 +2',
    hooks: {
      [HOOK_EVENTS.ON_TURN_START](ctx) {
        if (ctx.turn !== 1) return null;
        return {
          patch: {
            energyGain: (ctx.energyGain || 0) + 1,
            extraDraw: (ctx.extraDraw || 0) + 1,
          },
          log: '특이점 왕관 +1AP/+1드로우',
        };
      },
      [HOOK_EVENTS.ON_DASH_COMPUTE](ctx) {
        return { patch: { damage: (ctx.damage || 0) + 2 }, log: '특이점 왕관 +2' };
      },
    },
  },
]);

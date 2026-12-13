import { generateSectorMap } from './map-gen.js';
import { PHASES, addChronicleEntry, transitionPhase } from './run-state.js';

export const MAX_ASCENSION = 5;

export const ASCENSION_DEFS = Object.freeze([
  Object.freeze({
    level: 0,
    code: 'A0',
    name: '표준 궤도',
    summary: '기본 밸런스 · 승천 제약 없음',
  }),
  Object.freeze({
    level: 1,
    code: 'A1',
    name: '정예 압박',
    summary: '모든 적 체력 +15% · 보스 보상 +15 CR',
  }),
  Object.freeze({
    level: 2,
    code: 'A2',
    name: '강화 화력',
    summary: 'A1 누적 + 모든 적 공격력 +2',
  }),
  Object.freeze({
    level: 3,
    code: 'A3',
    name: '전술 긴축',
    summary: 'A2 누적 + 시작 자금 -20 CR · 휴식 회복 25% · 섹터 수복 6 HP',
  }),
  Object.freeze({
    level: 4,
    code: 'A4',
    name: '저주 침식',
    summary: 'A3 누적 + 시작 저주 1종 보유 · 확률 판정 성공률 -4%',
  }),
  Object.freeze({
    level: 5,
    code: 'A5',
    name: '심연 각성',
    summary: 'A4 누적 + 보스 초기 방어 +10 · 적 공격 추가 +1 · 시작 최대 HP -6',
  }),
]);

export function clampAscension(level) {
  const n = Math.floor(Number(level) || 0);
  return Math.max(0, Math.min(MAX_ASCENSION, n));
}

export function getAscensionProfile(level = 0) {
  const lv = clampAscension(level);
  const def = ASCENSION_DEFS[lv] || ASCENSION_DEFS[0];

  return {
    level: lv,
    code: def.code,
    name: def.name,
    summary: def.summary,
    enemyHpMult: lv >= 1 ? 1.15 : 1.0,
    enemyAttackBonus: (lv >= 2 ? 2 : 0) + (lv >= 5 ? 1 : 0),
    bossCreditsBonus: lv >= 1 ? 15 : 0,
    bossStartShield: lv >= 5 ? 10 : 0,
    startCreditsPenalty: lv >= 3 ? 20 : 0,
    startMaxHpPenalty: lv >= 5 ? 6 : 0,
    restHealRatio: lv >= 3 ? 0.25 : 0.35,
    sectorHeal: lv >= 3 ? 6 : 12,
    startRandomCurse: lv >= 4,
    gambitPenalty: lv >= 4 ? 0.04 : 0,
  };
}

export function getEndlessScaling(sector = 1, maxSectors = 3) {
  const depth = Math.max(0, Number(sector) - Number(maxSectors || 3));
  if (depth <= 0) {
    return {
      isEndless: false,
      depth: 0,
      hpMult: 1.0,
      attackBonus: 0,
      creditsMult: 1.0,
      bossShieldBonus: 0,
    };
  }

  return {
    isEndless: true,
    depth,
    hpMult: 1 + depth * 0.28,
    attackBonus: depth * 2,
    creditsMult: 1 + depth * 0.2,
    bossShieldBonus: depth * 6,
  };
}

export function enterEndlessAbyss(run, now = new Date().toISOString()) {
  if (!run || run.phase !== PHASES.VICTORY) {
    throw new Error(`Cannot enter Endless Abyss from phase ${run?.phase}`);
  }
  const asc = getAscensionProfile(run.ascension || 0);
  const nextSector = run.sector + 1;
  const nextDepth = (run.endlessDepth || 0) + 1;
  const heal = Math.min(asc.sectorHeal, run.pilot.maxHp - run.pilot.hp);

  let next = {
    ...run,
    endless: true,
    endlessDepth: nextDepth,
    sector: nextSector,
    floor: 0,
    activeNodeType: null,
    pendingReward: null,
    pilot: {
      ...run.pilot,
      hp: run.pilot.hp + heal,
    },
    map: generateSectorMap(run.seed, nextSector),
    updatedAt: now,
  };

  next = addChronicleEntry(
    next,
    `무한 심연 돌입! DEPTH ${nextDepth} (SECTOR ${nextSector}) 개방 · 긴급 수복 +${heal} HP`,
    'ENDLESS',
    now
  );
  return transitionPhase(next, PHASES.MAP, `무한 심연 DEPTH ${nextDepth} 분기 맵에 진입합니다.`, now);
}

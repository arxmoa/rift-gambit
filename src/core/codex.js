import { CARD_POOL } from '../data/cards.js';
import { CHASSIS_LIST } from '../data/chassis.js';
import { MULTI_ENDINGS } from '../data/endings.js';
import { RELIC_POOL } from '../data/relics.js';
import { STORY_CHAINS } from '../data/story-chains.js';
import { resolveRunEnding } from './story.js';

export const CODEX_SCHEMA_VERSION = 1;

export const CODEX_MILESTONES = Object.freeze([
  Object.freeze({
    id: 'perk-relic-scholar',
    title: '유물 감정가',
    desc: '유물 8종 이상 발견',
    check: (c) => c.relics.length >= 8,
  }),
  Object.freeze({
    id: 'perk-chronicle-weaver',
    title: '운명 추적자',
    desc: '멀티 엔딩 2종 이상 달성',
    check: (c) => c.endings.length >= 2,
  }),
  Object.freeze({
    id: 'perk-perfect-ace',
    title: '시공 에이스',
    desc: '누적 Perfect Trigger 15회 달성',
    check: (c) => c.totalPerfects >= 15,
  }),
  Object.freeze({
    id: 'perk-endless-diver',
    title: '심연 잠수부',
    desc: '무한 심연 DEPTH 1 이상 진입',
    check: (c) => c.bestEndlessDepth >= 1,
  }),
  Object.freeze({
    id: 'perk-all-chassis',
    title: '전 기종 마스터',
    desc: '로닌 · 볼트 · 이지스 3종 모두 클리어',
    check: (c) => CHASSIS_LIST.every((ch) => (c.chassisClears[ch.id] || 0) >= 1),
  }),
]);

export function createEmptyCodex() {
  return {
    schemaVersion: CODEX_SCHEMA_VERSION,
    endings: [],
    relics: [],
    cards: [],
    storyArcs: [],
    completedChains: [],
    chassisClears: {},
    totalRuns: 0,
    totalClears: 0,
    totalPerfects: 0,
    totalGambitWins: 0,
    bestAscensionCleared: -1,
    bestEndlessDepth: 0,
  };
}

function uniqueStrings(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.filter((v) => typeof v === 'string' && v.length > 0))];
}

export function sanitizeCodex(raw) {
  const base = createEmptyCodex();
  if (!raw || typeof raw !== 'object') return base;

  const clears = {};
  if (raw.chassisClears && typeof raw.chassisClears === 'object') {
    for (const ch of CHASSIS_LIST) {
      const n = Number(raw.chassisClears[ch.id]);
      if (Number.isFinite(n) && n > 0) clears[ch.id] = Math.floor(n);
    }
  }

  return {
    schemaVersion: CODEX_SCHEMA_VERSION,
    endings: uniqueStrings(raw.endings),
    relics: uniqueStrings(raw.relics),
    cards: uniqueStrings(raw.cards),
    storyArcs: uniqueStrings(raw.storyArcs),
    completedChains: uniqueStrings(raw.completedChains),
    chassisClears: clears,
    totalRuns: Math.max(0, Math.floor(Number(raw.totalRuns) || 0)),
    totalClears: Math.max(0, Math.floor(Number(raw.totalClears) || 0)),
    totalPerfects: Math.max(0, Math.floor(Number(raw.totalPerfects) || 0)),
    totalGambitWins: Math.max(0, Math.floor(Number(raw.totalGambitWins) || 0)),
    bestAscensionCleared: Number.isFinite(Number(raw.bestAscensionCleared))
      ? Math.floor(Number(raw.bestAscensionCleared))
      : -1,
    bestEndlessDepth: Math.max(0, Math.floor(Number(raw.bestEndlessDepth) || 0)),
  };
}

function mergeArray(existing, additions) {
  return [...new Set([...(existing || []), ...(additions || []).filter(Boolean)])];
}

export function syncDiscoveryToCodex(codex, run) {
  const cur = sanitizeCodex(codex);
  if (!run) return cur;

  const arcs = (run.storyFlags || []).filter((f) => f.startsWith('arc_'));
  const doneChains = (run.storyFlags || [])
    .filter((f) => f.startsWith('chain_done:'))
    .map((f) => f.slice('chain_done:'.length));

  return {
    ...cur,
    relics: mergeArray(cur.relics, run.relics || []),
    cards: mergeArray(cur.cards, run.deck || []),
    storyArcs: mergeArray(cur.storyArcs, arcs),
    completedChains: mergeArray(cur.completedChains, doneChains),
    bestEndlessDepth: Math.max(cur.bestEndlessDepth, Number(run.endlessDepth) || 0),
  };
}

export function recordRunToCodex(codex, run) {
  const synced = syncDiscoveryToCodex(codex, run);
  if (!run) return synced;

  const isVictory = run.phase === 'VICTORY';
  const ending = isVictory ? resolveRunEnding(run) : null;
  const chassisId = run.pilot?.chassisId;
  const nextClears = { ...synced.chassisClears };

  if (isVictory && chassisId) {
    nextClears[chassisId] = (nextClears[chassisId] || 0) + 1;
  }

  return {
    ...synced,
    endings: ending ? mergeArray(synced.endings, [ending.id]) : synced.endings,
    chassisClears: nextClears,
    totalRuns: synced.totalRuns + 1,
    totalClears: synced.totalClears + (isVictory ? 1 : 0),
    totalPerfects: synced.totalPerfects + (Number(run.stats?.perfectTimings) || 0),
    totalGambitWins: synced.totalGambitWins + (Number(run.stats?.gambitsWon) || 0),
    bestAscensionCleared: isVictory
      ? Math.max(synced.bestAscensionCleared, Number(run.ascension) || 0)
      : synced.bestAscensionCleared,
    bestEndlessDepth: Math.max(synced.bestEndlessDepth, Number(run.endlessDepth) || 0),
  };
}

export function getUnlockedMilestones(codex) {
  const cur = sanitizeCodex(codex);
  return CODEX_MILESTONES.map((m) => ({
    id: m.id,
    title: m.title,
    desc: m.desc,
    unlocked: Boolean(m.check(cur)),
  }));
}

export function getCodexProgress(codex) {
  const cur = sanitizeCodex(codex);
  const pct = (got, total) => (total > 0 ? Math.round((got / total) * 100) : 0);
  const milestones = getUnlockedMilestones(cur);
  const unlockedMilestones = milestones.filter((m) => m.unlocked).length;

  const totalItems = MULTI_ENDINGS.length + RELIC_POOL.length + CARD_POOL.length + STORY_CHAINS.length;
  const discoveredItems =
    cur.endings.length + cur.relics.length + cur.cards.length + cur.completedChains.length;

  return {
    overallPct: pct(discoveredItems, totalItems),
    endings: { count: cur.endings.length, total: MULTI_ENDINGS.length, pct: pct(cur.endings.length, MULTI_ENDINGS.length) },
    relics: { count: cur.relics.length, total: RELIC_POOL.length, pct: pct(cur.relics.length, RELIC_POOL.length) },
    cards: { count: cur.cards.length, total: CARD_POOL.length, pct: pct(cur.cards.length, CARD_POOL.length) },
    chains: { count: cur.completedChains.length, total: STORY_CHAINS.length, pct: pct(cur.completedChains.length, STORY_CHAINS.length) },
    milestones: { count: unlockedMilestones, total: milestones.length, items: milestones },
  };
}

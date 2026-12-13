import { clampAscension } from './endgame.js';
import { generateSeed, sanitizeSeed } from './rng.js';

export const SCHEMA_VERSION = 1;
const MAX_CHRONICLE_ENTRIES = 80;

export const PHASES = Object.freeze({
  TITLE: 'TITLE',
  ORIGIN_ROLL: 'ORIGIN_ROLL',
  MAP: 'MAP',
  BATTLE: 'BATTLE',
  REWARD: 'REWARD',
  EVENT: 'EVENT',
  SHOP: 'SHOP',
  REST: 'REST',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT',
});

export const ALLOWED_TRANSITIONS = Object.freeze({
  [PHASES.TITLE]: [PHASES.ORIGIN_ROLL],
  [PHASES.ORIGIN_ROLL]: [PHASES.MAP],
  [PHASES.MAP]: [PHASES.BATTLE, PHASES.EVENT, PHASES.SHOP, PHASES.REST, PHASES.VICTORY],
  [PHASES.BATTLE]: [PHASES.REWARD, PHASES.VICTORY, PHASES.DEFEAT],
  [PHASES.REWARD]: [PHASES.MAP, PHASES.VICTORY],
  [PHASES.EVENT]: [PHASES.MAP, PHASES.BATTLE, PHASES.REWARD, PHASES.SHOP, PHASES.DEFEAT, PHASES.VICTORY],
  [PHASES.SHOP]: [PHASES.MAP],
  [PHASES.REST]: [PHASES.MAP],
  [PHASES.VICTORY]: [PHASES.TITLE, PHASES.MAP],
  [PHASES.DEFEAT]: [PHASES.TITLE],
});

const VALID_PHASE_SET = new Set(Object.values(PHASES));

export function canTransition(fromPhase, toPhase) {
  const allowed = ALLOWED_TRANSITIONS[fromPhase];
  return Array.isArray(allowed) && allowed.includes(toPhase);
}

export function createInitialRun(rawSeed, options = {}) {
  const seed = sanitizeSeed(rawSeed) || generateSeed();
  const now = options.now || new Date().toISOString();
  const ascension = clampAscension(options.ascension || 0);
  const storyMode = Boolean(options.storyMode);

  return {
    schemaVersion: SCHEMA_VERSION,
    seed,
    phase: PHASES.ORIGIN_ROLL,
    storyMode,
    ascension,
    endless: false,
    endlessDepth: 0,
    sector: 1,
    floor: 0,
    maxSectors: 3,
    map: null,
    activeNodeType: null,
    pendingReward: null,
    seenEventIds: [],
    seenStoryIds: [],
    pilot: {
      chassisId: null,
      hp: 60,
      maxHp: 60,
      shield: 0,
      energyMax: 3,
      baseDashDamage: 10,
      maxBounces: 1,
      perfectWindowMs: 180,
      luck: 0,
      quirks: [],
      flaw: null,
      originGrade: null,
      originPactId: null,
    },
    economy: {
      credits: 80,
      rerolls: 1,
    },
    deck: [],
    relics: [],
    curses: [],
    alignment: {
      order: 0,
      chaos: 0,
      rift: 0,
    },
    storyFlags: [],
    chronicle: [
      {
        at: now,
        tag: 'SYSTEM',
        text: `시드 ${seed} (${storyMode ? '스토리 모드' : `전술 A${ascension}`})로 항해를 시작했습니다.`,
      },
    ],
    stats: {
      turns: 0,
      battlesWon: 0,
      gambitsWon: 0,
      gambitsLost: 0,
      perfectTimings: 0,
      bankShots: 0,
    },
    updatedAt: now,
  };
}

export function addChronicleEntry(run, text, tag = 'SYSTEM', now = new Date().toISOString()) {
  const nextLog = [...run.chronicle, { at: now, tag, text }].slice(-MAX_CHRONICLE_ENTRIES);
  return {
    ...run,
    chronicle: nextLog,
    updatedAt: now,
  };
}

export function transitionPhase(run, nextPhase, note = '', now = new Date().toISOString()) {
  if (!canTransition(run.phase, nextPhase)) {
    throw new Error(`Illegal phase transition: ${run.phase} -> ${nextPhase}`);
  }
  const updated = {
    ...run,
    phase: nextPhase,
    updatedAt: now,
  };
  return note ? addChronicleEntry(updated, note, 'PHASE', now) : updated;
}

export function adjustAlignment(run, delta = {}, reason = '', now = new Date().toISOString()) {
  const nextAlign = {
    order: run.alignment.order + (Number(delta.order) || 0),
    chaos: run.alignment.chaos + (Number(delta.chaos) || 0),
    rift: run.alignment.rift + (Number(delta.rift) || 0),
  };
  const updated = {
    ...run,
    alignment: nextAlign,
    updatedAt: now,
  };
  return reason ? addChronicleEntry(updated, reason, 'ALIGN', now) : updated;
}

export function validateRunState(raw) {
  if (!raw || typeof raw !== 'object') return false;
  if (raw.schemaVersion !== SCHEMA_VERSION) return false;
  if (typeof raw.seed !== 'string' || raw.seed.length === 0) return false;
  if (!VALID_PHASE_SET.has(raw.phase)) return false;
  if (!Number.isInteger(raw.sector) || raw.sector < 1) return false;
  if (!Number.isInteger(raw.floor) || raw.floor < 0) return false;

  const p = raw.pilot;
  if (!p || typeof p !== 'object') return false;
  if (!Number.isFinite(p.hp) || !Number.isFinite(p.maxHp) || p.maxHp <= 0) return false;
  if (!Number.isFinite(p.luck)) return false;

  const e = raw.economy;
  if (!e || typeof e !== 'object' || !Number.isFinite(e.credits)) return false;

  const a = raw.alignment;
  if (!a || typeof a !== 'object') return false;
  if (!Number.isFinite(a.order) || !Number.isFinite(a.chaos) || !Number.isFinite(a.rift)) {
    return false;
  }

  return (
    Array.isArray(raw.deck) &&
    Array.isArray(raw.relics) &&
    Array.isArray(raw.curses) &&
    Array.isArray(raw.storyFlags) &&
    Array.isArray(raw.chronicle)
  );
}

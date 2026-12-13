import { createEmptyCodex, sanitizeCodex } from '../core/codex.js';
import { clampAscension } from '../core/endgame.js';
import { validateRunState } from '../core/run-state.js';

const RUN_KEY = 'rift_gambit_run_v1';
const PREFS_KEY = 'rift_gambit_prefs_v1';
const META_KEY = 'rift_gambit_meta_v1';
const CODEX_KEY = 'rift_gambit_codex_v1';

const DEFAULT_PREFS = Object.freeze({
  muted: false,
  bgmMuted: false,
  sfxMuted: false,
  timingAssist: true,
  aimMode: 'pull',
  ascension: 0,
  storyMode: true,
  onboardingSeen: false,
});

const DEFAULT_META = Object.freeze({
  highestAscensionCleared: -1,
  bestEndlessDepth: 0,
  runsCleared: 0,
});

function getStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function saveRun(run) {
  const store = getStorage();
  if (!store || !validateRunState(run)) return false;
  try {
    store.setItem(RUN_KEY, JSON.stringify(run));
    return true;
  } catch {
    return false;
  }
}

export function loadRun() {
  const store = getStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return validateRunState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function clearRun() {
  const store = getStorage();
  if (!store) return;
  try {
    store.removeItem(RUN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadPrefs() {
  const store = getStorage();
  if (!store) return { ...DEFAULT_PREFS };
  try {
    const raw = store.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    const legacyMuted = Boolean(parsed.muted);
    const bgmMuted = parsed.bgmMuted !== undefined ? Boolean(parsed.bgmMuted) : legacyMuted;
    const sfxMuted = parsed.sfxMuted !== undefined ? Boolean(parsed.sfxMuted) : legacyMuted;
    return {
      muted: bgmMuted && sfxMuted,
      bgmMuted,
      sfxMuted,
      timingAssist: parsed.timingAssist !== false,
      aimMode: parsed.aimMode === 'push' ? 'push' : 'pull',
      ascension: clampAscension(parsed.ascension || 0),
      storyMode: parsed.storyMode !== false,
      onboardingSeen: Boolean(parsed.onboardingSeen),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  const store = getStorage();
  if (!store) return false;
  try {
    const merged = { ...DEFAULT_PREFS, ...prefs };
    merged.muted = Boolean(merged.bgmMuted) && Boolean(merged.sfxMuted);
    store.setItem(PREFS_KEY, JSON.stringify(merged));
    return true;
  } catch {
    return false;
  }
}

export function loadMeta() {
  const store = getStorage();
  if (!store) return { ...DEFAULT_META };
  try {
    const raw = store.getItem(META_KEY);
    if (!raw) return { ...DEFAULT_META };
    const parsed = JSON.parse(raw);
    return {
      highestAscensionCleared: Number.isFinite(parsed.highestAscensionCleared)
        ? parsed.highestAscensionCleared
        : -1,
      bestEndlessDepth: Math.max(0, Number(parsed.bestEndlessDepth) || 0),
      runsCleared: Math.max(0, Number(parsed.runsCleared) || 0),
    };
  } catch {
    return { ...DEFAULT_META };
  }
}

export function recordRunMeta(run) {
  const current = loadMeta();
  const next = { ...current };
  if (run.phase === 'VICTORY') {
    next.runsCleared += 1;
    next.highestAscensionCleared = Math.max(next.highestAscensionCleared, run.ascension || 0);
  }
  if ((run.endlessDepth || 0) > next.bestEndlessDepth) {
    next.bestEndlessDepth = run.endlessDepth;
  }
  const store = getStorage();
  if (store) {
    try {
      store.setItem(META_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function loadCodex() {
  const store = getStorage();
  if (!store) return createEmptyCodex();
  try {
    const raw = store.getItem(CODEX_KEY);
    if (!raw) return createEmptyCodex();
    return sanitizeCodex(JSON.parse(raw));
  } catch {
    return createEmptyCodex();
  }
}

export function saveCodex(codex) {
  const store = getStorage();
  if (!store) return false;
  try {
    store.setItem(CODEX_KEY, JSON.stringify(sanitizeCodex(codex)));
    return true;
  } catch {
    return false;
  }
}

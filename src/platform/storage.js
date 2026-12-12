import { validateRunState } from '../core/run-state.js';

const RUN_KEY = 'rift_gambit_run_v1';
const PREFS_KEY = 'rift_gambit_prefs_v1';

const DEFAULT_PREFS = Object.freeze({
  muted: false,
  timingAssist: true,
  aimMode: 'pull',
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
    return {
      muted: Boolean(parsed.muted),
      timingAssist: parsed.timingAssist !== false,
      aimMode: parsed.aimMode === 'push' ? 'push' : 'pull',
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  const store = getStorage();
  if (!store) return false;
  try {
    store.setItem(PREFS_KEY, JSON.stringify({ ...DEFAULT_PREFS, ...prefs }));
    return true;
  } catch {
    return false;
  }
}

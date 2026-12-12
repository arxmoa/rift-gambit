export const TIMING_TOTAL_MS = 520;
export const TIMING_TARGET_MS = 360;
export const TIMING_SLOW_SCALE = 0.15;

export function createTimingPrompt({ kind, x, y, windowMs = 180, payload = null }) {
  const clampedWin = Math.max(90, Math.min(320, Number(windowMs) || 180));
  const half = clampedWin * 0.5;
  const sweetStartMs = Math.max(80, TIMING_TARGET_MS - half);
  const sweetEndMs = Math.min(TIMING_TOTAL_MS - 15, TIMING_TARGET_MS + half);

  return {
    kind, // 'STRIKE' | 'GUARD'
    x,
    y,
    elapsedMs: 0,
    totalMs: TIMING_TOTAL_MS,
    targetMs: TIMING_TARGET_MS,
    sweetStartMs,
    sweetEndMs,
    resolved: false,
    perfect: false,
    payload,
  };
}

export function isInsideSweetSpot(timing) {
  if (!timing || timing.resolved) return false;
  return timing.elapsedMs >= timing.sweetStartMs && timing.elapsedMs <= timing.sweetEndMs;
}

export function tickTimingPrompt(timing, rawDt) {
  if (!timing || timing.resolved) return 'resolved';
  timing.elapsedMs += rawDt * 1000;
  if (timing.elapsedMs >= timing.totalMs) {
    timing.resolved = true;
    timing.perfect = false;
    return 'expired';
  }
  return 'active';
}

export function attemptTimingTap(timing) {
  if (!timing || timing.resolved) {
    return { resolved: false, perfect: false };
  }
  const perfect = isInsideSweetSpot(timing);
  timing.resolved = true;
  timing.perfect = perfect;
  return { resolved: true, perfect };
}

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ONBOARDING_STEPS,
  applyOnboardingDismiss,
  clampOnboardingStep,
  shouldShowOnboarding,
} from '../src/core/onboarding.js';
import { loadPrefs, savePrefs } from '../src/platform/storage.js';

test('ONBOARDING_STEPS defines exactly 3 concise steps covering controls, ricochet, and timing', () => {
  assert.equal(ONBOARDING_STEPS.length, 3);
  assert.deepEqual(
    ONBOARDING_STEPS.map((s) => s.id),
    ['controls', 'ricochet', 'timing']
  );
  for (const step of ONBOARDING_STEPS) {
    assert.ok(step.title.length > 0);
    assert.ok(step.points.length >= 3);
  }
  assert.equal(clampOnboardingStep(-3), 0);
  assert.equal(clampOnboardingStep(1), 1);
  assert.equal(clampOnboardingStep(99), 2);
});

test('shouldShowOnboarding returns true only for brand-new users without seen flag, saved run, or codex history', () => {
  const freshPrefs = { onboardingSeen: false, timingAssist: true, aimMode: 'pull' };
  const freshCodex = { totalRuns: 0 };

  assert.equal(shouldShowOnboarding(freshPrefs, null, freshCodex), true);
  assert.equal(shouldShowOnboarding({ ...freshPrefs, onboardingSeen: true }, null, freshCodex), false);
  assert.equal(shouldShowOnboarding(freshPrefs, { seed: 'RG-SAVE-01' }, freshCodex), false);
  assert.equal(shouldShowOnboarding(freshPrefs, null, { totalRuns: 2 }), false);
});

test('applyOnboardingDismiss persists onboardingSeen according to dontShowAgain and updates quick prefs', () => {
  const initial = { muted: false, timingAssist: true, aimMode: 'pull', ascension: 0, onboardingSeen: false };

  const dismissedOnce = applyOnboardingDismiss(initial, {
    dontShowAgain: true,
    timingAssist: false,
    aimMode: 'push',
  });
  assert.equal(dismissedOnce.onboardingSeen, true);
  assert.equal(dismissedOnce.timingAssist, false);
  assert.equal(dismissedOnce.aimMode, 'push');
  assert.equal(shouldShowOnboarding(dismissedOnce, null, { totalRuns: 0 }), false);

  const postponed = applyOnboardingDismiss(initial, { dontShowAgain: false });
  assert.equal(postponed.onboardingSeen, false);
  assert.equal(shouldShowOnboarding(postponed, null, { totalRuns: 0 }), true);
});

test('storage loadPrefs and savePrefs persist onboardingSeen across sessions', () => {
  const mem = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
  };

  try {
    assert.equal(loadPrefs().onboardingSeen, false);
    savePrefs({ ...loadPrefs(), onboardingSeen: true, timingAssist: false, aimMode: 'push' });
    const reloaded = loadPrefs();
    assert.equal(reloaded.onboardingSeen, true);
    assert.equal(reloaded.timingAssist, false);
    assert.equal(reloaded.aimMode, 'push');
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

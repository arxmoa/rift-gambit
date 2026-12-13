import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattleState } from '../src/battle/engine.js';
import { drainSounds } from '../src/battle/fx.js';
import { PHYSICS_HOOKS } from '../src/battle/resolver.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import { CHARACTERS } from '../src/data/characters.js';
import {
  COMBO_SEMITONES,
  VOICE_PRESETS,
  getComboPitchRatio,
  isSfxMuted,
  parseBattleSoundEvent,
  playBattleSfx,
  playVoiceBlip,
  setSfxMuted,
} from '../src/platform/audio.js';
import {
  BGM_THEMES,
  CROSSFADE_SEC,
  getBgmTheme,
  isBgmMuted,
  resolveBgmTheme,
  setBgmMuted,
  setBgmTheme,
} from '../src/platform/bgm.js';
import { loadPrefs, savePrefs } from '../src/platform/storage.js';

test('BGM engine defines 4 distinct procedural themes with 0.6s crossfade and accurate scene routing', () => {
  assert.deepEqual(Object.keys(BGM_THEMES).sort(), ['ambient', 'battle', 'boss', 'story']);
  assert.equal(CROSSFADE_SEC, 0.6);

  for (const theme of Object.values(BGM_THEMES)) {
    assert.ok(theme.bpm >= 60 && theme.bpm <= 150, `invalid bpm on ${theme.id}`);
    assert.equal(theme.bassPattern.length, 16);
    assert.equal(theme.leadPattern.length, 16);
    assert.ok(theme.padNotes.length >= 3);
  }

  assert.equal(resolveBgmTheme({ phase: 'MAP' }), 'ambient');
  assert.equal(resolveBgmTheme({ phase: 'SHOP' }), 'ambient');
  assert.equal(resolveBgmTheme({ storySceneId: 'main-prologue' }), 'story');
  assert.equal(resolveBgmTheme({ storySceneId: 'ending-theater-ending-true-weaver' }), 'story');
  assert.equal(resolveBgmTheme({ storySceneId: 'boss-intro-2' }), 'boss');
  assert.equal(resolveBgmTheme({ phase: 'BATTLE', nodeType: 'battle' }), 'battle');
  assert.equal(resolveBgmTheme({ phase: 'BATTLE', nodeType: 'elite' }), 'battle');
  assert.equal(resolveBgmTheme({ phase: 'BATTLE', nodeType: 'boss' }), 'boss');

  // Safe headless state switching without AudioContext
  setBgmTheme('boss');
  assert.equal(getBgmTheme(), 'boss');
  setBgmMuted(true);
  assert.equal(isBgmMuted(), true);
  setBgmMuted(false);
  assert.equal(isBgmMuted(), false);
});

test('all 8 story characters have dedicated typewriter voice presets and play safely headless', () => {
  const characterIds = Object.keys(CHARACTERS);
  assert.equal(characterIds.length, 8);
  const freqs = new Set();

  for (const id of characterIds) {
    const preset = VOICE_PRESETS[id];
    assert.ok(preset, `missing voice preset for character ${id}`);
    assert.ok(preset.freq >= 100 && preset.freq <= 900);
    freqs.add(preset.freq);
    playVoiceBlip(id, 0);
    playVoiceBlip(id, 2);
  }
  assert.equal(freqs.size, 8, 'each of the 8 characters should have a distinct base voice pitch');
});

test('combo pitch scaling ascends pentatonically and resolver queues rising bounce/collision combo events', () => {
  let prev = 0;
  for (let i = 0; i < COMBO_SEMITONES.length; i += 1) {
    const ratio = getComboPitchRatio(i);
    assert.ok(ratio > prev, `pitch ratio at step ${i} must strictly ascend`);
    prev = ratio;
  }
  assert.equal(getComboPitchRatio(99), getComboPitchRatio(COMBO_SEMITONES.length - 1));

  assert.deepEqual(parseBattleSoundEvent('bounce'), { name: 'bounce', combo: 0 });
  assert.deepEqual(parseBattleSoundEvent('bounce:3'), { name: 'bounce', combo: 3 });
  assert.deepEqual(parseBattleSoundEvent({ name: 'collision', combo: 2 }), { name: 'collision', combo: 2 });

  const initial = createInitialRun('RG-SFX-01');
  const draft = rollOriginProfile('RG-SFX-01', 'ronin', 0, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  const run = transitionPhase(applyOriginSelection(initial, draft, safe.id).run, PHASES.BATTLE);
  const battle = createBattleState(run, { timingAssist: false });
  battle.activeAction = { cardId: 'dash-strike', exec: 'slingshot' };
  drainSounds(battle);

  battle.player.bounceCount = 1;
  PHYSICS_HOOKS.onPlayerBounce(battle, 100, 100);
  battle.player.bounceCount = 2;
  PHYSICS_HOOKS.onPlayerBounce(battle, 200, 100);
  battle.player.bounceCount = 3;
  PHYSICS_HOOKS.onPlayerBounce(battle, 250, 120);

  const [e1, e2] = battle.enemies;
  PHYSICS_HOOKS.onEnemyWallSlam(battle, e1);
  PHYSICS_HOOKS.onEnemyChainCollision(battle, e1, e2);

  const queued = drainSounds(battle);
  assert.ok(queued.includes('bounce'));
  assert.ok(queued.includes('bounce:1'));
  assert.ok(queued.includes('bounce:2'));
  assert.ok(queued.includes('collision'));
  assert.ok(queued.includes('collision:1'));

  setSfxMuted(false);
  assert.equal(isSfxMuted(), false);
  for (const s of queued) playBattleSfx(s);
});

test('storage persists bgmMuted and sfxMuted independently and migrates legacy muted flag', () => {
  const mem = new Map();
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
  };

  try {
    // Legacy user who had muted: true before split
    mem.set('rift_gambit_prefs_v1', JSON.stringify({ muted: true }));
    const migrated = loadPrefs();
    assert.equal(migrated.bgmMuted, true);
    assert.equal(migrated.sfxMuted, true);

    // Independent toggle: BGM OFF, SFX ON
    savePrefs({ ...migrated, bgmMuted: true, sfxMuted: false });
    const split = loadPrefs();
    assert.equal(split.bgmMuted, true);
    assert.equal(split.sfxMuted, false);
    assert.equal(split.muted, false);
  } finally {
    if (prevStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = prevStorage;
  }
});

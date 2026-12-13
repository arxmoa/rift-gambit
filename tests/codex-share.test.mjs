import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattleState, simulateFullDash } from '../src/battle/engine.js';
import { drainSounds } from '../src/battle/fx.js';
import {
  createEmptyCodex,
  getCodexProgress,
  getUnlockedMilestones,
  recordRunToCodex,
  sanitizeCodex,
  syncDiscoveryToCodex,
} from '../src/core/codex.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase } from '../src/core/run-state.js';
import { readRunParamsFromUrl } from '../src/platform/pwa.js';
import { buildChallengeUrl } from '../src/platform/share.js';

function makeVictoryRun(seed, chassisId, overrides = {}) {
  const initial = createInitialRun(seed, { ascension: overrides.ascension || 0 });
  const draft = rollOriginProfile(seed, chassisId, 0, overrides.ascension || 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  const { run } = applyOriginSelection(initial, draft, safe.id);
  return {
    ...run,
    phase: PHASES.VICTORY,
    ...overrides,
  };
}

test('Codex records unique endings, relics, cards, story chains, chassis clears, and unlocks milestones', () => {
  let codex = createEmptyCodex();
  assert.equal(getCodexProgress(codex).overallPct, 0);

  const r1 = makeVictoryRun('RG-CDX-01', 'ronin', {
    ascension: 2,
    endlessDepth: 1,
    relics: ['void-compass', 'lucky-prism', 'momentum-coil', 'ricochet-lens', 'shatter-gauntlet', 'chrono-diode', 'aegis-capacitor', 'kinetic-dynamo'],
    alignment: { order: 6, chaos: 0, rift: 0 },
    storyFlags: ['arc_ghost_ally', 'chain_done:chain-ghost-pilot'],
    stats: { turns: 18, battlesWon: 6, gambitsWon: 3, gambitsLost: 0, perfectTimings: 10, bankShots: 5 },
  });
  codex = recordRunToCodex(codex, r1);

  const r2 = makeVictoryRun('RG-CDX-02', 'volt', {
    ascension: 3,
    alignment: { order: 0, chaos: 6, rift: 0 },
    stats: { turns: 16, battlesWon: 6, gambitsWon: 2, gambitsLost: 1, perfectTimings: 8, bankShots: 2 },
  });
  codex = recordRunToCodex(codex, r2);

  const r3 = makeVictoryRun('RG-CDX-03', 'aegis', {
    alignment: { order: 0, chaos: 0, rift: 6 },
    stats: { turns: 20, battlesWon: 6, gambitsWon: 1, gambitsLost: 1, perfectTimings: 2, bankShots: 1 },
  });
  codex = recordRunToCodex(codex, r3);

  const prog = getCodexProgress(codex);
  assert.equal(prog.endings.count, 3);
  assert.equal(prog.relics.count, 8);
  assert.equal(prog.chains.count, 1);
  assert.equal(codex.bestAscensionCleared, 3);
  assert.equal(codex.bestEndlessDepth, 1);
  assert.equal(codex.totalClears, 3);
  assert.ok(prog.overallPct > 0);

  const milestones = getUnlockedMilestones(codex);
  assert.equal(milestones.every((m) => m.unlocked), true);
});

test('syncDiscoveryToCodex and sanitizeCodex handle partial or malformed payloads safely', () => {
  const clean = sanitizeCodex({ endings: ['ending-order-bastion', 'ending-order-bastion', 123], totalRuns: -5 });
  assert.deepEqual(clean.endings, ['ending-order-bastion']);
  assert.equal(clean.totalRuns, 0);

  const active = makeVictoryRun('RG-CDX-SYNC', 'ronin', {
    phase: PHASES.MAP,
    relics: ['prism-gyro'],
    storyFlags: ['arc_oracle_sight', 'chain_done:chain-rift-oracle'],
  });
  const synced = syncDiscoveryToCodex(clean, active);
  assert.equal(synced.relics.includes('prism-gyro'), true);
  assert.equal(synced.completedChains.includes('chain-rift-oracle'), true);
  assert.equal(synced.totalClears, 0);
});

test('buildChallengeUrl and readRunParamsFromUrl round-trip seed and ascension cleanly', () => {
  const url = buildChallengeUrl('rg-chal-99!', 4, 'https://arxmoa.github.io/rift-gambit/');
  assert.equal(url, 'https://arxmoa.github.io/rift-gambit/?seed=RG-CHAL-99&asc=4');

  const parsed = readRunParamsFromUrl(new URL(url).search);
  assert.equal(parsed.seed, 'RG-CHAL-99');
  assert.equal(parsed.ascension, 4);

  const a0Url = buildChallengeUrl('RG-ZERO-00', 0, 'https://arxmoa.github.io/rift-gambit/');
  assert.equal(a0Url, 'https://arxmoa.github.io/rift-gambit/?seed=RG-ZERO-00');
  assert.equal(readRunParamsFromUrl(new URL(a0Url).search).ascension, null);
});

test('battle state queues pure SFX events for boss warn, dash, and hits without browser AudioContext', () => {
  const run = makeVictoryRun('RG-SFX-01', 'ronin', { phase: PHASES.MAP, activeNodeType: 'boss' });
  const inBattle = transitionPhase(run, PHASES.BATTLE, '보스 교전');
  const battle = createBattleState(inBattle, { nodeType: 'boss', timingAssist: false });

  const startSounds = drainSounds(battle);
  assert.equal(startSounds.includes('boss-warn'), true);
  assert.equal(drainSounds(battle).length, 0);

  const target = battle.enemies[0];
  simulateFullDash(battle, target.x - battle.player.x, target.y - battle.player.y, 0.9);
  const actionSounds = drainSounds(battle);
  assert.equal(actionSounds.includes('dash'), true);
  assert.equal(actionSounds.includes('hit'), true);
});

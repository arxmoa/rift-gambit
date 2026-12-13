import assert from 'node:assert/strict';
import test from 'node:test';
import { pickEventForNode, resolveEventChoice } from '../src/core/gambit.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';
import {
  addStoryFlags,
  evaluateChronicleProfile,
  getChainState,
  getPendingStorySequels,
  hasStoryFlag,
} from '../src/core/story.js';
import { STORY_CHAINS, getFlagLabel, getStoryChainById } from '../src/data/story-chains.js';

function startMappedRun(seed = 'RG-ST07-01', chassisId = 'ronin') {
  const initial = createInitialRun(seed);
  const draft = rollOriginProfile(seed, chassisId, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safe.id).run;
}

test('STORY_CHAINS defines 10 complete branching story chains with distinct IDs and Korean flag labels', () => {
  assert.equal(STORY_CHAINS.length, 10);
  const ids = new Set(STORY_CHAINS.map((c) => c.id));
  assert.equal(ids.size, 10);

  for (const chain of STORY_CHAINS) {
    assert.equal(chain.prelude.stage, 1);
    assert.equal(chain.sequelSuccess.stage, 2);
    assert.equal(chain.sequelSuccess.branch, 'success');
    assert.equal(chain.sequelFail.stage, 2);
    assert.equal(chain.sequelFail.branch, 'fail');
    assert.notEqual(getFlagLabel(chain.successFlag), chain.successFlag);
    assert.notEqual(getFlagLabel(chain.failFlag), chain.failFlag);
  }
});

test('prelude gambit branches deterministically into either success sequel or fail sequel', () => {
  const chain = getStoryChainById('chain-ghost-pilot');
  let sawSuccessBranch = false;
  let sawFailBranch = false;

  for (let i = 0; i < 60 && (!sawSuccessBranch || !sawFailBranch); i += 1) {
    const run = startMappedRun(`RG-BRN-${String(i).padStart(4, '0')}`, 'volt');
    const inEvent = transitionPhase(run, PHASES.EVENT, '연쇄 발단');
    const { run: after, outcome } = resolveEventChoice(inEvent, chain.prelude, 'rescue-box');
    assert.equal(validateRunState(after), true);
    assert.equal(outcome.storyOpened, true);

    const state = getChainState(after, chain);
    assert.equal(state.status, 'pending_sequel');
    if (outcome.tier === 'fail') {
      sawFailBranch = true;
      assert.equal(hasStoryFlag(after, chain.failFlag), true);
      assert.equal(state.branch, 'fail');
      assert.equal(state.sequel.id, chain.sequelFail.id);
    } else {
      sawSuccessBranch = true;
      assert.equal(hasStoryFlag(after, chain.successFlag), true);
      assert.equal(state.branch, 'success');
      assert.equal(state.sequel.id, chain.sequelSuccess.id);
    }
  }

  assert.equal(sawSuccessBranch, true);
  assert.equal(sawFailBranch, true);
});

test('pending story sequel is prioritized by pickEventForNode and completing Stage 2 marks chain done', () => {
  const chain = getStoryChainById('chain-rift-oracle');
  let run = startMappedRun('RG-SEQ-77', 'ronin');
  run = addStoryFlags(run, [chain.successFlag]).run;
  run = { ...run, sector: 2, floor: 4 };

  const pending = getPendingStorySequels(run);
  assert.equal(pending.length, 1);
  assert.equal(pending[0].event.id, chain.sequelSuccess.id);

  // Across a few floors in Sector 2, pickEventForNode reliably surfaces the unlocked sequel
  let surfaced = null;
  for (let f = 1; f <= 6; f += 1) {
    const picked = pickEventForNode({ ...run, floor: f });
    if (picked.id === chain.sequelSuccess.id) {
      surfaced = picked;
      break;
    }
  }
  assert.ok(surfaced, 'unlocked story sequel should surface on ? nodes');

  const inSequel = transitionPhase(run, PHASES.EVENT, '후속 진입');
  const { run: resolved } = resolveEventChoice(inSequel, surfaced, surfaced.choices[0].id);
  assert.equal(hasStoryFlag(resolved, `chain_done:${chain.id}`), true);
  assert.equal(getChainState(resolved, chain).status, 'completed');

  const profile = evaluateChronicleProfile(resolved);
  assert.equal(profile.activeChains.length, 0);
  assert.equal(profile.completedChains.length, 1);
  assert.equal(profile.storyArcFlags.includes('arc_oracle_sight'), true);
});

test('safe choice on prelude closes chain cleanly without leaving dangling pending sequels', () => {
  const chain = getStoryChainById('chain-black-ledger');
  const run = startMappedRun('RG-SAFE-CL', 'aegis');
  const inEvent = transitionPhase(run, PHASES.EVENT, '원장');
  const { run: after, outcome } = resolveEventChoice(inEvent, chain.prelude, 'send-audit');

  assert.equal(outcome.storyOpened, false);
  assert.equal(getChainState(after, chain).status, 'completed');
  assert.equal(getPendingStorySequels(after).length, 0);
});

test('evaluateChronicleProfile tracks 3 alignment axes and tier thresholds accurately', () => {
  const base = startMappedRun('RG-PROF-01', 'ronin');

  const balanced = evaluateChronicleProfile({ ...base, alignment: { order: 1, chaos: 1, rift: 1 } });
  assert.equal(balanced.dominantAxis, 'balanced');
  assert.equal(balanced.tier, 0);

  const orderMid = evaluateChronicleProfile({ ...base, alignment: { order: 4, chaos: 1, rift: 0 } });
  assert.equal(orderMid.dominantAxis, 'order');
  assert.equal(orderMid.tier, 1);

  const riftHigh = evaluateChronicleProfile({ ...base, alignment: { order: 1, chaos: 2, rift: 7 } });
  assert.equal(riftHigh.dominantAxis, 'rift');
  assert.equal(riftHigh.tier, 2);
  assert.equal(riftHigh.tierLabel, '운명 고착');
});

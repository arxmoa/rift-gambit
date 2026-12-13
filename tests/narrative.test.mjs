import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattleState } from '../src/battle/engine.js';
import {
  getChapterGoal,
  getPendingStoryScene,
  getStoryModeMods,
  resolveStoryScene,
} from '../src/core/narrative.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';
import { CHARACTERS, getPilotCharacter } from '../src/data/characters.js';
import { getMapChatter } from '../src/data/story-epilogues.js';

function startRun(seed, chassisId, storyMode = true) {
  const initial = createInitialRun(seed, { storyMode });
  const draft = rollOriginProfile(seed, chassisId, 0, 0);
  const safe = draft.pacts.find((p) => p.kind === 'safe');
  return applyOriginSelection(initial, draft, safe.id).run;
}

test('character cast defines 3 pilots with names/backstories plus NOVA, signal, and 3 sector bosses', () => {
  assert.ok(Object.keys(CHARACTERS).length >= 8);
  for (const id of ['ronin', 'volt', 'aegis']) {
    const pc = getPilotCharacter(id);
    assert.ok(pc.pilotName.length > 0);
    assert.ok(pc.backstory.length > 20);
    assert.ok(pc.tagline.length > 10);
  }
});

test('Prologue triggers on Sector 1 floor 0, applies story choice rewards, and marks scene seen', () => {
  const run = startRun('RG-STORY-01', 'ronin', true);
  const prologue = getPendingStoryScene(run);
  assert.ok(prologue);
  assert.equal(prologue.id, 'main-prologue');
  assert.equal(prologue.choices.length, 3);
  assert.ok(prologue.lines.some((l) => l.speaker === 'ronin'));

  const creditsBefore = run.economy.credits;
  const { run: after } = resolveStoryScene(run, prologue, 'oath-chaos');
  assert.equal(validateRunState(after), true);
  assert.equal(after.seenStoryIds.includes('main-prologue'), true);
  assert.equal(after.alignment.chaos, run.alignment.chaos + 2);
  assert.equal(after.economy.credits, creditsBefore + 35);
  assert.equal(after.storyFlags.includes('oath_chaos'), true);
  assert.equal(getPendingStoryScene(after), null, 'prologue must not replay once seen');
});

test('Act 2, Act 3, Boss 1~3 confrontations, and Ending Theater trigger cleanly across a full 3-act run', () => {
  let run = startRun('RG-STORY-02', 'volt', true);

  // Act 2 intro
  const act2Run = { ...run, sector: 2, floor: 0, seenStoryIds: ['main-prologue'] };
  const act2 = getPendingStoryScene(act2Run);
  assert.equal(act2.id, 'main-act-2');
  assert.equal(act2.choices.length, 3);
  assert.ok(getChapterGoal(act2Run).actLabel.includes('제2막'));

  // Boss 2 dialogue adapts to dominant alignment
  const boss2Order = getPendingStoryScene(
    transitionPhase({ ...act2Run, activeNodeType: 'boss', alignment: { order: 5, chaos: 0, rift: 0 } }, PHASES.BATTLE)
  );
  const boss2Chaos = getPendingStoryScene(
    transitionPhase({ ...act2Run, activeNodeType: 'boss', alignment: { order: 0, chaos: 5, rift: 0 } }, PHASES.BATTLE)
  );
  assert.equal(boss2Order.id, 'boss-intro-2');
  assert.notEqual(boss2Order.lines[0].text, boss2Chaos.lines[0].text);

  // Act 3 intro + Final Boss confrontation with pre-battle choice
  const act3Run = { ...run, sector: 3, floor: 0, seenStoryIds: ['main-prologue', 'main-act-2'] };
  const act3 = getPendingStoryScene(act3Run);
  assert.equal(act3.id, 'main-act-3');

  const boss3Run = transitionPhase({ ...act3Run, activeNodeType: 'boss' }, PHASES.BATTLE);
  const boss3 = getPendingStoryScene(boss3Run);
  assert.equal(boss3.id, 'boss-intro-3');
  assert.equal(boss3.choices.length, 3);
  const { run: afterBoss3Choice } = resolveStoryScene(boss3Run, boss3, 'omega-overdrive');
  assert.equal(afterBoss3Choice.pilot.baseDashDamage, boss3Run.pilot.baseDashDamage + 2);
  assert.equal(getPendingStoryScene(afterBoss3Choice), null);

  // Victory Ending Theater
  const victoryRun = { ...run, phase: PHASES.VICTORY, alignment: { order: 6, chaos: 0, rift: 0 } };
  const epilogue = getPendingStoryScene(victoryRun);
  assert.ok(epilogue && epilogue.id.startsWith('ending-theater-'));
  assert.ok(epilogue.lines.length >= 4);
  const { run: afterEpilogue } = resolveStoryScene(victoryRun, epilogue, null);
  assert.equal(getPendingStoryScene(afterEpilogue), null);
});

test('Story Mode simplifies combat (enemy HP -20%, auto shield +3, timing OFF) while Tactical Mode stays unchanged', () => {
  const storyRun = transitionPhase(startRun('RG-MODE-01', 'aegis', true), PHASES.BATTLE);
  const tacticalRun = transitionPhase(startRun('RG-MODE-01', 'aegis', false), PHASES.BATTLE);

  assert.equal(getStoryModeMods(storyRun).enemyHpMult, 0.8);
  assert.equal(getStoryModeMods(tacticalRun).enemyHpMult, 1.0);

  const bStory = createBattleState(storyRun, { timingAssist: true });
  const bTactical = createBattleState(tacticalRun, { timingAssist: true });

  assert.ok(bStory.enemies[0].maxHp < bTactical.enemies[0].maxHp);
  assert.equal(bStory.player.shield, bTactical.player.shield + 3);
  assert.equal(bStory.timingAssist, false);
  assert.equal(bTactical.timingAssist, true);

  const chatter = getMapChatter(startRun('RG-CHAT-01', 'aegis', true));
  assert.ok(chatter.text.length > 5);
});

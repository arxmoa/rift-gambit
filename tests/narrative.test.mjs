import assert from 'node:assert/strict';
import test from 'node:test';
import { BATTLE_PHASES, createBattleState } from '../src/battle/engine.js';
import { resolveEventChoice } from '../src/core/gambit.js';
import {
  getChapterGoal,
  getPendingStoryScene,
  getStoryModeMods,
  resolveStoryScene,
} from '../src/core/narrative.js';
import { applyOriginSelection, rollOriginProfile } from '../src/core/origin.js';
import { enterBattleReward, generateCardChoices } from '../src/core/rewards.js';
import { PHASES, createInitialRun, transitionPhase, validateRunState } from '../src/core/run-state.js';
import { buildShopInventory } from '../src/core/shop.js';
import {
  STORY_CORE_CARD_IDS,
  getCardById,
  getRewardCardPool,
  isStoryCoreCard,
} from '../src/data/cards.js';
import { CHARACTERS, getPilotCharacter } from '../src/data/characters.js';
import { CHASSIS_LIST } from '../src/data/chassis.js';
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
  const run = startRun('RG-STORY-02', 'volt', true);

  const act2Run = { ...run, sector: 2, floor: 0, seenStoryIds: ['main-prologue'] };
  const act2 = getPendingStoryScene(act2Run);
  assert.equal(act2.id, 'main-act-2');
  assert.equal(act2.choices.length, 3);
  assert.ok(getChapterGoal(act2Run).actLabel.includes('제2막'));

  const boss2Order = getPendingStoryScene(
    transitionPhase({ ...act2Run, activeNodeType: 'boss', alignment: { order: 5, chaos: 0, rift: 0 } }, PHASES.BATTLE)
  );
  const boss2Chaos = getPendingStoryScene(
    transitionPhase({ ...act2Run, activeNodeType: 'boss', alignment: { order: 0, chaos: 5, rift: 0 } }, PHASES.BATTLE)
  );
  assert.equal(boss2Order.id, 'boss-intro-2');
  assert.notEqual(boss2Order.lines[0].text, boss2Chaos.lines[0].text);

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

test('Story Mode core card pool curates 15-16 intuitive cards per chassis with balanced 3-card rewards, shop, and events', () => {
  const excludedComplexIds = ['adrenaline-burn', 'gambit-flip', 'loaded-jackpot', 'shield-cannon', 'corner-execution'];

  for (const id of STORY_CORE_CARD_IDS) {
    assert.ok(getCardById(id), `STORY_CORE_CARD_IDS contains unknown card ${id}`);
  }

  for (const ch of CHASSIS_LIST) {
    const storyPool = getRewardCardPool(ch.id, { storyMode: true });
    const fullPool = getRewardCardPool(ch.id, { storyMode: false });

    assert.ok(storyPool.length >= 15 && storyPool.length <= 16, `${ch.id} story pool size ${storyPool.length}`);
    assert.ok(fullPool.length >= 25, `${ch.id} full tactical pool should remain intact`);
    assert.ok(storyPool.filter((c) => c.rarity === 'rare').length >= 2, `${ch.id} story pool needs >=2 rare cards`);

    for (const badId of excludedComplexIds) {
      assert.equal(storyPool.some((c) => c.id === badId), false, `${badId} should be excluded in story mode`);
    }

    // Balanced 3-card draft guarantees >=1 attack, >=1 instant, and >=1 chassis-specific card
    for (let i = 0; i < 15; i += 1) {
      const picks = generateCardChoices(`RG-BAL-${i}`, `r:${ch.id}:${i}`, ch.id, 3, { storyMode: true });
      assert.equal(picks.length, 3);
      assert.equal(new Set(picks).size, 3);
      const defs = picks.map((cid) => getCardById(cid));
      assert.ok(defs.every((d) => isStoryCoreCard(d.id)));
      assert.ok(defs.some((d) => d.exec === 'slingshot' || d.exec === 'aim-shot'));
      assert.ok(defs.some((d) => d.exec === 'instant'));
      assert.ok(defs.some((d) => d.owner === ch.id));
    }
  }

  // Battle reward, Shop inventory, and Event addCard all stay inside story core pool
  const storyRun = startRun('RG-STPOOL-01', 'volt', true);
  const inBattle = transitionPhase(storyRun, PHASES.BATTLE, '보상 풀 검증');
  const battle = createBattleState(inBattle);
  battle.phase = BATTLE_PHASES.VICTORY;
  const rewarded = enterBattleReward(inBattle, battle);
  assert.ok(rewarded.pendingReward.cardChoices.every((cid) => isStoryCoreCard(cid)));

  for (let floor = 1; floor <= 6; floor += 1) {
    const inv = buildShopInventory({ ...storyRun, floor });
    assert.ok(inv.cards.every((item) => isStoryCoreCard(item.cardId)));
    assert.notEqual(inv.upgrade.id, 'upg-timing', 'story mode shop should skip timing upgrade');
  }

  const fakeEvent = {
    id: 'test-card-grant',
    title: '보급 상자',
    prompt: '테스트',
    choices: [{ id: 'take', label: '회수', kind: 'safe', desc: '희귀 카드 획득', effect: { addCard: 'rare' } }],
  };
  const inEvent = transitionPhase(storyRun, PHASES.EVENT, '사건 카드 테스트');
  const { run: afterEvent } = resolveEventChoice(inEvent, fakeEvent, 'take');
  const addedCardId = afterEvent.deck[afterEvent.deck.length - 1];
  assert.equal(isStoryCoreCard(addedCardId), true);
  assert.equal(getCardById(addedCardId).rarity, 'rare');
});

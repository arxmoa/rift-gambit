import { createBattleState } from './battle/engine.js';
import { recordRunToCodex, syncDiscoveryToCodex } from './core/codex.js';
import { clampAscension, enterEndlessAbyss } from './core/endgame.js';
import { pickEventForNode, resolveEventChoice } from './core/gambit.js';
import { ensureSectorMap, selectMapNode } from './core/map-gen.js';
import { getPendingStoryScene, resolveStoryScene } from './core/narrative.js';
import { applyOnboardingDismiss, shouldShowOnboarding } from './core/onboarding.js';
import { applyOriginSelection, rollOriginProfile } from './core/origin.js';
import { applyRestAction, enterBattleReward, resolveBattleReward } from './core/rewards.js';
import { generateSeed, sanitizeSeed } from './core/rng.js';
import { PHASES, createInitialRun, transitionPhase } from './core/run-state.js';
import { buildShopInventory, purchaseShopItem } from './core/shop.js';
import * as Audio from './platform/audio.js';
import * as Bgm from './platform/bgm.js';
import { initPwa, readRunParamsFromUrl } from './platform/pwa.js';
import { copyChallengeLink, shareOrDownloadPoster } from './platform/share.js';
import * as Store from './platform/storage.js';
import { createBattleController, getBattleElements } from './ui/battle-view.js';
import { getCodexElements, renderCodexScreen } from './ui/codex-view.js';
import { renderEventOutcomeView, renderEventView, renderShopView } from './ui/event-shop-view.js';
import { createGuideController, getGuideElements } from './ui/guide-view.js';
import { getMapElements, renderMapScreen } from './ui/map-view.js';
import { getNodeElements, renderOutcomeView, renderRestView, renderRewardView } from './ui/node-view.js';
import { createOnboardingController, getOnboardingElements } from './ui/onboarding-view.js';
import { getOriginElements, renderOriginScreen } from './ui/origin-view.js';
import { getShellElements, renderTitleScreen, showPwaNotice, showTitleToast } from './ui/shell-view.js';
import { createStoryController, getStoryElements } from './ui/story-view.js';

const shellEls = getShellElements();
const codexEls = getCodexElements();
const originEls = getOriginElements();
const mapEls = getMapElements();
const nodeEls = getNodeElements();
const battleEls = getBattleElements();

let prefs = Store.loadPrefs();
let meta = Store.loadMeta();
let codex = Store.loadCodex();
let activeRun = Store.loadRun();
let originSession = null;
let restUiState = { showPurgeList: false };
let shopSession = null;
let pendingEventOutcome = null;
let codexTab = 'endings';

Audio.setSfxMuted(prefs.sfxMuted);
Bgm.setBgmMuted(prefs.bgmMuted);
const urlParams = readRunParamsFromUrl();
if (urlParams.ascension !== null) {
  prefs = { ...prefs, ascension: urlParams.ascension, storyMode: false };
  Store.savePrefs(prefs);
}

const tapAudio = () => { Audio.unlockAudio(); Audio.playUiTap(); };

function toggleBgm() {
  Audio.unlockAudio();
  prefs = { ...prefs, bgmMuted: !prefs.bgmMuted };
  Bgm.setBgmMuted(prefs.bgmMuted);
  Store.savePrefs(prefs);
  Audio.playUiTap();
  if (!shellEls.titleScreen.hidden) renderTitle();
  guideController.syncAudioButtons();
}

function toggleSfx() {
  prefs = { ...prefs, sfxMuted: !prefs.sfxMuted };
  Audio.setSfxMuted(prefs.sfxMuted);
  Store.savePrefs(prefs);
  if (!prefs.sfxMuted) tapAudio();
  if (!shellEls.titleScreen.hidden) renderTitle();
  guideController.syncAudioButtons();
}

const guideController = createGuideController(getGuideElements(), {
  onTap: tapAudio,
  getAudioState: () => ({ bgmMuted: prefs.bgmMuted, sfxMuted: prefs.sfxMuted }),
  onToggleBgm: toggleBgm,
  onToggleSfx: toggleSfx,
});

const storyController = createStoryController(getStoryElements(), {
  onTap: tapAudio,
  onVoiceBlip(speakerId, stepIdx) { Audio.playVoiceBlip(speakerId, stepIdx); },
});

const battleController = createBattleController(battleEls, {
  initialAimMode: prefs.aimMode,
  initialTimingAssist: prefs.timingAssist,
  onAimModeChange(nextMode) { prefs = { ...prefs, aimMode: nextMode }; Store.savePrefs(prefs); },
  onTimingAssistChange(nextAssist) { prefs = { ...prefs, timingAssist: nextAssist }; Store.savePrefs(prefs); },
  onComplete(finishedBattle) {
    if (!activeRun) return openTitle();
    commitAndRoute(enterBattleReward(activeRun, finishedBattle));
  },
});

const onboardingController = createOnboardingController(getOnboardingElements(), {
  onTap: tapAudio,
  getPrefs: () => prefs,
  onPrefsChange(patch) { prefs = { ...prefs, ...patch }; Store.savePrefs(prefs); battleController.syncPrefs(prefs); },
  onReplayFromGuide() { guideController.close(); },
  onDismiss({ dontShowAgain }) { prefs = applyOnboardingDismiss(prefs, { dontShowAgain }); Store.savePrefs(prefs); },
});

function hideAllScreens() {
  shellEls.titleScreen.hidden = true;
  codexEls.screen.hidden = true;
  originEls.originScreen.hidden = true;
  mapEls.screen.hidden = true;
  nodeEls.screen.hidden = true;
  storyController.close();
  battleController.stop();
}

function renderTitle(toastMsg = '') {
  const seed = shellEls.seedInput.value || urlParams.seed || (activeRun ? activeRun.seed : generateSeed());
  renderTitleScreen(shellEls, activeRun, seed, {
    ascension: prefs.ascension,
    meta,
    codex,
    bgmMuted: prefs.bgmMuted,
    sfxMuted: prefs.sfxMuted,
    storyMode: prefs.storyMode,
  });
  showTitleToast(shellEls, toastMsg);
}

function openTitle(toastMsg = '') {
  hideAllScreens();
  pendingEventOutcome = null;
  Bgm.setBgmTheme('ambient');
  renderTitle(toastMsg);
}

function openCodex() {
  hideAllScreens();
  Bgm.setBgmTheme('ambient');
  renderCodexScreen(codexEls, codex, codexTab, (nextTab) => { Audio.playUiTap(); codexTab = nextTab; openCodex(); });
}

function startFreshRun(rawSeed) {
  const seed = sanitizeSeed(rawSeed) || generateSeed();
  shellEls.seedInput.value = seed;
  const effectiveAsc = prefs.storyMode ? 0 : prefs.ascension;
  activeRun = createInitialRun(seed, { ascension: effectiveAsc, storyMode: prefs.storyMode });
  Store.saveRun(activeRun);
  const draft = rollOriginProfile(activeRun.seed, 'ronin', 0, effectiveAsc);
  originSession = { chassisId: 'ronin', rerollIndex: 0, draft, selectedPactId: draft.pacts[0].id };
  routeActiveRun();
}

function openOriginRoll() {
  if (!activeRun || activeRun.phase !== PHASES.ORIGIN_ROLL) return;
  hideAllScreens();
  Bgm.setBgmTheme('ambient');
  if (!originSession || originSession.draft.seed !== activeRun.seed) {
    const rIdx = activeRun.economy.rerolls > 0 ? 0 : 1;
    const draft = rollOriginProfile(activeRun.seed, 'ronin', rIdx, activeRun.ascension || 0);
    originSession = { chassisId: 'ronin', rerollIndex: rIdx, draft, selectedPactId: draft.pacts[0].id };
  }
  renderOriginScreen(originEls, originSession.draft, {
    rerollsLeft: activeRun.economy.rerolls,
    selectedPactId: originSession.selectedPactId,
    storyMode: Boolean(activeRun.storyMode),
    onSelectChassis(nextChassisId) {
      Audio.playUiTap();
      const prevKind = originSession.draft.pacts.find((p) => p.id === originSession.selectedPactId)?.kind;
      const nextDraft = rollOriginProfile(activeRun.seed, nextChassisId, originSession.rerollIndex, activeRun.ascension || 0);
      const matched = nextDraft.pacts.find((p) => p.kind === prevKind) || nextDraft.pacts[0];
      originSession = { chassisId: nextChassisId, rerollIndex: originSession.rerollIndex, draft: nextDraft, selectedPactId: matched.id };
      openOriginRoll();
    },
    onSelectPact(pactId) { Audio.playUiTap(); originSession = { ...originSession, selectedPactId: pactId }; openOriginRoll(); },
  });
}

function renderOutcomeScreen(endedRun) {
  meta = Store.recordRunMeta(endedRun);
  codex = recordRunToCodex(codex, endedRun);
  Store.saveCodex(codex);
  Bgm.setBgmTheme('story');
  if (endedRun.phase === PHASES.VICTORY) Audio.playVictory();
  else Audio.playDefeat();
  if (endedRun.phase === PHASES.DEFEAT) { Store.clearRun(); activeRun = null; }

  renderOutcomeView(nodeEls, endedRun, {
    onEnterEndless: endedRun.phase === PHASES.VICTORY ? () => { Audio.playUiTap(); commitAndRoute(enterEndlessAbyss(endedRun)); } : null,
    async onSharePoster(r, end) {
      Audio.playUiTap();
      const res = await shareOrDownloadPoster(r, end);
      return res.ok ? (res.mode === 'share' ? '결과 포스터를 공유했습니다.' : `포스터 PNG 저장 완료 (rift-gambit-${r.seed}.png)`) : '포스터 생성 실패';
    },
    async onCopySeed(r) {
      Audio.playUiTap();
      const res = await copyChallengeLink(r.seed, r.ascension || 0);
      return res.ok ? `챌린지 링크 복사됨: ${res.url}` : res.url;
    },
    onNewRun() { Store.clearRun(); startFreshRun(generateSeed()); },
    onTitle() { Store.clearRun(); activeRun = null; openTitle(); },
  });
}

function routeActiveRun() {
  if (!activeRun) return openTitle();
  if (activeRun.phase === PHASES.ORIGIN_ROLL) return openOriginRoll();
  hideAllScreens();

  if (pendingEventOutcome) {
    Bgm.setBgmTheme('ambient');
    renderEventOutcomeView(nodeEls, pendingEventOutcome, () => { Audio.playUiTap(); pendingEventOutcome = null; routeActiveRun(); });
    return;
  }

  const storyScene = getPendingStoryScene(activeRun);
  if (storyScene) {
    Bgm.setBgmTheme(Bgm.resolveBgmTheme({ storySceneId: storyScene.id }));
    storyController.open(storyScene, (doneScene, choiceId) => {
      const { run } = resolveStoryScene(activeRun, doneScene, choiceId);
      commitAndRoute(run);
    });
    return;
  }

  Bgm.setBgmTheme(Bgm.resolveBgmTheme({ phase: activeRun.phase, nodeType: activeRun.activeNodeType }));

  if (activeRun.phase === PHASES.MAP) {
    activeRun = ensureSectorMap(activeRun);
    Store.saveRun(activeRun);
    renderMapScreen(mapEls, activeRun, (nodeId) => {
      Audio.playUiTap();
      restUiState = { showPurgeList: false };
      shopSession = null;
      commitAndRoute(selectMapNode(activeRun, nodeId));
    });
    return;
  }
  if (activeRun.phase === PHASES.BATTLE) {
    const useTiming = activeRun.storyMode ? false : prefs.timingAssist;
    battleController.syncPrefs({ timingAssist: useTiming, aimMode: prefs.aimMode });
    battleController.start(
      createBattleState(activeRun, {
        timingAssist: useTiming,
        strictDeck: true,
        animateEnemyTurn: true,
        nodeType: activeRun.activeNodeType || 'battle',
      })
    );
    return;
  }
  if (activeRun.phase === PHASES.REWARD && activeRun.pendingReward) {
    renderRewardView(nodeEls, activeRun, {
      onPickCard: (cardId) => { Audio.playShopBuy(); commitAndRoute(resolveBattleReward(activeRun, cardId)); },
      onSkip: () => { Audio.playUiTap(); commitAndRoute(resolveBattleReward(activeRun, null)); },
    });
    return;
  }
  if (activeRun.phase === PHASES.REST) {
    renderRestView(nodeEls, activeRun, restUiState, {
      onHeal: () => { Audio.playShopBuy(); commitAndRoute(applyRestAction(activeRun, 'heal')); },
      onReinforce: () => { Audio.playShopBuy(); commitAndRoute(applyRestAction(activeRun, 'reinforce')); },
      onTogglePurge(flag) { Audio.playUiTap(); restUiState = { showPurgeList: flag }; routeActiveRun(); },
      onPurgeCard(deckIndex) { Audio.playUiTap(); restUiState = { showPurgeList: false }; commitAndRoute(applyRestAction(activeRun, 'purge', { deckIndex })); },
    });
    return;
  }
  if (activeRun.phase === PHASES.SHOP) {
    const shopKey = `${activeRun.sector}-${activeRun.floor}`;
    if (!shopSession || shopSession.key !== shopKey) {
      shopSession = { key: shopKey, inventory: buildShopInventory(activeRun), boughtKeys: new Set(), showPurgeDeck: false };
    }
    renderShopView(nodeEls, activeRun, shopSession, {
      onBuy(action, key) { const res = purchaseShopItem(activeRun, action); if (res.ok) { Audio.playShopBuy(); shopSession.boughtKeys.add(key); commitAndRoute(res.run); } },
      onToggleDeckPurge(flag) { Audio.playUiTap(); shopSession.showPurgeDeck = flag; routeActiveRun(); },
      onPurgeDeckCard(deckIndex) {
        const res = purchaseShopItem(activeRun, { kind: 'purge-card', deckIndex });
        shopSession.showPurgeDeck = false;
        if (res.ok) { Audio.playShopBuy(); shopSession.boughtKeys.add('purge-deck'); commitAndRoute(res.run); }
        else routeActiveRun();
      },
      onLeave() { Audio.playUiTap(); shopSession = null; commitAndRoute(transitionPhase(activeRun, PHASES.MAP, '상점을 떠나 분기 맵으로 복귀했습니다.')); },
    });
    return;
  }
  if (activeRun.phase === PHASES.EVENT) {
    const event = pickEventForNode(activeRun);
    renderEventView(nodeEls, activeRun, event, (choiceId) => {
      const { run, outcome } = resolveEventChoice(activeRun, event, choiceId);
      Audio.playGambit(outcome.tier);
      pendingEventOutcome = outcome;
      commitAndRoute(run);
    });
    return;
  }
  if (activeRun.phase === PHASES.VICTORY || activeRun.phase === PHASES.DEFEAT) {
    renderOutcomeScreen(activeRun);
    return;
  }
  openTitle();
}

function commitAndRoute(nextRun) {
  activeRun = nextRun;
  codex = syncDiscoveryToCodex(codex, activeRun);
  Store.saveCodex(codex);
  if (activeRun.phase !== PHASES.VICTORY && activeRun.phase !== PHASES.DEFEAT) Store.saveRun(activeRun);
  routeActiveRun();
}

shellEls.btnModeStory.addEventListener('click', () => { tapAudio(); prefs = { ...prefs, storyMode: true }; Store.savePrefs(prefs); renderTitle(); });
shellEls.btnModeTactical.addEventListener('click', () => { tapAudio(); prefs = { ...prefs, storyMode: false }; Store.savePrefs(prefs); renderTitle(); });
shellEls.btnRandomSeed.addEventListener('click', () => { tapAudio(); shellEls.seedInput.value = generateSeed(); });
shellEls.btnAscPrev.addEventListener('click', () => { tapAudio(); prefs = { ...prefs, ascension: clampAscension(prefs.ascension - 1) }; Store.savePrefs(prefs); renderTitle(); });
shellEls.btnAscNext.addEventListener('click', () => { tapAudio(); prefs = { ...prefs, ascension: clampAscension(prefs.ascension + 1) }; Store.savePrefs(prefs); renderTitle(); });
shellEls.btnOpenCodex.addEventListener('click', () => { tapAudio(); openCodex(); });
codexEls.btnClose.addEventListener('click', () => { Audio.playUiTap(); openTitle(); });
shellEls.btnNewRun.addEventListener('click', () => { tapAudio(); startFreshRun(shellEls.seedInput.value); });
shellEls.btnResumeRun.addEventListener('click', () => { tapAudio(); routeActiveRun(); });
shellEls.btnToggleBgm.addEventListener('click', toggleBgm);
shellEls.btnToggleSfx.addEventListener('click', toggleSfx);

shellEls.btnShareSeed.addEventListener('click', async () => {
  tapAudio();
  const seed = sanitizeSeed(shellEls.seedInput.value) || generateSeed();
  shellEls.seedInput.value = seed;
  const res = await copyChallengeLink(seed, prefs.storyMode ? 0 : prefs.ascension);
  showTitleToast(shellEls, res.ok ? `챌린지 링크 복사 완료! (${seed})` : res.url);
});

originEls.btnReroll.addEventListener('click', () => {
  if (!activeRun || !originSession || activeRun.economy.rerolls <= 0) return;
  Audio.playUiTap();
  activeRun = { ...activeRun, economy: { ...activeRun.economy, rerolls: 0 } };
  Store.saveRun(activeRun);
  const nextDraft = rollOriginProfile(activeRun.seed, originSession.chassisId, 1, activeRun.ascension || 0);
  originSession = { chassisId: originSession.chassisId, rerollIndex: 1, draft: nextDraft, selectedPactId: nextDraft.pacts[0].id };
  openOriginRoll();
});

originEls.btnConfirm.addEventListener('click', () => {
  if (!activeRun || !originSession) return;
  const { run, pactOutcome } = applyOriginSelection(activeRun, originSession.draft, originSession.selectedPactId);
  Audio.playGambit(pactOutcome.kind === 'gambit' ? (pactOutcome.success ? 'success' : 'fail') : 'success');
  originSession = null;
  commitAndRoute(run);
});

originEls.btnBack.addEventListener('click', () => { Audio.playUiTap(); openTitle(); });
mapEls.btnTitle.addEventListener('click', () => { Audio.playUiTap(); openTitle(); });
mapEls.btnAbandon.addEventListener('click', () => { Audio.playUiTap(); Store.clearRun(); activeRun = null; originSession = null; pendingEventOutcome = null; openTitle(); });

initPwa((msg) => showPwaNotice(shellEls, msg));
openTitle(urlParams.seed ? `챌린지 시드 로드됨: ${urlParams.seed}` : '');
if (shouldShowOnboarding(prefs, activeRun, codex)) onboardingController.open(0);

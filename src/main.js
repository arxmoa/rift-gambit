import { createBattleState } from './battle/engine.js';
import { recordRunToCodex, syncDiscoveryToCodex } from './core/codex.js';
import { clampAscension, enterEndlessAbyss } from './core/endgame.js';
import { pickEventForNode, resolveEventChoice } from './core/gambit.js';
import { ensureSectorMap, selectMapNode } from './core/map-gen.js';
import { applyOriginSelection, rollOriginProfile } from './core/origin.js';
import { applyRestAction, enterBattleReward, resolveBattleReward } from './core/rewards.js';
import { generateSeed, sanitizeSeed } from './core/rng.js';
import { PHASES, createInitialRun, transitionPhase } from './core/run-state.js';
import { buildShopInventory, purchaseShopItem } from './core/shop.js';
import {
  playDefeat,
  playGambit,
  playShopBuy,
  playUiTap,
  playVictory,
  setMuted,
  unlockAudio,
} from './platform/audio.js';
import { initPwa, readRunParamsFromUrl } from './platform/pwa.js';
import { copyChallengeLink, shareOrDownloadPoster } from './platform/share.js';
import {
  clearRun,
  loadCodex,
  loadMeta,
  loadPrefs,
  loadRun,
  recordRunMeta,
  saveCodex,
  savePrefs,
  saveRun,
} from './platform/storage.js';
import { createBattleController, getBattleElements } from './ui/battle-view.js';
import { getCodexElements, renderCodexScreen } from './ui/codex-view.js';
import { renderEventOutcomeView, renderEventView, renderShopView } from './ui/event-shop-view.js';
import { getMapElements, renderMapScreen } from './ui/map-view.js';
import { getNodeElements, renderOutcomeView, renderRestView, renderRewardView } from './ui/node-view.js';
import { getOriginElements, renderOriginScreen } from './ui/origin-view.js';
import { getShellElements, renderTitleScreen, showPwaNotice, showTitleToast } from './ui/shell-view.js';

const shellEls = getShellElements();
const codexEls = getCodexElements();
const originEls = getOriginElements();
const mapEls = getMapElements();
const nodeEls = getNodeElements();
const battleEls = getBattleElements();

let prefs = loadPrefs();
let meta = loadMeta();
let codex = loadCodex();
let activeRun = loadRun();
let originSession = null;
let restUiState = { showPurgeList: false };
let shopSession = null;
let pendingEventOutcome = null;
let codexTab = 'endings';

setMuted(prefs.muted);

const urlParams = readRunParamsFromUrl();
if (urlParams.ascension !== null) {
  prefs = { ...prefs, ascension: urlParams.ascension };
  savePrefs(prefs);
}

const battleController = createBattleController(battleEls, {
  initialAimMode: prefs.aimMode,
  initialTimingAssist: prefs.timingAssist,
  onAimModeChange(nextMode) {
    prefs = { ...prefs, aimMode: nextMode };
    savePrefs(prefs);
  },
  onTimingAssistChange(nextAssist) {
    prefs = { ...prefs, timingAssist: nextAssist };
    savePrefs(prefs);
  },
  onComplete(finishedBattle) {
    if (!activeRun) return openTitle();
    commitAndRoute(enterBattleReward(activeRun, finishedBattle));
  },
});

function hideAllScreens() {
  shellEls.titleScreen.hidden = true;
  codexEls.screen.hidden = true;
  originEls.originScreen.hidden = true;
  mapEls.screen.hidden = true;
  nodeEls.screen.hidden = true;
  battleController.stop();
}

function openTitle(toastMsg = '') {
  hideAllScreens();
  pendingEventOutcome = null;
  const seed = urlParams.seed || (activeRun ? activeRun.seed : generateSeed());
  renderTitleScreen(shellEls, activeRun, seed, {
    ascension: prefs.ascension,
    meta,
    codex,
    muted: prefs.muted,
  });
  showTitleToast(shellEls, toastMsg);
}

function openCodex() {
  hideAllScreens();
  renderCodexScreen(codexEls, codex, codexTab, (nextTab) => {
    playUiTap();
    codexTab = nextTab;
    openCodex();
  });
}

function buildOriginSession(run, chassisId = 'ronin') {
  const rerollIndex = run.economy.rerolls > 0 ? 0 : 1;
  const draft = rollOriginProfile(run.seed, chassisId, rerollIndex, run.ascension || 0);
  return { chassisId, rerollIndex, draft, selectedPactId: draft.pacts[0].id };
}

function openOriginRoll() {
  if (!activeRun || activeRun.phase !== PHASES.ORIGIN_ROLL) return;
  hideAllScreens();
  if (!originSession || originSession.draft.seed !== activeRun.seed) {
    originSession = buildOriginSession(activeRun);
  }
  renderOriginScreen(originEls, originSession.draft, {
    rerollsLeft: activeRun.economy.rerolls,
    selectedPactId: originSession.selectedPactId,
    onSelectChassis(nextChassisId) {
      playUiTap();
      const prevKind = originSession.draft.pacts.find((p) => p.id === originSession.selectedPactId)?.kind;
      const nextDraft = rollOriginProfile(activeRun.seed, nextChassisId, originSession.rerollIndex, activeRun.ascension || 0);
      const matched = nextDraft.pacts.find((p) => p.kind === prevKind) || nextDraft.pacts[0];
      originSession = { chassisId: nextChassisId, rerollIndex: originSession.rerollIndex, draft: nextDraft, selectedPactId: matched.id };
      openOriginRoll();
    },
    onSelectPact(pactId) {
      playUiTap();
      originSession = { ...originSession, selectedPactId: pactId };
      openOriginRoll();
    },
  });
}

function routeActiveRun() {
  if (!activeRun) return openTitle();
  if (activeRun.phase === PHASES.ORIGIN_ROLL) return openOriginRoll();
  hideAllScreens();

  if (pendingEventOutcome) {
    renderEventOutcomeView(nodeEls, pendingEventOutcome, () => {
      playUiTap();
      pendingEventOutcome = null;
      routeActiveRun();
    });
    return;
  }

  if (activeRun.phase === PHASES.MAP) {
    activeRun = ensureSectorMap(activeRun);
    saveRun(activeRun);
    renderMapScreen(mapEls, activeRun, (nodeId) => {
      playUiTap();
      restUiState = { showPurgeList: false };
      shopSession = null;
      commitAndRoute(selectMapNode(activeRun, nodeId));
    });
    return;
  }

  if (activeRun.phase === PHASES.BATTLE) {
    battleController.start(
      createBattleState(activeRun, {
        timingAssist: prefs.timingAssist,
        strictDeck: true,
        nodeType: activeRun.activeNodeType || 'battle',
      })
    );
    return;
  }

  if (activeRun.phase === PHASES.REWARD && activeRun.pendingReward) {
    renderRewardView(nodeEls, activeRun, {
      onPickCard: (cardId) => { playShopBuy(); commitAndRoute(resolveBattleReward(activeRun, cardId)); },
      onSkip: () => { playUiTap(); commitAndRoute(resolveBattleReward(activeRun, null)); },
    });
    return;
  }

  if (activeRun.phase === PHASES.REST) {
    renderRestView(nodeEls, activeRun, restUiState, {
      onHeal: () => { playShopBuy(); commitAndRoute(applyRestAction(activeRun, 'heal')); },
      onReinforce: () => { playShopBuy(); commitAndRoute(applyRestAction(activeRun, 'reinforce')); },
      onTogglePurge(flag) { playUiTap(); restUiState = { showPurgeList: flag }; routeActiveRun(); },
      onPurgeCard(deckIndex) { playUiTap(); restUiState = { showPurgeList: false }; commitAndRoute(applyRestAction(activeRun, 'purge', { deckIndex })); },
    });
    return;
  }

  if (activeRun.phase === PHASES.SHOP) {
    const shopKey = `${activeRun.sector}-${activeRun.floor}`;
    if (!shopSession || shopSession.key !== shopKey) {
      shopSession = { key: shopKey, inventory: buildShopInventory(activeRun), boughtKeys: new Set(), showPurgeDeck: false };
    }
    renderShopView(nodeEls, activeRun, shopSession, {
      onBuy(action, key) {
        const res = purchaseShopItem(activeRun, action);
        if (res.ok) { playShopBuy(); shopSession.boughtKeys.add(key); commitAndRoute(res.run); }
      },
      onToggleDeckPurge(flag) { playUiTap(); shopSession.showPurgeDeck = flag; routeActiveRun(); },
      onPurgeDeckCard(deckIndex) {
        const res = purchaseShopItem(activeRun, { kind: 'purge-card', deckIndex });
        shopSession.showPurgeDeck = false;
        if (res.ok) { playShopBuy(); shopSession.boughtKeys.add('purge-deck'); commitAndRoute(res.run); }
        else routeActiveRun();
      },
      onLeave() { playUiTap(); shopSession = null; commitAndRoute(transitionPhase(activeRun, PHASES.MAP, '상점을 떠나 분기 맵으로 복귀했습니다.')); },
    });
    return;
  }

  if (activeRun.phase === PHASES.EVENT) {
    const event = pickEventForNode(activeRun);
    renderEventView(nodeEls, activeRun, event, (choiceId) => {
      const { run, outcome } = resolveEventChoice(activeRun, event, choiceId);
      playGambit(outcome.tier);
      pendingEventOutcome = outcome;
      commitAndRoute(run);
    });
    return;
  }

  if (activeRun.phase === PHASES.VICTORY || activeRun.phase === PHASES.DEFEAT) {
    meta = recordRunMeta(activeRun);
    codex = recordRunToCodex(codex, activeRun);
    saveCodex(codex);
    if (activeRun.phase === PHASES.VICTORY) playVictory();
    else playDefeat();

    const endedRun = activeRun;
    if (endedRun.phase === PHASES.DEFEAT) { clearRun(); activeRun = null; }
    renderOutcomeView(nodeEls, endedRun, {
      onEnterEndless: endedRun.phase === PHASES.VICTORY ? () => { playUiTap(); commitAndRoute(enterEndlessAbyss(endedRun)); } : null,
      async onSharePoster(r, end) {
        playUiTap();
        const res = await shareOrDownloadPoster(r, end);
        return res.ok ? (res.mode === 'share' ? '결과 포스터를 공유했습니다.' : `포스터 PNG 저장 완료 (rift-gambit-${r.seed}.png)`) : '포스터 생성 실패';
      },
      async onCopySeed(r) {
        playUiTap();
        const res = await copyChallengeLink(r.seed, r.ascension || 0);
        return res.ok ? `챌린지 링크 복사됨: ${res.url}` : res.url;
      },
      onNewRun() {
        clearRun();
        const seed = generateSeed();
        shellEls.seedInput.value = seed;
        activeRun = createInitialRun(seed, { ascension: prefs.ascension });
        saveRun(activeRun);
        originSession = buildOriginSession(activeRun, 'ronin');
        routeActiveRun();
      },
      onTitle() { clearRun(); activeRun = null; openTitle(); },
    });
    return;
  }

  openTitle();
}

function commitAndRoute(nextRun) {
  activeRun = nextRun;
  codex = syncDiscoveryToCodex(codex, activeRun);
  saveCodex(codex);
  if (activeRun.phase !== PHASES.VICTORY && activeRun.phase !== PHASES.DEFEAT) saveRun(activeRun);
  routeActiveRun();
}

function setAscension(nextLevel) {
  playUiTap();
  prefs = { ...prefs, ascension: clampAscension(nextLevel) };
  savePrefs(prefs);
  renderTitleScreen(shellEls, activeRun, shellEls.seedInput.value, { ascension: prefs.ascension, meta, codex, muted: prefs.muted });
}

shellEls.btnRandomSeed.addEventListener('click', () => { unlockAudio(); playUiTap(); shellEls.seedInput.value = generateSeed(); });
shellEls.btnAscPrev.addEventListener('click', () => { unlockAudio(); setAscension(prefs.ascension - 1); });
shellEls.btnAscNext.addEventListener('click', () => { unlockAudio(); setAscension(prefs.ascension + 1); });
shellEls.btnOpenCodex.addEventListener('click', () => { unlockAudio(); playUiTap(); openCodex(); });
codexEls.btnClose.addEventListener('click', () => { playUiTap(); openTitle(); });

shellEls.btnToggleMute.addEventListener('click', () => {
  prefs = { ...prefs, muted: !prefs.muted };
  setMuted(prefs.muted);
  savePrefs(prefs);
  if (!prefs.muted) { unlockAudio(); playUiTap(); }
  renderTitleScreen(shellEls, activeRun, shellEls.seedInput.value, { ascension: prefs.ascension, meta, codex, muted: prefs.muted });
});

shellEls.btnShareSeed.addEventListener('click', async () => {
  unlockAudio();
  playUiTap();
  const seed = sanitizeSeed(shellEls.seedInput.value) || generateSeed();
  shellEls.seedInput.value = seed;
  const res = await copyChallengeLink(seed, prefs.ascension);
  showTitleToast(shellEls, res.ok ? `챌린지 링크 복사 완료! (${seed} / A${prefs.ascension})` : res.url);
});

shellEls.btnNewRun.addEventListener('click', () => {
  unlockAudio();
  playUiTap();
  const seed = sanitizeSeed(shellEls.seedInput.value) || generateSeed();
  shellEls.seedInput.value = seed;
  activeRun = createInitialRun(seed, { ascension: prefs.ascension });
  saveRun(activeRun);
  originSession = buildOriginSession(activeRun, 'ronin');
  routeActiveRun();
});

shellEls.btnResumeRun.addEventListener('click', () => { unlockAudio(); playUiTap(); routeActiveRun(); });

originEls.btnReroll.addEventListener('click', () => {
  if (!activeRun || !originSession || activeRun.economy.rerolls <= 0) return;
  playUiTap();
  activeRun = { ...activeRun, economy: { ...activeRun.economy, rerolls: 0 } };
  saveRun(activeRun);
  const nextDraft = rollOriginProfile(activeRun.seed, originSession.chassisId, 1, activeRun.ascension || 0);
  originSession = { chassisId: originSession.chassisId, rerollIndex: 1, draft: nextDraft, selectedPactId: nextDraft.pacts[0].id };
  openOriginRoll();
});

originEls.btnConfirm.addEventListener('click', () => {
  if (!activeRun || !originSession) return;
  const { run, pactOutcome } = applyOriginSelection(activeRun, originSession.draft, originSession.selectedPactId);
  playGambit(pactOutcome.kind === 'gambit' ? (pactOutcome.success ? 'success' : 'fail') : 'success');
  originSession = null;
  commitAndRoute(run);
});

originEls.btnBack.addEventListener('click', () => { playUiTap(); openTitle(); });
mapEls.btnTitle.addEventListener('click', () => { playUiTap(); openTitle(); });
mapEls.btnAbandon.addEventListener('click', () => { playUiTap(); clearRun(); activeRun = null; originSession = null; pendingEventOutcome = null; openTitle(); });

initPwa((msg) => showPwaNotice(shellEls, msg));
openTitle(urlParams.seed ? `챌린지 시드 로드됨: ${urlParams.seed}${urlParams.ascension !== null ? ` (A${urlParams.ascension})` : ''}` : '');

import { createBattleState } from './battle/engine.js';
import { ensureSectorMap, selectMapNode } from './core/map-gen.js';
import { applyOriginSelection, rollOriginProfile } from './core/origin.js';
import {
  applyRestAction,
  buildLightShopStock,
  buyShopItem,
  enterBattleReward,
  resolveBattleReward,
  resolveQuickEvent,
} from './core/rewards.js';
import { generateSeed, sanitizeSeed } from './core/rng.js';
import { PHASES, createInitialRun, transitionPhase } from './core/run-state.js';
import { initPwa, readSeedFromUrl } from './platform/pwa.js';
import { clearRun, loadPrefs, loadRun, savePrefs, saveRun } from './platform/storage.js';
import { createBattleController, getBattleElements } from './ui/battle-view.js';
import { getMapElements, renderMapScreen } from './ui/map-view.js';
import {
  getNodeElements,
  renderOutcomeView,
  renderQuickEventView,
  renderRestView,
  renderRewardView,
  renderShopView,
} from './ui/node-view.js';
import { getOriginElements, renderOriginScreen } from './ui/origin-view.js';
import { getShellElements, renderTitleScreen, showPwaNotice } from './ui/shell-view.js';

const shellEls = getShellElements();
const originEls = getOriginElements();
const mapEls = getMapElements();
const nodeEls = getNodeElements();
const battleEls = getBattleElements();

let prefs = loadPrefs();
let activeRun = loadRun();
let originSession = null;
let restUiState = { showPurgeList: false };
let shopSession = null;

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
    if (!activeRun) {
      openTitle();
      return;
    }
    const nextRun = enterBattleReward(activeRun, finishedBattle);
    commitAndRoute(nextRun);
  },
});

function hideAllScreens() {
  shellEls.titleScreen.hidden = true;
  originEls.originScreen.hidden = true;
  mapEls.screen.hidden = true;
  nodeEls.screen.hidden = true;
  battleController.stop();
}

function openTitle() {
  hideAllScreens();
  const urlSeed = readSeedFromUrl();
  const initialSeed = urlSeed || (activeRun ? activeRun.seed : generateSeed());
  renderTitleScreen(shellEls, activeRun, initialSeed);
}

function buildOriginSession(run, chassisId = 'ronin') {
  const rerollIndex = run.economy.rerolls > 0 ? 0 : 1;
  const draft = rollOriginProfile(run.seed, chassisId, rerollIndex);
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
      const prevKind = originSession.draft.pacts.find((p) => p.id === originSession.selectedPactId)?.kind;
      const nextDraft = rollOriginProfile(activeRun.seed, nextChassisId, originSession.rerollIndex);
      const matched = nextDraft.pacts.find((p) => p.kind === prevKind) || nextDraft.pacts[0];
      originSession = {
        chassisId: nextChassisId,
        rerollIndex: originSession.rerollIndex,
        draft: nextDraft,
        selectedPactId: matched.id,
      };
      openOriginRoll();
    },
    onSelectPact(pactId) {
      originSession = { ...originSession, selectedPactId: pactId };
      openOriginRoll();
    },
  });
}

function routeActiveRun() {
  if (!activeRun) {
    openTitle();
    return;
  }

  if (activeRun.phase === PHASES.ORIGIN_ROLL) {
    openOriginRoll();
    return;
  }

  hideAllScreens();

  if (activeRun.phase === PHASES.MAP) {
    activeRun = ensureSectorMap(activeRun);
    saveRun(activeRun);
    renderMapScreen(mapEls, activeRun, (nodeId) => {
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
      onPickCard(cardId) {
        commitAndRoute(resolveBattleReward(activeRun, cardId));
      },
      onSkip() {
        commitAndRoute(resolveBattleReward(activeRun, null));
      },
    });
    return;
  }

  if (activeRun.phase === PHASES.REST) {
    renderRestView(nodeEls, activeRun, restUiState, {
      onHeal() {
        commitAndRoute(applyRestAction(activeRun, 'heal'));
      },
      onReinforce() {
        commitAndRoute(applyRestAction(activeRun, 'reinforce'));
      },
      onTogglePurge(flag) {
        restUiState = { showPurgeList: flag };
        routeActiveRun();
      },
      onPurgeCard(deckIndex) {
        restUiState = { showPurgeList: false };
        commitAndRoute(applyRestAction(activeRun, 'purge', { deckIndex }));
      },
    });
    return;
  }

  if (activeRun.phase === PHASES.SHOP) {
    if (!shopSession || shopSession.key !== `${activeRun.sector}-${activeRun.floor}`) {
      shopSession = {
        key: `${activeRun.sector}-${activeRun.floor}`,
        stock: buildLightShopStock(activeRun),
        boughtIds: new Set(),
      };
    }
    renderShopView(nodeEls, activeRun, shopSession.stock, shopSession.boughtIds, {
      onBuyCard(item) {
        const res = buyShopItem(activeRun, { kind: 'card', ...item });
        if (res.ok) {
          shopSession.boughtIds.add(item.cardId);
          commitAndRoute(res.run);
        }
      },
      onBuyHeal() {
        const res = buyShopItem(activeRun, { kind: 'heal' });
        if (res.ok) {
          shopSession.boughtIds.add('__heal__');
          commitAndRoute(res.run);
        }
      },
      onLeave() {
        shopSession = null;
        commitAndRoute(transitionPhase(activeRun, PHASES.MAP, '상점을 떠나 분기 맵으로 복귀했습니다.'));
      },
    });
    return;
  }

  if (activeRun.phase === PHASES.EVENT) {
    renderQuickEventView(nodeEls, activeRun, {
      onResolve(mode) {
        const { run } = resolveQuickEvent(activeRun, mode);
        commitAndRoute(run);
      },
    });
    return;
  }

  if (activeRun.phase === PHASES.VICTORY || activeRun.phase === PHASES.DEFEAT) {
    clearRun();
    const endedRun = activeRun;
    activeRun = null;
    renderOutcomeView(nodeEls, endedRun, {
      onNewRun() {
        const seed = generateSeed();
        shellEls.seedInput.value = seed;
        activeRun = createInitialRun(seed);
        saveRun(activeRun);
        originSession = buildOriginSession(activeRun, 'ronin');
        routeActiveRun();
      },
      onTitle: openTitle,
    });
    return;
  }

  openTitle();
}

function commitAndRoute(nextRun) {
  activeRun = nextRun;
  if (activeRun.phase !== PHASES.VICTORY && activeRun.phase !== PHASES.DEFEAT) {
    saveRun(activeRun);
  }
  routeActiveRun();
}

shellEls.btnRandomSeed.addEventListener('click', () => {
  shellEls.seedInput.value = generateSeed();
});

shellEls.btnNewRun.addEventListener('click', () => {
  const seed = sanitizeSeed(shellEls.seedInput.value) || generateSeed();
  shellEls.seedInput.value = seed;
  activeRun = createInitialRun(seed);
  saveRun(activeRun);
  originSession = buildOriginSession(activeRun, 'ronin');
  routeActiveRun();
});

shellEls.btnResumeRun.addEventListener('click', routeActiveRun);

originEls.btnReroll.addEventListener('click', () => {
  if (!activeRun || !originSession || activeRun.economy.rerolls <= 0) return;
  activeRun = { ...activeRun, economy: { ...activeRun.economy, rerolls: 0 } };
  saveRun(activeRun);
  const nextDraft = rollOriginProfile(activeRun.seed, originSession.chassisId, 1);
  originSession = {
    chassisId: originSession.chassisId,
    rerollIndex: 1,
    draft: nextDraft,
    selectedPactId: nextDraft.pacts[0].id,
  };
  openOriginRoll();
});

originEls.btnConfirm.addEventListener('click', () => {
  if (!activeRun || !originSession) return;
  const { run } = applyOriginSelection(activeRun, originSession.draft, originSession.selectedPactId);
  originSession = null;
  commitAndRoute(run);
});

originEls.btnBack.addEventListener('click', openTitle);
mapEls.btnTitle.addEventListener('click', openTitle);
mapEls.btnAbandon.addEventListener('click', () => {
  clearRun();
  activeRun = null;
  originSession = null;
  openTitle();
});

initPwa((msg) => showPwaNotice(shellEls, msg));
openTitle();

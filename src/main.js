import { HOOK_EVENTS, runHook } from './core/hooks.js';
import { applyOriginSelection, computeGambitChance, rollOriginProfile } from './core/origin.js';
import { createRng, generateSeed, sanitizeSeed } from './core/rng.js';
import {
  PHASES,
  adjustAlignment,
  createInitialRun,
  transitionPhase,
} from './core/run-state.js';
import { getFlawById, getQuirkById } from './data/origin-pool.js';
import { initPwa, readSeedFromUrl } from './platform/pwa.js';
import { clearRun, loadRun, saveRun } from './platform/storage.js';
import { getOriginElements, renderOriginScreen } from './ui/origin-view.js';
import {
  getShellElements,
  renderRunScreen,
  renderTitleScreen,
  showPwaNotice,
} from './ui/shell-view.js';

const shellEls = getShellElements();
const originEls = getOriginElements();

let activeRun = loadRun();
let originSession = null;

function openTitle() {
  originEls.originScreen.hidden = true;
  const urlSeed = readSeedFromUrl();
  const initialSeed = urlSeed || (activeRun ? activeRun.seed : generateSeed());
  renderTitleScreen(shellEls, activeRun, initialSeed);
}

function buildOriginSession(run, chassisId = 'ronin') {
  const rerollIndex = run.economy.rerolls > 0 ? 0 : 1;
  const draft = rollOriginProfile(run.seed, chassisId, rerollIndex);
  return {
    chassisId,
    rerollIndex,
    draft,
    selectedPactId: draft.pacts[0].id,
  };
}

function openOriginRoll() {
  if (!activeRun || activeRun.phase !== PHASES.ORIGIN_ROLL) return;
  shellEls.titleScreen.hidden = true;
  shellEls.runScreen.hidden = true;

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

function commitRunScreen(nextRun) {
  activeRun = nextRun;
  saveRun(activeRun);
  originEls.originScreen.hidden = true;
  renderRunScreen(shellEls, activeRun);
}

function collectPilotHookSources(run) {
  const sources = [];
  for (const id of run.pilot.quirks) {
    const q = getQuirkById(id);
    if (q) sources.push(q);
  }
  if (run.pilot.flaw) {
    const f = getFlawById(run.pilot.flaw);
    if (f) sources.push(f);
  }
  return sources;
}

function runPhaseDemoStep() {
  if (!activeRun) return;

  if (activeRun.phase === PHASES.MAP) {
    let next = transitionPhase(activeRun, PHASES.EVENT, '미지 신호 노드(?)에 진입했습니다.');
    const baseChance = computeGambitChance(0.6, next.pilot.luck);
    const hookRes = runHook(
      HOOK_EVENTS.ON_GAMBIT_ROLL,
      { successChance: baseChance },
      collectPilotHookSources(next)
    );
    const eventRng = createRng(next.seed, `event:${next.chronicle.length}`);
    const ok = eventRng.chance(hookRes.payload.successChance);
    const pct = Math.round(hookRes.payload.successChance * 100);
    const note = hookRes.triggered.map((t) => t.log).join(', ');

    next = adjustAlignment(
      next,
      ok ? { order: 1 } : { rift: 1 },
      ok
        ? `확률 판정(${pct}%) 성공! 질서 +1${note ? ` (${note})` : ''}`
        : `확률 판정(${pct}%) 불행 발생! 심연 +1${note ? ` (${note})` : ''}`
    );
    commitRunScreen(next);
    return;
  }

  commitRunScreen(transitionPhase(activeRun, PHASES.MAP, '사건 정산을 마치고 분기 맵으로 복귀했습니다.'));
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
  openOriginRoll();
});

shellEls.btnResumeRun.addEventListener('click', () => {
  if (!activeRun) return;
  if (activeRun.phase === PHASES.ORIGIN_ROLL) {
    openOriginRoll();
  } else {
    commitRunScreen(activeRun);
  }
});

originEls.btnReroll.addEventListener('click', () => {
  if (!activeRun || !originSession || activeRun.economy.rerolls <= 0) return;
  activeRun = {
    ...activeRun,
    economy: { ...activeRun.economy, rerolls: 0 },
  };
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
  commitRunScreen(run);
});

originEls.btnBack.addEventListener('click', openTitle);
shellEls.btnNextOrigin.addEventListener('click', runPhaseDemoStep);
shellEls.btnBackTitle.addEventListener('click', openTitle);

shellEls.btnAbandonRun.addEventListener('click', () => {
  clearRun();
  activeRun = null;
  originSession = null;
  openTitle();
});

initPwa((msg) => showPwaNotice(shellEls, msg));
openTitle();

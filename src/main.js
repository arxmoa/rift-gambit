import { HOOK_EVENTS, runHook } from './core/hooks.js';
import { createRng, generateSeed, sanitizeSeed } from './core/rng.js';
import {
  PHASES,
  adjustAlignment,
  createInitialRun,
  transitionPhase,
} from './core/run-state.js';
import { initPwa, readSeedFromUrl } from './platform/pwa.js';
import { clearRun, loadRun, saveRun } from './platform/storage.js';
import {
  getShellElements,
  renderRunScreen,
  renderTitleScreen,
  showPwaNotice,
} from './ui/shell-view.js';

const els = getShellElements();
let activeRun = loadRun();

const SL01_DEMO_RELIC = {
  id: 'lucky-prism',
  name: '행운의 프리즘',
  priority: 50,
  hooks: {
    [HOOK_EVENTS.ON_GAMBIT_ROLL](ctx) {
      return {
        patch: { successChance: Math.min(0.95, ctx.successChance + 0.08) },
        log: '확률 판정 성공률 +8% 보정',
      };
    },
  },
};

function openTitle() {
  const urlSeed = readSeedFromUrl();
  const initialSeed = urlSeed || (activeRun ? activeRun.seed : generateSeed());
  renderTitleScreen(els, activeRun, initialSeed);
}

function commitRun(nextRun) {
  activeRun = nextRun;
  saveRun(activeRun);
  renderRunScreen(els, activeRun);
}

function runPhaseDemoStep() {
  if (!activeRun) return;

  if (activeRun.phase === PHASES.ORIGIN_ROLL) {
    commitRun(transitionPhase(activeRun, PHASES.MAP, '초기 기체 구성을 마치고 섹터 1 맵에 진입했습니다.'));
    return;
  }

  if (activeRun.phase === PHASES.MAP) {
    let next = transitionPhase(activeRun, PHASES.EVENT, '미지 신호 노드(?)에 진입했습니다.');
    const hookRes = runHook(
      HOOK_EVENTS.ON_GAMBIT_ROLL,
      { successChance: 0.6 },
      [SL01_DEMO_RELIC]
    );
    const eventRng = createRng(next.seed, `event:${next.chronicle.length}`);
    const ok = eventRng.chance(hookRes.payload.successChance);
    const pct = Math.round(hookRes.payload.successChance * 100);

    next = adjustAlignment(
      next,
      ok ? { order: 1 } : { rift: 1 },
      ok
        ? `확률 판정(${pct}%) 성공! 질서 +1 (${hookRes.triggered[0]?.log || ''})`
        : `확률 판정(${pct}%) 불행 발생! 심연 +1`
    );
    commitRun(next);
    return;
  }

  commitRun(transitionPhase(activeRun, PHASES.MAP, '사건 정산을 마치고 분기 맵으로 복귀했습니다.'));
}

els.btnRandomSeed.addEventListener('click', () => {
  els.seedInput.value = generateSeed();
});

els.btnNewRun.addEventListener('click', () => {
  const seed = sanitizeSeed(els.seedInput.value) || generateSeed();
  els.seedInput.value = seed;
  commitRun(createInitialRun(seed));
});

els.btnResumeRun.addEventListener('click', () => {
  if (!activeRun) return;
  renderRunScreen(els, activeRun);
});

els.btnNextOrigin.addEventListener('click', runPhaseDemoStep);

els.btnBackTitle.addEventListener('click', () => {
  renderTitleScreen(els, activeRun, activeRun ? activeRun.seed : generateSeed());
});

els.btnAbandonRun.addEventListener('click', () => {
  clearRun();
  activeRun = null;
  renderTitleScreen(els, null, generateSeed());
});

initPwa((msg) => showPwaNotice(els, msg));
openTitle();

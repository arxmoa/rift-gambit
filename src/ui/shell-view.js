import { createRng } from '../core/rng.js';
import { PHASES } from '../core/run-state.js';

export function getShellElements() {
  return {
    pwaBanner: document.getElementById('pwa-banner'),
    titleScreen: document.getElementById('title-screen'),
    seedInput: document.getElementById('seed-input'),
    btnRandomSeed: document.getElementById('btn-random-seed'),
    btnNewRun: document.getElementById('btn-new-run'),
    btnResumeRun: document.getElementById('btn-resume-run'),
    resumeMeta: document.getElementById('resume-meta'),

    runScreen: document.getElementById('run-screen'),
    hudSeed: document.getElementById('hud-seed'),
    hudPhase: document.getElementById('hud-phase'),
    hudSector: document.getElementById('hud-sector'),
    hudHp: document.getElementById('hud-hp'),
    hudCredits: document.getElementById('hud-credits'),
    hudLuck: document.getElementById('hud-luck'),

    alignOrder: document.getElementById('align-order'),
    alignChaos: document.getElementById('align-chaos'),
    alignRift: document.getElementById('align-rift'),

    streamPreview: document.getElementById('stream-preview'),
    chronicleList: document.getElementById('chronicle-list'),
    btnNextOrigin: document.getElementById('btn-next-origin'),
    btnBackTitle: document.getElementById('btn-back-title'),
    btnAbandonRun: document.getElementById('btn-abandon-run'),
  };
}

export function showPwaNotice(els, message) {
  if (!message) {
    els.pwaBanner.hidden = true;
    return;
  }
  els.pwaBanner.textContent = message;
  els.pwaBanner.hidden = false;
}

export function renderTitleScreen(els, savedRun, seedValue) {
  els.titleScreen.hidden = false;
  els.runScreen.hidden = true;

  if (seedValue) {
    els.seedInput.value = seedValue;
  }

  if (savedRun) {
    els.btnResumeRun.hidden = false;
    els.resumeMeta.hidden = false;
    els.resumeMeta.textContent = `저장됨 · ${savedRun.seed} · ${savedRun.phase} · S${savedRun.sector}-${savedRun.floor}`;
  } else {
    els.btnResumeRun.hidden = true;
    els.resumeMeta.hidden = true;
  }
}

function buildStreamPreview(seed) {
  const streams = ['origin', 'map', 'event', 'story'];
  return streams
    .map((name) => {
      const rng = createRng(seed, name);
      const rolls = [rng.int(1, 99), rng.int(1, 99), rng.int(1, 99)].join(', ');
      return `${name.padEnd(6, ' ')} -> [${rolls}]`;
    })
    .join('\n');
}

export function renderRunScreen(els, run) {
  els.titleScreen.hidden = true;
  els.runScreen.hidden = false;

  els.hudSeed.textContent = run.seed;
  els.hudPhase.textContent = run.phase;
  els.hudSector.textContent = `${run.sector}-${run.floor}`;
  els.hudHp.textContent = `${run.pilot.hp}/${run.pilot.maxHp}`;
  els.hudCredits.textContent = String(run.economy.credits);
  els.hudLuck.textContent = run.pilot.luck >= 0 ? `+${run.pilot.luck}` : String(run.pilot.luck);

  els.alignOrder.textContent = `질서 ${run.alignment.order}`;
  els.alignChaos.textContent = `혼돈 ${run.alignment.chaos}`;
  els.alignRift.textContent = `심연 ${run.alignment.rift}`;

  els.streamPreview.textContent = buildStreamPreview(run.seed);

  els.chronicleList.innerHTML = '';
  const recent = run.chronicle.slice(-6).reverse();
  for (const item of recent) {
    const li = document.createElement('li');
    li.textContent = `[${item.tag}] ${item.text}`;
    els.chronicleList.appendChild(li);
  }

  if (run.phase === PHASES.ORIGIN_ROLL) {
    els.btnNextOrigin.textContent = 'FSM 전이 테스트: ORIGIN_ROLL → MAP';
  } else if (run.phase === PHASES.MAP) {
    els.btnNextOrigin.textContent = 'FSM + 훅 테스트: MAP → EVENT (확률 판정 시뮬)';
  } else {
    els.btnNextOrigin.textContent = 'FSM 전이 테스트: EVENT → MAP 복귀';
  }
}

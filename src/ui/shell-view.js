import { createRng } from '../core/rng.js';
import { PHASES } from '../core/run-state.js';
import { getChassisById } from '../data/chassis.js';
import { getFlawById, getQuirkById } from '../data/origin-pool.js';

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
    runPilotSummary: document.getElementById('run-pilot-summary'),
    runBadges: document.getElementById('run-badges'),

    alignOrder: document.getElementById('align-order'),
    alignChaos: document.getElementById('align-chaos'),
    alignRift: document.getElementById('align-rift'),

    streamPreview: document.getElementById('stream-preview'),
    chronicleList: document.getElementById('chronicle-list'),
    btnEnterBattle: document.getElementById('btn-enter-battle'),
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

  if (savedRun && savedRun.phase !== PHASES.DEFEAT) {
    const ch = getChassisById(savedRun.pilot.chassisId);
    const chLabel = ch ? `${ch.name}(${savedRun.pilot.originGrade || '-'})` : '편성 대기';
    els.btnResumeRun.hidden = false;
    els.resumeMeta.hidden = false;
    els.resumeMeta.textContent = `저장됨 · ${savedRun.seed} · ${chLabel} · S${savedRun.sector}-${savedRun.floor} (${savedRun.phase})`;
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

function addChip(container, text, cls = '') {
  const chip = document.createElement('span');
  chip.className = `run-chip ${cls}`.trim();
  chip.textContent = text;
  container.appendChild(chip);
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

  const chassis = getChassisById(run.pilot.chassisId);
  els.runPilotSummary.textContent = chassis
    ? `${chassis.name} (${run.pilot.originGrade || '-'}급) · 돌진 ${run.pilot.baseDashDamage} · 도탄 ${run.pilot.maxBounces}회 · 에너지 ${run.pilot.energyMax}AP · 타이밍 ${run.pilot.perfectWindowMs}ms · 덱 ${run.deck.length}장`
    : '미편성 상태';

  els.runBadges.innerHTML = '';
  for (const qId of run.pilot.quirks) {
    const q = getQuirkById(qId);
    if (q) addChip(els.runBadges, `특성: ${q.name}`);
  }
  if (run.pilot.flaw) {
    const f = getFlawById(run.pilot.flaw);
    if (f) addChip(els.runBadges, `결함: ${f.name}`, 'is-curse');
  }
  for (const relicId of run.relics) addChip(els.runBadges, `유물: ${relicId}`, 'is-relic');
  for (const curseId of run.curses) addChip(els.runBadges, `저주: ${curseId}`, 'is-curse');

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

  els.btnEnterBattle.hidden = run.phase !== PHASES.MAP;
  els.btnNextOrigin.textContent =
    run.phase === PHASES.MAP ? '확률 이벤트(?) 훅 시뮬: MAP → EVENT' : '맵 복귀: EVENT → MAP';
}

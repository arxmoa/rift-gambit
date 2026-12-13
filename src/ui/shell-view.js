import { getCodexProgress } from '../core/codex.js';
import { MAX_ASCENSION, getAscensionProfile } from '../core/endgame.js';
import { PHASES } from '../core/run-state.js';
import { getChassisById } from '../data/chassis.js';

export function getShellElements() {
  return {
    pwaBanner: document.getElementById('pwa-banner'),
    titleScreen: document.getElementById('title-screen'),
    seedInput: document.getElementById('seed-input'),
    btnRandomSeed: document.getElementById('btn-random-seed'),
    btnAscPrev: document.getElementById('btn-asc-prev'),
    btnAscNext: document.getElementById('btn-asc-next'),
    ascensionBadge: document.getElementById('ascension-badge'),
    ascensionDesc: document.getElementById('ascension-desc'),
    btnNewRun: document.getElementById('btn-new-run'),
    btnResumeRun: document.getElementById('btn-resume-run'),
    btnOpenCodex: document.getElementById('btn-open-codex'),
    btnToggleMute: document.getElementById('btn-toggle-mute'),
    btnShareSeed: document.getElementById('btn-share-seed'),
    titleToast: document.getElementById('title-toast'),
    resumeMeta: document.getElementById('resume-meta'),
    metaStrip: document.getElementById('meta-strip'),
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

export function showTitleToast(els, message) {
  if (!message) {
    els.titleToast.hidden = true;
    return;
  }
  els.titleToast.textContent = message;
  els.titleToast.hidden = false;
}

export function renderTitleScreen(els, savedRun, seedValue, options = {}) {
  const { ascension = 0, meta = null, codex = null, muted = false } = options;
  els.titleScreen.hidden = false;

  if (seedValue) {
    els.seedInput.value = seedValue;
  }

  const asc = getAscensionProfile(ascension);
  els.ascensionBadge.textContent = `${asc.code} · ${asc.name}`;
  els.ascensionDesc.textContent = asc.summary;
  els.btnAscPrev.disabled = asc.level <= 0;
  els.btnAscNext.disabled = asc.level >= MAX_ASCENSION;

  els.btnToggleMute.textContent = muted ? '사운드: OFF' : '사운드: ON';
  const codexPct = codex ? getCodexProgress(codex).overallPct : 0;
  els.btnOpenCodex.textContent = `도감 (${codexPct}%)`;

  if (meta && (meta.runsCleared > 0 || meta.bestEndlessDepth > 0)) {
    const ascCleared = meta.highestAscensionCleared >= 0 ? `A${meta.highestAscensionCleared}` : '-';
    els.metaStrip.hidden = false;
    els.metaStrip.textContent = `클리어 ${meta.runsCleared}회 · 최고 승천 ${ascCleared} · 무한 심연 DEPTH ${meta.bestEndlessDepth}`;
  } else {
    els.metaStrip.hidden = true;
  }

  const resumable =
    savedRun &&
    savedRun.phase !== PHASES.DEFEAT &&
    savedRun.phase !== PHASES.VICTORY &&
    savedRun.phase !== PHASES.TITLE;

  if (resumable) {
    const ch = getChassisById(savedRun.pilot.chassisId);
    const chLabel = ch ? `${ch.name}(${savedRun.pilot.originGrade || '-'})` : '편성 대기';
    const ascTag = savedRun.ascension ? `A${savedRun.ascension} · ` : '';
    const depthTag = savedRun.endless ? `심연 D${savedRun.endlessDepth} · ` : '';
    els.btnResumeRun.hidden = false;
    els.resumeMeta.hidden = false;
    els.resumeMeta.textContent = `저장됨 · ${ascTag}${depthTag}${savedRun.seed} · ${chLabel} · S${savedRun.sector}-${savedRun.floor}`;
  } else {
    els.btnResumeRun.hidden = true;
    els.resumeMeta.hidden = true;
  }
}

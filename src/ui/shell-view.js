import { PHASES } from '../core/run-state.js';
import { getChassisById } from '../data/chassis.js';

export function getShellElements() {
  return {
    pwaBanner: document.getElementById('pwa-banner'),
    titleScreen: document.getElementById('title-screen'),
    seedInput: document.getElementById('seed-input'),
    btnRandomSeed: document.getElementById('btn-random-seed'),
    btnNewRun: document.getElementById('btn-new-run'),
    btnResumeRun: document.getElementById('btn-resume-run'),
    resumeMeta: document.getElementById('resume-meta'),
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

  if (seedValue) {
    els.seedInput.value = seedValue;
  }

  const resumable =
    savedRun &&
    savedRun.phase !== PHASES.DEFEAT &&
    savedRun.phase !== PHASES.VICTORY &&
    savedRun.phase !== PHASES.TITLE;

  if (resumable) {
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

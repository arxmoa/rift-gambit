import { getCodexProgress } from '../core/codex.js';
import { MAX_ASCENSION, getAscensionProfile } from '../core/endgame.js';
import { PHASES } from '../core/run-state.js';
import { getPilotCharacter } from '../data/characters.js';
import { TITLE_HERO_SVG, renderSvgInto } from '../data/key-visuals.js';

export function getShellElements() {
  return {
    pwaBanner: document.getElementById('pwa-banner'),
    titleScreen: document.getElementById('title-screen'),
    titleHeroArt: document.getElementById('title-hero-art'),
    btnModeStory: document.getElementById('btn-mode-story'),
    btnModeTactical: document.getElementById('btn-mode-tactical'),
    modeHint: document.getElementById('mode-hint'),
    seedInput: document.getElementById('seed-input'),
    btnRandomSeed: document.getElementById('btn-random-seed'),
    btnAscPrev: document.getElementById('btn-asc-prev'),
    btnAscNext: document.getElementById('btn-asc-next'),
    ascensionBadge: document.getElementById('ascension-badge'),
    ascensionDesc: document.getElementById('ascension-desc'),
    btnNewRun: document.getElementById('btn-new-run'),
    btnResumeRun: document.getElementById('btn-resume-run'),
    btnOpenCodex: document.getElementById('btn-open-codex'),
    btnToggleBgm: document.getElementById('btn-toggle-bgm'),
    btnToggleSfx: document.getElementById('btn-toggle-sfx'),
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
  const {
    ascension = 0,
    meta = null,
    codex = null,
    bgmMuted = false,
    sfxMuted = false,
    storyMode = true,
  } = options;
  els.titleScreen.hidden = false;

  if (els.titleHeroArt && !els.titleHeroArt.hasChildNodes()) {
    renderSvgInto(els.titleHeroArt, TITLE_HERO_SVG);
  }

  if (seedValue) {
    els.seedInput.value = seedValue;
  }

  els.btnModeStory.classList.toggle('is-active', storyMode);
  els.btnModeTactical.classList.toggle('is-active', !storyMode);
  els.modeHint.textContent = storyMode
    ? '스토리 모드: 3막 메인 시나리오 · 직관적인 핵심 카드/유물 풀 · 타이밍 부담 없음 · 적 체력 완화 & 자동 방어 +3'
    : '전술 모드: 3막 메인 시나리오 + 전체 52장 카드/30종 유물 · 원탭 타이밍 & 승천(A0~A5) 전략 밸런스';
  els.btnNewRun.textContent = storyMode ? '📖 새 이야기 시작하기' : '⚔ 전술 런 출격하기';

  const asc = getAscensionProfile(ascension);
  els.ascensionBadge.textContent = `${asc.code} · ${asc.name}`;
  els.ascensionDesc.textContent = asc.summary;
  els.btnAscPrev.disabled = asc.level <= 0;
  els.btnAscNext.disabled = asc.level >= MAX_ASCENSION;

  els.btnToggleBgm.textContent = bgmMuted ? 'BGM: OFF' : 'BGM: ON';
  els.btnToggleSfx.textContent = sfxMuted ? '효과음: OFF' : '효과음: ON';
  const codexPct = codex ? getCodexProgress(codex).overallPct : 0;
  els.btnOpenCodex.textContent = `도감 (${codexPct}%)`;

  if (meta && (meta.runsCleared > 0 || meta.bestEndlessDepth > 0)) {
    const ascCleared = meta.highestAscensionCleared >= 0 ? `A${meta.highestAscensionCleared}` : '-';
    els.metaStrip.hidden = false;
    els.metaStrip.textContent = `엔딩 클리어 ${meta.runsCleared}회 · 최고 승천 ${ascCleared} · 무한 심연 DEPTH ${meta.bestEndlessDepth}`;
  } else {
    els.metaStrip.hidden = true;
  }

  const resumable =
    savedRun &&
    savedRun.phase !== PHASES.DEFEAT &&
    savedRun.phase !== PHASES.VICTORY &&
    savedRun.phase !== PHASES.TITLE;

  if (resumable) {
    const pilot = savedRun.pilot.chassisId ? getPilotCharacter(savedRun.pilot.chassisId) : null;
    const chLabel = pilot ? pilot.callsign : '주인공 선택 대기';
    const modeTag = savedRun.storyMode ? '스토리 · ' : savedRun.ascension ? `A${savedRun.ascension} · ` : '';
    const depthTag = savedRun.endless ? `심연 D${savedRun.endlessDepth} · ` : '';
    els.btnResumeRun.hidden = false;
    els.resumeMeta.hidden = false;
    els.resumeMeta.textContent = `저장됨 · ${modeTag}${depthTag}${chLabel} · 제${savedRun.sector}막 ${savedRun.floor}층`;
  } else {
    els.btnResumeRun.hidden = true;
    els.resumeMeta.hidden = true;
  }
}

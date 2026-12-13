import { getCharacter } from '../data/characters.js';
import { renderPortraitInto } from '../data/portraits.js';

const BOSS_SPEAKERS = new Set(['warden', 'arbiter', 'sovereign']);

export function getStoryElements() {
  return {
    modal: document.getElementById('story-modal'),
    stage: document.getElementById('story-stage'),
    actPill: document.getElementById('story-act-pill'),
    title: document.getElementById('story-title'),
    btnSkip: document.getElementById('btn-story-skip'),
    portrait: document.getElementById('story-portrait'),
    speakerName: document.getElementById('story-speaker-name'),
    speakerRole: document.getElementById('story-speaker-role'),
    progress: document.getElementById('story-progress'),
    dialogBox: document.getElementById('story-dialog-box'),
    text: document.getElementById('story-text'),
    nextHint: document.getElementById('story-next-hint'),
    choices: document.getElementById('story-choices'),
    btnNext: document.getElementById('btn-story-next'),
  };
}

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

export function createStoryController(els, options = {}) {
  const onTap = typeof options.onTap === 'function' ? options.onTap : () => {};
  const onVoiceBlip = typeof options.onVoiceBlip === 'function' ? options.onVoiceBlip : () => {};
  let activeScene = null;
  let onComplete = null;
  let lineIdx = 0;
  let charPos = 0;
  let blipTick = 0;
  let timerId = null;

  function stopTyping() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function isTyping() {
    if (!activeScene) return false;
    const line = activeScene.lines[lineIdx];
    return Boolean(line && charPos < line.text.length);
  }

  function finishCurrentLine() {
    if (!activeScene) return;
    stopTyping();
    const line = activeScene.lines[lineIdx];
    if (!line) return;
    charPos = line.text.length;
    els.text.textContent = line.text;
    syncFooterState();
  }

  function syncFooterState() {
    if (!activeScene) return;
    const isLast = lineIdx >= activeScene.lines.length - 1;
    const hasChoices = Array.isArray(activeScene.choices) && activeScene.choices.length > 0;
    const typing = isTyping();

    if (typing) {
      els.nextHint.textContent = '탭하여 대사 모두 보기';
      els.choices.hidden = true;
      els.btnNext.hidden = false;
      els.btnNext.textContent = '대사 모두 보기';
      return;
    }

    if (isLast && hasChoices) {
      els.nextHint.textContent = '아래에서 이야기의 방향을 선택하세요';
      els.btnNext.hidden = true;
      renderChoices();
      return;
    }

    els.choices.hidden = true;
    els.btnNext.hidden = false;
    if (isLast) {
      els.nextHint.textContent = '이야기가 끝났습니다';
      els.btnNext.textContent = '계속 진행하기 →';
    } else {
      els.nextHint.textContent = '화면을 탭해 다음 대사 보기 ▼';
      els.btnNext.textContent = '다음 대사 →';
    }
  }

  function renderChoices() {
    if (!activeScene) return;
    els.choices.hidden = false;
    els.choices.innerHTML = '';

    for (const ch of activeScene.choices) {
      const btn = makeEl('button', 'story-choice-btn');
      btn.type = 'button';

      const head = makeEl('div', 'story-choice-head');
      head.appendChild(makeEl('strong', 'story-choice-label', ch.label));
      if (ch.tag) head.appendChild(makeEl('span', 'story-choice-tag', ch.tag));
      btn.appendChild(head);

      if (ch.desc) {
        btn.appendChild(makeEl('div', 'story-choice-desc', ch.desc));
      }

      btn.addEventListener('click', () => {
        onTap();
        complete(ch.id);
      });
      els.choices.appendChild(btn);
    }
  }

  function renderLine() {
    if (!activeScene) return;
    stopTyping();
    const line = activeScene.lines[lineIdx];
    if (!line) return complete(null);

    const ch = getCharacter(line.speaker);
    renderPortraitInto(els.portrait, line.speaker, ch.avatarGlyph);
    els.portrait.style.setProperty('--char-accent', ch.accent);
    els.portrait.classList.toggle('is-boss', BOSS_SPEAKERS.has(line.speaker));
    els.portrait.classList.toggle('is-signal', line.speaker === 'signal');
    els.speakerName.textContent = ch.callsign;
    els.speakerName.style.color = ch.accent;
    els.speakerRole.textContent = ch.role;
    els.progress.textContent = `${lineIdx + 1} / ${activeScene.lines.length}`;

    charPos = 0;
    blipTick = 0;
    els.text.textContent = '';
    syncFooterState();

    timerId = setInterval(() => {
      if (!activeScene) {
        stopTyping();
        return;
      }
      const prevPos = charPos;
      charPos += 2;
      if (charPos >= line.text.length) {
        finishCurrentLine();
      } else {
        els.text.textContent = line.text.slice(0, charPos);
        const chunk = line.text.slice(prevPos, charPos);
        if (blipTick % 2 === 0 && /[가-힣a-zA-Z0-9]/.test(chunk)) {
          onVoiceBlip(line.speaker, blipTick);
        }
        blipTick += 1;
      }
    }, 24);
  }

  function advance() {
    if (!activeScene) return;
    if (isTyping()) {
      finishCurrentLine();
      return;
    }
    const isLast = lineIdx >= activeScene.lines.length - 1;
    const hasChoices = Array.isArray(activeScene.choices) && activeScene.choices.length > 0;
    if (isLast) {
      if (!hasChoices) complete(null);
      return;
    }
    lineIdx += 1;
    renderLine();
  }

  function complete(choiceId = null) {
    stopTyping();
    const finishedScene = activeScene;
    const cb = onComplete;
    activeScene = null;
    onComplete = null;
    els.modal.hidden = true;
    if (typeof cb === 'function' && finishedScene) {
      cb(finishedScene, choiceId);
    }
  }

  function open(scene, callback) {
    if (!scene) return;
    stopTyping();
    activeScene = scene;
    onComplete = callback;
    lineIdx = 0;

    els.actPill.textContent = scene.act || 'STORY';
    els.title.textContent = scene.actTitle || '';
    els.stage.className = `story-stage bg-${scene.backdrop || 'sector-1'}`;
    els.modal.hidden = false;
    renderLine();
  }

  function close() {
    stopTyping();
    activeScene = null;
    onComplete = null;
    els.modal.hidden = true;
  }

  els.dialogBox.addEventListener('click', () => {
    onTap();
    advance();
  });

  els.btnNext.addEventListener('click', () => {
    onTap();
    advance();
  });

  els.btnSkip.addEventListener('click', () => {
    onTap();
    if (!activeScene) return;
    const hasChoices = Array.isArray(activeScene.choices) && activeScene.choices.length > 0;
    if (hasChoices) {
      lineIdx = activeScene.lines.length - 1;
      renderLine();
      finishCurrentLine();
    } else {
      complete(null);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (!activeScene || els.modal.hidden) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      advance();
    }
  });

  return { open, close, isOpen: () => Boolean(activeScene && !els.modal.hidden) };
}

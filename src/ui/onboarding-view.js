import { ONBOARDING_STEPS, clampOnboardingStep } from '../core/onboarding.js';

export function getOnboardingElements() {
  return {
    modal: document.getElementById('onboarding-modal'),
    backdrop: document.getElementById('onboarding-backdrop'),
    stepPill: document.getElementById('onboarding-step-pill'),
    dots: document.getElementById('onboarding-dots'),
    title: document.getElementById('onboarding-title'),
    lead: document.getElementById('onboarding-lead'),
    visual: document.getElementById('onboarding-visual'),
    points: document.getElementById('onboarding-points'),
    quickOpts: document.getElementById('onboarding-quick-opts'),
    dontShow: document.getElementById('onboarding-dont-show'),
    btnPrev: document.getElementById('btn-onboarding-prev'),
    btnNext: document.getElementById('btn-onboarding-next'),
    btnSkip: document.getElementById('btn-onboarding-skip'),
    btnReplayFromGuide: document.getElementById('btn-guide-onboarding'),
  };
}

function makeEl(tag, className, text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function renderStepVisual(container, visualKind) {
  container.innerHTML = '';

  if (visualKind === 'controls') {
    const grid = makeEl('div', 'ob-visual-grid');
    const items = [
      ['ob-pill-cyan', '드래그 돌진', '벽 반사 · 밀치기'],
      ['ob-pill-amber', '드래그 사격', '제자리 직선 발사'],
      ['ob-pill-emerald', '탭 즉시사용', '방어 · 회복 · 뽑기'],
    ];
    for (const [cls, head, sub] of items) {
      const box = makeEl('div', `ob-visual-card ${cls}`);
      box.appendChild(makeEl('strong', 'ob-visual-head', head));
      box.appendChild(makeEl('span', 'ob-visual-sub', sub));
      grid.appendChild(box);
    }
    container.appendChild(grid);
    return;
  }

  if (visualKind === 'ricochet') {
    const flow = makeEl('div', 'ob-flow-strip');
    const nodes = [
      ['ob-flow-node is-cyan', '벽 반사', '도탄! +15~25%'],
      ['ob-flow-arrow', '→', ''],
      ['ob-flow-node is-amber', '적 밀치기', '벽충돌 +5'],
      ['ob-flow-arrow', '→', ''],
      ['ob-flow-node is-rose', '적↔적 충돌', '연쇄충돌 +6'],
    ];
    for (const [cls, head, sub] of nodes) {
      const item = makeEl('div', cls);
      item.appendChild(makeEl('strong', '', head));
      if (sub) item.appendChild(makeEl('span', '', sub));
      flow.appendChild(item);
    }
    container.appendChild(flow);
    return;
  }

  const ringRow = makeEl('div', 'ob-timing-preview');
  const ring = makeEl('div', 'ob-ring-demo');
  ring.appendChild(makeEl('div', 'ob-ring-outer'));
  ring.appendChild(makeEl('div', 'ob-ring-target'));
  ring.appendChild(makeEl('span', 'ob-ring-label', 'TAP!'));
  ringRow.appendChild(ring);

  const info = makeEl('div', 'ob-timing-copy');
  info.appendChild(makeEl('strong', '', '링이 겹칠 때 원탭 (또는 Space)'));
  info.appendChild(makeEl('span', '', '공격: 카드 보너스 발동 · 방어: 받는 피해 -25%'));
  info.appendChild(makeEl('span', 'is-safe-note', '놓쳐도 페널티 0 (기본 효과 100% 유지)'));
  ringRow.appendChild(info);
  container.appendChild(ringRow);
}

export function createOnboardingController(els, options = {}) {
  const onTap = typeof options.onTap === 'function' ? options.onTap : () => {};
  const getPrefs = typeof options.getPrefs === 'function' ? options.getPrefs : () => ({});
  const onPrefsChange = typeof options.onPrefsChange === 'function' ? options.onPrefsChange : () => {};
  const onDismiss = typeof options.onDismiss === 'function' ? options.onDismiss : () => {};

  let stepIdx = 0;

  function renderQuickControl(step) {
    els.quickOpts.innerHTML = '';
    if (!step.quickControl) {
      els.quickOpts.hidden = true;
      return;
    }

    const prefs = getPrefs();
    els.quickOpts.hidden = false;

    if (step.quickControl === 'aimMode') {
      els.quickOpts.appendChild(makeEl('div', 'ob-quick-label', '드래그 조준 방식 선택 (언제든 변경 가능)'));
      const row = makeEl('div', 'ob-quick-row');
      const modes = [
        ['pull', '당기기 (새총 방식)', '반대 방향으로 조준'],
        ['push', '밀기 (직관 방식)', '손가락 방향으로 조준'],
      ];
      for (const [val, label, sub] of modes) {
        const active = (prefs.aimMode || 'pull') === val;
        const btn = makeEl('button', `ob-opt-btn ${active ? 'is-active' : ''}`.trim());
        btn.type = 'button';
        btn.appendChild(makeEl('strong', '', label));
        btn.appendChild(makeEl('span', '', sub));
        btn.addEventListener('click', () => {
          onTap();
          onPrefsChange({ aimMode: val });
          render();
        });
        row.appendChild(btn);
      }
      els.quickOpts.appendChild(row);
      return;
    }

    if (step.quickControl === 'timingAssist') {
      els.quickOpts.appendChild(makeEl('div', 'ob-quick-label', '원탭 타이밍 기능 설정 (전투 중에도 토글 가능)'));
      const row = makeEl('div', 'ob-quick-row');
      const modes = [
        [true, '타이밍 ON (추천)', '적중/방어 보너스 활성'],
        [false, '타이밍 OFF (순수 턴제)', '슬로우 없이 전략 계산만'],
      ];
      for (const [val, label, sub] of modes) {
        const active = (prefs.timingAssist !== false) === val;
        const btn = makeEl('button', `ob-opt-btn ${active ? 'is-active' : ''}`.trim());
        btn.type = 'button';
        btn.appendChild(makeEl('strong', '', label));
        btn.appendChild(makeEl('span', '', sub));
        btn.addEventListener('click', () => {
          onTap();
          onPrefsChange({ timingAssist: val });
          render();
        });
        row.appendChild(btn);
      }
      els.quickOpts.appendChild(row);
    }
  }

  function render() {
    const step = ONBOARDING_STEPS[stepIdx];
    els.stepPill.textContent = step.badge;
    els.title.textContent = step.title;
    els.lead.textContent = step.lead;

    els.dots.innerHTML = '';
    ONBOARDING_STEPS.forEach((s, idx) => {
      const dot = makeEl(
        'button',
        `ob-dot ${idx === stepIdx ? 'is-active' : idx < stepIdx ? 'is-done' : ''}`.trim()
      );
      dot.type = 'button';
      dot.setAttribute('aria-label', `${s.stepNumber}단계로 이동`);
      dot.addEventListener('click', () => {
        onTap();
        stepIdx = idx;
        render();
      });
      els.dots.appendChild(dot);
    });

    renderStepVisual(els.visual, step.visualKind);

    els.points.innerHTML = '';
    for (const pt of step.points) {
      els.points.appendChild(makeEl('li', '', pt));
    }

    renderQuickControl(step);

    const isFirst = stepIdx === 0;
    const isLast = stepIdx === ONBOARDING_STEPS.length - 1;
    els.btnPrev.hidden = isFirst;
    els.btnNext.textContent = isLast ? '이해했어요! 시작하기' : '다음 단계 →';
  }

  function close(forceDontShow = null) {
    if (els.modal.hidden) return;
    const dontShowAgain = forceDontShow !== null ? forceDontShow : Boolean(els.dontShow.checked);
    els.modal.hidden = true;
    onDismiss({ dontShowAgain });
  }

  function open(startStep = 0) {
    stepIdx = clampOnboardingStep(startStep);
    els.dontShow.checked = true;
    els.modal.hidden = false;
    render();
  }

  els.btnPrev.addEventListener('click', () => {
    onTap();
    stepIdx = clampOnboardingStep(stepIdx - 1);
    render();
  });

  els.btnNext.addEventListener('click', () => {
    onTap();
    if (stepIdx < ONBOARDING_STEPS.length - 1) {
      stepIdx += 1;
      render();
    } else {
      close();
    }
  });

  els.btnSkip.addEventListener('click', () => {
    onTap();
    close();
  });

  els.backdrop.addEventListener('click', () => {
    onTap();
    close();
  });

  if (els.btnReplayFromGuide) {
    els.btnReplayFromGuide.addEventListener('click', () => {
      onTap();
      if (typeof options.onReplayFromGuide === 'function') options.onReplayFromGuide();
      open(0);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.modal.hidden) {
      close();
    }
  });

  return { open, close };
}

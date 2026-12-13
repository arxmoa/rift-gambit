import {
  BATTLE_PHASES,
  executeSelectedAimAction,
  getSelectedCardDef,
  resolveEnemyTurn,
  selectHandCard,
  stepBattle,
  triggerTimingTap,
} from '../battle/engine.js';
import { drainSounds } from '../battle/fx.js';
import { ARENA, clamp } from '../battle/physics.js';
import { renderBattleCanvas } from '../battle/renderer.js';
import { getCardById } from '../data/cards.js';
import { playBattleSfx, playUiTap, unlockAudio } from '../platform/audio.js';

const EXEC_LABELS = Object.freeze({
  slingshot: '슬링샷',
  'aim-shot': '조준 사격',
  instant: '즉시 발동',
});

export function getBattleElements() {
  return {
    screen: document.getElementById('battle-screen'),
    title: document.getElementById('battle-title'),
    turn: document.getElementById('battle-turn'),
    mutationBanner: document.getElementById('battle-mutation-banner'),
    hp: document.getElementById('battle-hp'),
    shield: document.getElementById('battle-shield'),
    ap: document.getElementById('battle-ap'),
    piles: document.getElementById('battle-piles'),
    canvas: document.getElementById('battle-canvas'),
    log: document.getElementById('battle-log'),
    hand: document.getElementById('battle-hand'),
    btnTiming: document.getElementById('btn-battle-timing'),
    btnAimMode: document.getElementById('btn-battle-aim-mode'),
    btnEndTurn: document.getElementById('btn-battle-end-turn'),
    resultBox: document.getElementById('battle-result-box'),
    resultTitle: document.getElementById('battle-result-title'),
    resultMeta: document.getElementById('battle-result-meta'),
    btnContinue: document.getElementById('btn-battle-continue'),
  };
}

export function createBattleController(els, options) {
  const ctx = els.canvas.getContext('2d', { alpha: false });
  let state = null;
  let rafId = null;
  let lastTs = 0;
  let elapsed = 0;
  let aimMode = options.initialAimMode === 'push' ? 'push' : 'pull';
  let timingAssist = options.initialTimingAssist !== false;

  const aim = { active: false, pointerId: null, startX: 0, startY: 0, currX: 0, currY: 0, dx: 0, dy: 0, power: 0 };

  function flushSfx() {
    if (!state) return;
    for (const s of drainSounds(state)) playBattleSfx(s);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    els.canvas.width = Math.round(ARENA.width * dpr);
    els.canvas.height = Math.round(ARENA.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function toArenaCoords(clientX, clientY) {
    const rect = els.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * ARENA.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * ARENA.height,
    };
  }

  function updateAimVector() {
    const rawDx = aim.currX - aim.startX;
    const rawDy = aim.currY - aim.startY;
    const sign = aimMode === 'pull' ? -1 : 1;
    aim.dx = rawDx * sign;
    aim.dy = rawDy * sign;
    aim.power = clamp(Math.hypot(rawDx, rawDy) / 110, 0, 1);
  }

  function renderHand() {
    els.hand.innerHTML = '';
    if (!state) return;
    const canAct = state.phase === BATTLE_PHASES.PLAYER_TURN;

    for (const inst of state.deck.hand) {
      const def = getCardById(inst.cardId);
      if (!def) continue;
      const selected = state.selectedCardUid === inst.uid;
      const affordable = canAct && state.player.energy >= def.cost;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hand-card exec-${def.exec} ${selected ? 'is-selected' : ''}`.trim();
      btn.disabled = !affordable;

      const head = document.createElement('div');
      head.className = 'hand-card-head';
      const nameEl = document.createElement('span');
      nameEl.className = 'hand-card-name';
      nameEl.textContent = def.name;
      const costEl = document.createElement('span');
      costEl.className = 'hand-card-cost';
      costEl.textContent = `${def.cost} AP`;
      head.appendChild(nameEl);
      head.appendChild(costEl);

      const tagEl = document.createElement('div');
      tagEl.className = 'hand-card-tag';
      tagEl.textContent = EXEC_LABELS[def.exec] || def.exec;

      const descEl = document.createElement('div');
      descEl.className = 'hand-card-desc';
      descEl.textContent = def.desc;

      btn.appendChild(head);
      btn.appendChild(tagEl);
      btn.appendChild(descEl);

      btn.addEventListener('click', () => {
        unlockAudio();
        if (state && selectHandCard(state, inst.uid)) {
          if (def.exec !== 'instant') playUiTap();
          flushSfx();
          syncHud();
        }
      });
      els.hand.appendChild(btn);
    }
  }

  function syncHud() {
    if (!state) return;
    const p = state.player;
    els.title.textContent = state.encounterName;
    els.turn.textContent = `TURN ${state.turn}`;
    els.hp.textContent = `HP ${p.hp}/${p.maxHp}`;
    els.shield.textContent = `방어 ${p.shield}`;
    els.shield.classList.toggle('has-shield', p.shield > 0);
    els.piles.textContent = `${state.sectorTheme?.name || 'S1'} · 덱 ${state.deck.drawPile.length} · 버림 ${state.deck.discardPile.length} · 소멸 ${state.deck.exhaustPile.length}`;

    const mut = state.bossMutation;
    if (mut && (mut.id !== 'standard' || mut.flagNotes.length > 0)) {
      els.mutationBanner.hidden = false;
      const flagsText = mut.flagNotes.length > 0 ? ` // ${mut.flagNotes.join(' · ')}` : '';
      els.mutationBanner.textContent = `[${mut.badge}] ${mut.name}: ${mut.desc}${flagsText}`;
    } else {
      els.mutationBanner.hidden = true;
    }

    els.ap.innerHTML = '';
    for (let i = 0; i < p.energyMax; i += 1) {
      const pip = document.createElement('span');
      pip.className = `ap-pip ${i < p.energy ? 'is-on' : ''}`;
      els.ap.appendChild(pip);
    }

    const activeCard = getSelectedCardDef(state);
    const latestLog = state.logs[state.logs.length - 1] || '';
    els.log.textContent =
      state.phase === BATTLE_PHASES.PLAYER_TURN && activeCard
        ? `[${activeCard.name}] 선택됨 · 아레나를 드래그해 발사 (${latestLog})`
        : latestLog;

    const canAct = state.phase === BATTLE_PHASES.PLAYER_TURN;
    els.btnEndTurn.disabled = !canAct;
    els.btnTiming.textContent = timingAssist ? '타이밍: ON' : '타이밍: OFF';
    els.btnTiming.classList.toggle('is-active-toggle', timingAssist);
    els.btnAimMode.textContent = aimMode === 'pull' ? '조준: 당기기' : '조준: 밀기';

    renderHand();

    const finished =
      state.phase === BATTLE_PHASES.VICTORY || state.phase === BATTLE_PHASES.DEFEAT;
    els.resultBox.hidden = !finished;
    if (finished) {
      const win = state.phase === BATTLE_PHASES.VICTORY;
      els.resultTitle.textContent = win ? '교전 승리!' : '기체 대파 (GAME OVER)';
      els.resultTitle.className = `battle-result-title ${win ? 'is-win' : 'is-loss'}`;
      const m = state.metrics;
      els.resultMeta.textContent = win
        ? `${state.turn}턴 · Perfect ${m.perfectTimings} · 도탄 ${m.bankShots} · 연쇄 ${m.chainHits} · +${state.creditsReward} CR`
        : `${state.turn}턴 생존 · 누적 피해 ${m.totalDamageDealt}`;
      els.btnContinue.textContent = win ? '보상 수령 → 맵 복귀' : '엔딩 리포트 확인';
    }
  }

  function frame(now) {
    if (!state) return;
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    elapsed += dt;

    const prevPhase = state.phase;
    const prevHandLen = state.deck.hand.length;
    stepBattle(state, dt);
    flushSfx();
    if (state.phase !== prevPhase || state.deck.hand.length !== prevHandLen) syncHud();

    renderBattleCanvas(ctx, state, aim, elapsed);
    rafId = requestAnimationFrame(frame);
  }

  els.canvas.addEventListener('pointerdown', (e) => {
    unlockAudio();
    if (!state) return;
    if (state.timing && !state.timing.resolved) {
      e.preventDefault();
      triggerTimingTap(state);
      flushSfx();
      syncHud();
      return;
    }
    const card = getSelectedCardDef(state);
    if (state.phase !== BATTLE_PHASES.PLAYER_TURN || !card || state.player.energy < card.cost) return;
    e.preventDefault();
    els.canvas.setPointerCapture(e.pointerId);
    const pt = toArenaCoords(e.clientX, e.clientY);
    aim.active = true;
    aim.pointerId = e.pointerId;
    aim.startX = pt.x;
    aim.startY = pt.y;
    aim.currX = pt.x;
    aim.currY = pt.y;
    aim.power = 0;
  });

  els.canvas.addEventListener('pointermove', (e) => {
    if (!aim.active || e.pointerId !== aim.pointerId) return;
    e.preventDefault();
    const pt = toArenaCoords(e.clientX, e.clientY);
    aim.currX = pt.x;
    aim.currY = pt.y;
    updateAimVector();
  });

  function finishAim(e) {
    if (!aim.active || e.pointerId !== aim.pointerId) return;
    e.preventDefault();
    const pt = toArenaCoords(e.clientX, e.clientY);
    aim.currX = pt.x;
    aim.currY = pt.y;
    updateAimVector();
    if (state && executeSelectedAimAction(state, aim.dx, aim.dy, aim.power)) {
      flushSfx();
      syncHud();
    }
    aim.active = false;
    aim.pointerId = null;
  }

  els.canvas.addEventListener('pointerup', finishAim);
  els.canvas.addEventListener('pointercancel', () => { aim.active = false; aim.pointerId = null; });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && state && state.timing && !state.timing.resolved) {
      e.preventDefault();
      unlockAudio();
      triggerTimingTap(state);
      flushSfx();
      syncHud();
    }
  });

  els.btnTiming.addEventListener('click', () => {
    timingAssist = !timingAssist;
    if (state) state.timingAssist = timingAssist;
    if (typeof options.onTimingAssistChange === 'function') options.onTimingAssistChange(timingAssist);
    playUiTap();
    syncHud();
  });

  els.btnAimMode.addEventListener('click', () => {
    aimMode = aimMode === 'pull' ? 'push' : 'pull';
    if (typeof options.onAimModeChange === 'function') options.onAimModeChange(aimMode);
    playUiTap();
    syncHud();
  });

  els.btnEndTurn.addEventListener('click', () => {
    unlockAudio();
    if (state && resolveEnemyTurn(state)) {
      flushSfx();
      syncHud();
    }
  });

  els.btnContinue.addEventListener('click', () => {
    if (!state) return;
    const finishedState = state;
    stop();
    if (typeof options.onComplete === 'function') options.onComplete(finishedState);
  });

  function start(battleState) {
    stop();
    state = battleState;
    state.timingAssist = timingAssist;
    aim.active = false;
    els.screen.hidden = false;
    resizeCanvas();
    flushSfx();
    syncHud();
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    aim.active = false;
    state = null;
    els.screen.hidden = true;
  }

  return { start, stop };
}

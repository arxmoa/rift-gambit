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
import { playAimTension, playBattleSfx, playUiTap, unlockAudio } from '../platform/audio.js';
import { syncBattleHud } from './battle-hud.js';

export function getBattleElements() {
  return {
    screen: document.getElementById('battle-screen'),
    title: document.getElementById('battle-title'),
    turn: document.getElementById('battle-turn'),
    mutationBanner: document.getElementById('battle-mutation-banner'),
    hp: document.getElementById('battle-hp'),
    hpFill: document.getElementById('battle-hp-fill'),
    shield: document.getElementById('battle-shield'),
    ap: document.getElementById('battle-ap'),
    piles: document.getElementById('battle-piles'),
    intentBar: document.getElementById('battle-intent-bar'),
    canvas: document.getElementById('battle-canvas'),
    log: document.getElementById('battle-log'),
    cardTip: document.getElementById('battle-card-tip'),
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

  const aim = { active: false, pointerId: null, startX: 0, startY: 0, currX: 0, currY: 0, dx: 0, dy: 0, power: 0, tensionTier: 0 };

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
    const tier = aim.power >= 0.92 ? 3 : aim.power >= 0.64 ? 2 : aim.power >= 0.34 ? 1 : 0;
    if (tier > aim.tensionTier) {
      playAimTension(aim.power);
    }
    aim.tensionTier = tier;
  }

  function syncHud() {
    syncBattleHud(els, state, {
      timingAssist,
      aimMode,
      onSelectCard(uid, def) {
        unlockAudio();
        if (state && selectHandCard(state, uid)) {
          if (def.exec !== 'instant') playUiTap();
          flushSfx();
          syncHud();
        }
      },
    });
  }

  function frame(now) {
    if (!state) return;
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    elapsed += dt;

    const prevPhase = state.phase;
    const prevHandLen = state.deck.hand.length;
    const prevHp = state.player.hp;
    const prevShield = state.player.shield;
    stepBattle(state, dt);
    flushSfx();
    if (
      state.phase !== prevPhase ||
      state.deck.hand.length !== prevHandLen ||
      state.player.hp !== prevHp ||
      state.player.shield !== prevShield
    ) {
      syncHud();
    }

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
    aim.tensionTier = 0;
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
    aim.tensionTier = 0;
  }

  els.canvas.addEventListener('pointerup', finishAim);
  els.canvas.addEventListener('pointercancel', () => { aim.active = false; aim.pointerId = null; aim.tensionTier = 0; });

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

  function syncPrefs(next = {}) {
    if (next.aimMode === 'pull' || next.aimMode === 'push') aimMode = next.aimMode;
    if (typeof next.timingAssist === 'boolean') {
      timingAssist = next.timingAssist;
      if (state) state.timingAssist = timingAssist;
    }
    if (state) syncHud();
  }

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

  return { start, stop, syncPrefs };
}

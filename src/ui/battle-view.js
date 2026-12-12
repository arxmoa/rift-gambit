import {
  BATTLE_PHASES,
  launchSlingshotDash,
  performGuardAction,
  resolveEnemyTurn,
  stepBattle,
} from '../battle/engine.js';
import { ARENA, clamp } from '../battle/physics.js';
import { renderBattleCanvas } from '../battle/renderer.js';

export function getBattleElements() {
  return {
    screen: document.getElementById('battle-screen'),
    title: document.getElementById('battle-title'),
    turn: document.getElementById('battle-turn'),
    hp: document.getElementById('battle-hp'),
    shield: document.getElementById('battle-shield'),
    ap: document.getElementById('battle-ap'),
    canvas: document.getElementById('battle-canvas'),
    log: document.getElementById('battle-log'),
    btnGuard: document.getElementById('btn-battle-guard'),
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

  const aim = {
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    currX: 0,
    currY: 0,
    dx: 0,
    dy: 0,
    power: 0,
  };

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

  function syncHud() {
    if (!state) return;
    const p = state.player;
    els.title.textContent = state.encounterName;
    els.turn.textContent = `TURN ${state.turn}`;
    els.hp.textContent = `HP ${p.hp}/${p.maxHp}`;
    els.shield.textContent = `방어 ${p.shield}`;
    els.shield.classList.toggle('has-shield', p.shield > 0);

    els.ap.innerHTML = '';
    for (let i = 0; i < p.energyMax; i += 1) {
      const pip = document.createElement('span');
      pip.className = `ap-pip ${i < p.energy ? 'is-on' : ''}`;
      els.ap.appendChild(pip);
    }

    const latestLog = state.logs[state.logs.length - 1] || '';
    els.log.textContent = latestLog;

    const canAct = state.phase === BATTLE_PHASES.PLAYER_TURN;
    els.btnGuard.disabled = !canAct || p.energy < 1;
    els.btnEndTurn.disabled = !canAct;
    els.btnAimMode.textContent = aimMode === 'pull' ? '조준: 당기기' : '조준: 밀기';

    const finished =
      state.phase === BATTLE_PHASES.VICTORY || state.phase === BATTLE_PHASES.DEFEAT;
    els.resultBox.hidden = !finished;
    if (finished) {
      const win = state.phase === BATTLE_PHASES.VICTORY;
      els.resultTitle.textContent = win ? '교전 승리!' : '기체 대파 (GAME OVER)';
      els.resultTitle.className = `battle-result-title ${win ? 'is-win' : 'is-loss'}`;
      const m = state.metrics;
      els.resultMeta.textContent = win
        ? `${state.turn}턴 · 도탄 ${m.bankShots} · 벽 충돌 ${m.wallSlams} · 연쇄 ${m.chainHits} · 배럴 ${m.barrelsDetonated} · 보상 +${state.creditsReward} CR`
        : `${state.turn}턴 생존 · 누적 피해 ${m.totalDamageDealt}`;
      els.btnContinue.textContent = win ? '보상 수령 → 맵 복귀' : '타이틀로 돌아가기';
    }
  }

  function frame(now) {
    if (!state) return;
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    elapsed += dt;

    const prevPhase = state.phase;
    stepBattle(state, dt);
    if (state.phase !== prevPhase) syncHud();

    renderBattleCanvas(ctx, state, aim, elapsed);
    rafId = requestAnimationFrame(frame);
  }

  els.canvas.addEventListener('pointerdown', (e) => {
    if (!state || state.phase !== BATTLE_PHASES.PLAYER_TURN || state.player.energy < 1) return;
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
    if (state && launchSlingshotDash(state, aim.dx, aim.dy, aim.power)) {
      syncHud();
    }
    aim.active = false;
    aim.pointerId = null;
  }

  els.canvas.addEventListener('pointerup', finishAim);
  els.canvas.addEventListener('pointercancel', () => {
    aim.active = false;
    aim.pointerId = null;
  });

  els.btnGuard.addEventListener('click', () => {
    if (state && performGuardAction(state)) syncHud();
  });

  els.btnEndTurn.addEventListener('click', () => {
    if (state && resolveEnemyTurn(state)) syncHud();
  });

  els.btnAimMode.addEventListener('click', () => {
    aimMode = aimMode === 'pull' ? 'push' : 'pull';
    if (typeof options.onAimModeChange === 'function') options.onAimModeChange(aimMode);
    syncHud();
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
    aim.active = false;
    els.screen.hidden = false;
    resizeCanvas();
    syncHud();
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    aim.active = false;
    state = null;
    els.screen.hidden = true;
  }

  return { start, stop };
}

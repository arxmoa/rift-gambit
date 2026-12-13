import { computeAimShotPreview } from './card-actions.js';
import { getSelectedCardDef } from './engine.js';
import { drawBattleFx, drawHazards, drawTimingPrompt } from './fx-renderer.js';
import { ARENA, PHYSICS, computeTrajectoryPreview } from './physics.js';

function drawPolygon(ctx, sides, radius) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const a = (Math.PI * 2 * i) / sides - Math.PI * 0.5;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function getShapeSides(shape) {
  if (shape === 'octagon') return 8;
  if (shape === 'hexagon') return 6;
  if (shape === 'pentagon') return 5;
  if (shape === 'triangle') return 3;
  return 4;
}

function drawGrid(ctx, state) {
  const sectorBg = state.sector === 3 ? '#0a0714' : state.sector === 2 ? '#070d16' : '#070a12';
  ctx.fillStyle = sectorBg;
  ctx.fillRect(-16, -16, ARENA.width + 32, ARENA.height + 32);

  ctx.strokeStyle =
    state.sector === 3
      ? 'rgba(167, 139, 250, 0.08)'
      : state.sector === 2
        ? 'rgba(34, 211, 238, 0.085)'
        : 'rgba(56, 189, 248, 0.065)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.pad; x <= ARENA.width - ARENA.pad; x += 36) {
    ctx.moveTo(x, ARENA.pad);
    ctx.lineTo(x, ARENA.height - ARENA.pad);
  }
  for (let y = ARENA.pad; y <= ARENA.height - ARENA.pad; y += 36) {
    ctx.moveTo(ARENA.pad, y);
    ctx.lineTo(ARENA.width - ARENA.pad, y);
  }
  ctx.stroke();

  const phase = state.phase;
  const borderColor =
    phase === 'GUARD_TIMING'
      ? 'rgba(253, 224, 71, 0.75)'
      : phase === 'ANIMATING'
        ? 'rgba(251, 191, 36, 0.55)'
        : phase === 'DEFEAT'
          ? 'rgba(251, 113, 133, 0.55)'
          : state.sector === 3
            ? 'rgba(192, 132, 252, 0.36)'
            : 'rgba(34, 211, 238, 0.32)';
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.pad, ARENA.pad, ARENA.width - ARENA.pad * 2, ARENA.height - ARENA.pad * 2);
}

function drawEnemyTelegraphs(ctx, state) {
  const p = state.player;
  ctx.save();
  for (const e of state.enemies) {
    if (e.hp <= 0 || !e.intent || e.intent.kind === 'guard') continue;
    if (e.intent.kind === 'shield-all') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    const k = e.intent.kind;
    ctx.strokeStyle =
      k === 'snipe'
        ? 'rgba(251, 191, 36, 0.44)'
        : k === 'drain' || k === 'rift-pulse'
          ? 'rgba(192, 132, 252, 0.45)'
          : 'rgba(251, 113, 133, 0.36)';
    ctx.lineWidth = k === 'snipe' || k === 'drain' ? 1.6 : 2;
    ctx.setLineDash(k === 'snipe' || k === 'drain' ? [6, 5] : [4, 4]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    if (k === 'snipe' || k === 'drain' || k === 'rift-pulse') {
      ctx.lineTo(p.x, p.y);
    } else {
      const ang = Math.atan2(p.y - e.y, p.x - e.x);
      ctx.lineTo(e.x + Math.cos(ang) * 58, e.y + Math.sin(ang) * 58);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawAimPreview(ctx, state, aim, timeSec) {
  const card = getSelectedCardDef(state);
  const isShot = card && card.exec === 'aim-shot';
  const prevBounces = state.player.maxBounces;
  if (card && card.params && card.params.bonusBounces) {
    state.player.maxBounces += card.params.bonusBounces;
  }
  const preview = isShot
    ? computeAimShotPreview(state, aim.dx, aim.dy, card)
    : computeTrajectoryPreview(state, aim.dx, aim.dy, aim.power);
  state.player.maxBounces = prevBounces;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.setLineDash(isShot ? [10, 4] : [7, 6]);
  ctx.lineDashOffset = -timeSec * 44;
  ctx.strokeStyle = isShot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(34, 211, 238, 0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  preview.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();
  ctx.setLineDash([]);

  for (const bm of preview.bounceMarkers) {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(bm.x, bm.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const eId of preview.lockedEnemyIds) {
    const e = state.enemies.find((item) => item.id === eId);
    if (!e || e.hp <= 0) continue;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 7 + Math.sin(timeSec * 14) * 1.8, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const hId of preview.lockedHazardIds) {
    const h = state.hazards.find((item) => item.id === hId);
    if (!h || !h.alive) continue;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.8;
    if (h.type === 'barrel') {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.blastRadius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (h.type === 'gravity-core') {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.pullRadius || 118, 0, Math.PI * 2);
      ctx.stroke();
    } else if (h.type === 'bumper') {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(aim.startX, aim.startY, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(aim.startX, aim.startY);
  ctx.lineTo(aim.currX, aim.currY);
  ctx.stroke();
  ctx.restore();
}

function drawEnemies(ctx, enemies) {
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.shield > 0) {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
    const sides = getShapeSides(e.shape);
    drawPolygon(ctx, sides, e.radius);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    drawPolygon(ctx, sides, e.radius * 0.44);
    ctx.fill();

    const bw = e.radius * 2.1;
    const by = e.radius + 6;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-bw / 2, by, bw, 4);
    ctx.fillStyle = e.color;
    ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 4);

    if (e.intent) {
      ctx.font = '800 10.5px sans-serif';
      const w = ctx.measureText(e.intent.label).width + 10;
      const ly = -e.radius - 19;
      ctx.fillStyle = 'rgba(7, 10, 18, 0.82)';
      ctx.fillRect(-w / 2, ly, w, 15);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle =
        e.intent.kind === 'guard' || e.intent.kind === 'shield-all' ? '#93c5fd' : '#fda4af';
      ctx.fillText(e.intent.label, 0, ly + 8);
    }

    const tags = [e.shield > 0 ? `${e.hp}+${e.shield}` : String(e.hp)];
    if (e.mark > 0) tags.push(`표식${e.mark}`);
    if (e.vulnerable > 0) tags.push(`취약${e.vulnerable}`);
    ctx.font = '700 9.5px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(tags.join(' '), 0, by + 5);
    ctx.restore();
  }
}

function drawPlayer(ctx, player) {
  if (player.trail.length > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < player.trail.length; i += 1) {
      const a = player.trail[i - 1];
      const b = player.trail[i];
      const ratio = i / player.trail.length;
      ctx.strokeStyle = '#22d3ee';
      ctx.globalAlpha = ratio * 0.65;
      ctx.lineWidth = ratio * 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.shield > 0) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(player.angle);
  ctx.fillStyle = player.hitFlash > 0 ? '#fb7185' : '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-4, -4.5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderBattleCanvas(ctx, state, aim, timeSec) {
  ctx.save();
  if (state.fx.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.fx.shake, (Math.random() - 0.5) * state.fx.shake);
  }
  drawGrid(ctx, state);
  drawEnemyTelegraphs(ctx, state);
  if (aim.active && aim.power >= PHYSICS.minPower && state.phase === 'PLAYER_TURN') {
    drawAimPreview(ctx, state, aim, timeSec);
  }
  drawHazards(ctx, state.hazards, timeSec);
  drawEnemies(ctx, state.enemies);
  drawPlayer(ctx, state.player);
  drawBattleFx(ctx, state.fx);
  drawTimingPrompt(ctx, state.timing);
  ctx.restore();
}

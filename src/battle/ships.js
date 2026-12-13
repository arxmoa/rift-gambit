export { drawSectorBackdrop as drawStarfield } from './backdrop.js';

export function drawThrusterFlame(ctx, x, y, len, width, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - width);
  ctx.lineTo(x - len, y);
  ctx.lineTo(x, y + width);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - width * 0.45);
  ctx.lineTo(x - len * 0.52, y);
  ctx.lineTo(x, y + width * 0.45);
  ctx.closePath();
  ctx.fill();
}

function makeHullGradient(ctx, light, dark, hitFlash) {
  if (hitFlash) return '#fb7185';
  const g = ctx.createLinearGradient(18, -14, -14, 14);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  return g;
}

function drawCanopy(ctx, x, y, rx, ry, coreColor) {
  const g = ctx.createRadialGradient(x + rx * 0.25, y - ry * 0.25, 0.5, x, y, Math.max(rx, ry));
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.42, coreColor);
  g.addColorStop(1, '#0c1b2e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayerHull(ctx, chassisId, hitFlash = false, ghostColor = null) {
  if (chassisId === 'volt') {
    ctx.fillStyle = ghostColor || makeHullGradient(ctx, '#fffbeb', '#94a3b8', hitFlash);
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(3, -5);
    ctx.lineTo(-10, -13);
    ctx.lineTo(-13, -7);
    ctx.lineTo(-5, -3);
    ctx.lineTo(-5, 3);
    ctx.lineTo(-13, 7);
    ctx.lineTo(-10, 13);
    ctx.lineTo(3, 5);
    ctx.closePath();
    ctx.fill();

    if (!ghostColor) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-5, 0);
      ctx.stroke();
      drawCanopy(ctx, 4, 0, 5.2, 3.2, '#fde047');
    }
    return;
  }

  if (chassisId === 'aegis') {
    ctx.fillStyle = ghostColor || makeHullGradient(ctx, '#cbd5e1', '#475569', hitFlash);
    ctx.beginPath();
    ctx.moveTo(17, -7);
    ctx.lineTo(20, 0);
    ctx.lineTo(17, 7);
    ctx.lineTo(6, 15);
    ctx.lineTo(-11, 13);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-11, -13);
    ctx.lineTo(6, -15);
    ctx.closePath();
    ctx.fill();

    if (!ghostColor) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = makeHullGradient(ctx, '#f8fafc', '#94a3b8', hitFlash);
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(4, -8);
      ctx.lineTo(-9, -6);
      ctx.lineTo(-9, 6);
      ctx.lineTo(4, 8);
      ctx.closePath();
      ctx.fill();
      drawCanopy(ctx, 2, 0, 5.4, 3.6, '#34d399');
    }
    return;
  }

  // Default: Ronin forward-swept blade interceptor
  ctx.fillStyle = ghostColor || makeHullGradient(ctx, '#f8fafc', '#64748b', hitFlash);
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.lineTo(5, -6);
  ctx.lineTo(10, -15);
  ctx.lineTo(-6, -11);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-6, 11);
  ctx.lineTo(10, 15);
  ctx.lineTo(5, 6);
  ctx.closePath();
  ctx.fill();

  if (!ghostColor) {
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(-5, -10);
    ctx.moveTo(4, 5);
    ctx.lineTo(-5, 10);
    ctx.stroke();
    drawCanopy(ctx, 4.5, 0, 6.2, 2.8, '#22d3ee');
  }
}

export function drawPlayerAfterimages(ctx, afterimages = []) {
  if (!afterimages.length) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const ghost of afterimages) {
    const a = Math.max(0, ghost.life / ghost.maxLife);
    ctx.save();
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle);
    ctx.globalAlpha = a * 0.36;
    drawPlayerHull(ctx, ghost.chassisId, false, ghost.color);
    ctx.restore();
  }
  ctx.restore();
}

export function drawPlayerShip(ctx, player, chassisId, timeSec) {
  const accent = chassisId === 'volt' ? '#fbbf24' : chassisId === 'aegis' ? '#34d399' : '#22d3ee';

  if (player.trail.length > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i < player.trail.length; i += 1) {
      const a = player.trail[i - 1];
      const b = player.trail[i];
      const ratio = i / player.trail.length;
      ctx.strokeStyle = accent;
      ctx.globalAlpha = ratio * 0.58;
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

  ctx.strokeStyle =
    chassisId === 'volt'
      ? 'rgba(251, 191, 36, 0.32)'
      : chassisId === 'aegis'
        ? 'rgba(52, 211, 153, 0.34)'
        : 'rgba(34, 211, 238, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius + 7, 0, Math.PI * 2);
  ctx.stroke();

  if (player.shield > 0) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(player.angle);
  const boosting = player.dashTimer > 0;
  const flame = (boosting ? 19 : 8.5) + Math.sin(timeSec * 36) * 2.5;

  if (chassisId === 'volt') {
    drawThrusterFlame(ctx, -11, -7, flame, 3, '#fde047');
    drawThrusterFlame(ctx, -11, 7, flame, 3, '#fde047');
  } else if (chassisId === 'aegis') {
    drawThrusterFlame(ctx, -13, -5, flame * 0.9, 3.2, '#6ee7b7');
    drawThrusterFlame(ctx, -13, 5, flame * 0.9, 3.2, '#6ee7b7');
  } else {
    drawThrusterFlame(ctx, -11, -4, flame, 2.6, '#67e8f9');
    drawThrusterFlame(ctx, -11, 4, flame, 2.6, '#67e8f9');
  }

  drawPlayerHull(ctx, chassisId, player.hitFlash > 0, null);
  ctx.restore();
}

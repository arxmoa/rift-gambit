import { ARENA } from './physics.js';

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 73 + 19) % 344) + 8,
  y: ((i * 127 + 41) % 404) + 8,
  r: i % 5 === 0 ? 1.6 : i % 2 === 0 ? 1.1 : 0.75,
  speed: i % 4 === 0 ? 9 : 4.5,
  phase: i * 0.7,
}));

export function drawThrusterFlame(ctx, x, y, len, width, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - width);
  ctx.lineTo(x - len, y);
  ctx.lineTo(x, y + width);
  ctx.closePath();
  ctx.fill();
}

export function drawStarfield(ctx, state, timeSec) {
  const s = ((Math.max(1, state.sector || 1) - 1) % 3) + 1;
  const topColor = s === 3 ? '#140924' : s === 2 ? '#081829' : '#0b1222';
  const botColor = s === 3 ? '#07050f' : s === 2 ? '#050a14' : '#060912';
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, botColor);
  ctx.fillStyle = grad;
  ctx.fillRect(-16, -16, ARENA.width + 32, ARENA.height + 32);

  ctx.save();
  ctx.strokeStyle =
    s === 3 ? 'rgba(192, 132, 252, 0.08)' : s === 2 ? 'rgba(34, 211, 238, 0.085)' : 'rgba(56, 189, 248, 0.07)';
  ctx.lineWidth = 1;
  for (const r of [72, 136, 200]) {
    ctx.beginPath();
    ctx.arc(ARENA.width * 0.5, ARENA.height * 0.48, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const st of STARS) {
    const sy = ((st.y + timeSec * st.speed) % (ARENA.height - 16)) + 8;
    const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + st.phase));
    ctx.fillStyle = s === 3 && st.r > 1.3 ? `rgba(216, 180, 254, ${alpha})` : `rgba(226, 232, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(st.x, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.beginPath();
  for (let x = ARENA.pad; x <= ARENA.width - ARENA.pad; x += 42) {
    ctx.moveTo(x, ARENA.pad);
    ctx.lineTo(x, ARENA.height - ARENA.pad);
  }
  for (let y = ARENA.pad; y <= ARENA.height - ARENA.pad; y += 42) {
    ctx.moveTo(ARENA.pad, y);
    ctx.lineTo(ARENA.width - ARENA.pad, y);
  }
  ctx.stroke();

  const phase = state.phase;
  ctx.strokeStyle =
    phase === 'GUARD_TIMING'
      ? 'rgba(253, 224, 71, 0.82)'
      : phase === 'ANIMATING'
        ? 'rgba(251, 191, 36, 0.6)'
        : phase === 'ENEMY_TURN'
          ? 'rgba(251, 113, 133, 0.65)'
          : phase === 'DEFEAT'
            ? 'rgba(251, 113, 133, 0.55)'
            : s === 3
              ? 'rgba(192, 132, 252, 0.38)'
              : 'rgba(34, 211, 238, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.pad, ARENA.pad, ARENA.width - ARENA.pad * 2, ARENA.height - ARENA.pad * 2);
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
      ctx.globalAlpha = ratio * 0.65;
      ctx.lineWidth = ratio * 12;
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
  const flame = (boosting ? 18 : 8) + Math.sin(timeSec * 36) * 2.5;
  const hull = player.hitFlash > 0 ? '#fb7185' : '#f8fafc';

  if (chassisId === 'volt') {
    drawThrusterFlame(ctx, -11, -7, flame, 3, '#fde047');
    drawThrusterFlame(ctx, -11, 7, flame, 3, '#fde047');
    ctx.fillStyle = hull;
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
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (chassisId === 'aegis') {
    drawThrusterFlame(ctx, -13, -5, flame * 0.9, 3.2, '#6ee7b7');
    drawThrusterFlame(ctx, -13, 5, flame * 0.9, 3.2, '#6ee7b7');
    ctx.fillStyle = '#cbd5e1';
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
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(4, -8);
    ctx.lineTo(-9, -6);
    ctx.lineTo(-9, 6);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#34d399';
    ctx.fillRect(-3, -4, 9, 8);
  } else {
    drawThrusterFlame(ctx, -11, -4, flame, 2.6, '#67e8f9');
    drawThrusterFlame(ctx, -11, 4, flame, 2.6, '#67e8f9');
    ctx.fillStyle = hull;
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
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-2, -4.2);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-2, 4.2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

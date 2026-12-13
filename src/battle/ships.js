import { ARENA } from './physics.js';

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 73 + 19) % 344) + 8,
  y: ((i * 127 + 41) % 404) + 8,
  r: i % 5 === 0 ? 1.6 : i % 2 === 0 ? 1.1 : 0.75,
  speed: i % 4 === 0 ? 9 : 4.5,
  phase: i * 0.7,
}));

export function drawStarfield(ctx, state, timeSec) {
  const s = ((Math.max(1, state.sector || 1) - 1) % 3) + 1;
  const topColor = s === 3 ? '#140924' : s === 2 ? '#081829' : '#0b1222';
  const botColor = s === 3 ? '#07050f' : s === 2 ? '#050a14' : '#060912';
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, botColor);
  ctx.fillStyle = grad;
  ctx.fillRect(-16, -16, ARENA.width + 32, ARENA.height + 32);

  // Subtle orbital radar rings
  ctx.save();
  ctx.strokeStyle =
    s === 3 ? 'rgba(192, 132, 252, 0.08)' : s === 2 ? 'rgba(34, 211, 238, 0.085)' : 'rgba(56, 189, 248, 0.07)';
  ctx.lineWidth = 1;
  for (const r of [72, 136, 200]) {
    ctx.beginPath();
    ctx.arc(ARENA.width * 0.5, ARENA.height * 0.48, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Drifting starlight
  for (const st of STARS) {
    const sy = ((st.y + timeSec * st.speed) % (ARENA.height - 16)) + 8;
    const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + st.phase));
    ctx.fillStyle = s === 3 && st.r > 1.3 ? `rgba(216, 180, 254, ${alpha})` : `rgba(226, 232, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(st.x, sy, st.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle tactical grid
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

function drawThrusterFlame(ctx, x, y, len, width, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - width);
  ctx.lineTo(x - len, y);
  ctx.lineTo(x, y + width);
  ctx.closePath();
  ctx.fill();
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

  // Subtle friendly halo for instant mobile recognition
  ctx.strokeStyle =
    chassisId === 'volt'
      ? 'rgba(251, 191, 36, 0.3)'
      : chassisId === 'aegis'
        ? 'rgba(52, 211, 153, 0.32)'
        : 'rgba(34, 211, 238, 0.32)';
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
    // Twin-boom coil fighter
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
    // Heavy armored ram cruiser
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
    // Ronin forward-swept blade interceptor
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

function drawEnemyHull(ctx, e, r, hullColor, timeSec) {
  const cls = e.shipClass || (e.tier === 'boss' ? 'boss' : 'interceptor');
  ctx.fillStyle = hullColor;

  if (cls === 'boss') {
    // Capital dreadnought with twin wings + rotating orbital shield ring + turrets
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.rotate(timeSec * 0.65);
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(r * 1.08, 0);
    ctx.lineTo(r * 0.42, -r * 0.46);
    ctx.lineTo(r * 0.15, -r * 1.02);
    ctx.lineTo(-r * 0.68, -r * 0.84);
    ctx.lineTo(-r * 0.96, -r * 0.34);
    ctx.lineTo(-r * 0.78, 0);
    ctx.lineTo(-r * 0.96, r * 0.34);
    ctx.lineTo(-r * 0.68, r * 0.84);
    ctx.lineTo(r * 0.15, r * 1.02);
    ctx.lineTo(r * 0.42, r * 0.46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(r * 0.08, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(r * 0.16, 0, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    // Twin gun pods
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(r * 0.3, -r * 0.64, r * 0.46, 3.5);
    ctx.fillRect(r * 0.3, r * 0.64 - 3.5, r * 0.46, 3.5);
    return;
  }

  if (cls === 'sniper') {
    ctx.beginPath();
    ctx.moveTo(r * 1.32, 0);
    ctx.lineTo(r * 0.25, -r * 0.35);
    ctx.lineTo(-r * 0.85, -r * 0.92);
    ctx.lineTo(-r * 0.55, 0);
    ctx.lineTo(-r * 0.85, r * 0.92);
    ctx.lineTo(r * 0.25, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.2, -2.2, r * 1.15, 4.4);
    return;
  }

  if (cls === 'heavy' || cls === 'elite-heavy') {
    ctx.beginPath();
    ctx.moveTo(r * 0.95, -r * 0.42);
    ctx.lineTo(r * 1.06, 0);
    ctx.lineTo(r * 0.95, r * 0.42);
    ctx.lineTo(r * 0.2, r * 0.96);
    ctx.lineTo(-r * 0.84, r * 0.78);
    ctx.lineTo(-r * 0.96, 0);
    ctx.lineTo(-r * 0.84, -r * 0.78);
    ctx.lineTo(r * 0.2, -r * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.35, -r * 0.45, r * 0.78, r * 0.9);
    return;
  }

  if (cls === 'orbiter') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hullColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, timeSec * 1.8, timeSec * 1.8 + Math.PI * 1.35);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(r * 0.16, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Default: interceptor / elite-striker
  ctx.beginPath();
  ctx.moveTo(r * 1.18, 0);
  ctx.lineTo(-r * 0.35, -r * 0.95);
  ctx.lineTo(-r * 0.9, -r * 0.45);
  ctx.lineTo(-r * 0.45, 0);
  ctx.lineTo(-r * 0.9, r * 0.45);
  ctx.lineTo(-r * 0.35, r * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(r * 0.52, 0);
  ctx.lineTo(-r * 0.22, -r * 0.34);
  ctx.lineTo(-r * 0.22, r * 0.34);
  ctx.closePath();
  ctx.fill();
}

export function drawEnemyShip(ctx, e, player, timeSec) {
  if (e.hp <= 0) return;
  const hoverY = Math.sin(timeSec * 3.1 + (e.cycleOffset || 0) * 1.7) * 1.6;
  const drawX = e.x + (e.animOffsetX || 0);
  const drawY = e.y + (e.animOffsetY || 0) + hoverY;
  const aimAng = Math.atan2(player.y - drawY, player.x - drawX);
  const threatening = e.intent && e.intent.kind !== 'guard' && e.intent.kind !== 'shield-all';
  const pulse = threatening ? 1 + Math.sin(timeSec * 6.5 + (e.cycleOffset || 0)) * 0.045 : 1;

  ctx.save();
  ctx.translate(drawX, drawY);

  if (e.tier === 'elite') {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (e.shield > 0) {
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.rotate(aimAng);
  ctx.scale(pulse, pulse);
  drawThrusterFlame(ctx, -e.radius * 0.72, 0, 6 + Math.sin(timeSec * 24) * 1.8, 2.6, 'rgba(251, 146, 60, 0.85)');
  drawEnemyHull(ctx, e, e.radius, e.hitFlash > 0 ? '#ffffff' : e.color, timeSec);
  ctx.restore();

  const bw = Math.max(30, e.radius * 2.1);
  const by = e.radius + 6;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(-bw / 2, by, bw, 4.5);
  ctx.fillStyle = e.color;
  ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), 4.5);

  if (e.intent) {
    ctx.font = '800 10.5px sans-serif';
    const w = ctx.measureText(e.intent.label).width + 10;
    const ly = -e.radius - 19;
    ctx.fillStyle = 'rgba(7, 10, 18, 0.86)';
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
  ctx.fillText(tags.join(' '), 0, by + 5.5);
  ctx.restore();
}

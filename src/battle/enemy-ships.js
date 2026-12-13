import { drawThrusterFlame } from './ships.js';

function makeEnemyGrad(ctx, r, baseColor, hitFlash) {
  if (hitFlash) return '#ffffff';
  const g = ctx.createLinearGradient(r, -r, -r, r);
  g.addColorStop(0, baseColor);
  g.addColorStop(1, '#1e293b');
  return g;
}

function drawEnemyCore(ctx, x, y, r, color, damaged) {
  const g = ctx.createRadialGradient(x + r * 0.2, y - r * 0.2, 0.5, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, damaged ? '#fb7185' : color);
  g.addColorStop(1, '#090d16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemyHull(ctx, e, r, timeSec, damaged) {
  const cls = e.shipClass || (e.tier === 'boss' ? 'boss' : 'interceptor');
  const hit = e.hitFlash > 0;
  ctx.fillStyle = makeEnemyGrad(ctx, r, e.color, hit);

  if (cls === 'boss') {
    ctx.save();
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.rotate(timeSec * 0.65);
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-timeSec * 1.1);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Wing panel seams & twin turrets
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath();
    ctx.moveTo(r * 0.3, -r * 0.42);
    ctx.lineTo(-r * 0.55, -r * 0.66);
    ctx.moveTo(r * 0.3, r * 0.42);
    ctx.lineTo(-r * 0.55, r * 0.66);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(r * 0.08, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    drawEnemyCore(ctx, r * 0.14, 0, r * 0.24, '#fef08a', damaged);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(r * 0.3, -r * 0.65, r * 0.48, 3.6);
    ctx.fillRect(r * 0.3, r * 0.65 - 3.6, r * 0.48, 3.6);
    ctx.fillStyle = e.color;
    ctx.fillRect(r * 0.72, -r * 0.65, 3, 3.6);
    ctx.fillRect(r * 0.72, r * 0.65 - 3.6, 3, 3.6);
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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.2, -2.2, r * 1.18, 4.4);
    drawEnemyCore(ctx, -r * 0.08, 0, r * 0.24, '#fde047', damaged);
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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-r * 0.35, -r * 0.44, r * 0.76, r * 0.88);
    drawEnemyCore(ctx, r * 0.1, 0, r * 0.26, e.color, damaged);
    return;
  }

  if (cls === 'orbiter') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = e.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.02, timeSec * 1.8, timeSec * 1.8 + Math.PI * 1.35);
    ctx.stroke();
    drawEnemyCore(ctx, r * 0.14, 0, r * 0.36, '#f0abfc', damaged);
    return;
  }

  ctx.beginPath();
  ctx.moveTo(r * 1.18, 0);
  ctx.lineTo(-r * 0.35, -r * 0.95);
  ctx.lineTo(-r * 0.9, -r * 0.45);
  ctx.lineTo(-r * 0.45, 0);
  ctx.lineTo(-r * 0.9, r * 0.45);
  ctx.lineTo(-r * 0.35, r * 0.95);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 1;
  ctx.stroke();
  drawEnemyCore(ctx, r * 0.14, 0, r * 0.28, '#fde68a', damaged);
}

export function drawEnemyShip(ctx, e, player, timeSec) {
  if (e.hp <= 0) return;
  const hoverY = Math.sin(timeSec * 3.1 + (e.cycleOffset || 0) * 1.7) * 1.6;
  const drawX = e.x + (e.animOffsetX || 0);
  const drawY = e.y + (e.animOffsetY || 0) + hoverY;
  const aimAng = Math.atan2(player.y - drawY, player.x - drawX);
  const threatening = e.intent && e.intent.kind !== 'guard' && e.intent.kind !== 'shield-all';
  const pulse = threatening ? 1 + Math.sin(timeSec * 6.5 + (e.cycleOffset || 0)) * 0.045 : 1;
  const damaged = e.hp / Math.max(1, e.maxHp) <= 0.35;

  ctx.save();
  ctx.translate(drawX, drawY);

  if (e.tier === 'elite') {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.58)';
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
  drawThrusterFlame(
    ctx,
    -e.radius * 0.72,
    0,
    6.5 + Math.sin(timeSec * 24) * 1.8,
    2.6,
    'rgba(251, 146, 60, 0.85)'
  );
  drawEnemyHull(ctx, e, e.radius, timeSec, damaged);
  ctx.restore();

  const bw = Math.max(30, e.radius * 2.1);
  const by = e.radius + 6;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(-bw / 2, by, bw, 4.5);
  ctx.fillStyle = damaged ? '#fb7185' : e.color;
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

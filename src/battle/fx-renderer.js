import { ARENA } from './physics.js';
import { isInsideSweetSpot } from './timing.js';

function drawPoly(ctx, sides, radius) {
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

export function drawHazards(ctx, hazards, timeSec = 0) {
  for (const h of hazards) {
    if (!h.alive) continue;
    ctx.save();
    ctx.translate(h.x, h.y);

    if (h.type === 'bumper') {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, h.radius + 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#0e293d';
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(timeSec * 0.8);
      ctx.fillStyle = '#fde047';
      drawPoly(ctx, 4, h.radius * 0.48);
      ctx.fill();
      ctx.restore();
      continue;
    }

    if (h.type === 'gravity-core') {
      const pullR = h.pullRadius || 118;
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, pullR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(167, 139, 250, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, h.radius + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, timeSec * 2.4, timeSec * 2.4 + Math.PI * 1.45);
      ctx.stroke();

      ctx.fillStyle = '#1e1038';
      ctx.beginPath();
      ctx.arc(0, 0, h.radius * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    ctx.fillStyle = 'rgba(251, 146, 60, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, h.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = h.color;
    drawPoly(ctx, 8, h.radius);
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#070a12';
    ctx.font = '900 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 0.5);
    ctx.restore();
  }
}

export function drawTimingPrompt(ctx, timing) {
  if (!timing || timing.resolved) return;
  const maxR = 68;
  const minR = 14;
  const progress = Math.min(1, timing.elapsedMs / timing.totalMs);
  const currR = maxR - (maxR - minR) * progress;
  const targetR = maxR - (maxR - minR) * (timing.targetMs / timing.totalMs);
  const sweet = isInsideSweetSpot(timing);

  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 18, 0.36)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  ctx.strokeStyle = sweet ? '#fde047' : 'rgba(253, 224, 71, 0.48)';
  ctx.lineWidth = sweet ? 4.5 : 2.5;
  ctx.beginPath();
  ctx.arc(timing.x, timing.y, targetR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = sweet ? '#ffffff' : '#22d3ee';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(timing.x, timing.y, currR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '900 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = sweet ? '#fde047' : '#f8fafc';
  const msg = timing.kind === 'GUARD' ? '지금 탭! 피해 -25%' : '지금 탭! 추가 보너스';
  ctx.fillText(msg, timing.x, Math.max(32, timing.y - targetR - 14));
  ctx.restore();
}

export function drawDamageVignette(ctx, fx) {
  if (!fx || !fx.vignette || fx.vignette <= 0.01) return;
  const cx = ARENA.width * 0.5;
  const cy = ARENA.height * 0.5;
  const grad = ctx.createRadialGradient(cx, cy, ARENA.width * 0.25, cx, cy, ARENA.height * 0.65);
  grad.addColorStop(0, 'rgba(225, 29, 72, 0)');
  grad.addColorStop(1, `rgba(225, 29, 72, ${(fx.vignette * 0.52).toFixed(3)})`);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.restore();
}

export function drawBattleFx(ctx, fx) {
  // Low-HP drifting smoke & sparks
  if (fx.smoke && fx.smoke.length > 0) {
    ctx.save();
    for (const sm of fx.smoke) {
      const a = Math.max(0, sm.life / sm.maxLife);
      if (sm.kind === 'smoke') {
        ctx.fillStyle = `rgba(100, 116, 139, ${(a * 0.36).toFixed(3)})`;
      } else {
        ctx.fillStyle = sm.color || '#fb923c';
        ctx.globalAlpha = a * 0.9;
      }
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // Rotating metallic hull debris shards
  if (fx.debris && fx.debris.length > 0) {
    ctx.save();
    for (const db of fx.debris) {
      const a = Math.max(0, db.life / db.maxLife);
      ctx.save();
      ctx.translate(db.x, db.y);
      ctx.rotate(db.rot);
      ctx.globalAlpha = a;
      ctx.fillStyle = db.color;
      drawPoly(ctx, db.sides || 3, db.size);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const bm of fx.beams || []) {
    const a = Math.max(0, bm.life / bm.maxLife);
    ctx.lineCap = 'round';
    ctx.strokeStyle = bm.color;
    ctx.globalAlpha = a * 0.5;
    ctx.lineWidth = bm.width * 2.1 * a;
    ctx.beginPath();
    ctx.moveTo(bm.x1, bm.y1);
    ctx.lineTo(bm.x2, bm.y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = a * 0.92;
    ctx.lineWidth = Math.max(1.5, bm.width * 0.55 * a);
    ctx.beginPath();
    ctx.moveTo(bm.x1, bm.y1);
    ctx.lineTo(bm.x2, bm.y2);
    ctx.stroke();
  }
  for (const rg of fx.rings) {
    const a = Math.max(0, rg.life / rg.maxLife);
    ctx.strokeStyle = rg.color;
    ctx.globalAlpha = a * 0.85;
    ctx.lineWidth = rg.width * a;
    ctx.beginPath();
    ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const sl of fx.slashes) {
    const a = Math.max(0, sl.life / sl.maxLife);
    ctx.save();
    ctx.translate(sl.x, sl.y);
    ctx.rotate(sl.angle);
    ctx.fillStyle = sl.color;
    ctx.globalAlpha = a * 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, 48 * (1.2 - a * 0.3), 4 * a, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const pt of fx.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pop of fx.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    ctx.font = `800 ${pop.size}px sans-serif`;
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

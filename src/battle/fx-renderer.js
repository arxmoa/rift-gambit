import { ARENA } from './physics.js';
import { isInsideSweetSpot } from './timing.js';

export function drawTimingPrompt(ctx, timing) {
  if (!timing || timing.resolved) return;
  const maxR = 68;
  const minR = 14;
  const progress = Math.min(1, timing.elapsedMs / timing.totalMs);
  const currR = maxR - (maxR - minR) * progress;
  const targetR = maxR - (maxR - minR) * (timing.targetMs / timing.totalMs);
  const sweet = isInsideSweetSpot(timing);

  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 18, 0.34)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  ctx.strokeStyle = sweet ? '#fde047' : 'rgba(253, 224, 71, 0.45)';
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
  const msg = timing.kind === 'GUARD' ? 'TAP! JUST GUARD' : 'TAP! PERFECT';
  ctx.fillText(msg, timing.x, Math.max(32, timing.y - targetR - 14));
  ctx.restore();
}

export function drawBattleFx(ctx, fx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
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

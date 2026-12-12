import { computeAimShotPreview } from './card-actions.js';
import { getSelectedCardDef } from './engine.js';
import { ARENA, PHYSICS, computeTrajectoryPreview } from './physics.js';
import { isInsideSweetSpot } from './timing.js';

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

function drawGrid(ctx, phase) {
  ctx.fillStyle = '#070a12';
  ctx.fillRect(-16, -16, ARENA.width + 32, ARENA.height + 32);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.065)';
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

  const borderColor =
    phase === 'GUARD_TIMING'
      ? 'rgba(253, 224, 71, 0.75)'
      : phase === 'ANIMATING'
        ? 'rgba(251, 191, 36, 0.55)'
        : phase === 'DEFEAT'
          ? 'rgba(251, 113, 133, 0.55)'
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
    const isSnipe = e.intent.kind === 'snipe';
    ctx.strokeStyle = isSnipe ? 'rgba(251, 191, 36, 0.42)' : 'rgba(251, 113, 133, 0.34)';
    ctx.lineWidth = isSnipe ? 1.6 : 2;
    ctx.setLineDash(isSnipe ? [6, 5] : [4, 4]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    if (isSnipe) {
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
  preview.points.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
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
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.blastRadius, 0, Math.PI * 2);
    ctx.stroke();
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

function drawHazards(ctx, hazards) {
  for (const h of hazards) {
    if (!h.alive) continue;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.fillStyle = 'rgba(251, 146, 60, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, h.radius + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = h.color;
    drawPolygon(ctx, 8, h.radius);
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
    const sides = e.shape === 'hexagon' ? 6 : e.shape === 'triangle' ? 3 : 4;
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
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = e.intent.kind === 'guard' ? '#c4b5fd' : '#fda4af';
      ctx.fillText(e.intent.label, 0, -e.radius - 5);
    }

    const tags = [e.shield > 0 ? `${e.hp}+${e.shield}` : String(e.hp)];
    if (e.mark > 0) tags.push('표식');
    if (e.vulnerable > 0) tags.push('취약');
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

function drawTimingPrompt(ctx, timing) {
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

function drawFx(ctx, fx) {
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

export function renderBattleCanvas(ctx, state, aim, timeSec) {
  ctx.save();
  if (state.fx.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.fx.shake, (Math.random() - 0.5) * state.fx.shake);
  }
  drawGrid(ctx, state.phase);
  drawEnemyTelegraphs(ctx, state);
  if (aim.active && aim.power >= PHYSICS.minPower && state.phase === 'PLAYER_TURN') {
    drawAimPreview(ctx, state, aim, timeSec);
  }
  drawHazards(ctx, state.hazards);
  drawEnemies(ctx, state.enemies);
  drawPlayer(ctx, state.player);
  drawFx(ctx, state.fx);
  drawTimingPrompt(ctx, state.timing);
  ctx.restore();
}

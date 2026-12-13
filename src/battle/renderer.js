import { drawSectorBackdrop } from './backdrop.js';
import { computeAimShotPreview } from './card-actions.js';
import { drawEnemyShip } from './enemy-ships.js';
import { getSelectedCardDef } from './engine.js';
import { drawBattleFx, drawDamageVignette, drawHazards, drawTimingPrompt } from './fx-renderer.js';
import { ARENA, PHYSICS, clamp, computeTrajectoryPreview, distToSegmentSq } from './physics.js';
import { drawPlayerAfterimages, drawPlayerShip } from './ships.js';

export function computeKnockbackPreview(state, preview, card) {
  const out = [];
  if (!preview || !Array.isArray(preview.points) || preview.points.length < 2) return out;
  const isShot = card && card.exec === 'aim-shot';
  const reach = isShot ? 10 : state.player.radius + PHYSICS.slashReach;

  for (const eId of preview.lockedEnemyIds || []) {
    const e = state.enemies.find((item) => item.id === eId);
    if (!e || e.hp <= 0) continue;

    let hitDir = null;
    for (let s = 0; s < preview.points.length - 1; s += 1) {
      const a = preview.points[s];
      const b = preview.points[s + 1];
      const r = reach + e.radius;
      if (distToSegmentSq(e.x, e.y, a.x, a.y, b.x, b.y) <= r * r) {
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        hitDir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
        break;
      }
    }
    if (!hitDir) continue;

    const rawKb = isShot
      ? (card?.params?.knockback || 180) / e.mass
      : (PHYSICS.playerKnockback * (card?.params?.knockbackMult || 1)) / e.mass;
    const dist = clamp(rawKb * 0.15, 24, 92);
    const rawTx = e.x + hitDir.x * dist;
    const rawTy = e.y + hitDir.y * dist;

    const minX = ARENA.pad + e.radius;
    const maxX = ARENA.width - ARENA.pad - e.radius;
    const minY = ARENA.pad + e.radius;
    const maxY = ARENA.height - ARENA.pad - e.radius;
    const wallHit = rawTx <= minX + 1 || rawTx >= maxX - 1 || rawTy <= minY + 1 || rawTy >= maxY - 1;

    out.push({
      enemyId: e.id,
      x1: e.x,
      y1: e.y,
      x2: clamp(rawTx, minX, maxX),
      y2: clamp(rawTy, minY, maxY),
      wallHit,
    });
  }
  return out;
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

function drawKnockbackArrows(ctx, arrows) {
  for (const kb of arrows) {
    const ang = Math.atan2(kb.y2 - kb.y1, kb.x2 - kb.x1);
    const col = kb.wallHit ? '#fb7185' : '#fdba74';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(kb.x1, kb.y1);
    ctx.lineTo(kb.x2, kb.y2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(kb.x2, kb.y2);
    ctx.lineTo(kb.x2 - Math.cos(ang - 0.5) * 8, kb.y2 - Math.sin(ang - 0.5) * 8);
    ctx.lineTo(kb.x2 - Math.cos(ang + 0.5) * 8, kb.y2 - Math.sin(ang + 0.5) * 8);
    ctx.closePath();
    ctx.fill();

    if (kb.wallHit) {
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(kb.x2, kb.y2, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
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
  ctx.strokeStyle = isShot ? 'rgba(251, 191, 36, 0.92)' : 'rgba(34, 211, 238, 0.92)';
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

  drawKnockbackArrows(ctx, computeKnockbackPreview(state, preview, card));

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

export function renderBattleCanvas(ctx, state, aim, timeSec) {
  ctx.save();
  if (state.fx.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.fx.shake, (Math.random() - 0.5) * state.fx.shake);
  }
  drawSectorBackdrop(ctx, state, timeSec);
  drawEnemyTelegraphs(ctx, state);
  if (aim.active && aim.power >= PHYSICS.minPower && state.phase === 'PLAYER_TURN') {
    drawAimPreview(ctx, state, aim, timeSec);
  }
  drawHazards(ctx, state.hazards, timeSec);
  for (const e of state.enemies) {
    drawEnemyShip(ctx, e, state.player, timeSec);
  }
  drawPlayerAfterimages(ctx, state.fx.afterimages);
  drawPlayerShip(ctx, state.player, state.chassisId, timeSec);
  drawBattleFx(ctx, state.fx);
  drawDamageVignette(ctx, state.fx);
  drawTimingPrompt(ctx, state.timing);
  ctx.restore();
}

import { HAZARD_SPECS } from '../data/enemies.js';

export const ARENA = Object.freeze({
  width: 360,
  height: 420,
  pad: 14,
});

export const PHYSICS = Object.freeze({
  fixedDt: 1 / 60,
  minPower: 0.14,
  dashSpeedBase: 540,
  dashSpeedScale: 420,
  dashDurationBase: 0.24,
  dashDurationScale: 0.18,
  slashReach: 16,
  playerKnockback: 430,
  enemyDamping: 0.045,
  playerDamping: 0.03,
  wallSlamSpeed: 130,
  wallSlamDamage: 5,
  chainHitSpeed: 105,
  chainHitDamage: 6,
  stopSpeed: 16,
});

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function distToSegmentSq(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 0.0001) {
    const dx = px - x1;
    const dy = py - y1;
    return dx * dx + dy * dy;
  }
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  const cx = x1 + vx * t;
  const cy = y1 + vy * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

export function computeTrajectoryPreview(state, dirX, dirY, power) {
  const p = state.player;
  const len = Math.hypot(dirX, dirY) || 1;
  let vx = dirX / len;
  let vy = dirY / len;

  const speed = PHYSICS.dashSpeedBase + power * PHYSICS.dashSpeedScale;
  const duration = PHYSICS.dashDurationBase + power * PHYSICS.dashDurationScale;
  let rem = speed * duration;

  const minX = ARENA.pad + p.radius;
  const maxX = ARENA.width - ARENA.pad - p.radius;
  const minY = ARENA.pad + p.radius;
  const maxY = ARENA.height - ARENA.pad - p.radius;

  let cx = p.x;
  let cy = p.y;
  const points = [{ x: cx, y: cy }];
  const bounceMarkers = [];
  let bounces = 0;

  for (let i = 0; i <= p.maxBounces && rem > 1; i += 1) {
    let tHit = rem;
    let axis = null;

    if (vx > 0.0001) {
      const tx = (maxX - cx) / vx;
      if (tx < tHit) { tHit = tx; axis = 'x'; }
    } else if (vx < -0.0001) {
      const tx = (minX - cx) / vx;
      if (tx < tHit) { tHit = tx; axis = 'x'; }
    }
    if (vy > 0.0001) {
      const ty = (maxY - cy) / vy;
      if (ty < tHit) { tHit = ty; axis = 'y'; }
    } else if (vy < -0.0001) {
      const ty = (minY - cy) / vy;
      if (ty < tHit) { tHit = ty; axis = 'y'; }
    }

    tHit = Math.max(0, tHit);
    cx += vx * tHit;
    cy += vy * tHit;
    points.push({ x: cx, y: cy });
    rem -= tHit;

    if (!axis || bounces >= p.maxBounces) break;
    bounceMarkers.push({ x: cx, y: cy });
    if (axis === 'x') vx = -vx;
    else vy = -vy;
    bounces += 1;
  }

  const lockedEnemyIds = [];
  const lockedHazardIds = [];
  const reach = p.radius + PHYSICS.slashReach;

  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    for (let s = 0; s < points.length - 1; s += 1) {
      const r = reach + e.radius;
      if (distToSegmentSq(e.x, e.y, points[s].x, points[s].y, points[s + 1].x, points[s + 1].y) <= r * r) {
        lockedEnemyIds.push(e.id);
        break;
      }
    }
  }

  for (const h of state.hazards) {
    if (!h.alive) continue;
    for (let s = 0; s < points.length - 1; s += 1) {
      const r = reach + h.radius;
      if (distToSegmentSq(h.x, h.y, points[s].x, points[s].y, points[s + 1].x, points[s + 1].y) <= r * r) {
        lockedHazardIds.push(h.id);
        break;
      }
    }
  }

  return { points, bounceMarkers, lockedEnemyIds, lockedHazardIds };
}

export function stepKineticPhysics(state, dt, hooks) {
  const p = state.player;
  const minX = ARENA.pad + p.radius;
  const maxX = ARENA.width - ARENA.pad - p.radius;
  const minY = ARENA.pad + p.radius;
  const maxY = ARENA.height - ARENA.pad - p.radius;

  if (state.pairCooldowns.size > 0) {
    for (const [key, timer] of state.pairCooldowns.entries()) {
      const next = timer - dt;
      if (next <= 0) state.pairCooldowns.delete(key);
      else state.pairCooldowns.set(key, next);
    }
  }

  const prevX = p.x;
  const prevY = p.y;

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    let bounced = false;
    if (p.x < minX) {
      p.x = minX;
      if (p.bouncesLeft > 0) { p.vx = Math.abs(p.vx); bounced = true; } else p.vx = 0;
    } else if (p.x > maxX) {
      p.x = maxX;
      if (p.bouncesLeft > 0) { p.vx = -Math.abs(p.vx); bounced = true; } else p.vx = 0;
    }
    if (p.y < minY) {
      p.y = minY;
      if (p.bouncesLeft > 0) { p.vy = Math.abs(p.vy); bounced = true; } else p.vy = 0;
    } else if (p.y > maxY) {
      p.y = maxY;
      if (p.bouncesLeft > 0) { p.vy = -Math.abs(p.vy); bounced = true; } else p.vy = 0;
    }

    if (bounced) {
      p.bouncesLeft -= 1;
      p.bounceCount += 1;
      p.dashHitIds.clear();
      p.angle = Math.atan2(p.vy, p.vx);
      p.dashTimer += 0.045;
      hooks.onPlayerBounce(state, p.x, p.y);
    }

    const reach = p.radius + PHYSICS.slashReach;
    const dashAng = Math.atan2(p.vy, p.vx);
    for (const e of state.enemies) {
      if (e.hp <= 0 || p.dashHitIds.has(e.id)) continue;
      const r = reach + e.radius;
      if (distToSegmentSq(e.x, e.y, prevX, prevY, p.x, p.y) <= r * r) {
        p.dashHitIds.add(e.id);
        hooks.onDashHitEnemy(state, e, dashAng);
      }
    }

    for (const h of state.hazards) {
      if (!h.alive) continue;
      const r = reach + h.radius;
      if (distToSegmentSq(h.x, h.y, prevX, prevY, p.x, p.y) <= r * r) {
        hooks.onHazardTrigger(state, h);
      }
    }

    if (p.dashTimer <= 0) {
      p.vx *= 0.2;
      p.vy *= 0.2;
    }
  } else {
    p.x = clamp(p.x + p.vx * dt, minX, maxX);
    p.y = clamp(p.y + p.vy * dt, minY, maxY);
    const damp = Math.pow(PHYSICS.playerDamping, dt);
    p.vx *= damp;
    p.vy *= damp;
    if (Math.hypot(p.vx, p.vy) < PHYSICS.stopSpeed) {
      p.vx = 0;
      p.vy = 0;
    }
  }

  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    e.x += e.vx * dt;
    e.y += e.vy * dt;

    const eMinX = ARENA.pad + e.radius;
    const eMaxX = ARENA.width - ARENA.pad - e.radius;
    const eMinY = ARENA.pad + e.radius;
    const eMaxY = ARENA.height - ARENA.pad - e.radius;
    const speedBefore = Math.hypot(e.vx, e.vy);
    let slammed = false;

    if (e.x < eMinX) { e.x = eMinX; e.vx = Math.abs(e.vx) * 0.45; slammed = true; }
    else if (e.x > eMaxX) { e.x = eMaxX; e.vx = -Math.abs(e.vx) * 0.45; slammed = true; }
    if (e.y < eMinY) { e.y = eMinY; e.vy = Math.abs(e.vy) * 0.45; slammed = true; }
    else if (e.y > eMaxY) { e.y = eMaxY; e.vy = -Math.abs(e.vy) * 0.45; slammed = true; }

    if (slammed && speedBefore >= PHYSICS.wallSlamSpeed) {
      hooks.onEnemyWallSlam(state, e, speedBefore);
    }

    const damp = Math.pow(PHYSICS.enemyDamping, dt);
    e.vx *= damp;
    e.vy *= damp;
    if (Math.hypot(e.vx, e.vy) < PHYSICS.stopSpeed) {
      e.vx = 0;
      e.vy = 0;
    }

    for (const h of state.hazards) {
      if (!h.alive) continue;
      if (Math.hypot(e.x - h.x, e.y - h.y) <= e.radius + h.radius && speedBefore >= 75) {
        hooks.onHazardTrigger(state, h);
      }
    }
  }

  for (let i = 0; i < state.enemies.length; i += 1) {
    const a = state.enemies[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < state.enemies.length; j += 1) {
      const b = state.enemies[j];
      if (b.hp <= 0) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius;
      const dist = Math.hypot(dx, dy);
      if (dist <= 0.001 || dist >= minDist) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) * 0.52;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const relVx = a.vx - b.vx;
      const relVy = a.vy - b.vy;
      const impactSpeed = relVx * nx + relVy * ny;
      const pairKey = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;

      if (impactSpeed >= PHYSICS.chainHitSpeed && !state.pairCooldowns.has(pairKey)) {
        state.pairCooldowns.set(pairKey, 0.22);
        const totalMass = a.mass + b.mass;
        const impulse = (1.65 * impactSpeed) / totalMass;
        a.vx -= impulse * b.mass * nx;
        a.vy -= impulse * b.mass * ny;
        b.vx += impulse * a.mass * nx;
        b.vy += impulse * a.mass * ny;
        hooks.onEnemyChainCollision(state, a, b, impactSpeed);
      }
    }
  }

  const playerMoving = p.dashTimer > 0 || Math.hypot(p.vx, p.vy) >= PHYSICS.stopSpeed;
  const enemiesMoving = state.enemies.some(
    (e) => e.hp > 0 && Math.hypot(e.vx, e.vy) >= PHYSICS.stopSpeed
  );
  return playerMoving || enemiesMoving;
}

export function getBarrelSpec() {
  return HAZARD_SPECS.barrel;
}

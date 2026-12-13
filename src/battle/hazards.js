export function stepPlayerHazardInteractions(state, prevX, prevY, reach, distToSegmentSq, hooks) {
  const p = state.player;

  for (const h of state.hazards) {
    if (!h.alive) continue;

    if (h.type === 'barrel') {
      const r = reach + h.radius;
      if (distToSegmentSq(h.x, h.y, prevX, prevY, p.x, p.y) <= r * r) {
        hooks.onHazardTrigger(state, h);
      }
      continue;
    }

    if (h.type === 'bumper') {
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const minDist = p.radius + h.radius;
      const dist = Math.hypot(dx, dy);
      const key = `p:${h.id}`;
      if (dist < minDist && !state.pairCooldowns.has(key)) {
        state.pairCooldowns.set(key, 0.14);
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : -1;
        p.x = h.x + nx * (minDist + 1);
        p.y = h.y + ny * (minDist + 1);

        const dot = p.vx * nx + p.vy * ny;
        if (dot < 0) {
          p.vx -= 2 * dot * nx;
          p.vy -= 2 * dot * ny;
        } else {
          const sp = Math.max(460, Math.hypot(p.vx, p.vy));
          p.vx = nx * sp;
          p.vy = ny * sp;
        }
        p.bounceCount += 1;
        p.dashHitIds.clear();
        p.angle = Math.atan2(p.vy, p.vx);
        p.dashTimer += 0.06;
        if (hooks.onBumperBounce) hooks.onBumperBounce(state, h, 'player', null);
      }
      continue;
    }

    if (h.type === 'gravity-core' && !h.pulsedThisDash) {
      const r = reach + h.radius;
      if (distToSegmentSq(h.x, h.y, prevX, prevY, p.x, p.y) <= r * r) {
        h.pulsedThisDash = true;
        if (hooks.onGravityPulse) hooks.onGravityPulse(state, h);
      }
    }
  }
}

export function stepEnemyHazardInteractions(state, e, speedBefore, dt, hooks) {
  for (const h of state.hazards) {
    if (!h.alive) continue;

    if (h.type === 'barrel') {
      if (Math.hypot(e.x - h.x, e.y - h.y) <= e.radius + h.radius && speedBefore >= 75) {
        hooks.onHazardTrigger(state, h);
      }
      continue;
    }

    if (h.type === 'bumper') {
      const dx = e.x - h.x;
      const dy = e.y - h.y;
      const minDist = e.radius + h.radius;
      const dist = Math.hypot(dx, dy);
      const key = `${e.id}:${h.id}`;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : -1;
        e.x = h.x + nx * (minDist + 1);
        e.y = h.y + ny * (minDist + 1);

        if (speedBefore >= 70 && !state.pairCooldowns.has(key)) {
          state.pairCooldowns.set(key, 0.18);
          const dot = e.vx * nx + e.vy * ny;
          if (dot < 0) {
            e.vx -= 2 * dot * nx;
            e.vy -= 2 * dot * ny;
          }
          const outSpeed = Math.max(h.bounceSpeedMin || 220, Math.hypot(e.vx, e.vy) * 0.92);
          const curLen = Math.hypot(e.vx, e.vy) || 1;
          e.vx = (e.vx / curLen) * outSpeed;
          e.vy = (e.vy / curLen) * outSpeed;
          if (hooks.onBumperBounce) hooks.onBumperBounce(state, h, 'enemy', e);
        }
      }
      continue;
    }

    if (h.type === 'gravity-core' && speedBefore >= 24) {
      const dx = h.x - e.x;
      const dy = h.y - e.y;
      const dist = Math.hypot(dx, dy);
      const pullR = h.pullRadius || 118;
      if (dist > e.radius + h.radius && dist <= pullR) {
        const accel = (1 - dist / pullR) * 320;
        e.vx += (dx / dist) * accel * dt;
        e.vy += (dy / dist) * accel * dt;
      }
    }
  }
}

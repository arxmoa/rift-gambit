export function createFxState() {
  return {
    hitstop: 0,
    shake: 0,
    particles: [],
    rings: [],
    popups: [],
    slashes: [],
    beams: [],
    sounds: [],
  };
}

export function queueSound(state, name) {
  if (!state || !state.fx || !Array.isArray(state.fx.sounds) || !name) return;
  state.fx.sounds.push(name);
  if (state.fx.sounds.length > 24) state.fx.sounds.shift();
}

export function drainSounds(state) {
  if (!state || !state.fx || !Array.isArray(state.fx.sounds) || state.fx.sounds.length === 0) {
    return [];
  }
  return state.fx.sounds.splice(0, state.fx.sounds.length);
}

export function logBattle(state, text) {
  state.logs.push(text);
  if (state.logs.length > 12) state.logs.shift();
}

export function addPopup(state, x, y, text, color = '#f8fafc', size = 13) {
  state.fx.popups.push({ x, y, vy: -36, text, color, size, life: 0.85, maxLife: 0.85 });
}

export function addRing(state, x, y, maxR, color, width = 3) {
  state.fx.rings.push({ x, y, r: 6, maxR, color, width, life: 0.34, maxLife: 0.34 });
}

export function addSlash(state, x, y, angle, color = '#22d3ee') {
  state.fx.slashes.push({ x, y, angle, color, life: 0.2, maxLife: 0.2 });
}

export function addBeam(state, x1, y1, x2, y2, color = '#fbbf24', width = 6, life = 0.24) {
  if (!state || !state.fx || !Array.isArray(state.fx.beams)) return;
  state.fx.beams.push({ x1, y1, x2, y2, color, width, life, maxLife: life });
}

export function addParticles(state, x, y, color, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + state.rng.next() * 0.4;
    const sp = 70 + state.rng.next() * 190;
    state.fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 2 + state.rng.next() * 2.2,
      color,
      life: 0.35 + state.rng.next() * 0.3,
      maxLife: 0.65,
    });
  }
}

export function tickFx(state, rawDt) {
  const fx = state.fx;
  if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - rawDt * 30);
  if (state.player.hitFlash > 0) state.player.hitFlash = Math.max(0, state.player.hitFlash - rawDt);
  for (const e of state.enemies) {
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - rawDt);
  }

  for (let i = fx.particles.length - 1; i >= 0; i -= 1) {
    const pt = fx.particles[i];
    pt.x += pt.vx * rawDt;
    pt.y += pt.vy * rawDt;
    pt.vx *= Math.pow(0.08, rawDt);
    pt.vy *= Math.pow(0.08, rawDt);
    pt.life -= rawDt;
    if (pt.life <= 0) fx.particles.splice(i, 1);
  }
  for (let i = fx.rings.length - 1; i >= 0; i -= 1) {
    const rg = fx.rings[i];
    rg.life -= rawDt;
    rg.r = rg.maxR * (1 - Math.pow(Math.max(0, rg.life / rg.maxLife), 2));
    if (rg.life <= 0) fx.rings.splice(i, 1);
  }
  for (let i = fx.popups.length - 1; i >= 0; i -= 1) {
    const pop = fx.popups[i];
    pop.y += pop.vy * rawDt;
    pop.life -= rawDt;
    if (pop.life <= 0) fx.popups.splice(i, 1);
  }
  for (let i = fx.slashes.length - 1; i >= 0; i -= 1) {
    fx.slashes[i].life -= rawDt;
    if (fx.slashes[i].life <= 0) fx.slashes.splice(i, 1);
  }
  for (let i = fx.beams.length - 1; i >= 0; i -= 1) {
    fx.beams[i].life -= rawDt;
    if (fx.beams[i].life <= 0) fx.beams.splice(i, 1);
  }
}

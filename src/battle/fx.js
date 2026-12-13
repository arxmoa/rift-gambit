const LOW_HP_RATIO = 0.35;

export function createFxState() {
  return {
    hitstop: 0,
    shake: 0,
    vignette: 0,
    smokeTimer: 0,
    particles: [],
    debris: [],
    afterimages: [],
    smoke: [],
    rings: [],
    popups: [],
    slashes: [],
    beams: [],
    sounds: [],
  };
}

export function queueSound(state, name, combo = 0) {
  if (!state || !state.fx || !Array.isArray(state.fx.sounds) || !name) return;
  const step = Math.max(0, Math.floor(Number(combo) || 0));
  state.fx.sounds.push(step > 0 ? `${name}:${step}` : name);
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

export function triggerDamageVignette(state, strength = 0.85) {
  if (!state || !state.fx) return;
  state.fx.vignette = Math.min(1, Math.max(state.fx.vignette || 0, strength));
}

export function addAfterimage(state, x, y, angle, chassisId) {
  if (!state || !state.fx || !Array.isArray(state.fx.afterimages)) return;
  const color = chassisId === 'volt' ? '#fbbf24' : chassisId === 'aegis' ? '#34d399' : '#22d3ee';
  state.fx.afterimages.push({ x, y, angle, chassisId, color, life: 0.24, maxLife: 0.24 });
  if (state.fx.afterimages.length > 8) state.fx.afterimages.shift();
}

export function addDebris(state, x, y, color, count = 8, scale = 1) {
  if (!state || !state.fx || !Array.isArray(state.fx.debris)) return;
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + (state.rng.next() - 0.5) * 0.55;
    const sp = (85 + state.rng.next() * 175) * Math.min(1.4, scale);
    state.fx.debris.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      rot: state.rng.next() * Math.PI * 2,
      vrot: (state.rng.next() - 0.5) * 14,
      size: (3.2 + state.rng.next() * 3.6) * scale,
      sides: i % 2 === 0 ? 3 : 4,
      color,
      life: 0.52 + state.rng.next() * 0.34,
      maxLife: 0.86,
    });
  }
  if (state.fx.debris.length > 48) {
    state.fx.debris.splice(0, state.fx.debris.length - 48);
  }
}

export function emitLowHpSmoke(state, x, y, radius = 14) {
  if (!state || !state.fx || !Array.isArray(state.fx.smoke)) return;
  const ox = (state.rng.next() - 0.5) * radius * 0.9;
  const oy = (state.rng.next() - 0.5) * radius * 0.9;
  state.fx.smoke.push({
    x: x + ox,
    y: y + oy,
    vx: (state.rng.next() - 0.5) * 16,
    vy: -14 - state.rng.next() * 16,
    r: 3 + state.rng.next() * 2.5,
    kind: 'smoke',
    life: 0.58,
    maxLife: 0.58,
  });
  if (state.rng.next() < 0.45) {
    const sa = state.rng.next() * Math.PI * 2;
    state.fx.smoke.push({
      x: x + ox,
      y: y + oy,
      vx: Math.cos(sa) * 58,
      vy: Math.sin(sa) * 58,
      r: 1.8,
      kind: 'spark',
      color: state.rng.next() < 0.5 ? '#fb923c' : '#fde047',
      life: 0.24,
      maxLife: 0.24,
    });
  }
  if (state.fx.smoke.length > 42) {
    state.fx.smoke.splice(0, state.fx.smoke.length - 42);
  }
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
  if (fx.vignette > 0) fx.vignette = Math.max(0, fx.vignette - rawDt * 2.1);
  if (state.player.hitFlash > 0) state.player.hitFlash = Math.max(0, state.player.hitFlash - rawDt);
  for (const e of state.enemies) {
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - rawDt);
  }

  fx.smokeTimer = (fx.smokeTimer || 0) + rawDt;
  if (fx.smokeTimer >= 0.16 && state.phase !== 'VICTORY' && state.phase !== 'DEFEAT') {
    fx.smokeTimer = 0;
    const p = state.player;
    if (p.hp > 0 && p.hp / Math.max(1, p.maxHp) <= LOW_HP_RATIO) {
      emitLowHpSmoke(state, p.x, p.y, p.radius);
    }
    for (const e of state.enemies) {
      if (e.hp > 0 && e.hp / Math.max(1, e.maxHp) <= LOW_HP_RATIO) {
        emitLowHpSmoke(state, e.x, e.y, e.radius);
      }
    }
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
  for (let i = fx.debris.length - 1; i >= 0; i -= 1) {
    const db = fx.debris[i];
    db.x += db.vx * rawDt;
    db.y += db.vy * rawDt;
    db.vx *= Math.pow(0.18, rawDt);
    db.vy *= Math.pow(0.18, rawDt);
    db.rot += db.vrot * rawDt;
    db.life -= rawDt;
    if (db.life <= 0) fx.debris.splice(i, 1);
  }
  for (let i = fx.afterimages.length - 1; i >= 0; i -= 1) {
    fx.afterimages[i].life -= rawDt;
    if (fx.afterimages[i].life <= 0) fx.afterimages.splice(i, 1);
  }
  for (let i = fx.smoke.length - 1; i >= 0; i -= 1) {
    const sm = fx.smoke[i];
    sm.x += sm.vx * rawDt;
    sm.y += sm.vy * rawDt;
    if (sm.kind === 'smoke') sm.r += rawDt * 8.5;
    sm.life -= rawDt;
    if (sm.life <= 0) fx.smoke.splice(i, 1);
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

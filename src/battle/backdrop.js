import { ARENA } from './physics.js';

const STAR_LAYERS = [
  Array.from({ length: 24 }, (_, i) => ({
    x: ((i * 89 + 17) % 344) + 8,
    y: ((i * 137 + 29) % 404) + 8,
    r: 0.7,
    speed: 2.5,
    parallax: 0.015,
    phase: i * 0.9,
  })),
  Array.from({ length: 18 }, (_, i) => ({
    x: ((i * 67 + 43) % 344) + 8,
    y: ((i * 113 + 71) % 404) + 8,
    r: 1.15,
    speed: 5.8,
    parallax: 0.032,
    phase: i * 1.1,
  })),
  Array.from({ length: 10 }, (_, i) => ({
    x: ((i * 97 + 61) % 344) + 8,
    y: ((i * 151 + 19) % 404) + 8,
    r: 1.65,
    speed: 10.5,
    parallax: 0.055,
    phase: i * 1.4,
  })),
];

const PRISMS = [
  { x: 64, y: 92, r: 16, rot: 0.4, spd: 0.25 },
  { x: 294, y: 122, r: 22, rot: 1.2, spd: -0.18 },
  { x: 86, y: 274, r: 13, rot: 2.1, spd: 0.32 },
  { x: 278, y: 312, r: 18, rot: 0.8, spd: -0.22 },
];

function drawSector1Planet(ctx, px, py, timeSec) {
  const cx = 62 - px * 0.03;
  const cy = 66 - py * 0.03;
  const r = 104;

  ctx.save();
  // Atmospheric rim glow
  const rim = ctx.createRadialGradient(cx + 22, cy + 20, r * 0.72, cx, cy, r + 24);
  rim.addColorStop(0, 'rgba(56, 189, 248, 0)');
  rim.addColorStop(0.68, 'rgba(56, 189, 248, 0.2)');
  rim.addColorStop(0.84, 'rgba(125, 211, 252, 0.32)');
  rim.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
  ctx.fill();

  // Planet body
  const body = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  body.addColorStop(0, '#070c18');
  body.addColorStop(0.65, '#0e1d36');
  body.addColorStop(1, '#1e3a5f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Subtle orbital ring arc
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx + 12, cy + 10, r + 42, 34, -0.35, -0.2, Math.PI * 0.9);
  ctx.stroke();

  // Drifting orbital satellite silhouette
  const satAng = timeSec * 0.12;
  const sx = 284 + Math.cos(satAng) * 26 - px * 0.04;
  const sy = 88 + Math.sin(satAng) * 14 - py * 0.04;
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(timeSec * 0.4) * 0.2 - 0.3);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.fillRect(-16, -2.5, 11, 5);
  ctx.fillRect(5, -2.5, 11, 5);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
}

function drawSector2Nebula(ctx, px, py, timeSec) {
  ctx.save();
  // Diagonal cyan/gold nebula light bands
  ctx.translate(ARENA.width * 0.5 - px * 0.025, ARENA.height * 0.46 - py * 0.025);
  ctx.rotate(-0.48);

  const band1 = ctx.createLinearGradient(0, -110, 0, 110);
  band1.addColorStop(0, 'rgba(34, 211, 238, 0)');
  band1.addColorStop(0.42, 'rgba(34, 211, 238, 0.11)');
  band1.addColorStop(0.56, 'rgba(251, 191, 36, 0.09)');
  band1.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = band1;
  ctx.fillRect(-280, -110, 560, 220);
  ctx.restore();

  // Floating translucent prism crystals
  ctx.save();
  for (const pr of PRISMS) {
    const x = pr.x - px * 0.04;
    const y = pr.y + Math.sin(timeSec * 0.9 + pr.rot) * 5 - py * 0.04;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(pr.rot + timeSec * pr.spd);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, -pr.r);
    ctx.lineTo(pr.r * 0.65, 0);
    ctx.lineTo(0, pr.r);
    ctx.lineTo(-pr.r * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawSector3BlackHole(ctx, px, py, timeSec) {
  const cx = ARENA.width * 0.5 - px * 0.03;
  const cy = ARENA.height * 0.42 - py * 0.03;

  ctx.save();
  ctx.translate(cx, cy);

  // Outer gravitational lensing aura
  const aura = ctx.createRadialGradient(0, 0, 24, 0, 0, 138);
  aura.addColorStop(0, 'rgba(167, 139, 250, 0.28)');
  aura.addColorStop(0.45, 'rgba(139, 92, 246, 0.13)');
  aura.addColorStop(1, 'rgba(15, 7, 32, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 138, 0, Math.PI * 2);
  ctx.fill();

  // Swirling accretion disk arcs
  ctx.save();
  ctx.scale(1.35, 0.52);
  for (let i = 0; i < 3; i += 1) {
    const r = 46 + i * 20;
    const a0 = timeSec * (0.45 - i * 0.1) + i * 2.1;
    ctx.strokeStyle =
      i === 0 ? 'rgba(232, 121, 249, 0.34)' : i === 1 ? 'rgba(167, 139, 250, 0.24)' : 'rgba(129, 140, 248, 0.16)';
    ctx.lineWidth = 3.2 - i * 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, a0, a0 + Math.PI * 1.45);
    ctx.stroke();
  }
  ctx.restore();

  // Event horizon core + photon ring
  ctx.fillStyle = '#04020a';
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawSectorBackdrop(ctx, state, timeSec) {
  const s = ((Math.max(1, state.sector || 1) - 1) % 3) + 1;
  const px = (state.player?.x ?? ARENA.width * 0.5) - ARENA.width * 0.5;
  const py = (state.player?.y ?? ARENA.height * 0.5) - ARENA.height * 0.5;

  const topColor = s === 3 ? '#140826' : s === 2 ? '#07192b' : '#091224';
  const botColor = s === 3 ? '#06030d' : s === 2 ? '#040914' : '#050811';
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, botColor);
  ctx.fillStyle = grad;
  ctx.fillRect(-16, -16, ARENA.width + 32, ARENA.height + 32);

  // 3-layer parallax starfield
  ctx.save();
  for (const layer of STAR_LAYERS) {
    for (const st of layer) {
      const sx = ((st.x - px * st.parallax + ARENA.width) % (ARENA.width - 12)) + 6;
      const sy = ((st.y + timeSec * st.speed - py * st.parallax + ARENA.height) % (ARENA.height - 12)) + 6;
      const alpha = 0.22 + 0.5 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + st.phase));
      ctx.fillStyle =
        s === 3 && st.r > 1.2
          ? `rgba(216, 180, 254, ${alpha})`
          : s === 2 && st.r > 1.2
            ? `rgba(186, 230, 253, ${alpha})`
            : `rgba(226, 232, 240, ${alpha})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  if (s === 1) drawSector1Planet(ctx, px, py, timeSec);
  else if (s === 2) drawSector2Nebula(ctx, px, py, timeSec);
  else drawSector3BlackHole(ctx, px, py, timeSec);

  // Subtle orbital rings & tactical grid
  ctx.save();
  ctx.strokeStyle =
    s === 3 ? 'rgba(192, 132, 252, 0.07)' : s === 2 ? 'rgba(34, 211, 238, 0.075)' : 'rgba(56, 189, 248, 0.06)';
  ctx.lineWidth = 1;
  for (const r of [76, 142]) {
    ctx.beginPath();
    ctx.arc(ARENA.width * 0.5, ARENA.height * 0.48, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.038)';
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
      ? 'rgba(253, 224, 71, 0.85)'
      : phase === 'ANIMATING'
        ? 'rgba(251, 191, 36, 0.62)'
        : phase === 'ENEMY_TURN' || phase === 'DEFEAT'
          ? 'rgba(251, 113, 133, 0.65)'
          : s === 3
            ? 'rgba(192, 132, 252, 0.38)'
            : 'rgba(34, 211, 238, 0.34)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.pad, ARENA.pad, ARENA.width - ARENA.pad * 2, ARENA.height - ARENA.pad * 2);
  ctx.restore();
}

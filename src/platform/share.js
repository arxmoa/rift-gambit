import { getChassisById } from '../data/chassis.js';
import { getFlagLabel } from '../data/story-chains.js';

const TONE_COLORS = Object.freeze({
  emerald: '#34d399',
  amber: '#fbbf24',
  violet: '#c084fc',
  true: '#fde047',
  defeat: '#fb7185',
  neutral: '#38bdf8',
});

export function buildChallengeUrl(seed, ascension = 0, baseHref = null) {
  const fallback = `https://arxmoa.github.io/rift-gambit/?seed=${encodeURIComponent(seed)}&asc=${ascension}`;
  const rawBase =
    baseHref || (typeof window !== 'undefined' && window.location ? window.location.href : fallback);
  try {
    const url = new URL(rawBase);
    url.searchParams.set('seed', seed);
    if (ascension > 0) url.searchParams.set('asc', String(ascension));
    else url.searchParams.delete('asc');
    return url.toString();
  } catch {
    return fallback;
  }
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStarPolygon(ctx, cx, cy, points, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI * i) / points - Math.PI * 0.5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawEndingCrest(ctx, cx, cy, ending, accent) {
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 70);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(1, 'rgba(7, 10, 18, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 70, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0c1426';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const id = ending?.id || 'ending-wanderer';
  if (id === 'ending-true-weaver') {
    const rings = [
      [cx, cy - 12, '#34d399'],
      [cx - 12, cy + 9, '#fbbf24'],
      [cx + 12, cy + 9, '#c084fc'],
    ];
    for (const [rx, ry, col] of rings) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(rx, ry, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#fef08a';
    drawStarPolygon(ctx, cx, cy + 1, 4, 21, 7);
    ctx.fill();
  } else if (id === 'ending-order-bastion') {
    ctx.fillStyle = '#064e3b';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 24, cy - 20);
    ctx.lineTo(cx + 20, cy + 10);
    ctx.lineTo(cx, cy + 32);
    ctx.lineTo(cx - 20, cy + 10);
    ctx.lineTo(cx - 24, cy - 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    drawStarPolygon(ctx, cx, cy, 5, 16, 7);
    ctx.fill();
  } else if (id === 'ending-chaos-sovereign') {
    ctx.fillStyle = '#f59e0b';
    drawStarPolygon(ctx, cx, cy, 5, 32, 13);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ending-rift-avatar') {
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 36, 13, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#05020c';
    ctx.strokeStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ending-defeat' || ending?.tone === 'defeat') {
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy - 20);
    ctx.lineTo(cx + 20, cy + 20);
    ctx.moveTo(cx + 20, cy - 20);
    ctx.lineTo(cx - 20, cy + 20);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    drawStarPolygon(ctx, cx, cy, 4, 32, 7);
    ctx.fill();
  }
  ctx.restore();
}

export async function renderRunPosterBlob(run, ending) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 960;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const accent = TONE_COLORS[ending?.tone] || TONE_COLORS.neutral;
  const ch = getChassisById(run.pilot?.chassisId);

  const grad = ctx.createLinearGradient(0, 0, 720, 960);
  grad.addColorStop(0, '#070a12');
  grad.addColorStop(0.5, '#0e1628');
  grad.addColorStop(1, '#070a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 960);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 28, 28, 664, 904, 24);
  ctx.stroke();

  ctx.fillStyle = '#22d3ee';
  ctx.font = '800 18px monospace';
  ctx.fillText(`RIFT GAMBIT v1.0 // ${ending?.code || 'RUN'}`, 56, 76);

  drawEndingCrest(ctx, 360, 168, ending, accent);

  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '900 40px sans-serif';
  ctx.fillText(ending?.title || 'CHRONICLE LOG', 360, 266);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px sans-serif';
  ctx.fillText(ending?.subtitle || '', 360, 302);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  drawRoundedRect(ctx, 56, 332, 608, 70, 14);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 20px monospace';
  const ascText = run.storyMode ? 'STORY' : `A${run.ascension || 0}`;
  const reach = run.endless ? `ABYSS D${run.endlessDepth}` : `SECTOR ${run.sector}-${run.floor}`;
  ctx.fillText(`SEED ${run.seed}  ·  ${ascText}  ·  ${reach}`, 80, 374);

  const stats = [
    ['기체 / 등급', `${ch ? ch.name : '-'} (${run.pilot?.originGrade || '-'}급)`],
    ['교전 / 총 턴', `${run.stats?.battlesWon || 0}승 / ${run.stats?.turns || 0}턴`],
    ['Perfect / 도탄', `${run.stats?.perfectTimings || 0}회 / ${run.stats?.bankShots || 0}회`],
    ['확률 도박', `${run.stats?.gambitsWon || 0}승 ${run.stats?.gambitsLost || 0}패`],
    ['성향 (질/혼/심)', `${run.alignment?.order || 0} / ${run.alignment?.chaos || 0} / ${run.alignment?.rift || 0}`],
    ['보유 유물', `${(run.relics || []).length}종`],
  ];

  stats.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 56 + col * 312;
    const y = 424 + row * 102;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    drawRoundedRect(ctx, x, y, 296, 86, 12);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 15px sans-serif';
    ctx.fillText(k, x + 18, y + 32);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 21px sans-serif';
    ctx.fillText(v, x + 18, y + 66);
  });

  const arcFlags = (run.storyFlags || []).filter((f) => f.startsWith('arc_')).slice(0, 4);
  if (arcFlags.length > 0) {
    ctx.fillStyle = '#a78bfa';
    ctx.font = '700 17px sans-serif';
    ctx.fillText(`연쇄 스토리: ${arcFlags.map((f) => getFlagLabel(f)).join(' · ')}`, 56, 774);
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px monospace';
  ctx.fillText('CHALLENGE LINK: arxmoa.github.io/rift-gambit', 56, 896);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export async function shareOrDownloadPoster(run, ending) {
  const blob = await renderRunPosterBlob(run, ending);
  if (!blob) return { ok: false, mode: 'unsupported' };
  const fileName = `rift-gambit-${run.seed}.png`;

  try {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: `RIFT GAMBIT · ${ending.title}`,
        text: `SEED ${run.seed} (${ending.code}) 기록 공유`,
        files: [file],
      });
      return { ok: true, mode: 'share' };
    }
  } catch {
    // fallback to download
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { ok: true, mode: 'download' };
}

export async function copyChallengeLink(seed, ascension = 0) {
  const url = buildChallengeUrl(seed, ascension);
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      return { ok: true, url };
    }
  } catch {
    // ignore clipboard failure
  }
  return { ok: false, url };
}

import { clampAscension } from '../core/endgame.js';
import { sanitizeSeed } from '../core/rng.js';
import { evaluateChronicleProfile, resolveRunEnding } from '../core/story.js';
import { getChassisById } from '../data/chassis.js';
import { getRelicById } from '../data/relics.js';
import { getFlagLabel } from '../data/story-chains.js';

export function buildChallengeUrl(seed, ascension = 0, baseHref = '') {
  const cleanSeed = sanitizeSeed(seed) || 'RG-DEFAULT';
  const asc = clampAscension(ascension);
  const rawBase =
    baseHref || (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : 'https://arxmoa.github.io/rift-gambit/');
  const url = new URL(rawBase);
  url.search = '';
  url.hash = '';
  url.searchParams.set('seed', cleanSeed);
  if (asc > 0) url.searchParams.set('asc', String(asc));
  return url.toString();
}

export async function copyChallengeLink(seed, ascension = 0) {
  const url = buildChallengeUrl(seed, ascension);
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return { ok: true, url };
    } catch {
      // fallback below
    }
  }
  if (typeof document !== 'undefined') {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return { ok, url };
  }
  return { ok: false, url };
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let drawn = 0;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      line = word;
      if (drawn >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  if (line && drawn < maxLines) {
    ctx.fillText(line, x, y + drawn * lineHeight);
  }
}

export function renderResultPosterCanvas(run, endingOverride = null) {
  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const ending = endingOverride || resolveRunEnding(run);
  const profile = evaluateChronicleProfile(run);
  const chassis = getChassisById(run.pilot?.chassisId);

  const toneColor =
    ending.tone === 'order'
      ? '#22d3ee'
      : ending.tone === 'chaos'
        ? '#fbbf24'
        : ending.tone === 'rift'
          ? '#c084fc'
          : ending.tone === 'true'
            ? '#fde047'
            : ending.tone === 'defeat'
              ? '#fb7185'
              : '#94a3b8';

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.55, '#070a12');
  bg.addColorStop(1, '#090d1a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 36; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 24);
    ctx.lineTo(x, H - 24);
    ctx.stroke();
  }
  for (let y = 36; y < H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(W - 24, y);
    ctx.stroke();
  }

  ctx.strokeStyle = toneColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  ctx.fillStyle = toneColor;
  ctx.font = '800 18px monospace';
  ctx.fillText(`RIFT GAMBIT // ${ending.code} // A${run.ascension || 0}`, 52, 78);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 40px sans-serif';
  ctx.fillText(ending.title, 52, 136);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 19px sans-serif';
  wrapText(ctx, ending.subtitle, 52, 174, W - 104, 28, 2);

  // Pilot & Seed Banner
  ctx.fillStyle = 'rgba(16, 23, 40, 0.92)';
  ctx.fillRect(52, 224, W - 104, 88);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(52, 224, W - 104, 88);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 14px monospace';
  ctx.fillText('PILOT CHASSIS', 74, 254);
  ctx.fillText('RUN SEED', 390, 254);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 24px sans-serif';
  ctx.fillText(`${chassis ? chassis.name : '-'} (${run.pilot?.originGrade || '-'}급)`, 74, 290);
  ctx.fillStyle = toneColor;
  ctx.font = '800 24px monospace';
  ctx.fillText(run.seed, 390, 290);

  // 6 Stat Cards
  const reach = run.endless ? `심연 D${run.endlessDepth} (S${run.sector}-${run.floor})` : `S${run.sector}-${run.floor}`;
  const stats = [
    ['도달 구간', reach],
    ['교전 / 턴', `${run.stats?.battlesWon || 0}승 · ${run.stats?.turns || 0}턴`],
    ['PERFECT / 도탄', `${run.stats?.perfectTimings || 0} / ${run.stats?.bankShots || 0}`],
    ['확률 도박', `${run.stats?.gambitsWon || 0}승 ${run.stats?.gambitsLost || 0}패`],
    ['성향 (질/혼/심)', `${run.alignment?.order || 0} / ${run.alignment?.chaos || 0} / ${run.alignment?.rift || 0}`],
    ['보유 덱 / 유물', `${(run.deck || []).length}장 · ${(run.relics || []).length}종`],
  ];

  stats.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 52 + col * 316;
    const y = 336 + row * 94;
    ctx.fillStyle = 'rgba(23, 33, 56, 0.85)';
    ctx.fillRect(x, y, 300, 78);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.strokeRect(x, y, 300, 78);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 13px sans-serif';
    ctx.fillText(k, x + 18, y + 28);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 22px monospace';
    ctx.fillText(v, x + 18, y + 58);
  });

  // Relics & Story Arcs
  ctx.fillStyle = toneColor;
  ctx.font = '800 15px sans-serif';
  ctx.fillText('보유 유물 & 연쇄 크로니클', 52, 654);

  const relicNames = (run.relics || []).map((id) => getRelicById(id)?.name || id);
  const arcNames = profile.storyArcFlags.map((f) => getFlagLabel(f));

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 16px sans-serif';
  wrapText(
    ctx,
    relicNames.length ? `유물: ${relicNames.slice(0, 8).join(', ')}` : '유물: 없음',
    52,
    686,
    W - 104,
    24,
    2
  );
  ctx.fillStyle = '#ddd6fe';
  wrapText(
    ctx,
    arcNames.length ? `연쇄 결말: ${arcNames.slice(0, 5).join(' · ')}` : '연쇄 결말: 기록 없음',
    52,
    746,
    W - 104,
    24,
    2
  );

  // Epilogue quote
  ctx.fillStyle = 'rgba(16, 23, 40, 0.85)';
  ctx.fillRect(52, 804, W - 104, 84);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 15px sans-serif';
  wrapText(ctx, ending.epilogue, 68, 834, W - 136, 22, 3);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 14px monospace';
  ctx.fillText(`CHALLENGE: ?seed=${run.seed}${run.ascension ? `&asc=${run.ascension}` : ''}`, 52, 918);

  return canvas;
}

export async function shareOrDownloadPoster(run, endingOverride = null) {
  const canvas = renderResultPosterCanvas(run, endingOverride);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return { ok: false, mode: 'error' };

  const filename = `rift-gambit-${run.seed}.png`;
  const file = typeof File !== 'undefined' ? new File([blob], filename, { type: 'image/png' }) : null;

  if (
    file &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `RIFT GAMBIT — ${run.seed}`,
        text: `시드 ${run.seed} (A${run.ascension || 0}) 기록에 도전해보세요!`,
        files: [file],
      });
      return { ok: true, mode: 'share' };
    } catch {
      // User cancelled or share failed; fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { ok: true, mode: 'download' };
}

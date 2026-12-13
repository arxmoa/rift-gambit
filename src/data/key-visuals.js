export const TITLE_HERO_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 124" width="420" height="124" role="img" aria-label="RIFT GAMBIT 우주 함대 출격 일러스트">` +
  `<defs>` +
  `<linearGradient id="th-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0a162b"/><stop offset="55%" stop-color="#111730"/><stop offset="100%" stop-color="#1e1038"/></linearGradient>` +
  `<radialGradient id="th-rift" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff"/><stop offset="22%" stop-color="#c084fc"/><stop offset="58%" stop-color="#22d3ee" stop-opacity="0.35"/><stop offset="100%" stop-color="#070a12" stop-opacity="0"/></radialGradient>` +
  `</defs>` +
  `<rect width="420" height="124" rx="14" fill="url(#th-bg)"/>` +
  // Starfield dots
  `<g fill="#e2e8f0" opacity="0.65"><circle cx="28" cy="24" r="1.2"/><circle cx="74" cy="96" r="1.4"/><circle cx="118" cy="34" r="1"/><circle cx="164" cy="18" r="1.5"/><circle cx="212" cy="102" r="1.1"/><circle cx="264" cy="26" r="1.3"/><circle cx="388" cy="28" r="1.4"/><circle cx="396" cy="94" r="1.1"/></g>` +
  // Dimensional Rift Singularity (right focal point)
  `<circle cx="326" cy="62" r="56" fill="url(#th-rift)"/>` +
  `<ellipse cx="326" cy="62" rx="48" ry="16" transform="rotate(-22 326 62)" fill="none" stroke="#c084fc" stroke-width="1.8" opacity="0.85"/>` +
  `<ellipse cx="326" cy="62" rx="34" ry="11" transform="rotate(-22 326 62)" fill="none" stroke="#fde047" stroke-width="1.4"/>` +
  `<circle cx="326" cy="62" r="12" fill="#05020c" stroke="#e9d5ff" stroke-width="1.8"/>` +
  // Thruster contrails from 3-ship squadron
  `<path d="M34 94 Q112 84 198 62" fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>` +
  `<path d="M22 44 Q88 42 152 36" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" opacity="0.72"/>` +
  `<path d="M26 108 Q82 104 136 94" fill="none" stroke="#34d399" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>` +
  // Lead ship: Ronin (cyan forward-swept interceptor)
  `<g transform="translate(206,60) rotate(-14)">` +
  `<polygon points="22,0 4,-6 9,-15 -6,-11 -12,0 -6,11 9,15 4,6" fill="#f8fafc" stroke="#22d3ee" stroke-width="1.3"/>` +
  `<ellipse cx="5" cy="0" rx="5.5" ry="2.4" fill="#22d3ee"/>` +
  `</g>` +
  // Upper flanker: Volt (amber twin-boom)
  `<g transform="translate(156,35) rotate(-8)">` +
  `<polygon points="16,0 2,-4 -9,-11 -11,-5 -4,-2 -4,2 -11,5 -9,11 2,4" fill="#fef3c7" stroke="#fbbf24" stroke-width="1.2"/>` +
  `<circle cx="2" cy="0" r="2.8" fill="#fbbf24"/>` +
  `</g>` +
  // Lower flanker: Aegis (emerald heavy ram)
  `<g transform="translate(142,93) rotate(-16)">` +
  `<polygon points="16,-5 19,0 16,5 5,12 -10,10 -12,0 -10,-10 5,-12" fill="#cbd5e1" stroke="#34d399" stroke-width="1.2"/>` +
  `<rect x="-2" y="-3" width="7" height="6" rx="1.5" fill="#34d399"/>` +
  `</g>` +
  `</svg>`;

const EMBLEM_SHELL = (id, c1, c2, stroke, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 112" width="112" height="112" role="img" aria-label="${id}">` +
  `<defs><radialGradient id="em-${id}" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></radialGradient></defs>` +
  `<circle cx="56" cy="56" r="50" fill="url(#em-${id})" stroke="${stroke}" stroke-width="2"/>` +
  `<circle cx="56" cy="56" r="42" fill="none" stroke="${stroke}" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="5 4"/>` +
  `${inner}</svg>`;

export const ENDING_EMBLEM_SVGS = Object.freeze({
  'ending-order-bastion': EMBLEM_SHELL(
    'order',
    '#0f3d33',
    '#071019',
    '#34d399',
    `<path d="M22 52 Q32 34 42 48 M90 52 Q80 34 70 48" fill="none" stroke="#6ee7b7" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M56 22 L78 32 L74 62 L56 86 L38 62 L34 32 Z" fill="#064e3b" stroke="#34d399" stroke-width="2.2"/>` +
      `<polygon points="56,34 61,48 75,48 64,56 68,70 56,61 44,70 48,56 37,48 51,48" fill="#a7f3d0"/>`
  ),

  'ending-chaos-sovereign': EMBLEM_SHELL(
    'chaos',
    '#4a250c',
    '#0c0712',
    '#fbbf24',
    `<path d="M26 78 L86 30 M26 30 L86 78" stroke="#fb7185" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>` +
      `<polygon points="56,18 64,42 90,42 69,57 77,82 56,67 35,82 43,57 22,42 48,42" fill="#f59e0b" stroke="#fef08a" stroke-width="1.6"/>` +
      `<circle cx="56" cy="52" r="9" fill="#ffffff"/>`
  ),

  'ending-rift-avatar': EMBLEM_SHELL(
    'rift',
    '#2e1257',
    '#06030d',
    '#c084fc',
    `<ellipse cx="56" cy="56" rx="36" ry="13" transform="rotate(-25 56 56)" fill="none" stroke="#e879f9" stroke-width="2"/>` +
      `<ellipse cx="56" cy="56" rx="36" ry="13" transform="rotate(25 56 56)" fill="none" stroke="#a78bfa" stroke-width="2"/>` +
      `<circle cx="56" cy="56" r="18" fill="#05020c" stroke="#fde047" stroke-width="2.2"/>` +
      `<circle cx="56" cy="56" r="6" fill="#c084fc"/>`
  ),

  'ending-wanderer': EMBLEM_SHELL(
    'wanderer',
    '#0e2d4a',
    '#070b14',
    '#38bdf8',
    `<circle cx="56" cy="56" r="24" fill="none" stroke="#7dd3fc" stroke-width="1.8"/>` +
      `<polygon points="56,20 62,50 92,56 62,62 56,92 50,62 20,56 50,50" fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.4"/>` +
      `<circle cx="56" cy="56" r="6" fill="#0284c7"/>`
  ),

  'ending-true-weaver': EMBLEM_SHELL(
    'true',
    '#3b2a10',
    '#0b081c',
    '#fde047',
    // Interlocking Order (emerald), Chaos (amber), Rift (violet) orbital rings
    `<circle cx="56" cy="43" r="18" fill="none" stroke="#34d399" stroke-width="2.2"/>` +
      `<circle cx="44" cy="64" r="18" fill="none" stroke="#fbbf24" stroke-width="2.2"/>` +
      `<circle cx="68" cy="64" r="18" fill="none" stroke="#c084fc" stroke-width="2.2"/>` +
      `<polygon points="56,34 61,51 78,56 61,61 56,78 51,61 34,56 51,51" fill="#fef08a" stroke="#ffffff" stroke-width="1.2"/>`
  ),
});

export const DEFEAT_EMBLEM_SVG = EMBLEM_SHELL(
  'defeat',
  '#38111e',
  '#08050b',
  '#fb7185',
  `<path d="M36 36 L76 76 M76 36 L36 76" stroke="#fb7185" stroke-width="3.2" stroke-linecap="round"/>` +
    `<circle cx="56" cy="56" r="22" fill="none" stroke="#fda4af" stroke-width="1.6" stroke-dasharray="6 6"/>`
);

export function getEndingEmblemSvg(endingOrId) {
  const id = typeof endingOrId === 'string' ? endingOrId : endingOrId?.id;
  if (id === 'ending-defeat' || endingOrId?.tone === 'defeat') {
    return DEFEAT_EMBLEM_SVG;
  }
  return ENDING_EMBLEM_SVGS[id] || ENDING_EMBLEM_SVGS['ending-wanderer'];
}

export function renderSvgInto(containerEl, svgMarkup) {
  if (!containerEl || !svgMarkup) return;
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg && svg.nodeName.toLowerCase() === 'svg') {
      containerEl.textContent = '';
      containerEl.appendChild(svg);
      return;
    }
  }
  containerEl.innerHTML = svgMarkup;
}

const WRAP = (id, bgA, bgB, ring, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" role="img" aria-label="${id}">` +
  `<defs><radialGradient id="pg-${id}" cx="35%" cy="25%" r="80%"><stop offset="0%" stop-color="${bgA}"/><stop offset="100%" stop-color="${bgB}"/></radialGradient></defs>` +
  `<rect width="96" height="96" rx="18" fill="url(#pg-${id})"/>` +
  `<circle cx="48" cy="48" r="41" fill="none" stroke="${ring}" stroke-opacity="0.28" stroke-width="1.2" stroke-dasharray="6 4"/>` +
  `${body}</svg>`;

export const PORTRAIT_SVGS = Object.freeze({
  ronin: WRAP(
    'ronin',
    '#12344d',
    '#070d19',
    '#22d3ee',
    // Twin energy katana hilts behind shoulders
    `<path d="M22 14 L34 42 M74 14 L62 42" stroke="#22d3ee" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>` +
      `<path d="M19 19 L26 16 M77 19 L70 16" stroke="#e0f2fe" stroke-width="2"/>` +
      // High-collared tactical flight coat
      `<path d="M18 92 L24 66 L36 60 L48 68 L60 60 L72 66 L78 92 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="1.4"/>` +
      `<path d="M33 58 L39 74 L48 68 L57 74 L63 58" fill="none" stroke="#22d3ee" stroke-width="1.6"/>` +
      // Head & jawline
      `<path d="M35 35 C35 23 61 23 61 35 L59 51 C56 58 40 58 37 51 Z" fill="#e2e8f0"/>` +
      // Scar & cybernetic left eye
      `<path d="M40 44 L44 48" stroke="#fb7185" stroke-width="1.4" stroke-linecap="round"/>` +
      `<rect x="39" y="39" width="6" height="2.4" rx="1.2" fill="#0f172a"/>` +
      `<rect x="51" y="38.5" width="7" height="3" rx="1.5" fill="#22d3ee"/>` +
      `<circle cx="54.5" cy="40" r="1.2" fill="#ffffff"/>` +
      // Asymmetric windswept dark-silver hair
      `<path d="M31 37 C30 20 52 15 65 25 C69 30 67 39 63 42 C62 32 54 28 45 31 C40 33 36 37 33 43 Z" fill="#1e293b" stroke="#67e8f9" stroke-width="0.9"/>`
  ),

  volt: WRAP(
    'volt',
    '#452b0d',
    '#090d18',
    '#fbbf24',
    // Electric arc sparks
    `<path d="M16 32 L24 28 L21 36 L28 34 M80 30 L72 27 L75 35 L68 33" fill="none" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>` +
      // Jacket & glowing arc-coil collar
      `<path d="M20 92 L26 67 L38 61 L48 66 L58 61 L70 67 L76 92 Z" fill="#1e1b2e" stroke="#fbbf24" stroke-width="1.4"/>` +
      `<circle cx="48" cy="73" r="5" fill="#fbbf24" opacity="0.9"/>` +
      `<circle cx="48" cy="73" r="2.2" fill="#ffffff"/>` +
      // Face & confident smirk
      `<path d="M36 36 C36 25 60 25 60 36 L58 51 C55 57 41 57 38 51 Z" fill="#fef3c7"/>` +
      `<path d="M44 50 Q49 53 54 49" fill="none" stroke="#92400e" stroke-width="1.5" stroke-linecap="round"/>` +
      `<circle cx="42.5" cy="42" r="2" fill="#1e293b"/>` +
      `<circle cx="53.5" cy="42" r="2" fill="#1e293b"/>` +
      // Spiky hair + tactical amber goggles on brow
      `<path d="M32 38 L31 24 L40 20 L48 16 L57 20 L65 25 L64 38 L59 31 L37 31 Z" fill="#312e81"/>` +
      `<rect x="33" y="29" width="30" height="7" rx="3.5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.5"/>` +
      `<rect x="36" y="31" width="10" height="3.5" rx="1.5" fill="#fde047"/>` +
      `<rect x="50" y="31" width="10" height="3.5" rx="1.5" fill="#fde047"/>`
  ),

  aegis: WRAP(
    'aegis',
    '#103b31',
    '#070d16',
    '#34d399',
    // Heavy armored bulkhead pauldrons
    `<path d="M12 92 L16 64 L32 57 L48 63 L64 57 L80 64 L84 92 Z" fill="#1e293b" stroke="#34d399" stroke-width="1.6"/>` +
      `<path d="M16 66 L31 61 L34 78 L14 82 Z M80 66 L65 61 L62 78 L82 82 Z" fill="#0f172a" stroke="#6ee7b7" stroke-width="1.1"/>` +
      // Broad veteran face & beard
      `<path d="M34 34 C34 22 62 22 62 34 L61 50 C58 58 38 58 35 50 Z" fill="#cbd5e1"/>` +
      `<path d="M35 45 L38 54 C42 58 54 58 58 54 L61 45 L55 48 L41 48 Z" fill="#334155"/>` +
      // Crew-cut hair & emerald tactical HUD visor over right eye
      `<path d="M34 33 C34 21 62 21 62 33 L59 28 L37 28 Z" fill="#475569"/>` +
      `<rect x="36" y="36" width="12" height="5" rx="2" fill="#064e3b" stroke="#34d399" stroke-width="1.3"/>` +
      `<line x1="38" y1="38.5" x2="46" y2="38.5" stroke="#a7f3d0" stroke-width="1.5"/>` +
      `<rect x="52" y="37.5" width="5.5" height="2.4" rx="1" fill="#0f172a"/>`
  ),

  nova: WRAP(
    'nova',
    '#0e3a4d',
    '#060b16',
    '#67e8f9',
    // Outer holographic rings & crystalline halo
    `<ellipse cx="48" cy="48" rx="34" ry="14" transform="rotate(-24 48 48)" fill="none" stroke="#22d3ee" stroke-width="1.5" opacity="0.75"/>` +
      `<ellipse cx="48" cy="48" rx="34" ry="14" transform="rotate(24 48 48)" fill="none" stroke="#a5f3fc" stroke-width="1.2" opacity="0.6"/>` +
      `<polygon points="48,14 54,24 48,21 42,24" fill="#67e8f9"/>` +
      `<polygon points="48,82 54,72 48,75 42,72" fill="#22d3ee"/>` +
      // Luminous AI core sphere & iris
      `<circle cx="48" cy="48" r="20" fill="#082f49" stroke="#67e8f9" stroke-width="2"/>` +
      `<circle cx="48" cy="48" r="11" fill="#22d3ee" opacity="0.85"/>` +
      `<circle cx="48" cy="48" r="5.5" fill="#ffffff"/>` +
      `<path d="M34 48 H40 L43 43 L47 53 L51 44 L54 48 H62" fill="none" stroke="#082f49" stroke-width="1.6" stroke-linecap="round"/>`
  ),

  signal: WRAP(
    'signal',
    '#2e1747',
    '#080512',
    '#c084fc',
    // Transmission wave arcs
    `<path d="M24 30 A30 30 0 0 1 72 30 M30 36 A22 22 0 0 1 66 36" fill="none" stroke="#c084fc" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>` +
      // Phase-shifted twin silhouettes (lost explorer echo)
      `<path d="M25 90 L31 64 L44 59 L56 64 L62 90 Z" fill="#a855f7" opacity="0.28"/>` +
      `<path d="M31 90 L37 64 L50 59 L62 64 L68 90 Z" fill="#1e1035" stroke="#d8b4fe" stroke-width="1.4"/>` +
      `<circle cx="46" cy="43" r="13" fill="#c084fc" opacity="0.25"/>` +
      `<circle cx="50" cy="43" r="13" fill="#1e1035" stroke="#e9d5ff" stroke-width="1.5"/>` +
      // Glitch scanlines & glowing star-eyes
      `<line x1="32" y1="41" x2="66" y2="41" stroke="#f0abfc" stroke-width="1.2" stroke-dasharray="5 3"/>` +
      `<circle cx="46" cy="43" r="2.2" fill="#fde047"/>` +
      `<circle cx="54" cy="43" r="2.2" fill="#fde047"/>`
  ),

  warden: WRAP(
    'warden',
    '#471324',
    '#0a050c',
    '#fb7185',
    // Federal blockade chevron wings
    `<path d="M14 54 L28 32 L34 62 Z M82 54 L68 32 L62 62 Z" fill="#3f1221" stroke="#fb7185" stroke-width="1.4"/>` +
      // Hexagonal sentinel armor helm
      `<polygon points="48,16 70,30 70,62 48,78 26,62 26,30" fill="#18181b" stroke="#fb7185" stroke-width="2"/>` +
      `<polygon points="48,24 62,34 62,58 48,68 34,58 34,34" fill="#27272a" stroke="#fda4af" stroke-width="1"/>` +
      // Crimson Cyclops scanner slit
      `<rect x="32" y="42" width="32" height="7" rx="3.5" fill="#4c0519" stroke="#fb7185" stroke-width="1.4"/>` +
      `<circle cx="48" cy="45.5" r="3.4" fill="#fda4af"/>` +
      `<circle cx="48" cy="45.5" r="1.5" fill="#ffffff"/>`
  ),

  arbiter: WRAP(
    'arbiter',
    '#0c3554',
    '#060b16',
    '#38bdf8',
    // Refracting prism wing shards
    `<polygon points="14,44 30,26 28,58" fill="#0284c7" opacity="0.45" stroke="#7dd3fc" stroke-width="1.2"/>` +
      `<polygon points="82,44 66,26 68,58" fill="#0284c7" opacity="0.45" stroke="#7dd3fc" stroke-width="1.2"/>` +
      // Faceted crystalline arbiter mask
      `<polygon points="48,14 68,36 60,72 48,80 36,72 28,36" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>` +
      `<line x1="48" y1="14" x2="48" y2="80" stroke="#7dd3fc" stroke-width="1.2" opacity="0.75"/>` +
      `<line x1="28" y1="36" x2="68" y2="36" stroke="#7dd3fc" stroke-width="1.2" opacity="0.75"/>` +
      `<polygon points="48,34 57,44 48,54 39,44" fill="#38bdf8"/>` +
      `<polygon points="48,39 52,44 48,49 44,44" fill="#ffffff"/>`
  ),

  sovereign: WRAP(
    'sovereign',
    '#2c1254',
    '#05020a',
    '#a78bfa',
    // Six dimensional crown spires
    `<path d="M48 10 L52 24 L44 24 Z M26 20 L36 30 L30 34 Z M70 20 L60 30 L66 34 Z M18 46 L30 44 L30 50 Z M78 46 L66 44 L66 50 Z" fill="#c084fc"/>` +
      // Swirling accretion ellipses
      `<ellipse cx="48" cy="50" rx="34" ry="12" fill="none" stroke="#fde047" stroke-width="1.6" opacity="0.85"/>` +
      `<ellipse cx="48" cy="50" rx="27" ry="9" fill="none" stroke="#e879f9" stroke-width="1.4"/>` +
      // Black hole core & photon ring
      `<circle cx="48" cy="50" r="17" fill="#030108" stroke="#fde047" stroke-width="2"/>` +
      `<circle cx="48" cy="50" r="9" fill="#1e1038" stroke="#c084fc" stroke-width="1.3"/>` +
      `<circle cx="48" cy="50" r="3" fill="#ffffff"/>`
  ),
});

export function getPortraitSvg(speakerId) {
  return PORTRAIT_SVGS[speakerId] || PORTRAIT_SVGS.nova;
}

export function renderPortraitInto(containerEl, speakerId, fallbackGlyph = '◈') {
  if (!containerEl) return;
  const markup = getPortraitSvg(speakerId);
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg && svg.nodeName.toLowerCase() === 'svg') {
      containerEl.textContent = '';
      containerEl.appendChild(svg);
      return;
    }
  }
  containerEl.textContent = fallbackGlyph;
}

const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_SEED_LENGTH = 16;

export function sanitizeSeed(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, MAX_SEED_LENGTH);
}

export function generateSeed(randomFn = Math.random) {
  const chunk = (len) => {
    let out = '';
    for (let i = 0; i < len; i += 1) {
      const idx = Math.floor(randomFn() * SEED_ALPHABET.length);
      out += SEED_ALPHABET[Math.max(0, Math.min(SEED_ALPHABET.length - 1, idx))];
    }
    return out;
  };
  return `RG-${chunk(4)}-${chunk(4)}`;
}

export function hashString(input) {
  const str = String(input);
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createMulberry32(initialSeed) {
  let state = (initialSeed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(rawSeed, stream = 'main') {
  const seed = sanitizeSeed(rawSeed) || 'RG-DEFAULT';
  const streamName = String(stream || 'main');
  const nextRaw = createMulberry32(hashString(`${seed}::${streamName}`));

  const api = {
    seed,
    stream: streamName,

    next() {
      return nextRaw();
    },

    int(min, max) {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return lo + Math.floor(nextRaw() * (hi - lo + 1));
    },

    chance(probability) {
      if (probability <= 0) return false;
      if (probability >= 1) return true;
      return nextRaw() < probability;
    },

    pick(items) {
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error('Cannot pick from an empty array');
      }
      return items[Math.floor(nextRaw() * items.length)];
    },

    weightedPick(entries) {
      if (!Array.isArray(entries) || entries.length === 0) {
        throw new Error('Cannot weightedPick from an empty array');
      }
      let total = 0;
      for (const entry of entries) {
        const w = Number(entry.weight);
        if (Number.isFinite(w) && w > 0) total += w;
      }
      if (total <= 0) {
        throw new Error('weightedPick requires positive total weight');
      }
      let roll = nextRaw() * total;
      for (const entry of entries) {
        const w = Number(entry.weight);
        if (!Number.isFinite(w) || w <= 0) continue;
        roll -= w;
        if (roll <= 0) return entry;
      }
      return entries[entries.length - 1];
    },

    shuffle(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(nextRaw() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },

    fork(subStream) {
      return createRng(seed, `${streamName}:${subStream}`);
    },
  };

  return Object.freeze(api);
}

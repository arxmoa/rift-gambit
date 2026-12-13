import { clampAscension } from '../core/endgame.js';
import { sanitizeSeed } from '../core/rng.js';

export function readSeedFromUrl(search = typeof window !== 'undefined' ? window.location.search : '') {
  try {
    const params = new URLSearchParams(search);
    return sanitizeSeed(params.get('seed') || '');
  } catch {
    return '';
  }
}

export function readRunParamsFromUrl(search = typeof window !== 'undefined' ? window.location.search : '') {
  try {
    const params = new URLSearchParams(search);
    const seed = sanitizeSeed(params.get('seed') || '');
    const rawAsc = params.get('asc');
    const ascension = rawAsc !== null && rawAsc !== '' ? clampAscension(rawAsc) : null;
    return { seed, ascension };
  } catch {
    return { seed: '', ascension: null };
  }
}

export function initPwa(onNotify) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
    return;
  }

  const register = () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        if (reg.waiting && typeof onNotify === 'function') {
          onNotify('새 버전이 준비되었습니다. 새로고침해 적용하세요.');
        }
      })
      .catch(() => {});
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}

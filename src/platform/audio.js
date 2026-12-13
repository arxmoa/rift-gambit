const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;
let muted = false;

function ensureAudio() {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.38;
    masterGain.connect(comp);
    comp.connect(audioCtx.destination);

    const len = Math.floor(audioCtx.sampleRate * 0.3);
    noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function vibrate(pattern) {
  if (muted || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported browsers
  }
}

function playTone(freq, duration, type = 'sine', volume = 0.16, slideTo = null, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx || !masterGain) return;
  const t = ctx.currentTime + delay;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), t + duration);
  }

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function playNoise(duration, filterFreq, q, volume, slideFreq = null) {
  const ctx = ensureAudio();
  if (!ctx || !masterGain || !noiseBuffer) return;
  const t = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t);
  filter.Q.value = q;
  if (slideFreq !== null) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, slideFreq), t + duration);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start(t);
  src.stop(t + duration + 0.02);
}

export function unlockAudio() {
  ensureAudio();
}

export function setMuted(next) {
  muted = Boolean(next);
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.38, audioCtx.currentTime, 0.02);
  }
}

export function isMuted() {
  return muted;
}

export function playUiTap() {
  playTone(620, 0.06, 'sine', 0.09, 780);
}

export function playDash() {
  playNoise(0.15, 1800, 1.3, 0.24, 340);
  playTone(170, 0.14, 'triangle', 0.22, 58);
  vibrate(10);
}

export function playBounce() {
  playTone(940, 0.11, 'sine', 0.18, 1460);
  playTone(470, 0.08, 'triangle', 0.1, 310);
  vibrate(8);
}

export function playCollision() {
  playNoise(0.16, 620, 0.9, 0.24, 120);
  playTone(135, 0.18, 'sawtooth', 0.18, 44);
  vibrate([12, 16, 16]);
}

export function playExplosion() {
  playNoise(0.28, 480, 0.75, 0.28, 85);
  playTone(96, 0.28, 'sine', 0.26, 28);
  vibrate([18, 20, 26]);
}

export function playEnemyHit() {
  playTone(SCALE[2], 0.14, 'triangle', 0.2, SCALE[4]);
  playNoise(0.06, 3200, 2.0, 0.14, 1100);
  vibrate(10);
}

export function playGuard() {
  playTone(587.33, 0.14, 'sine', 0.16, 880);
  playTone(880, 0.12, 'triangle', 0.1, 1174.66, 0.03);
}

export function playPerfect() {
  [783.99, 1046.5, 1318.5].forEach((n, i) => {
    playTone(n, 0.22, 'triangle', 0.18, n * 1.03, i * 0.035);
  });
  vibrate([12, 14, 22]);
}

export function playPlayerHit() {
  playNoise(0.24, 340, 0.8, 0.28, 70);
  playTone(148, 0.26, 'sawtooth', 0.22, 42);
  vibrate([28, 24, 40]);
}

export function playGambit(tier = 'success') {
  if (tier === 'crit') {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      playTone(n, 0.28, 'triangle', 0.18, null, i * 0.055);
    });
    vibrate([14, 18, 28]);
    return;
  }
  if (tier === 'fail') {
    playTone(260, 0.24, 'sawtooth', 0.17, 135);
    playTone(180, 0.3, 'triangle', 0.16, 92, 0.12);
    vibrate([24, 30]);
    return;
  }
  playTone(587.33, 0.18, 'sine', 0.16, 880);
  playTone(880, 0.22, 'triangle', 0.14, null, 0.06);
}

export function playShopBuy() {
  playTone(698.46, 0.11, 'sine', 0.15, 1046.5);
  playTone(1046.5, 0.15, 'triangle', 0.12, null, 0.05);
}

export function playBossWarn() {
  playTone(92, 0.45, 'sawtooth', 0.22, 54);
  playTone(138, 0.4, 'triangle', 0.15, 82, 0.08);
  playTone(92, 0.55, 'sawtooth', 0.22, 48, 0.3);
  vibrate([32, 48, 48]);
}

export function playVictory() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
    playTone(n, 0.34, 'triangle', 0.17, null, i * 0.07);
  });
}

export function playDefeat() {
  [330, 261.63, 196, 130.81].forEach((n, i) => {
    playTone(n, 0.3, 'sawtooth', 0.14, n * 0.9, i * 0.09);
  });
}

export function playBattleSfx(name) {
  if (name === 'dash') playDash();
  else if (name === 'bounce') playBounce();
  else if (name === 'collision') playCollision();
  else if (name === 'explosion') playExplosion();
  else if (name === 'hit') playEnemyHit();
  else if (name === 'guard') playGuard();
  else if (name === 'perfect') playPerfect();
  else if (name === 'player-hit') playPlayerHit();
  else if (name === 'boss-warn') playBossWarn();
  else if (name === 'victory') playVictory();
  else if (name === 'defeat') playDefeat();
}

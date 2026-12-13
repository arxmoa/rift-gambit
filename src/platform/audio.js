let audioCtx = null;
let sfxMuted = false;
const unlockListeners = new Set();

export const COMBO_SEMITONES = Object.freeze([0, 2, 4, 7, 9, 12, 14, 16]);

export const VOICE_PRESETS = Object.freeze({
  ronin: Object.freeze({ type: 'triangle', freq: 330, slide: 0.9, dur: 0.048, gain: 0.048 }),
  volt: Object.freeze({ type: 'square', freq: 520, slide: 1.12, dur: 0.04, gain: 0.032 }),
  aegis: Object.freeze({ type: 'triangle', freq: 175, slide: 0.94, dur: 0.06, gain: 0.058 }),
  nova: Object.freeze({ type: 'sine', freq: 680, slide: 1.05, dur: 0.045, gain: 0.042, harmonic: 1.5 }),
  signal: Object.freeze({ type: 'sine', freq: 455, slide: 0.96, dur: 0.055, gain: 0.04, noise: true }),
  warden: Object.freeze({ type: 'sawtooth', freq: 210, slide: 0.88, dur: 0.052, gain: 0.034 }),
  arbiter: Object.freeze({ type: 'triangle', freq: 420, slide: 1.06, dur: 0.05, gain: 0.044, harmonic: 1.25 }),
  sovereign: Object.freeze({ type: 'sawtooth', freq: 128, slide: 0.92, dur: 0.072, gain: 0.042, harmonic: 1.5 }),
});

export function getComboPitchRatio(comboStep = 0) {
  const idx = Math.max(0, Math.min(COMBO_SEMITONES.length - 1, Math.floor(Number(comboStep) || 0)));
  return Math.pow(2, COMBO_SEMITONES[idx] / 12);
}

export function parseBattleSoundEvent(entry) {
  if (!entry) return { name: '', combo: 0 };
  if (typeof entry === 'object') {
    return { name: String(entry.name || ''), combo: Math.max(0, Number(entry.combo) || 0) };
  }
  const str = String(entry);
  const sep = str.indexOf(':');
  if (sep < 0) return { name: str, combo: 0 };
  return { name: str.slice(0, sep), combo: Math.max(0, Number(str.slice(sep + 1)) || 0) };
}

export function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

function getCtx() {
  if (sfxMuted) return null;
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function onAudioUnlock(fn) {
  if (typeof fn === 'function') unlockListeners.add(fn);
  return () => unlockListeners.delete(fn);
}

export function setSfxMuted(flag) {
  sfxMuted = Boolean(flag);
}

export function isSfxMuted() {
  return sfxMuted;
}

export function setMuted(flag) {
  setSfxMuted(flag);
}

export function isMuted() {
  return sfxMuted;
}

export function unlockAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  for (const fn of unlockListeners) {
    try {
      fn(ctx);
    } catch {
      // ignore listener errors
    }
  }
}

function playTone({ type = 'sine', freq = 440, endFreq = null, duration = 0.12, gain = 0.08, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freq), now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(gain, now + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst({ duration = 0.14, gain = 0.08, cutoff = 900, delay = 0 }) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.02);
}

export function playUiTap() {
  playTone({ type: 'triangle', freq: 520, endFreq: 680, duration: 0.055, gain: 0.045 });
}

export function playAimTension(power = 0.5) {
  const p = Math.max(0.2, Math.min(1, Number(power) || 0.5));
  const freq = 260 + p * 340;
  playTone({ type: 'sine', freq, endFreq: freq * 1.15, duration: 0.045, gain: 0.028 });
}

export function playVoiceBlip(speakerId, stepIdx = 0) {
  const preset = VOICE_PRESETS[speakerId] || VOICE_PRESETS.nova;
  const jitter = [0.98, 1.0, 1.03, 1.01][Math.abs(stepIdx) % 4];
  const f = preset.freq * jitter;
  playTone({
    type: preset.type,
    freq: f,
    endFreq: f * preset.slide,
    duration: preset.dur,
    gain: preset.gain,
  });
  if (preset.harmonic) {
    playTone({
      type: 'sine',
      freq: f * preset.harmonic,
      endFreq: f * preset.harmonic * preset.slide,
      duration: preset.dur * 0.9,
      gain: preset.gain * 0.5,
    });
  }
  if (preset.noise) {
    playNoiseBurst({ duration: 0.032, gain: 0.018, cutoff: 1400 });
  }
}

export function playShopBuy() {
  playTone({ type: 'triangle', freq: 580, endFreq: 880, duration: 0.09, gain: 0.065 });
  playTone({ type: 'sine', freq: 880, endFreq: 1180, duration: 0.11, gain: 0.055, delay: 0.06 });
}

export function playGambit(tier = 'success') {
  if (tier === 'crit') {
    playTone({ type: 'triangle', freq: 523, duration: 0.1, gain: 0.075 });
    playTone({ type: 'triangle', freq: 659, duration: 0.1, gain: 0.075, delay: 0.07 });
    playTone({ type: 'sine', freq: 1046, duration: 0.22, gain: 0.085, delay: 0.14 });
    return;
  }
  if (tier === 'fail') {
    playTone({ type: 'sawtooth', freq: 240, endFreq: 110, duration: 0.24, gain: 0.07 });
    return;
  }
  playTone({ type: 'triangle', freq: 440, duration: 0.09, gain: 0.065 });
  playTone({ type: 'sine', freq: 660, duration: 0.14, gain: 0.065, delay: 0.07 });
}

export function playVictory() {
  [523, 659, 784, 1046].forEach((f, i) => {
    playTone({ type: 'triangle', freq: f, duration: 0.16, gain: 0.075, delay: i * 0.08 });
  });
}

export function playDefeat() {
  [290, 230, 175, 118].forEach((f, i) => {
    playTone({ type: 'sawtooth', freq: f, endFreq: f * 0.85, duration: 0.18, gain: 0.06, delay: i * 0.11 });
  });
}

export function playBattleSfx(entry) {
  const { name, combo } = parseBattleSoundEvent(entry);
  const pitch = getComboPitchRatio(combo);

  if (name === 'dash') {
    playTone({ type: 'sawtooth', freq: 190, endFreq: 460, duration: 0.11, gain: 0.055 });
    playNoiseBurst({ duration: 0.08, gain: 0.04, cutoff: 1400 });
  } else if (name === 'hit') {
    const lift = 1 + Math.min(combo, 5) * 0.08;
    playTone({ type: 'square', freq: 220 * lift, endFreq: 80, duration: 0.085, gain: 0.07 });
    playNoiseBurst({ duration: 0.05, gain: 0.05, cutoff: 1200 });
    if (combo >= 1) {
      playTone({ type: 'triangle', freq: 440 * pitch, endFreq: 660 * pitch, duration: 0.09, gain: 0.055 });
    }
  } else if (name === 'bounce') {
    playTone({ type: 'sine', freq: 480 * pitch, endFreq: 760 * pitch, duration: 0.095, gain: 0.07 });
    if (combo >= 1) {
      playTone({ type: 'triangle', freq: 720 * pitch, endFreq: 960 * pitch, duration: 0.1, gain: 0.045, delay: 0.02 });
    }
  } else if (name === 'collision') {
    playTone({ type: 'triangle', freq: 290 * pitch, endFreq: 115, duration: 0.11, gain: 0.08 });
    playTone({ type: 'sine', freq: 523 * pitch, endFreq: 659 * pitch, duration: 0.11, gain: 0.055, delay: 0.015 });
    playNoiseBurst({ duration: 0.075, gain: 0.055, cutoff: 850 });
  } else if (name === 'explosion') {
    playNoiseBurst({ duration: 0.28, gain: 0.11, cutoff: 520 });
    playTone({ type: 'sawtooth', freq: 130, endFreq: 42, duration: 0.28, gain: 0.09 });
  } else if (name === 'perfect') {
    playTone({ type: 'sine', freq: 660, duration: 0.08, gain: 0.08 });
    playTone({ type: 'triangle', freq: 990, duration: 0.14, gain: 0.085, delay: 0.05 });
    playTone({ type: 'sine', freq: 1320, duration: 0.18, gain: 0.07, delay: 0.1 });
  } else if (name === 'guard') {
    playTone({ type: 'triangle', freq: 310, endFreq: 480, duration: 0.11, gain: 0.065 });
  } else if (name === 'player-hit') {
    playTone({ type: 'sawtooth', freq: 165, endFreq: 68, duration: 0.16, gain: 0.085 });
    playNoiseBurst({ duration: 0.1, gain: 0.065, cutoff: 600 });
  } else if (name === 'boss-warn') {
    playTone({ type: 'sawtooth', freq: 140, endFreq: 110, duration: 0.25, gain: 0.07 });
    playTone({ type: 'sawtooth', freq: 140, endFreq: 105, duration: 0.28, gain: 0.075, delay: 0.28 });
  } else if (name === 'victory') {
    playVictory();
  } else if (name === 'defeat') {
    playDefeat();
  }
}

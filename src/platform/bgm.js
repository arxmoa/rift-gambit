import { getAudioContext, onAudioUnlock } from './audio.js';

export const CROSSFADE_SEC = 0.6;

export const BGM_THEMES = Object.freeze({
  ambient: Object.freeze({
    id: 'ambient',
    label: '우주 탐사',
    bpm: 78,
    volume: 0.16,
    cutoff: 1050,
    bassWave: 'sine',
    leadWave: 'triangle',
    padNotes: [146.83, 220.0, 261.63, 329.63], // Dm9
    bassPattern: [73.42, 0, 0, 0, 87.31, 0, 0, 0, 65.41, 0, 0, 0, 82.41, 0, 0, 0],
    leadPattern: [293.66, 0, 349.23, 0, 440.0, 0, 0, 523.25, 329.63, 0, 392.0, 0, 440.0, 0, 0, 0],
    kickSteps: [],
    hatSteps: [],
  }),
  story: Object.freeze({
    id: 'story',
    label: '크로니클 대화',
    bpm: 66,
    volume: 0.13,
    cutoff: 820,
    bassWave: 'sine',
    leadWave: 'sine',
    padNotes: [130.81, 196.0, 246.94, 293.66], // Cmaj9
    bassPattern: [65.41, 0, 0, 0, 0, 0, 0, 0, 73.42, 0, 0, 0, 0, 0, 0, 0],
    leadPattern: [392.0, 0, 0, 0, 493.88, 0, 0, 0, 440.0, 0, 0, 0, 329.63, 0, 0, 0],
    kickSteps: [],
    hatSteps: [],
  }),
  battle: Object.freeze({
    id: 'battle',
    label: '전술 교전',
    bpm: 116,
    volume: 0.17,
    cutoff: 1450,
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    padNotes: [146.83, 220.0, 293.66],
    bassPattern: [73.42, 73.42, 0, 73.42, 87.31, 0, 82.41, 0, 65.41, 65.41, 0, 65.41, 82.41, 0, 98.0, 0],
    leadPattern: [293.66, 0, 349.23, 440.0, 0, 349.23, 329.63, 0, 261.63, 0, 329.63, 392.0, 0, 440.0, 329.63, 0],
    kickSteps: [0, 4, 8, 12],
    hatSteps: [2, 6, 10, 14],
  }),
  boss: Object.freeze({
    id: 'boss',
    label: '보스 결전',
    bpm: 132,
    volume: 0.19,
    cutoff: 1850,
    bassWave: 'sawtooth',
    leadWave: 'square',
    padNotes: [110.0, 164.81, 220.0],
    bassPattern: [55.0, 55.0, 110.0, 55.0, 65.41, 55.0, 73.42, 65.41, 55.0, 55.0, 110.0, 55.0, 82.41, 73.42, 65.41, 61.74],
    leadPattern: [220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 293.66, 329.63, 220.0, 329.63, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63],
    kickSteps: [0, 4, 8, 10, 12, 14],
    hatSteps: [1, 3, 5, 7, 9, 11, 13, 15],
  }),
});

export function resolveBgmTheme(context = {}) {
  const { phase = null, nodeType = null, storySceneId = null } = context || {};
  if (storySceneId) {
    return String(storySceneId).startsWith('boss-intro-') ? 'boss' : 'story';
  }
  if (phase === 'BATTLE') {
    return nodeType === 'boss' ? 'boss' : 'battle';
  }
  return 'ambient';
}

let bgmMuted = false;
let desiredTheme = 'ambient';
let activeChannel = null;
let noiseBuffer = null;

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) ch[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

function playSynthNote(ctx, dest, { type, freq, dur, gain, cutoff = 1600 }) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, now);

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(gain, now + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(filter);
  filter.connect(amp);
  amp.connect(dest);
  osc.start(now);
  osc.stop(now + dur + 0.03);
}

function playKick(ctx, dest) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(125, now);
  osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
  amp.gain.setValueAtTime(0.28, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(amp);
  amp.connect(dest);
  osc.start(now);
  osc.stop(now + 0.16);
}

function playHat(ctx, dest) {
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(6500, now);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.055, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
  src.connect(hp);
  hp.connect(amp);
  amp.connect(dest);
  src.start(now);
  src.stop(now + 0.055);
}

function fadeOutAndStop(channel, fadeSec = CROSSFADE_SEC) {
  if (!channel) return;
  if (channel.timerId !== null) {
    clearInterval(channel.timerId);
    channel.timerId = null;
  }
  const { ctx, bus } = channel;
  if (ctx && bus) {
    const now = ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // ignore closed audio context
    }
    setTimeout(() => {
      try {
        bus.disconnect();
      } catch {
        // ignore
      }
    }, Math.round((fadeSec + 0.15) * 1000));
  }
}

function startChannel(themeId) {
  const ctx = getAudioContext();
  const theme = BGM_THEMES[themeId] || BGM_THEMES.ambient;
  if (!ctx || ctx.state !== 'running' || bgmMuted) return null;

  const bus = ctx.createGain();
  const now = ctx.currentTime;
  bus.gain.setValueAtTime(0.0001, now);
  bus.gain.linearRampToValueAtTime(theme.volume, now + CROSSFADE_SEC);
  bus.connect(ctx.destination);

  let step = 0;
  const stepMs = Math.round((60 / theme.bpm / 4) * 1000);
  const stepSec = stepMs / 1000;

  const tick = () => {
    if (bgmMuted || ctx.state !== 'running') return;
    const i = step % 16;

    // Sustained warm chord pad every bar
    if (i === 0) {
      for (const f of theme.padNotes) {
        playSynthNote(ctx, bus, {
          type: 'sine',
          freq: f,
          dur: stepSec * 15,
          gain: 0.085,
          cutoff: theme.cutoff * 0.75,
        });
      }
    }

    const bass = theme.bassPattern[i];
    if (bass > 0) {
      playSynthNote(ctx, bus, {
        type: theme.bassWave,
        freq: bass,
        dur: stepSec * (theme.id === 'ambient' || theme.id === 'story' ? 3.4 : 0.9),
        gain: theme.id === 'boss' ? 0.16 : 0.13,
        cutoff: theme.cutoff * 0.65,
      });
    }

    const lead = theme.leadPattern[i];
    if (lead > 0) {
      playSynthNote(ctx, bus, {
        type: theme.leadWave,
        freq: lead,
        dur: stepSec * (theme.id === 'ambient' || theme.id === 'story' ? 2.4 : 0.75),
        gain: theme.id === 'boss' ? 0.08 : 0.095,
        cutoff: theme.cutoff,
      });
    }

    if (theme.kickSteps.includes(i)) playKick(ctx, bus);
    if (theme.hatSteps.includes(i)) playHat(ctx, bus);
    step += 1;
  };

  tick();
  const timerId = setInterval(tick, stepMs);
  return { themeId: theme.id, ctx, bus, timerId };
}

export function setBgmTheme(themeId) {
  const nextId = BGM_THEMES[themeId] ? themeId : 'ambient';
  desiredTheme = nextId;
  if (bgmMuted) return;
  if (activeChannel && activeChannel.themeId === nextId) return;
  const prev = activeChannel;
  const next = startChannel(nextId);
  if (next) {
    activeChannel = next;
    fadeOutAndStop(prev, CROSSFADE_SEC);
  }
}

export function getBgmTheme() {
  return desiredTheme;
}

export function setBgmMuted(flag) {
  bgmMuted = Boolean(flag);
  if (bgmMuted) {
    fadeOutAndStop(activeChannel, 0.22);
    activeChannel = null;
  } else if (desiredTheme) {
    const next = startChannel(desiredTheme);
    if (next) activeChannel = next;
  }
}

export function isBgmMuted() {
  return bgmMuted;
}

export function stopBgm() {
  fadeOutAndStop(activeChannel, 0.25);
  activeChannel = null;
}

onAudioUnlock(() => {
  if (!bgmMuted && !activeChannel && desiredTheme) {
    activeChannel = startChannel(desiredTheme);
  }
});

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      fadeOutAndStop(activeChannel, 0.15);
      activeChannel = null;
    } else if (!bgmMuted && desiredTheme) {
      activeChannel = startChannel(desiredTheme);
    }
  });
}

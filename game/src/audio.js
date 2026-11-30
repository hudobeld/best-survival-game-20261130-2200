// audio.js — procedural WebAudio sound effects. Every sound is synthesized
// from oscillators and filtered noise; the game ships no audio files.

window.EF = window.EF || {};

EF.audio = {
  ctx: null,
  muted: false,
};

// Browsers only allow audio after a user gesture; main.js calls this on the
// first click or key press.
EF.ensureAudio = function ensureAudio() {
  if (!EF.audio.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) EF.audio.ctx = new AC();
  }
  if (EF.audio.ctx && EF.audio.ctx.state === 'suspended') {
    EF.audio.ctx.resume();
  }
};

function tone(freqA, freqB, seconds, type, gainValue) {
  const ctx = EF.audio.ctx;
  if (!ctx || EF.audio.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), now + seconds);
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

function noiseBurst(seconds, filterFreq, gainValue) {
  const ctx = EF.audio.ctx;
  if (!ctx || EF.audio.muted) return;
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(now);
}

// One entry point for every effect the simulation can ask for.
EF.playSfx = function playSfx(name) {
  if (!EF.audio.ctx || EF.audio.muted) return;
  switch (name) {
    case 'gather': noiseBurst(0.09, 900, 0.16); tone(180, 120, 0.08, 'triangle', 0.08); break;
    case 'pickup': tone(520, 780, 0.12, 'sine', 0.12); break;
    case 'hit': noiseBurst(0.07, 1600, 0.2); tone(240, 90, 0.1, 'square', 0.07); break;
    case 'swing': noiseBurst(0.08, 2800, 0.07); break;
    case 'hurt': tone(160, 70, 0.22, 'sawtooth', 0.14); break;
    case 'craft': tone(340, 510, 0.14, 'triangle', 0.12); noiseBurst(0.06, 2400, 0.08); break;
    case 'build': tone(120, 70, 0.16, 'triangle', 0.18); noiseBurst(0.1, 500, 0.14); break;
    case 'eat': tone(300, 200, 0.1, 'sine', 0.1); tone(360, 240, 0.1, 'sine', 0.08); break;
    case 'growl': tone(90, 55, 0.5, 'sawtooth', 0.1); break;
    case 'night': tone(196, 147, 0.7, 'sine', 0.1); tone(98, 73, 0.9, 'sine', 0.08); break;
    case 'dawn': tone(392, 587, 0.5, 'sine', 0.1); tone(587, 784, 0.6, 'sine', 0.08); break;
    case 'win': tone(523, 523, 0.18, 'triangle', 0.12); tone(659, 659, 0.18, 'triangle', 0.12); tone(784, 1046, 0.4, 'triangle', 0.12); break;
    case 'lose': tone(220, 55, 1.1, 'sawtooth', 0.12); break;
    case 'denied': tone(140, 110, 0.12, 'square', 0.08); break;
    default: break;
  }
};

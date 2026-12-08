// audio.js — tiny synthesised sounds, no audio files.
// Everything is a WebAudio oscillator or filtered noise, made on the spot.
// The context is created on the first user gesture (a click or key press).

let audioCtx = null;

function ensureAudio() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain || 0.15, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = gain || 0.12;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1200;
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start();
}

function soundKick(power) {
  tone(160 - power * 60, 0.09, 'triangle', 0.2);
  noiseBurst(0.05, 0.08);
}

function soundWhistle(long) {
  tone(2200, long ? 0.7 : 0.25, 'square', 0.06);
  setTimeout(() => tone(2200, long ? 0.7 : 0.25, 'square', 0.06), long ? 0 : 300);
}

function soundGoal() {
  // The crowd roars: rising noise plus a little melody.
  noiseBurst(1.2, 0.22);
  tone(523, 0.18, 'triangle', 0.12);
  setTimeout(() => tone(659, 0.18, 'triangle', 0.12), 140);
  setTimeout(() => tone(784, 0.35, 'triangle', 0.14), 280);
}

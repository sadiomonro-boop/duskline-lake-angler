// sound-synth.js — every sound is synthesized with WebAudio: no audio files.
// Cast whoosh, bobber plop, nibble ticks, the real-bite blip, reel clicks,
// splashes and the catch chime.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function tone(freqFrom, freqTo, seconds, type = "sine", volume = 0.25, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFrom, filterTo, volume = 0.2, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(filterFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(filterTo, t0 + seconds);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(t0);
}

let ambienceStarted = false;

// A soft loop of lapping water under everything, started on first input.
export function startAmbience() {
  if (!ctx || ambienceStarted) return;
  ambienceStarted = true;
  const frames = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < frames; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04; // brown-ish wash
    data[i] = last * (0.7 + 0.3 * Math.sin((i / frames) * Math.PI * 4));
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  source.connect(filter).connect(gain).connect(master);
  source.start();
}

export const sfx = {
  castWhoosh() { noiseBurst(0.38, 500, 2400, 0.16); },
  plop() { tone(420, 140, 0.16, "sine", 0.3); noiseBurst(0.12, 900, 300, 0.1); },
  nibble() { tone(880, 760, 0.07, "triangle", 0.12); },
  realBite() {
    tone(660, 660, 0.09, "square", 0.1);
    tone(990, 990, 0.14, "square", 0.12, 0.09);
    noiseBurst(0.2, 1400, 500, 0.14);
  },
  hookSet() { tone(300, 720, 0.12, "triangle", 0.22); },
  reelClick() { noiseBurst(0.03, 3200, 2600, 0.07); },
  splash(big = false) { noiseBurst(big ? 0.5 : 0.28, 1100, 350, big ? 0.3 : 0.18); },
  lineSnap() { tone(1400, 180, 0.22, "sawtooth", 0.14); },
  catchChime(trophy = false) {
    const notes = trophy ? [784, 988, 1175, 1568] : [659, 880, 1109];
    notes.forEach((f, i) => tone(f, f, 0.34, "triangle", 0.22, i * 0.11));
  },
  coin() { tone(1319, 1319, 0.08, "square", 0.07); tone(1760, 1760, 0.16, "square", 0.07, 0.07); },
  buy() { tone(523, 523, 0.09, "triangle", 0.18); tone(784, 784, 0.16, "triangle", 0.18, 0.08); },
  denied() { tone(220, 180, 0.16, "square", 0.08); },
  dayEnd() { [523, 440, 349, 262].forEach((f, i) => tone(f, f, 0.4, "triangle", 0.18, i * 0.18)); },
};

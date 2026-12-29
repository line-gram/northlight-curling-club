// Procedural rink audio: granite rumble, collision clacks, broom swish
// and a small club-room chime. No audio files, everything synthesized.

let ctx = null;
let master = null;
let rumbleGain = null;
let sweepGain = null;
let enabled = true;

function ensureContext() {
  if (ctx) return ctx;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  ctx = new AudioCtor();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  // Looping filtered noise is both the stone rumble and the brooms;
  // two gains ride it at different filter settings.
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const makeLoop = (freq, type) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    return gain;
  };
  rumbleGain = makeLoop(220, "lowpass");
  sweepGain = makeLoop(2600, "bandpass");
  return ctx;
}

export function setSoundEnabled(on) {
  enabled = on;
  if (!on && ctx) {
    rumbleGain.gain.value = 0;
    sweepGain.gain.value = 0;
  }
}
export const soundEnabled = () => enabled;

// Called every frame while a stone slides: rumble follows its speed,
// broom swish follows the sweepers' effort.
export function slideSound(speed, sweeping) {
  if (!enabled || !ensureContext()) return;
  if (ctx.state === "suspended") ctx.resume();
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.34, speed / 1500), t, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping ? 0.16 : 0, t, 0.06);
}

export function quietSlide() {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(0, t, 0.1);
  sweepGain.gain.setTargetAtTime(0, t, 0.1);
}

function tone(freq, dur, gainValue, type = "sine", delay = 0) {
  if (!enabled || !ensureContext()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

// Granite clack: short bright knock, louder for harder hits.
export function clackSound(impact) {
  if (!enabled || !ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1150 + Math.min(900, impact * 2), t);
  osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
  gain.gain.setValueAtTime(Math.min(0.5, 0.12 + impact / 700), t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.14);
}

export const releaseSound = () => tone(196, 0.35, 0.12, "triangle");
export const scoreSound = (good) => {
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((n, i) => tone(n, 0.5, 0.14, "sine", i * 0.13));
};
export const clickSound = () => tone(740, 0.07, 0.08, "square");

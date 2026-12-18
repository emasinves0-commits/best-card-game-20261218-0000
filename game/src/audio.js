// WebAudio synth sound effects for REGIFTED! — no audio files, no network.
let ctx = null;
export let muted = false;

export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* sound is decoration; never break the game */ }
}

export const sfx = {
  deal:  () => tone(520, 0.07, "triangle", 0.05, 240),
  play:  () => { tone(660, 0.09, "triangle", 0.07, 180); tone(990, 0.12, "sine", 0.05); },
  hit:   () => tone(160, 0.18, "sawtooth", 0.09, -90),
  block: () => tone(300, 0.12, "square", 0.05, 60),
  heal:  () => { tone(523, 0.14, "sine", 0.06); setTimeout(() => tone(784, 0.18, "sine", 0.06), 90); },
  curse: () => tone(220, 0.3, "sawtooth", 0.07, -140),
  gift:  () => tone(880, 0.1, "triangle", 0.05, 320),
  win:   () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.32, "triangle", 0.09), i * 140)),
  lose:  () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, "sine", 0.08), i * 170)),
};

// Emberfall Duels — tiny synthesized table sounds. No audio files:
// every cue is an oscillator envelope, created on first user gesture.
let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, type, gain, slideTo) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

export const sounds = {
  deal() { tone(520, 0.09, 'triangle', 0.05, 880); },
  play() { tone(340, 0.14, 'triangle', 0.09, 620); },
  strike() { tone(180, 0.22, 'sawtooth', 0.08, 60); },
  guard() { tone(240, 0.18, 'sine', 0.1, 360); },
  mend() { tone(523, 0.3, 'sine', 0.07, 784); },
  hex() { tone(392, 0.28, 'square', 0.04, 196); },
  hurt() { tone(140, 0.25, 'sawtooth', 0.09, 70); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.09), i * 130)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'sine', 0.09), i * 160)); },
};

export function soundForKind(kind) {
  if (kind === 'strike') sounds.strike();
  else if (kind === 'guard') sounds.guard();
  else if (kind === 'mend') sounds.mend();
  else if (kind === 'hex') sounds.hex();
  else sounds.play();
}

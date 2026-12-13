// Procedural WebAudio effects: no audio files, no network. Starts on first
// user gesture, honours the sound toggle, silent in screenshot scenes.
let ctx = null;
export function ensureAudio(enabled) {
  if (!enabled || ctx) return ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = .12, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + .02);
}
export function playSound(name, enabled) {
  if (!enabled || !ctx) return;
  if (name === 'select') tone(660, .07, 'triangle', .06);
  else if (name === 'move') tone(320, .12, 'sine', .07, 480);
  else if (name === 'attack') { tone(180, .16, 'sawtooth', .1, 70); tone(880, .1, 'square', .05, 440, .03); }
  else if (name === 'ability') { tone(523, .14, 'triangle', .09); tone(784, .18, 'triangle', .09, null, .09); }
  else if (name === 'heal') { tone(659, .16, 'sine', .09); tone(988, .22, 'sine', .08, null, .1); }
  else if (name === 'hurt') tone(140, .2, 'sawtooth', .11, 80);
  else if (name === 'bell') { tone(196, .7, 'sine', .14); tone(294, .55, 'sine', .07, null, .02); tone(392, .4, 'sine', .05, null, .04); }
  else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, .24, 'triangle', .1, null, i * .13));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, .3, 'triangle', .1, null, i * .16));
  else if (name === 'turn') tone(440, .1, 'triangle', .07, 587);
}

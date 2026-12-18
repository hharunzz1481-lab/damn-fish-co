// Tiny synthesized sound effects (no audio files to ship).
let ctx = null, master = null, enabled = true;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}
export function setSound(on) { enabled = on; }

function tone(freq, dur, type = 'sine', vol = 0.5, delay = 0, slide = 0) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

let lastPick = 0;
export const sfx = {
  pick(n = 0) { const now = performance.now(); if (now - lastPick < 45) return; lastPick = now; tone(520 + Math.min(n, 12) * 45, 0.08, 'triangle', 0.35); },
  drop(n = 0) { const now = performance.now(); if (now - lastPick < 45) return; lastPick = now; tone(420 - Math.min(n, 10) * 12, 0.07, 'triangle', 0.3); },
  scan() { tone(1250, 0.05, 'square', 0.12); },
  cash() { tone(1318, 0.08, 'triangle', 0.3); tone(1760, 0.14, 'triangle', 0.3, 0.06); },
  coin() { tone(980 + Math.random() * 200, 0.05, 'triangle', 0.18); },
  build() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.35, i * 0.07)); },
  splash() { tone(300, 0.15, 'sine', 0.2, 0, 0.5); },
  tap() { tone(700, 0.05, 'sine', 0.25); },
  angry() { tone(220, 0.2, 'sawtooth', 0.12, 0, 0.7); },
  boost() { [440, 660, 880, 1320].forEach((f, i) => tone(f, 0.12, 'square', 0.12, i * 0.05)); },
  // Deep Sea Expedition
  horn() { tone(174, 0.55, 'sawtooth', 0.1, 0, 0.97); tone(131, 0.65, 'sawtooth', 0.09, 0.04, 0.97); tone(262, 0.4, 'triangle', 0.12, 0.05); },
  combo(n = 1) { const b = 520 * Math.pow(1.12, n); tone(b, 0.08, 'triangle', 0.3); tone(b * 1.5, 0.12, 'triangle', 0.24, 0.06); if (n >= 3) tone(b * 2, 0.14, 'triangle', 0.18, 0.12); },
  reelStart() { tone(330, 0.12, 'square', 0.12); tone(495, 0.16, 'square', 0.12, 0.1); tone(660, 0.22, 'triangle', 0.22, 0.2); },
  reelHit(n = 1) { tone(660 + n * 170, 0.09, 'square', 0.13); tone(990 + n * 220, 0.14, 'triangle', 0.26, 0.05); },
  reelMiss() { tone(220, 0.28, 'sawtooth', 0.13, 0, 0.55); },
  tick() { tone(1500, 0.035, 'square', 0.07); },
  whoosh() { tone(1100, 0.45, 'sine', 0.12, 0, 0.25); },
  bump() { tone(120, 0.16, 'sine', 0.32, 0, 0.6); },
  legendUp() { [392, 523, 659].forEach((f, i) => tone(f, 0.18, 'triangle', 0.26, i * 0.1)); tone(784, 0.45, 'sine', 0.2, 0.3); },
  legend() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.28, i * 0.085)); tone(2093, 0.6, 'sine', 0.18, 0.55); tone(1046, 0.7, 'triangle', 0.15, 0.55); },
};

export function buzz(ms = 12) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

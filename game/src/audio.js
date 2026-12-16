// Tiny synthesized sound effects for Twinlight — no audio files, just oscillators.
// Every cue is a short envelope-shaped tone so the game stays fully offline.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

// One soft tone with a quick attack and a gentle decay.
function tone(freq, startIn, dur, type, gainPeak, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + startIn;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A find rings brighter as the combo climbs: the arpeggio steps up the scale.
export function playFind(combo) {
  const base = 523.25 * Math.pow(2, Math.min(combo - 1, 7) / 12);
  tone(base, 0, 0.22, 'sine', 0.16);
  tone(base * 1.5, 0.07, 0.26, 'sine', 0.14);
  tone(base * 2, 0.14, 0.34, 'triangle', 0.12);
}

export function playMiss() {
  tone(196, 0, 0.2, 'sawtooth', 0.05, 130);
  tone(98, 0, 0.24, 'triangle', 0.09, 74);
}

export function playHint() {
  tone(880, 0, 0.16, 'sine', 0.1);
  tone(1174.66, 0.1, 0.22, 'sine', 0.09);
}

export function playTick() {
  tone(1046.5, 0, 0.07, 'square', 0.035);
}

export function playWin() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => tone(f, i * 0.11, 0.42, 'triangle', 0.15));
  tone(261.63, 0, 0.9, 'sine', 0.08);
}

export function playLose() {
  const notes = [392, 349.23, 311.13, 261.63];
  notes.forEach((f, i) => tone(f, i * 0.16, 0.4, 'triangle', 0.12));
}

export function playClick() {
  tone(740, 0, 0.06, 'sine', 0.06);
}

/**
 * Every sound in eialy is synthesized here with the Web Audio API.
 * No audio files, no samples: oscillators, noise and envelopes only.
 */
import type { EraId } from './data';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = true;
const listeners = new Set<(m: boolean) => void>();

function ac() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master! };
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  if (!m) ac();
  listeners.forEach((l) => l(m));
}
export function onMuteChange(fn: (m: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.3, attack = 0.005, release = 0.05) {
  const { ctx, out } = ac();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + attack);
  g.gain.setValueAtTime(vol, Math.max(start + attack, start + dur - release));
  g.gain.linearRampToValueAtTime(0, start + dur);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + dur + 0.02);
  return o;
}

let noiseBuf: AudioBuffer | null = null;
function noise(start: number, dur: number, vol = 0.2, filter?: { type: BiquadFilterType; freq: number; q?: number }) {
  const { ctx, out } = ac();
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.005);
  g.gain.setValueAtTime(vol, start + dur - 0.01);
  g.gain.linearRampToValueAtTime(0, start + dur);
  let node: AudioNode = src;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = filter.type;
    f.frequency.value = filter.freq;
    f.Q.value = filter.q ?? 1;
    node.connect(f);
    node = f;
  }
  node.connect(g).connect(out);
  src.start(start);
  src.stop(start + dur + 0.02);
  return src;
}

/** Mouse click: a tiny filtered noise tick. */
export function click() {
  if (muted) return;
  const { ctx } = ac();
  noise(ctx.currentTime, 0.018, 0.25, { type: 'bandpass', freq: 3200, q: 2 });
}

/** A short start-up phrase per era. Original melodies, written for this project. */
export function startup(era: EraId) {
  if (muted) return;
  const { ctx } = ac();
  const t = ctx.currentTime + 0.05;
  switch (era) {
    case 'text': // PC-speaker POST beep
      tone(880, t, 0.14, 'square', 0.12, 0.001, 0.01);
      break;
    case 'homestead': // bright square-ish arpeggio
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.12, 0.35, 'triangle', 0.22));
      break;
    case '56k': // bell-like FM-ish fifths
      [[392, 587.33], [523.25, 783.99], [659.25, 987.77]].forEach(([a, b], i) => {
        tone(a, t + i * 0.22, 0.9, 'sine', 0.18, 0.005, 0.6);
        tone(b, t + i * 0.22 + 0.01, 0.8, 'sine', 0.08, 0.005, 0.5);
      });
      break;
    case 'web2': // warm pad swell
      [311.13, 392, 466.16, 587.33, 698.46].forEach((f, i) => tone(f, t + i * 0.08, 1.8, 'sine', 0.1, 0.4, 1.0));
      break;
    case 'aero': // glassy shimmer
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
        tone(f, t + i * 0.06, 1.6, 'sine', 0.08, 0.3, 1.0);
        tone(f * 2.01, t + i * 0.06, 1.2, 'sine', 0.02, 0.3, 0.8);
      });
      break;
    case 'flat': // two-note pop
      tone(659.25, t, 0.12, 'sine', 0.25, 0.005, 0.08);
      tone(987.77, t + 0.1, 0.18, 'sine', 0.25, 0.005, 0.12);
      break;
    case 'now': // soft notification
      tone(880, t, 0.25, 'sine', 0.15, 0.01, 0.2);
      tone(1318.5, t + 0.08, 0.35, 'sine', 0.1, 0.01, 0.3);
      break;
  }
}

/**
 * A synthesized dial-up handshake: off-hook dial tone, DTMF dialing, ringback, the 2100 Hz
 * answer tone with phase-reversal clicks, V.8 warbles, training "bongs", then scrambled carrier hiss.
 * `scale` shortens it (1 = full ~7s). Returns a stop() function.
 */
export function modem(scale = 1): () => void {
  if (muted) return () => {};
  const { ctx } = ac();
  const nodes: AudioScheduledSourceNode[] = [];
  let t = ctx.currentTime + 0.05;
  const s = (x: number) => x * scale;
  // dial tone
  nodes.push(tone(350, t, s(0.7), 'sine', 0.12), tone(440, t, s(0.7), 'sine', 0.12));
  t += s(0.8);
  // DTMF digits (a fictional number: 555-0199 + ',1585')
  const rows = [697, 770, 852, 941];
  const cols = [1209, 1336, 1477];
  const keypad: Record<string, [number, number]> = {
    '1': [0, 0], '2': [0, 1], '3': [0, 2], '4': [1, 0], '5': [1, 1], '6': [1, 2], '7': [2, 0], '8': [2, 1], '9': [2, 2], '0': [3, 1],
  };
  for (const d of '5550199') {
    const [r, c] = keypad[d];
    nodes.push(tone(rows[r], t, s(0.09), 'sine', 0.12, 0.002, 0.01), tone(cols[c], t, s(0.09), 'sine', 0.12, 0.002, 0.01));
    t += s(0.13);
  }
  t += s(0.3);
  // ringback
  nodes.push(tone(440, t, s(0.6), 'sine', 0.08), tone(480, t, s(0.6), 'sine', 0.08));
  t += s(0.9);
  // answer tone 2100 Hz with phase-reversal clicks
  nodes.push(tone(2100, t, s(1.1), 'sine', 0.1));
  for (let k = 0.45; k < 1.1; k += 0.45) nodes.push(noise(t + s(k), 0.01, 0.15));
  t += s(1.15);
  // V.8 warble: alternate FSK tones
  for (let k = 0; k < 10; k++) nodes.push(tone(k % 2 ? 980 : 1650, t + s(k * 0.06), s(0.06), 'square', 0.04, 0.002, 0.005));
  t += s(0.65);
  // training "bongs"
  nodes.push(tone(1200, t, s(0.35), 'sine', 0.1), tone(2400, t, s(0.35), 'sine', 0.05));
  t += s(0.4);
  nodes.push(tone(1800, t, s(0.35), 'sine', 0.1));
  t += s(0.45);
  // scrambled carrier hiss
  nodes.push(noise(t, s(1.4), 0.12, { type: 'bandpass', freq: 1800, q: 0.6 }));
  nodes.push(noise(t + s(0.2), s(1.2), 0.06, { type: 'highpass', freq: 3000 }));
  return () => nodes.forEach((n) => {
    try {
      n.stop();
    } catch {
      /* already stopped */
    }
  });
}

/** Disk-drive/HDD chatter while a page "downloads" (very quiet). */
export function chatter(dur: number) {
  if (muted) return;
  const { ctx } = ac();
  const t = ctx.currentTime;
  for (let k = 0; k < dur; k += 0.09 + Math.random() * 0.2) noise(t + k, 0.012, 0.05, { type: 'bandpass', freq: 900 + Math.random() * 1500, q: 4 });
}

// Tiny synth made in code: our own audio, no licences needed. Replaced by generated SFX later.
import { Save } from '../core/save';
let AC: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
export function unlockAudio() {
  if (!AC) { try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { /* no audio */ } }
  else if (AC.state === 'suspended') AC.resume();
}
function tone(type: OscillatorType, f1: number, f2: number, dur: number, vol = 0.12, delay = 0) {
  if (!AC || Save.data.muted) return;
  const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.03);
}
function noise(dur: number, vol = 0.1, delay = 0, freq = 900) {
  if (!AC || Save.data.muted) return;
  if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t0 = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t0); s.stop(t0 + dur + 0.03);
}
const SFX: Record<string, () => void> = {
  jump: () => tone('square', 380, 720, 0.11, 0.06),
  spring: () => tone('triangle', 260, 980, 0.22, 0.12),
  bark: () => { tone('sawtooth', 560, 190, 0.09, 0.1); noise(0.08, 0.14, 0, 1200); tone('sawtooth', 500, 170, 0.1, 0.09, 0.12); noise(0.08, 0.12, 0.12, 1100); },
  treat: () => tone('sine', 880, 1500, 0.09, 0.09),
  big: () => { [660, 880, 1320].forEach((f, i) => tone('sine', f, f * 1.05, 0.12, 0.1, i * 0.06)); },
  stomp: () => { tone('triangle', 320, 70, 0.16, 0.18); noise(0.06, 0.1, 0, 500); },
  hurt: () => tone('square', 420, 110, 0.3, 0.08),
  cape: () => { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.12, 0.1, i * 0.07)); },
  clear: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone('square', f, f, 0.14, 0.06, i * 0.1)); },
  over: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f * 0.97, 0.22, 0.1, i * 0.18)); },
  chime: () => { [784, 988, 1175, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 0.35, 0.07, i * 0.09)); tone('triangle', 392, 392, 0.6, 0.05, 0.1); },
  tap: () => tone('sine', 600, 820, 0.05, 0.05),
};
export function sfx(n: string) { SFX[n]?.(); }

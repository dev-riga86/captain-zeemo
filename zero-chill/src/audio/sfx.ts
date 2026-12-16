// Tiny synth made in code: our own audio, no licences needed. Replaced by generated SFX later.
import { Save } from '../core/save';
let AC: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
export function unlockAudio() {
  if (!AC) { try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); loadVoices(); } catch { /* no audio */ } }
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

// ---- Zeemo's voice lines (own channel voice, assets/audio/voice) ----
const VOICES = ['letsgo', 'yum', 'woof', 'herotime', 'uhoh', 'ooohnooo', 'zerochill', 'yesss'] as const;
export type VoiceLine = typeof VOICES[number];
const vbuf: Partial<Record<VoiceLine, AudioBuffer>> = {};
let vloading = false, vcur: AudioBufferSourceNode | null = null, vcurPri = 0;
function loadVoices() {
  if (vloading || !AC) return; vloading = true;
  for (const v of VOICES) fetch(`/shared/audio/voice/zeemo-${v}.mp3`).then((r) => r.arrayBuffer()).then((b) => AC!.decodeAudioData(b)).then((buf) => { vbuf[v] = buf; }).catch(() => { /* offline: stay silent */ });
}
/** Play a voice line. Lower-priority lines are skipped while another line is speaking. */
export function voice(v: VoiceLine, priority = 1, vol = 0.9) {
  if (!AC || Save.data.muted) return;
  loadVoices();
  const b = vbuf[v]; if (!b) return;
  if (vcur) { if (priority <= vcurPri) return; try { vcur.stop(); } catch { /* already done */ } }
  const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = vol;
  s.buffer = b; s.connect(g); g.connect(AC.destination); s.start();
  vcur = s; vcurPri = priority; s.onended = () => { if (vcur === s) { vcur = null; vcurPri = 0; } };
}
export function preloadVoices() { loadVoices(); }
/** Rising chime for finale pops / paw stamps (step = 0,1,2...). */
export function chimeStep(step: number, kind: 'pop' | 'stamp' = 'pop') {
  const f = 660 * Math.pow(2, (step * 4) / 12);
  if (kind === 'pop') { tone('sine', f, f * 1.02, 0.22, 0.09); tone('triangle', f * 2, f * 2, 0.12, 0.03, 0.02); }
  else { tone('triangle', 180, 60, 0.18, 0.2); noise(0.07, 0.12, 0, 400); tone('sine', f, f, 0.3, 0.08, 0.05); }
}
export function tick() { tone('square', 1400, 1400, 0.025, 0.025); }

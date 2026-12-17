// Tiny synth made in code: our own audio, no licences needed. Replaced by generated SFX later.
import { Save } from '../core/save';
let AC: BaseAudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
export function unlockAudio() {
  if (!AC) { try { AC = new (window.AudioContext || (window as any).webkitAudioContext)(); loadVoices(); } catch { /* no audio */ } }
  else if (AC.state === 'suspended') (AC as AudioContext).resume();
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
  slide: () => { sweep(0.4, 0.3, 0, 2400, 600, 'bandpass', 1); tone('triangle', 520, 300, 0.2, 0.05); },
};
export function sfx(n: string) { SFX[n]?.(); }


// ---- richer synth pieces for the voice-line sound effects ----
function sweep(dur: number, vol: number, delay: number, f1: number, f2: number, type: BiquadFilterType = 'bandpass', q = 1.4) {
  if (!AC || Save.data.muted) return;
  if (!noiseBuf) noise(0.01, 0.0001); // makes sure the noise buffer exists
  const t0 = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f1, t0); f.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t0); s.stop(t0 + dur + 0.03);
}
function brass(freqs: number[], dur: number, vol: number, delay: number, bend = 1) {
  if (!AC || Save.data.muted) return;
  const t0 = AC.currentTime + delay, f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(500, t0); f.frequency.exponentialRampToValueAtTime(2600, t0 + 0.06); f.frequency.exponentialRampToValueAtTime(900, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03); g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  f.connect(g); g.connect(AC.destination);
  for (const fr of freqs) for (const det of [-6, 6]) {
    const o = AC.createOscillator(); o.type = 'sawtooth'; o.detune.value = det;
    o.frequency.setValueAtTime(fr, t0); o.frequency.exponentialRampToValueAtTime(fr * bend, t0 + dur);
    o.connect(f); o.start(t0); o.stop(t0 + dur + 0.03);
  }
}
function wah(f: number, dur: number, vol: number, delay: number) {
  if (!AC || Save.data.muted) return;
  const t0 = AC.currentTime + delay, o = AC.createOscillator(), fl = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 0.94, t0 + dur);
  fl.type = 'lowpass'; fl.Q.value = 6; fl.frequency.value = 700; lfo.frequency.value = dur > 0.5 ? 5 : 2.2; lg.gain.value = 450; lfo.connect(lg); lg.connect(fl.frequency);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.05); g.gain.setValueAtTime(vol, t0 + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(fl); fl.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + dur + 0.03); lfo.start(t0); lfo.stop(t0 + dur + 0.03);
}
function sparkle(base: number, n: number, delay: number, step = 0.06, vol = 0.06) {
  const sc = [0, 4, 7, 12, 16, 19, 24];
  for (let i = 0; i < n; i++) { const f = base * Math.pow(2, sc[i % sc.length] / 12); tone('sine', f, f * 1.01, 0.28, vol, delay + i * step); tone('triangle', f * 2, f * 2, 0.08, vol * 0.3, delay + i * step); }
}
/** Sound effects layered under each voice line (all made in code). d = the line's length in seconds. */
const VFX: Record<string, (d: number) => void> = {
  letsgo: (d) => { sweep(0.45, 0.55, 0, 350, 4200); sparkle(1047, 2, d * 0.75, 0.07, 0.07); },
  yum: (d) => { const c = d * 0.55; [0, 0.09, 0.2].forEach((t) => { noise(0.05, 0.16, c + t, 2600); tone('triangle', 260, 120, 0.05, 0.08, c + t); }); sparkle(1568, 3, c + 0.3, 0.05, 0.045); },
  woof: () => { tone('sine', 130, 42, 0.55, 0.3, 0.02); noise(0.18, 0.12, 0.02, 220); },
  herotime: (d) => { sweep(0.38, 0.24, 0, 300, 3200, 'bandpass', 0.9); brass([523, 659, 784], 0.45, 0.07, d * 0.72); brass([1046], 0.5, 0.04, d * 0.72 + 0.12); },
  uhoh: () => { const o = 0.08; tone('sine', 1500, 620, 0.55, 0.17, o); tone('sine', 1490, 610, 0.55, 0.05, o + 0.01); },
  ooohnooo: (d) => { const t = Math.max(0.2, d - 0.15); wah(392, 0.28, 0.09, t); wah(370, 0.28, 0.09, t + 0.3); wah(349, 0.28, 0.09, t + 0.6); wah(330, 0.85, 0.09, t + 0.9); },
  zerochill: (d) => { for (let i = 0; i < 14; i++) noise(0.04, 0.03 + i * 0.006, i * 0.045, 1800); tone('sine', 110, 50, 0.4, 0.28, 0.63); sweep(1.1, 0.09, d * 0.7, 9000, 5000, 'highpass', 0.7); sparkle(1047, 5, d * 0.7, 0.06, 0.05); },
  yesss: (d) => { sparkle(784, 5, d * 0.5, 0.07, 0.06); },
};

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
  VFX[v]?.(b.duration);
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

/** Dev helper: render one voice line + its sound effects offline (for listening tests). */
export async function renderLine(v: VoiceLine): Promise<AudioBuffer> {
  const saved = AC, savedNoise = noiseBuf, sr = 44100;
  const raw = await (await fetch(`/shared/audio/voice/zeemo-${v}.mp3`)).arrayBuffer();
  const off = new OfflineAudioContext(1, sr * 4, sr); AC = off; noiseBuf = null;
  const b = await off.decodeAudioData(raw);
  const s = off.createBufferSource(), g = off.createGain(); g.gain.value = 0.9; s.buffer = b; s.connect(g); g.connect(off.destination); s.start();
  VFX[v]?.(b.duration);
  const out = await off.startRendering(); AC = saved; noiseBuf = savedNoise; return out;
}

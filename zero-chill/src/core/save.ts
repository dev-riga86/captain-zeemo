// Save layer, kept separate from game code so it can move to Capacitor Preferences / cloud later.
export interface SaveData { best: number; unlocked: number; levelBest: Record<number, number>; muted: boolean; nickname: string; avatar: number; termsV: number; levelStars: Record<number, number>; seenUnlocked: number; levelTime: Record<number, number>; }
/** Bump when the welcome/terms text changes: the first-run card then shows once more. */
export const TERMS_V = 1;
const KEY = 'zeemo_zero_chill_v1';
export const Save = {
  data: { best: 0, unlocked: 1, levelBest: {}, muted: false, nickname: '', avatar: 0, termsV: 0, levelStars: {}, seenUnlocked: 1, levelTime: {} } as SaveData,
  load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode */ } },
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ } },
};
Save.load();

/** 42.3 -> "0:42.3" */
export function fmtTime(sec: number) { const m = Math.floor(sec / 60), s = sec - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }

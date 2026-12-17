// Save layer, kept separate from game code so it can move to Capacitor Preferences / cloud later.
export interface SaveData { best: number; unlocked: number; levelBest: Record<number, number>; muted: boolean; nickname: string; avatar: number; termsV: number; levelStars: Record<number, number>; seenUnlocked: number; levelTime: Record<number, number>;
  bones: Record<number, boolean>; hardStars: Record<number, number>; hardBest: Record<number, number>;
  dailyLast: string; dailyStreak: number; dailyBest: Record<string, number>; endlessBest: number;
  stickers: Record<string, number>; treatsTotal: number; stompsTotal: number; }
/** Bump when the welcome/terms text changes: the first-run card then shows once more. */
export const TERMS_V = 1;
const KEY = 'zeemo_zero_chill_v1';
export const Save = {
  data: { best: 0, unlocked: 1, levelBest: {}, muted: false, nickname: '', avatar: 0, termsV: 0, levelStars: {}, seenUnlocked: 1, levelTime: {}, bones: {}, hardStars: {}, hardBest: {}, dailyLast: '', dailyStreak: 0, dailyBest: {}, endlessBest: 0, stickers: {}, treatsTotal: 0, stompsTotal: 0 } as SaveData,
  load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode */ } },
  write() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ } },
};
Save.load();

/** 42.3 -> "0:42.3" */
export function fmtTime(sec: number) { const m = Math.floor(sec / 60), s = sec - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
/** Local date as yyyymmdd (Daily Zoomies seed + streak). */
export function dayKey(d = new Date()) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
export function yesterdayKey() { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); }
/** Streak still alive today? (played today or yesterday) */
export function liveStreak() { const D = Save.data, t = String(dayKey()), y = String(yesterdayKey()); return D.dailyLast === t || D.dailyLast === y ? D.dailyStreak : 0; }

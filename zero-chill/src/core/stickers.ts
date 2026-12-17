// Sticker book (#42): 12 felt stickers (G-015), earned once each, kept on this device.
import { Save } from './save';

export interface StickerDef { id: string; file: string; title: string; hint: string }
export const STICKERS: StickerDef[] = [
  { id: 'first', file: 'sticker-01-first-clear', title: 'First Zoomies', hint: 'Clear your first level' },
  { id: 'paws', file: 'sticker-02-three-paws', title: 'Paw-fect', hint: 'Get 3 paws on 10 levels' },
  { id: 'bone', file: 'sticker-03-golden-bone', title: 'Golden Bone', hint: 'Find a golden bone' },
  { id: 'streak', file: 'sticker-04-streak-7', title: 'Week of Zoomies', hint: 'Daily Zoomies 7 days in a row' },
  { id: 'endless', file: 'sticker-05-endless-1000', title: 'Long Run', hint: 'Run 1000 m in Endless Run' },
  { id: 'zerochill', file: 'sticker-06-zero-chill-mode', title: 'Zero Chill', hint: 'Clear a Zero Chill Mode level' },
  { id: 'hero', file: 'sticker-07-hero-mode', title: 'Hero Time', hint: 'Grab the hero cape' },
  { id: 'treats', file: 'sticker-08-treat-collector', title: 'Treat Collector', hint: 'Collect 500 treats' },
  { id: 'stomp', file: 'sticker-09-stomp-master', title: 'Stomp Master', hint: 'Sit on 50 toys' },
  { id: 'speedy', file: 'sticker-10-speedy', title: 'Speedy Paws', hint: 'Earn a +100 speed bonus' },
  { id: 'nohit', file: 'sticker-11-no-hit', title: 'Untouchable', hint: 'Clear level 10 or higher without a bump' },
  { id: 'house', file: 'sticker-12-dog-house', title: 'Home Sweet Home', hint: 'Clear all 30 Living Room levels' },
];

export interface RunFacts { mode: string; level: number; clear: boolean; paws: number; bone: boolean; cape: boolean; treats: number; stomps: number; speedBonus: number; distance: number; hit: boolean }

/** Adds this run's counters and returns the stickers newly earned (in book order). */
export function awardStickers(f: RunFacts): StickerDef[] {
  const D = Save.data;
  D.stickers ??= {};
  D.treatsTotal = (D.treatsTotal || 0) + f.treats;
  D.stompsTotal = (D.stompsTotal || 0) + f.stomps;
  const threePaw = Object.values(D.levelStars || {}).filter(v => v >= 3).length;
  const all30 = Array.from({ length: 30 }, (_, i) => i + 1).every(n => (D.levelStars || {})[n] > 0);
  const got: Record<string, boolean> = {
    first: f.clear && f.mode === 'story',
    paws: threePaw >= 10,
    bone: f.bone,
    streak: (D.dailyStreak || 0) >= 7,
    endless: f.mode === 'endless' && f.distance >= 1000,
    zerochill: f.mode === 'hard' && f.clear,
    hero: f.cape,
    treats: D.treatsTotal >= 500,
    stomp: D.stompsTotal >= 50,
    speedy: f.speedBonus >= 100,
    nohit: f.clear && !f.hit && f.mode === 'story' && f.level >= 10,
    house: all30,
  };
  const fresh = STICKERS.filter(s => got[s.id] && !D.stickers[s.id]);
  for (const s of fresh) D.stickers[s.id] = Date.now();
  return fresh;
}
export const stickerCount = () => STICKERS.filter(s => Save.data.stickers?.[s.id]).length;

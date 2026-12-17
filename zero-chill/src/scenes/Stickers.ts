import Phaser from 'phaser';
import { autoCleanUpdates } from './cleanup';
import { DPR } from '../layout';
import { Save } from '../core/save';
import { STICKERS, stickerCount } from '../core/stickers';
import { button, text, C } from '../ui';
import { sfx } from '../audio/sfx';

/** Sticker book (#42): opened over the Journey. Earned stickers in colour, locked ones as faint silhouettes with a hint. */
export class StickersScene extends Phaser.Scene {
  constructor() { super('Stickers'); }
  create() {
    autoCleanUpdates(this);
    const { width: w, height: h } = this.scale, portrait = h > w;
    const close = () => { sfx('tap'); this.scene.resume('Journey'); this.scene.stop(); };
    this.add.rectangle(0, 0, w, h, 0x141a3a, 0.6).setOrigin(0).setInteractive().on('pointerup', (_p: unknown, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => ev.stopPropagation());
    const pw = Math.min(w - 24 * DPR, (portrait ? 380 : 720) * DPR), ph = Math.min(h - 24 * DPR, (portrait ? 640 : 370) * DPR), px = w / 2, py = h / 2;
    const g = this.add.graphics();
    g.fillStyle(0x0a0f2a, 0.3); g.fillRoundedRect(px - pw / 2 + 3 * DPR, py - ph / 2 + 7 * DPR, pw, ph, 24 * DPR);
    g.fillStyle(C.paper, 1); g.fillRoundedRect(px - pw / 2 - 5 * DPR, py - ph / 2 - 5 * DPR, pw + 10 * DPR, ph + 10 * DPR, 28 * DPR);
    g.fillStyle(0xfff3df, 1); g.fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 24 * DPR);
    // stitched inner border
    g.lineStyle(2 * DPR, 0xd9b98c, 1);
    for (let i = 0; i < 4; i++) { /* dashed rectangle */
      const x0 = px - pw / 2 + 10 * DPR, y0 = py - ph / 2 + 10 * DPR, x1 = px + pw / 2 - 10 * DPR, y1 = py + ph / 2 - 10 * DPR;
      const seg = [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]][i];
      const len = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]), n = Math.floor(len / (10 * DPR));
      for (let k = 0; k < n; k += 2) { const a = k / n, b = Math.min(1, (k + 1) / n); g.lineBetween(seg[0] + (seg[2] - seg[0]) * a, seg[1] + (seg[3] - seg[1]) * a, seg[0] + (seg[2] - seg[0]) * b, seg[1] + (seg[3] - seg[1]) * b); }
    }
    const top = py - ph / 2;
    text(this, px, top + 30 * DPR, 'Sticker Book', 22);
    text(this, px, top + 56 * DPR, stickerCount() + ' of ' + STICKERS.length + ' collected', 13, '#7a4a20');
    const cols = portrait ? 3 : 6, rows = Math.ceil(STICKERS.length / cols);
    const gx0 = px - pw / 2 + 22 * DPR, gy0 = top + 74 * DPR, gw = pw - 44 * DPR, gh = ph - 74 * DPR - 92 * DPR;
    const cw = gw / cols, ch = gh / rows, size = Math.min(cw * 0.78, ch * 0.66);
    const info = text(this, px, py + ph / 2 - 70 * DPR, 'Tap a sticker to see how to earn it', 13, '#5a3a2a');
    STICKERS.forEach((s, i) => {
      const cx = gx0 + cw * (i % cols + 0.5), cy = gy0 + ch * (Math.floor(i / cols) + 0.42);
      const got = !!Save.data.stickers?.[s.id];
      const slot = this.add.circle(cx, cy, size * 0.52, got ? 0xffe9c2 : 0xf1e4cf, 1).setStrokeStyle(2 * DPR, got ? 0xe0b070 : 0xd8c7ad);
      const im = this.add.image(cx, cy, 'st_' + s.id).setDisplaySize(size, size);
      if (!got) { im.setTint(0xc9b79c).setAlpha(0.55); im.tintMode = Phaser.TintModes.FILL; }
      text(this, cx, cy + size * 0.5 + 10 * DPR, got ? s.title : '?', 11, got ? '#1E2A5A' : '#a08a6a');
      slot.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        sfx('tap'); info.setText((got ? s.title + ':  ' : 'Locked:  ') + s.hint);
        this.tweens.add({ targets: im, scaleX: im.scaleX * 1.12, scaleY: im.scaleY * 1.12, duration: 110, yoyo: true });
      });
    });
    button(this, px, py + ph / 2 - 34 * DPR, 150, 44, 'Close', close, C.paper);
  }
}

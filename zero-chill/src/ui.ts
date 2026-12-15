import Phaser from 'phaser';
import { DPR } from './layout';
import { sfx, unlockAudio } from './audio/sfx';

export const C = { navy: 0x1e2a5a, red: 0xd7262e, yellow: 0xffc93c, cream: 0xfff3dc, paper: 0xfffaf0, ink: '#1E2A5A' };
export const FONT = 'Fredoka, system-ui, sans-serif';

export function text(scene: Phaser.Scene, x: number, y: number, s: string, sizeCss: number, color = '#1E2A5A', opts: Partial<Phaser.Types.GameObjects.Text.TextStyle> = {}) {
  const t = scene.add.text(x, y, s, { fontFamily: FONT, fontSize: Math.round(sizeCss * DPR) + 'px', fontStyle: '700', color, align: 'center', ...opts });
  t.setOrigin(0.5);
  return t;
}
export function outlined(scene: Phaser.Scene, x: number, y: number, s: string, sizeCss: number, color = '#FFF3DC', stroke = '#1E2A5A') {
  return text(scene, x, y, s, sizeCss, color, { stroke, strokeThickness: Math.round(sizeCss * 0.22 * DPR) });
}

/** Paper-cut style button: soft shadow, white paper edge, flat fill. Returns a container. */
export function button(scene: Phaser.Scene, x: number, y: number, wCss: number, hCss: number, label: string, onTap: () => void, fill = C.yellow, labelColor = '#1E2A5A') {
  const w = wCss * DPR, h = hCss * DPR, r = Math.min(18 * DPR, h / 2);
  const g = scene.add.graphics();
  const draw = (pressed: boolean) => {
    g.clear();
    g.fillStyle(0x0a0f2a, 0.28); g.fillRoundedRect(-w / 2 + 2 * DPR, -h / 2 + (pressed ? 2 : 4) * DPR, w, h, r);
    g.fillStyle(C.paper, 1); g.fillRoundedRect(-w / 2 - 3 * DPR, -h / 2 - 3 * DPR + (pressed ? 2 * DPR : 0), w + 6 * DPR, h + 6 * DPR, r + 3 * DPR);
    g.fillStyle(fill, 1); g.fillRoundedRect(-w / 2, -h / 2 + (pressed ? 2 * DPR : 0), w, h, r);
  };
  draw(false);
  const t = text(scene, 0, 1 * DPR, label, Math.min(24, hCss * 0.44), labelColor);
  const c = scene.add.container(x, y, [g, t]);
  c.setSize(w + 6 * DPR, h + 6 * DPR);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => { unlockAudio(); draw(true); t.y = 3 * DPR; });
  c.on('pointerout', () => { draw(false); t.y = 1 * DPR; });
  c.on('pointerup', () => { draw(false); t.y = 1 * DPR; sfx('tap'); onTap(); });
  return c;
}

/** Warm paper backdrop with soft rays (felt-and-paper look, not comic). */
export function paperBackdrop(scene: Phaser.Scene, w: number, h: number, base = 0xfbe7c6, ray = 0xf6dcb2) {
  const g = scene.add.graphics();
  g.fillStyle(base, 1); g.fillRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.6, R = Math.hypot(w, h);
  g.fillStyle(ray, 1);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    g.fillTriangle(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a + 0.17) * R, cy + Math.sin(a + 0.17) * R);
  }
  return g;
}

/** Approved pastel felt diorama (A-008 wide / A-009 tall), cover-fitted, anchored to the bottom so the ground ledge stays visible. */
export function dioramaBackdrop(scene: Phaser.Scene, w: number, h: number) {
  const key = h > w ? 'bg_tall' : 'bg_wide';
  const img = scene.add.image(w / 2, h, key).setOrigin(0.5, 1);
  img.setScale(Math.max(w / img.width, h / img.height));
  return img;
}

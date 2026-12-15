import Phaser from 'phaser';
import { DPR } from '../layout';
import { Save } from '../core/save';
import { button, dioramaBackdrop, text, outlined, C } from '../ui';
import { unlockAudio, sfx } from '../audio/sfx';
import { AVATARS } from '../welcome';
import { PANT_FRAMES } from '../art/atlas';
import { ART_SCALE } from '../art/atlas';

// Placeholder journey path. The premium paper-diorama map (idea #19) replaces this later.
export class JourneyScene extends Phaser.Scene {
  constructor() { super('Journey'); }
  create() {
    const { width: w, height: h } = this.scale;
    dioramaBackdrop(this, w, h);
    this.add.rectangle(0, 0, w, h, 0xffffff, 0.18).setOrigin(0);
    outlined(this, w / 2, (h > w ? 96 : 40) * DPR, "Zeemo's Journey", 30);
    // Journey is the hub (idea #25): settings gear instead of a back button
    this.cameras.main.fadeIn(250, 255, 250, 240);
    this.input.once('pointerdown', () => unlockAudio());
    this.gearButton(w - 40 * DPR, 40 * DPR);
    const nick = Save.data.nickname || 'Guest';
    const hi = text(this, 22 * DPR, 40 * DPR, 'Hi, ' + nick + '!', 16, '#1E2A5A').setOrigin(0, 0.5);
    const dot = this.add.circle(14 * DPR, 40 * DPR, 7 * DPR, Phaser.Display.Color.HexStringToColor(AVATARS[Save.data.avatar]?.color || '#D7262E').color).setStrokeStyle(2 * DPR, C.paper);
    hi.x = dot.x + 14 * DPR;
    const labels = ['Living Room Patrol', 'Sofa Summit', 'Midnight Snack Run', 'Endless Patrol'];
    const N = 4, nodes: { x: number; y: number; n: number }[] = [];
    const portrait = h > w;
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      // portrait: a vertical path climbing up the screen (the natural phone layout)
      if (portrait) nodes.push({ x: w * (0.5 + (i % 2 ? 0.2 : -0.2)), y: h * (0.83 - k * 0.6), n: i + 1 });
      else nodes.push({ x: w * (0.14 + k * 0.72), y: h * (0.6 + (i % 2 ? -0.2 : 0.05)), n: i + 1 });
    }
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.9);
    for (let i = 0; i < N - 1; i++) {
      const a = nodes[i], b = nodes[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.floor(d / (18 * DPR));
      for (let s = 1; s < steps; s++) g.fillCircle(a.x + (b.x - a.x) * s / steps, a.y + (b.y - a.y) * s / steps, 4 * DPR);
    }
    for (const nd of nodes) {
      const unlocked = nd.n <= Save.data.unlocked, r = 38 * DPR;
      const c = this.add.graphics();
      c.fillStyle(0x0a0f2a, 0.25); c.fillCircle(nd.x + 2 * DPR, nd.y + 5 * DPR, r);
      c.fillStyle(C.paper, 1); c.fillCircle(nd.x, nd.y, r + 5 * DPR);
      c.fillStyle(unlocked ? C.red : 0xa39aa8, 1); c.fillCircle(nd.x, nd.y, r);
      if (unlocked) this.add.image(nd.x, nd.y - 8 * DPR, 'art', 'paw_white').setScale(1.2 * DPR / ART_SCALE);
      text(this, nd.x, nd.y + (unlocked ? 18 : 0) * DPR, nd.n === 4 ? '∞' : String(nd.n), unlocked ? 16 : 26, '#ffffff');
      outlined(this, nd.x, nd.y + r + 20 * DPR, (unlocked ? '' : 'Locked: ') + labels[nd.n - 1], 15, '#21473a', '#ffffff');
      const best = Save.data.levelBest[nd.n]; if (best) text(this, nd.x, nd.y + r + 40 * DPR, 'Best ' + best, 12, '#21473a');
      if (unlocked) {
        const hit = this.add.zone(nd.x, nd.y, r * 2.2, r * 2.2).setInteractive({ useHandCursor: true });
        hit.on('pointerup', () => this.scene.start('Game', { level: nd.n === 4 ? Math.max(4, Save.data.unlocked) : nd.n }));
      }
    }
    const cur = nodes[Math.min(N - 1, Save.data.unlocked - 1)];
    const z = this.add.sprite(cur.x + (portrait && cur.x > w / 2 ? -62 : 62) * DPR, cur.y + 36 * DPR, 'art', 'z_idle_0').setScale(1.4 * DPR / ART_SCALE);
    let t = 0; this.events.on('update', (_: number, dt: number) => { t += dt / 1000; z.setFrame('z_idle_' + (Math.floor(t * 9 / (Math.PI * 2) * PANT_FRAMES) % PANT_FRAMES)); });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (/^Digit[1-4]$/.test(e.code)) { const n = +e.code.slice(5); if (n <= Save.data.unlocked) this.scene.start('Game', { level: n === 4 ? Math.max(4, Save.data.unlocked) : n }); }
    });
    this.scale.once('resize', () => this.scene.restart());
  }

  private gearButton(x: number, y: number) {
    const r = 20 * DPR, g = this.add.graphics({ x, y });
    g.fillStyle(0x0a0f2a, 0.25); g.fillCircle(2 * DPR, 4 * DPR, r + 4 * DPR);
    g.fillStyle(C.paper, 1); g.fillCircle(0, 0, r + 4 * DPR);
    g.fillStyle(C.navy, 1);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.fillCircle(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.24); }
    g.fillCircle(0, 0, r * 0.62); g.fillStyle(C.paper, 1); g.fillCircle(0, 0, r * 0.26);
    const z = this.add.zone(x, y, r * 2.6, r * 2.6).setInteractive({ useHandCursor: true });
    z.on('pointerup', () => { sfx('tap'); this.openSettings(); });
  }
  private openSettings() {
    const { width: w, height: h } = this.scale;
    const layer = this.add.container(0, 0).setDepth(50);
    const shade = this.add.rectangle(0, 0, w, h, 0x141a3a, 0.55).setOrigin(0).setInteractive();
    const pw = Math.min(w * 0.86, 340 * DPR), ph = 250 * DPR, px = w / 2, py = h / 2;
    const card = this.add.graphics();
    card.fillStyle(0x0a0f2a, 0.3); card.fillRoundedRect(px - pw / 2 + 3 * DPR, py - ph / 2 + 7 * DPR, pw, ph, 24 * DPR);
    card.fillStyle(C.paper, 1); card.fillRoundedRect(px - pw / 2 - 5 * DPR, py - ph / 2 - 5 * DPR, pw + 10 * DPR, ph + 10 * DPR, 28 * DPR);
    card.fillStyle(0xfff3df, 1); card.fillRoundedRect(px - pw / 2, py - ph / 2, pw, ph, 24 * DPR);
    const title = text(this, px, py - ph / 2 + 30 * DPR, 'Settings', 22);
    const close = () => layer.destroy();
    const snd = button(this, px, py - 30 * DPR, 220, 48, Save.data.muted ? 'Sound: Off' : 'Sound: On', () => { Save.data.muted = !Save.data.muted; Save.write(); close(); this.openSettings(); }, Save.data.muted ? 0xd9d3dc : C.yellow);
    const prof = button(this, px, py + 30 * DPR, 220, 48, 'Nickname & bow tie', () => { Save.data.termsV = 0; Save.write(); this.scene.start('Home'); }, C.paper);
    const done = button(this, px, py + 88 * DPR, 140, 44, 'Close', close, C.paper);
    shade.on('pointerup', close);
    layer.add([shade, card, title, snd, prof, done]);
  }
}

import Phaser from 'phaser';
import { DPR } from '../layout';
import { Save } from '../core/save';
import { button, paperBackdrop, text, C } from '../ui';
import { unlockAudio } from '../audio/sfx';

export class HomeScene extends Phaser.Scene {
  constructor() { super('Home'); }
  create() {
    const { width: w, height: h } = this.scale;
    paperBackdrop(this, w, h);
    // title logo (approved L2), left side
    const portrait = h > w;
    const logo = this.add.image(portrait ? w / 2 : w * 0.33, portrait ? h * 0.2 : h * 0.36, 'logo');
    const lw = portrait ? w * 0.9 : Math.min(w * 0.56, (h * 0.62) * (logo.width / logo.height));
    logo.setScale(lw / logo.width);
    // Zeemo (approved A-004 felt style), right side, gentle hop
    const z = this.add.image(portrait ? w / 2 : w * 0.76, portrait ? h * 0.52 : h * 0.6, 'zeemo');
    z.setScale(portrait ? Math.min(h * 0.3 / z.height, w * 0.7 / z.width) : Math.min(h * 0.62 / z.height, w * 0.36 / z.width));
    this.tweens.add({ targets: z, y: z.y - 10 * DPR, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const shadow = this.add.ellipse(z.x, z.y + z.displayHeight * 0.47, z.displayWidth * 0.6, 18 * DPR, 0x5a3a20, 0.16);
    shadow.setDepth(-1);
    // play
    const by = portrait ? h * 0.78 : Math.min(h * 0.8, logo.y + logo.displayHeight / 2 + 52 * DPR);
    button(this, logo.x, by, 220, 60, 'PLAY', () => this.scene.start('Journey'));
    if (Save.data.best > 0) text(this, logo.x, by + 50 * DPR, 'Best: ' + Save.data.best, 16, '#7a4a20');
    // sound toggle
    const snd = button(this, w - 40 * DPR, 36 * DPR, 48, 42, Save.data.muted ? 'Sound off' : 'Sound', () => { Save.data.muted = !Save.data.muted; Save.write(); this.scene.restart(); }, C.paper);
    snd.setScale(0.8); snd.x = w - snd.width * 0.5 - 14 * DPR;
    this.input.keyboard?.once('keydown-ENTER', () => { unlockAudio(); this.scene.start('Journey'); });
    this.input.keyboard?.once('keydown-SPACE', () => { unlockAudio(); this.scene.start('Journey'); });
    this.scale.once('resize', () => this.scene.restart());
  }
}

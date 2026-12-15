import Phaser from 'phaser';
import { DPR } from '../layout';
import { Save } from '../core/save';
import { button, dioramaBackdrop, text, C } from '../ui';
import { unlockAudio } from '../audio/sfx';

// Home = pastel felt diorama (idea #23). The L2 logo is the only big Zeemo, so nothing repeats.
export class HomeScene extends Phaser.Scene {
  constructor() { super('Home'); }
  create() {
    const { width: w, height: h } = this.scale;
    const portrait = h > w;
    dioramaBackdrop(this, w, h);
    // title logo in the open sky
    const logo = this.add.image(w / 2, portrait ? h * 0.27 : h * 0.36, 'logo');
    const lw = portrait ? w * 0.92 : Math.min(w * 0.5, (h * 0.56) * (logo.width / logo.height));
    logo.setScale(lw / logo.width);
    this.tweens.add({ targets: logo, y: logo.y - 5 * DPR, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // buttons on the felt ground ledge
    const level = Save.data.unlocked >= 4 ? Math.max(4, Save.data.unlocked) : Save.data.unlocked;
    const play = () => { unlockAudio(); this.scene.start('Game', { level }); };
    const journey = () => { unlockAudio(); this.scene.start('Journey'); };
    if (portrait) {
      button(this, w / 2, h * 0.74, 230, 64, 'PLAY', play);
      button(this, w / 2, h * 0.74 + 82 * DPR, 230, 54, 'JOURNEY', journey, C.paper);
    } else {
      const by = h * 0.8;
      button(this, w / 2 - 120 * DPR, by, 200, 60, 'PLAY', play);
      button(this, w / 2 + 120 * DPR, by, 200, 60, 'JOURNEY', journey, C.paper);
    }
    if (Save.data.best > 0) text(this, w / 2, portrait ? h * 0.74 - 52 * DPR : h * 0.8 - 52 * DPR, 'Best: ' + Save.data.best, 16, '#7a4a20');
    // sound toggle
    const snd = button(this, w - 40 * DPR, 36 * DPR, 48, 42, Save.data.muted ? 'Sound off' : 'Sound', () => { Save.data.muted = !Save.data.muted; Save.write(); this.scene.restart(); }, C.paper);
    snd.setScale(0.8); snd.x = w - snd.width * 0.5 - 14 * DPR; snd.y = portrait ? 70 * DPR : 36 * DPR;
    this.input.keyboard?.once('keydown-ENTER', journey);
    this.input.keyboard?.once('keydown-SPACE', journey);
    this.scale.once('resize', () => this.scene.restart());
  }
}

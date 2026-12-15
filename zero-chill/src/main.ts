import Phaser from 'phaser';
import { DPR } from './layout';
import { BootScene } from './scenes/Boot';
import { HomeScene } from './scenes/Home';
import { JourneyScene } from './scenes/Journey';
import { GameScene } from './scenes/Game';
import { HudScene } from './scenes/Hud';

const size = () => ({ w: Math.round(window.innerWidth * DPR), h: Math.round(window.innerHeight * DPR) });

async function start() {
  try { await document.fonts.load('700 20px Fredoka'); } catch { /* fall back to system font */ }
  const s = size();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#1E2A5A',
    width: s.w, height: s.h,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / DPR },
    input: { activePointers: 4 },
    render: { antialias: true, roundPixels: false },
    fps: { target: 60 },
    scene: [BootScene, HomeScene, JourneyScene, GameScene, HudScene],
  });
  const onResize = () => { const n = size(); game.scale.resize(n.w, n.h); game.scale.setZoom(1 / DPR); };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 200));
  (window as any).__zeemo = { game };
  document.getElementById('boot')?.remove();
}
start();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

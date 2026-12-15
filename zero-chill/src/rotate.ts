// Friendly "turn your phone" popup card (DOM, so it stays crisp). Gameplay is landscape-only.
export const isPortrait = (w = window.innerWidth, h = window.innerHeight) => h > w;
const el = () => document.getElementById('rotate');
let onBack: (() => void) | null = null;
document.getElementById('rotate-back')?.addEventListener('click', () => { hideRotate(); onBack?.(); });
export function showRotate(back: () => void) { onBack = back; el()?.classList.add('show'); }
export function hideRotate() { el()?.classList.remove('show'); }

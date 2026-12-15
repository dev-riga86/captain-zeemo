// First-run welcome card (DOM, so the nickname box gets the phone keyboard).
// Phase 1 = guest play only: progress stays on this device, no account, no personal data.
import { Save, TERMS_V } from './core/save';

export const AVATARS = [
  { name: 'Red', color: '#D7262E' }, { name: 'Blue', color: '#5B8DEF' },
  { name: 'Mint', color: '#4FBF9A' }, { name: 'Lilac', color: '#A98BD9' },
];
const el = () => document.getElementById('welcome')!;

export function showWelcome(done: () => void) {
  const root = el();
  const input = root.querySelector('input') as HTMLInputElement;
  const chips = root.querySelector('.chips') as HTMLElement;
  input.value = Save.data.nickname;
  let pick = Save.data.avatar || 0;
  chips.innerHTML = '';
  AVATARS.forEach((a, i) => {
    const b = document.createElement('button');
    b.className = 'chip' + (i === pick ? ' on' : '');
    b.style.setProperty('--c', a.color);
    b.setAttribute('aria-label', a.name + ' bow tie');
    b.onclick = () => { pick = i; chips.querySelectorAll('.chip').forEach((c, j) => c.classList.toggle('on', j === i)); };
    chips.appendChild(b);
  });
  (root.querySelector('#welcome-go') as HTMLButtonElement).onclick = () => {
    Save.data.nickname = input.value.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 14);
    Save.data.avatar = pick;
    Save.data.termsV = TERMS_V;
    Save.write();
    input.blur();
    root.classList.remove('show');
    done();
  };
  root.classList.add('show');
}

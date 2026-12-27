/* One thumb does the work of E. The dark is one sheet with a hole in it: even through the half-open door the player sees the real tray.
   Opening and closing use the game's seconds, so the knocks, the bird and the door keep time on slow screens and through the menu. */
import { KEYS } from './words.js';
import './cuckoo.css';

const el = (parent, tag, name) => { const e = document.createElement(tag); e.className = name; parent.append(e); return e; };
export function screen(game, maker, press) {
  const ui = document.getElementById('ui'), hud = ui.querySelector('.hud') ?? ui, root = document.createElement('div');
  root.className = 'cuckoo';
  const shade = el(root, 'div', 'cuckoo-shade'), door = el(shade, 'div', 'door'), line = el(root, 'div', 'reply'), action = el(root, 'button', 'do');
  const key = el(action, 'kbd', ''), label = el(action, 'span', '');
  let left = 0, mode = '', open = 1, jump = 0;
  action.addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); press(mode); } });
  action.addEventListener('click', e => { if (!e.detail) press(mode); });
  line.setAttribute('role', 'status');
  function say(text, duration = 3.4) {
    line.textContent = text; left = duration;
    if (text) game.ui.wrote?.({ who: maker.name, voice: maker.voice, text });
  }
  function button(what) {
    if (what !== mode) {
      mode = what; action.hidden = !mode; root.dataset.key = mode;
      key.textContent = ({ call: 'E', pull: 'T', cancel: 'Q', again: 'R' })[mode];
      label.textContent = KEYS[mode] ?? '';
    }

  }
  action.hidden = true;
  return { say, button, get line() { return line.textContent; },
    /* The menu hides the heads-up display. Keep the clock shut underneath it. */
    enter() { ui.prepend(shade); hud.append(root); },
    clack() { jump = .2; },
    leave() { root.remove(); shade.remove(); say(''); open = 1; shade.hidden = true; button(''); },
    update(dt, dark, ajar, smoke, part) {
      if (root.dataset.part !== part) root.dataset.part = part;
      if (jump > 0) {
        jump = Math.max(0, jump - dt);
        door.style.marginTop = -6 * Math.sin(Math.PI * jump / .2) + 'px';
      }
      if (left > 0 && (left -= dt) <= 0) say('');
      door.classList.toggle('smoke', dark && smoke);
      const next = dark ? Math.max(ajar ? .067 : 0, open - dt * 3.4) : Math.min(1, open + dt * 5.4);
      shade.hidden = next === 1;
      if (open !== next) {
        open = next;
        const w = open * 52, h = open <= .1 ? Math.min(20, 30 * innerWidth / innerHeight) : 19 + 33 * open;
        shade.style.clipPath = open ? `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${50-w}% ${50-h}%,${50+w}% ${50-h}%,${50+w}% ${50+h}%,${50-w}% ${50+h}%,${50-w}% ${50-h}%)` : '';
        door.hidden = open > .1;
      }
    } };
}

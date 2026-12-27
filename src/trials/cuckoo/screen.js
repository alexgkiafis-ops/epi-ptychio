/* A conversation uses the game's own box and history. The caller waits for it in game time, so that pausing,
   reading backwards or walking off cannot leave a timer behind. A shout follows the maker while he works. */
import { Vector3 } from 'three';
import { KEYS, NAMES, PARTS } from './words.js';
import './cuckoo.css';

const el = (parent, tag, name) => { const e = document.createElement(tag); e.className = name; parent.append(e); return e; };
export function screen(game, maker, press) {
  const ui = document.getElementById('ui'), hud = ui.querySelector('.hud') ?? ui, root = document.createElement('div');
  root.className = 'cuckoo';
  const shade = el(root, 'div', 'cuckoo-shade'), door = el(shade, 'div', 'door'), line = el(root, 'div', 'reply'), action = el(root, 'button', 'do');
  const key = el(action, 'kbd', ''), label = el(action, 'span', ''), head = new Vector3(), queue = [];
  const flash = el(root, 'div', 'flash'), bar = el(root, 'div', 'tools');
  flash.textContent = KEYS.clack; flash.hidden = true;
  const choices = Object.entries({ changes: 'V', arrow: 'Z', add: 'F', remove: 'X' }).map(([tool, code]) => {
    const b = el(bar, 'button', tool);
    el(b, 'kbd', '').textContent = code; el(b, 'span', '').textContent = KEYS[tool];
    b.addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); press(tool); } });
    b.addEventListener('click', e => { if (!e.detail) press(tool); });
    return [tool, b];
  });
  function tools(list) {
    bar.hidden = !list.length;
    for (const [tool, b] of choices) b.hidden = !list.includes(tool);
  }
  /* The sign outside is hidden by the close view. Fill its three squares here too.
     The tray can start again at zero while the lantern is still on the last circle. */
  const strip = el(root, 'div', 'strip'), squares = PARTS.map(name => {
    const part = el(strip, 'b', '');
    part.textContent = name; return part;
  }), tray = el(strip, 'span', '');
  let filled = 0, count;
  function score(dark, wins, clacks) {
    strip.hidden = dark;
    while (wins < filled) squares[--filled].classList.remove('full');
    while (wins > filled) squares[filled++].classList.add('full');
    if (count === clacks) return;
    count = clacks; strip.classList.toggle('count', !!NAMES[count]); tray.textContent = NAMES[count] ?? '';
    tray.classList.toggle('fresh', count === 0);
  }
  let left = 0, mode = '', open = 1, jump = 0, text = '', delay = 0;
  action.addEventListener('pointerdown', e => { if (!e.button) { e.preventDefault(); press(mode); } });
  action.addEventListener('click', e => { if (!e.detail) press(mode); });
  line.setAttribute('role', 'status');
  function shout(words = '') {
    if (!words && line.textContent) game.ui.wrote?.({ text: '' });
    line.textContent = words; left = words ? 1 + .06 * words.length : 0;
    if (words) game.ui.wrote?.({ who: maker.name, voice: maker.voice, mouth: maker.calls, text: words });
    return left;
  }
  /* The camera can take a moment to find what he means. From then on only E (or the player's automatic reading)
     decides how long he waits. game.say takes an array to mean alternatives, so send it one line at a time. */
  function say(words, look = 0) {
    shout(); button(''); delay = look; queue.push(...[words].flat()); maker.look('hero');
  }
  function reading(dt) {
    if (game.ui.saying) return true;
    if (queue.length) {
      if ((delay -= dt) <= 0) { text = queue.shift(); game.say({ who: maker, text }); }
      return true;
    }
    if (text) { text = ''; maker.look('ahead'); }
    return false;
  }
  function button(what) {
    if (what !== mode) {
      mode = what; action.hidden = !mode; root.dataset.key = mode;
      key.textContent = ({ call: 'E', pull: 'T', cancel: 'Q', back: 'Q', again: 'R' })[mode];
      label.textContent = KEYS[mode] ?? '';
    }
  }
  /* The little tail stays with his head, even while he runs from one side of the oven to the other. */
  function follow() {
    head.set(maker.x, maker.y + maker.model.tall, maker.z).project(game.view.camera);
    const x = (1 + head.x) * innerWidth / 2, y = (1 - head.y) * innerHeight / 2;
    /* On the drawing the top signs are just below his head. On a tall screen leave space above it
       for the glass and the top of the clock, too. */
    const draw = root.dataset.part === 'draw', above = innerHeight > innerWidth;
    const w = line.offsetWidth, h = line.offsetHeight, lift = draw ? 32 : 72;
    const offset = innerHeight * (draw ? -.01 : .05), gap = innerHeight * (draw ? .05 : .09);
    const side = above ? 'above' : x > w + gap + 10 ? 'left' : 'right';
    const a = above ? x - w / 2 : side === 'left' ? x - gap - w : x + gap;
    const b = above ? y - h - lift : y + offset - h / 2;
    const l = Math.max(8, Math.min(innerWidth - w - 8, a)), t = Math.max(8, b);
    line.style.left = l + 'px'; line.style.top = t + 'px';
    if (above) line.style.setProperty('--lift', lift - 6 + 'px');
    line.style.setProperty('--tail', (above ? x - l : Math.max(12, y + offset - t)) + 'px');
    if (line.dataset.side !== side) line.dataset.side = side;
  }
  action.hidden = true;
  return { say, shout, reading, button, tools, score, get line() { return text || line.textContent; },
    get talking() { return !!(text || queue.length); }, get calling() { return left > 0; },
    /* The menu hides the heads-up display. Keep the clock shut underneath it. */
    enter() { ui.prepend(shade); hud.append(root); },
    clack() { jump = 1; },
    leave() { jump = 0; flash.hidden = true; root.remove(); shade.remove(); text = ''; queue.length = 0; shout(); open = 1; shade.hidden = true; button(''); },
    update(dt, dark, ajar, smoke, part) {
      if (root.dataset.part !== part) root.dataset.part = part;
      if (jump > 0) {
        jump = Math.max(0, jump - dt);
        door.style.marginTop = -6 * Math.sin(Math.PI * Math.min(1, (1 - jump) * 5)) + 'px';
      }
      flash.hidden = !jump || part === 'draw';
      flash.classList.toggle('dark', dark);
      door.classList.toggle('lit', jump > .3);
      if (left > 0) { if ((left -= dt) <= 0) shout(); else follow(); }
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

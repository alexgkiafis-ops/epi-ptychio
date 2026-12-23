/* What is left in the pigeon's bag, at the top left: an envelope and a number, and beside it, smaller, the one that is sealed.
   Style: play.css, «The bag».

   createBag(box, hud) → { put(n | null, { full, from, to }), place(camera, width, height) }
     full: for three seconds it says what they are for, and then only how many
     from, to: points of the 3D. An envelope flies from one to the other, and then the number changes */
import { pixels } from './keys.js';
import { project } from './labels.js';

const PAINT = { k: '#1c1208', c: '#fff2cf', d: '#c9ab74', r: '#d8321f', o: '#f58a6a' };
const LETTER = ['kkkkkkkkkkk', 'kdcccccccdk', 'kcdcccccdck', 'kccdcccdcck', 'kcccdddccck', 'kccccccccck', 'kccccccccck', 'kkkkkkkkkkk'];
const SEALED = ['kkkkkkkkkkk', 'kdcccccccdk', 'kcdcccccdck', 'kccdrrrdcck', 'kcccrorccck', 'kcccrrrccck', 'kccccccccck', 'kkkkkkkkkkk'];
const FULL = 3000, FLIGHT = 620;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createBag(box, hud) {
  const [count, words] = box.children, spot = { x: 0, y: 0, d: 0, front: false };
  let now = null, timer = 0, eye = null, width = 0, height = 0;
  count.insertAdjacentHTML('beforebegin', pixels(LETTER, PAINT));
  box.insertAdjacentHTML('beforeend', pixels(SEALED, PAINT).replace('class="', 'class="seal '));
  const write = n => {
    count.textContent = n;
    count.classList.remove('hop'); void count.offsetWidth; count.classList.add('hop');
  };
  const at = p => {
    project(eye.matrixWorldInverse.elements, eye.projectionMatrix.elements, p.x, p.y, p.z, spot);
    return [(Math.max(-1, Math.min(1, spot.front ? spot.x : 0)) + 1) / 2 * width, (1 - Math.max(-1, Math.min(1, spot.front ? spot.y : -1))) / 2 * height];
  };
  function send(from, to) {
    const el = document.createElement('div');
    el.innerHTML = pixels(LETTER, PAINT);
    const mail = el.firstChild, [x0, y0] = at(from), [x1, y1] = at(to), go = (x, y, turn, k) => ({ transform: `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${turn}deg) scale(${k})` });
    mail.classList.add('mail'); hud.append(mail);
    const flight = mail.animate([go(x0, y0, -20, .6), go((x0 + x1) / 2, Math.min(y0, y1) - height * .14, 12, 1), go(x1, y1, 0, .55)], { duration: FLIGHT, easing: 'cubic-bezier(.4,0,.5,1)' });
    return flight.finished.catch(() => {}).then(() => mail.remove());
  }
  return {
    put(n, { full = false, from, to } = {}) {
      n ??= null;
      if (n === now) return;
      const was = now;
      now = n;
      clearTimeout(timer);
      box.hidden = n === null;
      box.parentNode.parentNode.toggleAttribute('data-bag', n !== null);
      box.classList.toggle('full', full);
      if (n === null) return;
      if (full) { words.textContent = '· Κ25 · με υπογραφή'; timer = setTimeout(() => box.classList.remove('full'), FULL); }
      if (was !== null && from && to && eye && !calm.matches) send(from, to).then(() => { if (now === n) write(n); }); else write(n);
    },
    place(camera, w, h) { eye = camera; width = w; height = h; }
  };
}

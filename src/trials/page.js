/* The way between the yard and the test floor: the maker turns a page of his pad. The door curtain in another dress. The two leaves of it are away for this one trip, and a sheet of his squared
   paper lies in their place, so game.travel() stays as it is and knows nothing of it.
     turn(game, up, go)   → Promise of what go() promises: true, he is there. up: the sheet comes from below and goes on over the top, to the floor. Else from the top down, back to the yard.
                          Where he did not get there it goes back the way it came
     cover(game, up)      → (there) => void: the first half by itself, and what does the second: for whoever travels himself, as «Βγες από εδώ» of the menu (`leave.over` of a place, docs/engine.md) */
import { MAKER } from '../content/talk.js';

const IN = 260, OUT = 320, LATE = 500;   /* ms. LATE: a window that is out of sight draws nothing, and the sheet does not wait for that for ever */
let sheet = null, trip = 0;
const make = () => {
  const style = document.createElement('style');
  /* Sheet and ground are the same paper, so both its edges are drawn. */
  style.textContent = `#curtain.turning .leaf{visibility:hidden}
.flyleaf{position:absolute;inset:0;display:none;align-items:center;justify-content:center;border:solid #1c1208;border-width:.4rem 0;background:#f4ecd6 linear-gradient(#cfdde4 .12rem,transparent .12rem) 0 0/2.75rem 2.75rem;will-change:transform}
.flyleaf::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#cfdde4 .12rem,transparent .12rem) 0 0/2.75rem 2.75rem}
.turning .flyleaf{display:flex}
.flyleaf p{position:relative;margin:0;padding:.2rem .8rem;background:#f4ecd6;color:#46687f;font:600 2.1rem/1.2 var(--big);opacity:0}
.slow .flyleaf p{opacity:1}`;
  document.head.append(style);
  sheet = Object.assign(document.createElement('div'), { className: 'flyleaf' });
  const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = MAKER.page; sheet.append(p);
};
/** Over when the new place has been drawn once: the first frame after this one draws it, and in the next it is there. */
const drawn = () => new Promise(done => { const late = setTimeout(done, LATE); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(late); done(); })); });

export function cover(game, up) {
  const doors = document.getElementById('curtain'), mine = ++trip, rustle = () => game.audio.play?.('page', { gain: .6, rate: 1.15 }), at = (y, how) => { sheet.style.transition = how ?? 'none'; sheet.style.transform = `translateY(${y}%)`; };
  if (!doors) return () => {};
  if (!sheet) make();
  const from = up ? 101 : -101;
  doors.append(sheet); doors.classList.add('turning'); at(from); void sheet.offsetWidth; at(0, `transform ${IN}ms cubic-bezier(.6,0,.9,.55)`); rustle();
  return async there => {
    await drawn(); if (mine !== trip) return;
    at(there ? -from : from, `transform ${OUT}ms var(--out)`); rustle();
    setTimeout(() => { if (mine === trip) doors.classList.remove('turning'); }, OUT + 20);
  };
}
export async function turn(game, up, go) {
  const off = cover(game, up); let there = false;
  try { return there = await go(); } finally { off(there); }
}

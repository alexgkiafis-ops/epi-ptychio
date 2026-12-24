/* The answer to the professor's question, written on the blackboard by the player himself (docs/world.md, «Το τέλος»): a third lamp in the box of the
   machine, and beside it ΔΕΝ ΓΝΩΡΙΖΩ. No list to choose from: he draws. With the mouse or a finger the chalk goes where he goes, and what he drew
   is what stays there. With E held down it goes by itself. Everything in metres from the top left corner of the board, as in board.js.

     covered(strokes)       0 to 1: how much of the way round the lamp has chalk near it, in as many strokes as he likes
     letters(from, a, b)    how many letters stand there when the chalk has gone from a to b, [x, y] each, and from of them did already
     circle(from, to)       points of the lamp as the pigeon draws it by itself, from and to in turns. A hand, not a compass
     createAnswer(game, { point, shown, step, done }) → { begin(kept), stop(), update(dt), on, tip }
       point(x, y)          a place of the window → [x, y] on the board, or null beside it
       shown(answer)        chalk this (`answer` of chalk() in board.js). Not more often than 16 times a second
       step(name)           'lamp' or 'words': what he has to draw now       done(strokes)   both are there
       tip                  where the chalk is, for the picture of it: { x, y } or null */
import { LAMP, WORDS } from './board.js';

const TAU = Math.PI * 2, SECTORS = 24, NEAR = [.45, 1.75], ENOUGH = .9, FINE = .02, ROUND = 1.9, QUICK = 11, PACE = 16, HIGH = .24;
const LONG = WORDS.text.length, width = WORDS.w / LONG;
const cm = v => Math.round(v * 1000) / 1000;

const sectors = strokes => {
  const met = new Set();
  for (const s of strokes) for (const [x, y] of s) { const d = Math.hypot(x - LAMP.x, y - LAMP.y) / LAMP.r; if (d > NEAR[0] && d < NEAR[1]) met.add(Math.floor((Math.atan2(y - LAMP.y, x - LAMP.x) / TAU + 1) * SECTORS) % SECTORS); }
  return met;
};
export const covered = strokes => sectors(strokes).size / SECTORS;
export const circle = (from, to) => { const n = Math.max(1, Math.ceil((to - from) * 40)); return Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * TAU, r = LAMP.r * (1 + .05 * Math.sin(a * 2 + .6)); return [cm(LAMP.x + Math.cos(a) * r), cm(LAMP.y + Math.sin(a) * r)]; }); };
/** He may begin a little late, and leave out no more than a letter. */
export function letters(from, a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / FINE));
  for (let i = 0; i <= n; i++) {
    const x = a[0] + (b[0] - a[0]) * i / n - WORDS.x, y = a[1] + (b[1] - a[1]) * i / n - WORDS.y, at = Math.ceil(x / width + .25);
    if (Math.abs(y) < HIGH && at > from && at <= from + 2.5) from = Math.min(LONG, at);
  }
  return from;
}

export function createAnswer(game, { point, shown, step, done }) {
  let name = null, strokes = [], stroke = null, last = null, want = 0, said = 0, held = false, turn = 0, wait = 0, clock = 0, quiet = 0, dirty = false, glass = null;
  const me = { tip: null, get on() { return !!name; }, begin, stop, update };
  const chalked = () => shown({ strokes, said: Math.floor(said), lit: name !== 'lamp', guide: name });
  const go = next => { name = next; stroke = last = null; clock = 0; chalked(); step(next); };
  const sound = () => { if (quiet > 0) return; quiet = .15; game.sound?.('chalk', { x: (me.tip?.x ?? LAMP.x) - 3, z: -4.5, gain: .8 }); };

  /** The chalk is at p. down: it touches the board. */
  function moves(p, down) {
    me.tip = p && { x: p[0], y: p[1] };
    if (!p || !down) { stroke = last = null; return; }
    if (name === 'lamp') {
      if (Math.hypot(p[0] - LAMP.x, p[1] - LAMP.y) > LAMP.r * 2.1) { stroke = null; last = p; return; }
      if (!stroke) strokes.push(stroke = []);
      /* a finger that goes fast leaves few points: the way between them counts too */
      const a = stroke.at(-1) ?? p, n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / FINE);
      if (n || !stroke.length) { for (let i = stroke.length ? 1 : 0; i <= n; i++) stroke.push([cm(a[0] + (p[0] - a[0]) * i / (n || 1)), cm(a[1] + (p[1] - a[1]) * i / (n || 1))]); dirty = true; sound(); }
    } else if (name === 'words') want = letters(want, last ?? p, p);
    last = p;
  }
  function hold(yes) { held = yes; if (yes && name === 'lamp' && !stroke) { const met = sectors(strokes); let i = SECTORS * .75; while (met.has(i % SECTORS) && i < SECTORS * 1.75) i++; turn = i / SECTORS; strokes.push(stroke = circle(turn, turn + .001)); } if (!yes && name === 'lamp') stroke = null; }

  /** One pane over the whole picture catches the hand: nothing under it turns the camera or walks. What lies over the picture lies over it too. */
  function pane(yes) {
    if (!yes) { glass?.remove(); glass = null; return; }
    if (!globalThis.document || glass) return;
    glass = Object.assign(document.createElement('div'), { className: 'board-hand' });
    glass.style.cssText = 'position:absolute;inset:0;pointer-events:auto;touch-action:none;cursor:crosshair';
    let mine = null;
    const at = e => point(e.clientX, e.clientY);
    glass.addEventListener('pointerdown', e => { if (e.button) return; mine = e.pointerId; try { glass.setPointerCapture(mine); } catch { /* it is gone already */ } last = stroke = null; moves(at(e), true); e.preventDefault(); });
    glass.addEventListener('pointermove', e => { if (mine === null) { if (e.pointerType === 'mouse') moves(at(e), false); } else if (e.pointerId === mine) for (const q of e.getCoalescedEvents?.() ?? [e]) moves(at(q.clientX || q.clientY ? q : e), true); });
    const up = e => { if (e.pointerId === mine) { mine = null; stroke = last = null; } };
    glass.addEventListener('pointerup', up); glass.addEventListener('pointercancel', up);
    document.getElementById('ui').prepend(glass);
  }
  const NOTHING = Object.fromEntries(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].map(k => [k, () => {}]));
  function begin(leave) {
    held = false; const e = { down: () => hold(true), up: () => hold(false) };
    game.keys?.({ ...NOTHING, KeyE: e, Enter: e, KeyQ: leave });
    pane(true); go(said >= LONG || covered(strokes) >= ENOUGH ? 'words' : 'lamp');
  }
  function stop() { if (!name) return; name = null; held = false; me.tip = null; pane(false); game.keys?.(null); }
  function update(dt) {
    if (!name) return;
    clock += dt; quiet -= dt;
    /* a touch of E is enough for a little of it, and whoever holds it sees it done */
    if (name === 'lamp' && held) { const to = Math.min(turn + dt / ROUND, 2.9); stroke ??= strokes[strokes.push([]) - 1]; stroke.push(...circle(turn, to).slice(1)); turn = to; const [x, y] = stroke.at(-1); me.tip = { x, y }; dirty = true; sound(); }
    if (name === 'words') {
      if (held) want = Math.min(LONG, want + dt * QUICK * .6);
      const was = Math.floor(said); said = Math.min(want, said + dt * QUICK);
      if (held) me.tip = { x: WORDS.x + said * width, y: WORDS.y + .07 * Math.sin(clock * 21) };
      if (Math.floor(said) !== was) { dirty = true; quiet = 0; sound(); }
    }
    if ((wait -= dt) > 0 || !dirty) return;
    wait = 1 / PACE; dirty = false; chalked();
    if (name === 'lamp' && covered(strokes) >= ENOUGH) { held = false; go('words'); game.sound?.('switch', { x: LAMP.x - 3, z: -4.5 }); }
    else if (name === 'words' && said >= LONG) { const all = strokes.map(s => thin(s)); stop(); shown({ strokes: all, said: LONG, lit: true, guide: null }); done(all); }
  }
  return me;
}
/** As few points as the line needs: it is kept with the progress. */
function thin(points) { const out = []; for (const p of points) { const q = out.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > .022) out.push(p); } return out.length > 1 ? out : points.slice(0, 2); }

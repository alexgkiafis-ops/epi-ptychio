/* The board of the crane (docs/places/mountain.md, docs/script-mountain.md «Ο πίνακας του γερανού»): a slate from the quarry in a frame of beams, under a small roof, with one rule in every line, in chalk.
   What is left of the arrow is given. What comes after it he writes himself, sign by sign. The signs of a stone (a, b, c, d) are white, those that still change (S, D, X, Y) are blue.
   What stands on it holds: the crane carries out just that, also a line that is half done. Whether it is right is mountain/check.js. Without a picture: rules.js. Try it: ?place=k25/land-mountain

     const slab = createSlab(game, null, { id: 'crane', x, z, y, face, beside, title, on });   null, or the first board as set() takes it
     scene.add(slab.group), world.solids.push(...slab.solids), spots: [...slab.spots], slab.update(dt, time, who) in every frame, slab.stop() when he leaves the place
       x, z     the middle of the slate, on the ground. face: where it looks. It takes SIZE: 5.2 m along, 1.3 m deep, 4.2 m high, and 4 m before it have to be free: there the camera stands
       beside   { x, z }: something behind it that he is to see while he writes (the opening of the bridge). The picture is turned towards it, and he stands on the other side

     slab.set({ lines, letters }, { now })   the whole board, at most MOST_LINES. lines: [{ left: 'S', body: null (nothing yet) | [] (ε) | ['a', 'S', 'b'], open }…]. open: he may write there, or write it anew.
                                letters: ['a', 'b', 'S', 'ε'], the buttons in the order of their keys. What stood there already goes to its new place, what is new is written before his eyes.
                                → a promise: it stands. now: at once
     slab.rename('S', 'X', { now, fast })    in every line, one sign after the other: the hand goes there, the old sign is wiped off, the new one is written → a promise. fast: () => s.skipped
     slab.write(line)           he writes this line now, or the one whose turn it is: the one to blame, the one asked for, the first empty one. E at the board does the same. write(null): the chalk is put down
     slab.writing               the line he writes, or null. Then game.frame(slab.view(w, h)): the picture, always the same function. When he is done with a line the next empty one follows by itself
     slab.panel()               what hangs on the screen while he writes, or null     on.panel()   it is another now: game.panel(slab.panel())
     slab.missing               how many open lines are empty      slab.lines   [{ left, body, open }…]      slab.rules()   [{ sign, body }…], as judge() wants it
     slab.text()  slab.load(text)   'S → aSb\nS → ε', a rule in every line, for the memory. load after set: each line of the board takes the next line of the text with the same sign on the left
     slab.blame(line | null)    it is red until he changes it     slab.shine(line | null)   the crane is at this rule: it is lit until another one is, or none
     slab.hint(line | null)     this one is asked for: it blinks, and E begins there     slab.lock(yes)   nobody writes, while the crane works
     slab.where(line)           { x, y, z } for the arrow of a goal, the whole board without a line. null while he writes: then the chalk shows where     slab.hurry()   whatever moves is there

   on   write({ line, body, was })   he has left a line that says something else than before      panel()   see above
        heard(what, { x, y, z })     a sound is due. If nobody takes it, it is game.sound(what). 'chalk' each sign, and for a stone its letter: 'a' 'b' 'c' 'd' · 'wipe' a sign goes · 'tock' the hand stops at
                                     another line · 'switch' the chalk is put down · 'stuck' that does not go · 'blame'
   His keys while he writes: 1 to 7 the signs (and their own letters, Shift+D for D), Z or Backspace the last one goes, E or Enter done with the line, ↑ ↓ another line, Q or any other step: he puts the
   chalk down. While somebody talks E is the talk's. All of it is on buttons too. The slab takes the keys and gives them back, and has him stand beside it. The frame is the place's */
import { batch, flat } from '../../../engine/batch.js';
import { dice, texture } from '../../../engine/paint.js';
import { block, loft } from '../../../engine/shapes.js';
import { button } from '../../../ui/pieces.js';
import { paint } from '../../../world/kit.js';
import { bake, createLook } from '../mountain/look.js';
import { createProps } from '../mountain/props.js';
import { MOST, capital, createRules, spell } from './rules.js';
import { C, THREE, bar, ease, lying, moving, pulse, stand } from './tools.js';

export const SIZE = { w: 5.2, d: 1.3, h: 4.2, before: 4 }, MOST_LINES = 7;
export const CHALK = { stone: '#fff8e8', board: '#8fd2ff', arrow: '#bdb6df', slot: '#8d86b6' };
/* The slate, how high its foot is, how thick a beam is. A line at its largest: its height, the picture of it, the size of its letters, and where they stand, from its left end. */
const W = 3.6, H = 2.5, FOOT = .85, POST = .24, PITCH = .6, RW = 3.2, RH = .56, SIGN = .54, LEFT = .2, ARROW = .47, FIRST = .98, WIDE = .3, WIDER = .38;
const wide = s => capital(s) ? WIDER : WIDE;
/** The middle of every sign after the arrow, and of the place for the next one. */
function cells(body) { let x = FIRST; const out = body.map(s => { const at = x + wide(s) / 2; x += wide(s); return at; }); return [...out, x + WIDE / 2]; }

let mat = null;
/** Split from the violet rock: dark, its grain level, a cloud of dust wherever something was wiped off. */
function slate() {
  const T = ['#3a3459', '#524c76', '#5f5984', '#6b6590', '#7d77a2', '#9f9abf'], rnd = dice(31);
  return paint(128, 90, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = T[1 + 2 * (i % 2)]; g.fillRect(rnd() * w - 20, rnd() * h, 18 + rnd() * 50, 1); }
    g.lineCap = 'round'; g.lineWidth = 7; for (let i = 0; i < 11; i++) { const x = 14 + rnd() * 84, y = 8 + rnd() * 72; g.strokeStyle = T[i % 3 ? 3 : 1]; g.beginPath(); g.arc(x, y + 14, 16 + rnd() * 10, -2.3, -.8); g.stroke(); }
    g.lineWidth = 1; for (let i = 0; i < 40; i++) { g.fillStyle = T[4 + (i % 4 === 0)]; g.fillRect(rnd() * w, h - 1 - rnd() * rnd() * 9, 1 + rnd() * 3, 1); }
    g.fillStyle = T[0]; for (const r of [[0, 0, w, 2], [0, h - 1, w, 1], [0, 0, 1, h], [w - 1, 0, 1, h]]) g.fillRect(...r);
  }, { grain: 5 });
}

/* What hangs on the screen: the signs, and what else a key does. With keys one row under the sentence of the task. With a finger the signs are under the left thumb and the rest under the right one,
   on a phone held upright all of it is at the bottom. */
const STYLE = `.slate{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem 1.1rem}
.slate>div{display:flex;gap:.4rem}.slate>p{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
#ui .slate .signs .press{min-width:3.9rem;justify-content:center;padding-right:.6rem}
#ui .slate .signs span{font:700 2.1rem/1 var(--big)}#ui .slate .signs .press:not(:active) .turns{color:${CHALK.board}}
#ui .slate .main:not(:disabled){border-color:var(--yellow)}#ui .slate .press:disabled{opacity:.32}
.slate .down{border:.32rem solid transparent;border-top:.46rem solid var(--ink);border-bottom:0}
#ui[data-hands=touch] .slate .signs .press{min-width:0;padding:.2rem 0 .3rem}
@media(max-height:480px){[data-hands=touch] .panel:has(.slate){top:0;bottom:0;padding:0}[data-hands=touch] .slate{position:absolute;inset:0;display:block}
[data-hands=touch] .slate .signs{position:absolute;left:var(--l);bottom:var(--b);display:grid;grid-template-columns:repeat(var(--in),58px);gap:7px}#ui[data-hands=touch] .slate .signs .press{min-height:52px}
[data-hands=touch] .slate .acts{position:absolute;right:var(--r);bottom:var(--b);flex-direction:column;align-items:stretch;gap:7px}#ui[data-hands=touch] .slate .acts .press{justify-content:center}}
@media(max-aspect-ratio:1/1){[data-hands=touch] .panel:has(.slate){top:auto;bottom:max(12px,env(safe-area-inset-bottom) + 8px);padding:0 var(--l)}[data-hands=touch] .slate{width:100%;flex-direction:column;gap:8px}
[data-hands=touch] .slate>div{gap:6px}#ui[data-hands=touch] .slate .signs .press{flex:1;min-height:54px}#ui[data-hands=touch] .slate .acts .press{flex:1 1 auto;justify-content:center;padding-inline:.4rem}}`;

export function createSlab(game, board = null, { id = 'slab', x = 0, y = 0, z = 0, face = 0, beside = null, title = 'Στον πίνακα του γερανού', on = {} } = {}) {
  const S = stand({ x, y, z }, face), { group } = S, sin = Math.sin(face), cos = Math.cos(face);
  /* beside, as one who stands before the board has it: how far to his right, how far behind it. */
  const far = beside && { a: (beside.x - x) * cos - (beside.z - z) * sin, b: (beside.x - x) * sin + (beside.z - z) * cos }, side = far?.a > 0 ? -1 : 1, seat = S.world(side * (W / 2 + .62), 0, 1.05), front = S.world(0, 0, .9);
  let stale = true, still = true, holds = false, moves = false, lit = null, wait = null, desk = null, nod = 0, at = null;   /* holds: he has the chalk. moves: the board does something by itself. at: the sign it is at then */
  const heard = (what, p = front) => { if (on.heard) on.heard(what, p); else game.sound?.(what, { x: p.x, z: p.z }); };
  const hands = createRules({ on: { changed() { stale = true; }, write: e => on.write?.(e) } });
  group.name = `slab ${id}`;

  /* ---------- What stands still ---------- */
  mat ??= { ...createLook().mat, board: flat(texture(slate(), { repeat: false })) };
  {
    const k = batch(([nx, ny, nz], [a, up, b]) => bake([nx * cos + nz * sin, ny, nz * cos - nx * sin], [x + a * cos + b * sin, y + up]), { whole: true }), add = (s, m = 'plain', tint = '#ffffff', line = true) => k.add(s, mat[m], { tint, line }), out = W / 2 + POST, top = FOOT + H;
    add(block(-W / 2, W / 2, FOOT, top, -.1, 0, { size: 0, skip: 'xXyYz' }), 'board', '#ffffff', false); add(bar(-W / 2, W / 2, FOOT, top, -.14, -.02, 'xXyYZ'), 'plain', C.slate, false);
    for (const s of [-1, 1]) {
      const m = s * (W / 2 + POST / 2);
      add(block(m - POST / 2, m + POST / 2, .3, top + .3, -.2, .1, { size: 1.1, skip: 'yY' }), 'plank', '#e8c9ae');
      add(block(m - .38, m + .38, 0, .5, -.5, .44, { size: 0, skip: 'y' }), 'block');
      for (const up of [FOOT + .12, top - .3]) add(bar(m - POST / 2 - .025, m + POST / 2 + .025, up, up + .13, -.225, .125), 'plain', C.iron);
    }
    add(block(-out - .2, out + .2, top, top + .25, -.23, .13, { size: 1.1 }), 'plank', '#d9b79c'); add(block(-out - .08, out + .08, FOOT - .17, FOOT, -.18, .32, { size: 1.1 }), 'plank', '#f0d2b6');
    for (const p of createProps().roof(2 * out + .5, .92, top + .3, .46, { over: .16 })) add(p.s, p.m, p.tint, p.line);
    /* the rail of the hand, a sponge, and what is left of three pieces of chalk */
    add(bar(-W / 2 - .15, -W / 2 - .1, FOOT + .3, top - .34, .1, .15), 'plain', C.iron, false); add(bar(-1.35, -.98, FOOT, FOOT + .13, .08, .27, 'y'), 'plain', '#e6b45c');
    for (const [a, w, tint] of [[.2, .2, CHALK.board], [.55, .13, CHALK.stone]]) add(bar(a, a + w, FOOT, FOOT + .05, .16, .21, 'y'), 'plain', tint);
    group.add(k.build({ line: .02 }));
  }

  /* ---------- What moves: the hand that shows the line, the light on it, the chalk, and the sign that is being written or wiped off ---------- */
  const hand = moving([[bar(-.13, .16, -.035, .035, 0, .06), C.brass], [bar(-.17, -.09, -.1, .1, -.02, .09), C.brass], [lying(loft([[0, .12], [.24, .012]], 4), .16, 0, .03, 0, 0), C.brass]], .016); hand.position.set(-W / 2 - .12, FOOT + H - .5, .13);
  hand.children[0].children.forEach(m => { m.frustumCulled = false; });
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); band.position.z = .006; band.name = 'light';
  const stick = moving([[loft([[0, .022], [.03, .036], [.3, .036]], 6), '#fffdf4']], .012), rests = { x: 1.15, y: FOOT + .04, z: .19 }; stick.position.set(rests.x, rests.y, rests.z);
  const over = new THREE.Group(); over.sign = game.writing({ on: over, at: { x: 0, y: 0, z: .03 }, face: 0, w: .5, h: RH, fine: 150, ink: '#ffffff', draw: () => {} }); over.t = 1; over.visible = false;
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36), 3)), new THREE.PointsMaterial({ color: '#fff8e8', size: .035, transparent: true })); dust.t = 1; dust.visible = false; dust.frustumCulled = false; dust.name = 'dust';
  group.add(hand, band, stick, over, dust);

  /* ---------- The lines ---------- */
  let rows = []; const leaving = [];
  function row() {
    const g = new THREE.Group(), r = { g, y: 0, s: 1, k: 1, late: 0, drawn: '', tint: '', to: 0 };
    r.sign = game.writing({ on: g, at: { x: RW / 2, y: 0, z: 0 }, face: 0, w: RW, h: RH, fine: 150, worn: .14, ink: CHALK.stone, draw: () => {} }); group.add(g);
    return r;
  }
  const pitch = () => Math.min(PITCH, (H - .16) / Math.max(1, rows.length)), yOf = i => FOOT + H - .1 - pitch() * (i + .5);
  /** Where a sign of a line stands on the board: at −1 is left of the arrow. */
  function spot(i, k) { const { body } = hands.lines[i], s = rows[i].s; return { x: -W / 2 + .3 + s * (k < 0 ? LEFT : cells(body ?? [])[k]), y: rows[i].y, s }; }
  const put = p => S.world(p.x, p.y, .2);
  /** cell: the place of the next sign, if he is at this line. gone: a sign that has just been wiped off. */
  function chalk(p, { left, body, open }, cell, gone) {
    const m = RH / 2, at = cells(body ?? []), sign = (s, k, x) => { if (k !== gone) p.text(s, x, m, { size: SIGN, ink: capital(s) ? CHALK.board : CHALK.stone }); }, next = cell ?? (open && body === null ? 0 : MOST);
    if (next < MOST) p.box(at[next] - WIDE / 2 + .01, .04, WIDE - .02, RH - .08, { line: .02, dash: [.065, .05], ink: cell === null ? CHALK.slot : C.hot });
    sign(left, -1, LEFT); p.arrow([[ARROW, m], [ARROW + .38, m]], { line: .034, ink: CHALK.arrow, tip: .15 });
    if (body?.length === 0) sign('ε', 0, at[0]); body?.forEach((s, k) => sign(s, k, at[k]));
  }
  function dress() {
    stale = false;
    const { lines, pen, cell } = hands;
    lines.forEach((l, i) => { const r = rows[i], c = pen === i ? cell : null, gone = at?.line === i && at.gone ? at.at : null, now = JSON.stringify([l, c, gone]); if (now !== r.drawn) { r.drawn = now; r.sign.draw(p => chalk(p, l, c, gone)); } });
    if (holds) desk.draw();
  }
  /** The chalk writes a sign (yellow for a moment, and dust falls), or the sponge takes one off. */
  function show(p, sign, off = false) {
    over.sign.draw(q => q.text(sign, .25, RH / 2, { size: SIGN })); over.off = off; over.t = 0; over.position.set(p.x, p.y, 0); over.s = p.s;
    if (off) return heard('wipe', put(p));
    const a = dust.geometry.attributes.position; dust.t = 0; for (let i = 0; i < a.count; i++) a.setXYZ(i, p.x + (i % 4 - 1.5) * .06 * p.s, p.y - .1 * p.s - (i * 7 % 5) * .03, .05 + (i % 3) * .02); a.needsUpdate = true;
    heard('chalk', put(p)); if (!capital(sign) && sign !== 'ε') heard(sign, put(p));
  }

  /* ---------- Writing ---------- */
  const no = () => { nod = 1; heard('stuck'); };
  function type(s) { if (!hands.can(s)) return no(); const p = [hands.pen, hands.cell]; hands.sign(s); show(spot(...p), s); }
  function wipe() { const { pen } = hands, body = hands.lines[pen]?.body; if (!body) return no(); const k = Math.max(0, body.length - 1), p = spot(pen, k), s = body[k] ?? 'ε'; hands.unsign(); show(p, s, true); }
  function done() { if (!hands.whole) return no(); hands.finish(); heard(hands.pen === null ? 'switch' : 'tock'); }
  const other = by => { if (hands.other(by)) heard('tock'); }, leave = () => { hands.write(null); heard('switch'); };
  function write(line) { const was = hands.pen, ok = !moves && hands.write(line); if (ok && line !== null && was !== hands.pen) heard('tock'); return ok; }
  function keys() {
    const map = {}, up = () => { leave(); return false; }, go = () => game.ui?.waiting ? false : done(), by = d => () => hands.opens > 1 ? other(d) : up(), both = {};
    let shift = false;
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight']) map[k] = up;
    hands.letters.forEach((s, i) => { map[`Numpad${i + 1}`] = () => type(s); if (/[a-z]/i.test(s)) (both[`Key${s.toUpperCase()}`] ??= []).push(s); });
    for (const [k, list] of Object.entries(both)) map[k] = () => type(list.find(s => capital(s) === shift) ?? list[0]);
    const shifts = { down() { shift = true; }, up() { shift = false; } };
    return { ...map, ArrowUp: by(-1), ArrowDown: by(1), Backspace: wipe, Delete: wipe, KeyE: go, Enter: go, NumpadEnter: go, KeyQ: leave, ShiftLeft: shifts, ShiftRight: shifts };
  }
  /** He takes the chalk, or puts it down: once in a frame, because the pen leaves one line before it comes to the next. */
  function settle() {
    const now = hands.pen !== null;
    if (now === holds) return;
    holds = now;
    if (!now) { desk = null; game.keys(null); game.hero?.freeze(false); return on.panel?.(); }
    desk = createDesk(); game.keys(keys()); on.panel?.(); comes();
  }
  async function comes() {
    const h = game.hero, looks = S.world(side * .4, 0, 0);
    if (Math.hypot(h.x - seat.x, h.z - seat.z) > .3) await game.scene(`to ${id}`, s => s.walk(h, seat.x, seat.z), { free: true });
    if (holds) { h.face(looks.x, looks.z); h.freeze('calm'); }
  }
  function createDesk() {
    const el = (tag, name, ...inside) => { const e = document.createElement(tag); e.className = name; e.append(...inside); return e; }, { letters } = hands, style = document.createElement('style'), said = el('p', ''); style.textContent = STYLE; said.setAttribute('role', 'status');
    const tiles = letters.map((s, i) => { const b = button(s, () => type(s), { key: `Digit${i + 1}` }); b.lastChild.classList.toggle('turns', capital(s)); return b; });
    const back = button('Σβήσε ένα', wipe, { key: 'KeyZ' }), go = button('Έτοιμο', done, { key: 'KeyE' }), next = button('Άλλη γραμμή', () => other(1), { key: 'ArrowDown' }), up = button('Άφησέ το', leave, { key: 'KeyQ' });
    next.firstChild.replaceChildren(el('i', 'down')); go.classList.add('main'); delete up.dataset.key;   /* else ui.js would take it away, to where E is */
    const element = el('div', 'slate', style, said, el('div', 'signs', ...tiles), el('div', 'acts', back, go, next, up)); element.style.setProperty('--in', letters.length > 4 ? 3 : 2);
    return { element, draw() { tiles.forEach((b, i) => { b.disabled = !hands.can(letters[i]); }); back.disabled = go.disabled = !hands.whole; next.hidden = hands.opens < 2; const t = spell(hands.lines[hands.pen] ?? { left: '', body: null }); if (said.textContent !== t) said.textContent = t; } };
  }

  /* ---------- What it does by itself ---------- */
  const rest = secs => new Promise(ok => { wait?.ok(); wait = { secs, ok }; });
  function set(next, { now = false } = {}) {
    const old = hands.lines.map((l, i) => ({ r: rows[i], is: spell(l) })), fresh = [];
    hands.set(next); at = lit = null;
    rows = hands.lines.map(l => { const i = old.findIndex(o => o.is === spell(l)); if (i >= 0) return old.splice(i, 1)[0].r; const r = row(); fresh.push(r); return r; });
    for (const { r } of old) { r.late = 0; leaving.push(r); }
    fresh.forEach((r, i) => { r.y = yOf(rows.indexOf(r)); r.s = pitch() / PITCH; r.k = 0; r.late = now ? 0 : (old.length || rows.length > fresh.length ? .5 : .1) + i * .28; });
    if (now) { still = true; return Promise.resolve(); }
    moves = true;
    return rest(fresh.length ? fresh.at(-1).late + .4 : .6).then(() => { moves = false; });
  }
  async function rename(from, to, { now = false, fast } = {}) {
    hands.write(null);
    moves = true;
    try {
      for (const p of hands.places(from)) {
        const quick = () => now || !!fast?.();
        if (quick()) { hands.change(p, to); continue; }
        at = { ...p }; heard('tock', put(spot(p.line, p.at))); await rest(.42);
        at.gone = true; stale = true; show(spot(p.line, p.at), from, true); await rest(quick() ? 0 : .34);
        at.gone = false; hands.change(p, to); show(spot(p.line, p.at), to); await rest(quick() ? 0 : .42);
      }
    } finally { at = null; moves = false; stale = true; }
  }

  /** The board from the front, and beside it what he builds for. On a phone held upright all of its width. */
  function view(w, h) {
    const tall = w <= h, d = SIZE.before, turn = tall || !far ? 0 : Math.max(-.33, Math.min(.33, Math.atan2(far.a, d - far.b) / 2)), a = tall ? 0 : side * .28 * !far;
    return { from: S.world(a, 2.3, d), at: S.world(a + d * Math.tan(turn), tall ? 1.7 : 2.12, 0), across: tall ? W + .5 : undefined };
  }
  const { hero } = game, along = Math.abs(sin) > .7;
  const slab = {
    group, solids: [S.solid(0, -.03, W + 2 * POST + .56, .96, FOOT + H + .8, { cam: true })],
    spots: [{ id: `${id}-slab`, x: front.x, z: front.z, y, w: along ? .4 : W - .4, d: along ? W - .4 : .4, reach: 1.35, verb: () => hands.missing || hands.next() !== null ? 'Γράψε' : 'Άλλαξε', title: () => hands.missing || hands.next() !== null ? title : `Κανόνα ${title[0].toLowerCase()}${title.slice(1)}`,
      when: () => !moves && !holds && hands.pen === null && hands.opens > 0, do() { write(); } }],
    set, rename, write, view, panel: () => holds ? desk.element : null,
    get writing() { return hands.pen; }, get lines() { return hands.lines; }, get missing() { return hands.missing; }, get busy() { return moves; }, rules: hands.rules, text: hands.text,
    load(text) { hands.load(text); still = true; return slab; }, lock(yes = true) { hands.lock(yes); return slab; }, get locked() { return hands.locked; },
    blame(line = null) { if (line !== null && line !== hands.blamed) heard('blame'); hands.blamed = line; return slab; }, hint(line = null) { hands.hinted = line; return slab; },
    shine(line = null) { if (line !== null && line !== lit) heard('tock', rows[line] ? put({ x: -W / 2, y: rows[line].y }) : front); lit = line; return slab; },
    where: line => hands.pen !== null ? null : line === undefined ? S.world(0, SIZE.h + .5, 0) : rows[line] ? S.world(-W / 2 + .3, yOf(line) + .2, .3) : null,
    /** The signs as a player presses them, for the tools: type('a')  wipe()  done()  other(1)  leave() */
    type, wipe, done, other, leave,
    hurry() { still = true; for (const r of rows) r.late = 0; const w = wait; wait = null; w?.ok(); return slab; },
    stop() { hands.write(null); if (holds) { holds = false; desk = null; game.keys(null); hero?.freeze(false); } slab.hurry(); },
    update(dt, time, who = hero) {
      if (wait && (wait.secs -= dt) <= 0) { const w = wait; wait = null; w.ok(); }
      if (holds && who && Math.hypot(who.x - x, who.z - z) > 6) hands.write(null);   /* somebody has taken him away */
      settle(); if (stale) dress();
      const go = (now, to, speed) => still ? to : ease(now, to, dt, speed), blink = pulse(time), { pen, blamed, hinted } = hands, s = pitch() / PITCH, here = pen ?? at?.line ?? lit ?? blamed ?? hinted;
      rows.forEach((r, i) => {
        if (r.late > 0 && (r.late -= dt) <= 0) heard('chalk', put({ x: -W / 2 + .6, y: r.y }));
        r.y = go(r.y, yOf(i), 7); r.s = go(r.s, s, 7); if (r.late <= 0) r.k = go(r.k, 1, 8);
        r.g.position.set(-W / 2 + .3, r.y, .012); r.g.scale.setScalar(r.s); r.sign.fade(r.k);
        const tint = i === blamed ? (pen === null && blink > .6 ? '#ff7a55' : '#ff9d84') : i === lit ? '#ffe58a' : i === hinted && pen === null && blink > .5 ? '#ffe58a' : '#ffffff'; if (tint !== r.tint) { r.tint = tint; r.sign.tint(tint); }
      });
      for (const r of [...leaving]) { r.k = still ? 0 : ease(r.k, 0, dt, 9); r.sign.fade(r.k); if (r.k < .02) { r.sign.remove(); r.g.removeFromParent(); leaving.splice(leaving.indexOf(r), 1); } }
      /* the light lies on the line that is meant, and the hand stands beside it */
      const r = rows[here], shown = !r ? 0 : pen !== null || at || lit !== null ? .2 : here === blamed ? .22 : 0, y1 = r ? yOf(here) : hand.position.y;
      band.material.opacity = ease(band.material.opacity, shown, dt, 9); band.visible = band.material.opacity > .01; if (shown) { band.material.color.set(here === blamed && pen === null ? '#ff5a3c' : '#ffd98a'); if (band.scale.y < .01 || band.material.opacity < .02) band.position.y = y1; }
      band.position.y = go(band.position.y, y1, 12); band.scale.set(W - .06, go(band.scale.y, pitch() - .03, 12), 1); hand.position.y = go(hand.position.y, y1, 10); hand.position.x = -W / 2 - .12 + (r && pen === null && !at && lit === null ? .05 * blink : 0);
      /* the chalk: before the next sign, at the sign that is being changed, or on the ledge */
      const p = pen !== null ? spot(pen, hands.cell) : at ? spot(at.line, at.at) : null, w = over.t < .3 && !over.off ? Math.sin(over.t * 75) * .035 : 0; nod = Math.max(0, nod - dt * 2.5);
      const to = p ? { x: p.x + .06 * p.s, y: p.y - .2 * p.s, z: .07 } : rests, q = stick.position; q.set(go(q.x, to.x + w + Math.sin(nod * 22) * .05 * nod, 16), go(q.y, to.y + w * .7, 16), go(q.z, to.z, 12));
      const lean = go(stick.rotation.z, p ? -.62 : -Math.PI / 2, 9); stick.rotation.z = lean; stick.rotation.x = p ? .35 : 0; stick.scale.setScalar(p ? .6 + .4 * p.s : 1);
      if (over.t < 1) { over.t = Math.min(1, over.t + dt / (over.off ? .3 : .5)); const k = 1 - over.t; over.visible = k > 0; over.sign.fade(k); over.sign.tint(over.off ? '#cfc9ea' : C.hot); over.scale.set(over.s * (over.off ? 1 + .5 * over.t : 1 + .3 * k * k), over.s * (over.off ? 1 : 1 + .3 * k * k), 1); }
      if (dust.t < 1) { dust.t = Math.min(1, dust.t + dt / .6); dust.visible = dust.t < 1; dust.material.opacity = 1 - dust.t; const a = dust.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - dt * (.35 + (i % 5) * .16) * (.4 + dust.t)); a.needsUpdate = true; }
      still = false;
    }
  };
  if (board) set(board, { now: true });
  return slab;
}

/* The board of the crane (docs/places/mountain.md, docs/script-mountain.md «Ο πίνακας του γερανού»): a slate from the quarry in a frame of beams, under a small roof, with one rule in every line, in chalk.
   What is left of the arrow is given. What comes after it he writes himself, sign by sign. The signs of a stone (a, b, c, d) are white, those that still change (S, D, X, Y) are blue. He stands before
   the slate and pecks, the chalk writes and the sponge wipes, and a brass hand at the edge shows the line, for him and for the crane. While he writes, the lines that are not his are pale.
   What stands on it holds: the crane carries out just that, also a line that is half done. Whether it is right is mountain/check.js. Without a picture: rules.js. Try it: ?place=k25/land-mountain

     const slab = createSlab(game, null, { id: 'crane', x, z, y, face, beside, title, heads, on });   null, or the first board as set() takes it
     scene.add(slab.group), world.solids.push(...slab.solids), spots: [...slab.spots], slab.update(dt, time, who) in every frame
     slab.stop()                when he leaves the place: the chalk is put down, and whatever the board does by itself is over at once
       x, z     the middle of the slate, on the ground. face: where it looks. It takes SIZE: 5.2 m along, 1.7 m deep (1.1 m of it behind the slate), 4.6 m high, and SIZE.before metres before it have to be free: there he
                stands, and the camera
       beside   { x, z }: the middle of something behind it that he is to see while he writes (the opening of the bridge). It comes into the picture on its side of the slate. A phone held upright has
                no room for it
       heads    two words over what is left of the arrow and over what is right of it, as long as the lines leave room for them (the first step). Without it there are none

     slab.set({ lines, letters }, { now })   the whole board, at most MOST_LINES. lines: [{ left: 'S', body: null (nothing yet) | [] (ε) | ['a', 'S', 'b'], open }…]. open: he may write there, or write it anew.
                                letters: ['a', 'b', 'S', 'ε'], the buttons in the order of their keys, those of before if they are left out. What stood there already goes to its new place, what is new comes
                                before his eyes. now: at once. → a promise: it stands
     slab.rename('S', 'X', { now, fast })    in every line, one sign after the other: the sponge takes the old one, the chalk writes the new one → a promise. fast: () => s.skipped
     slab.rewrite(fix, { now, fast })   another hand than his writes: { line, body } or a list of them, one after the other, as `fix` of judge() has it, where Δέσπω puts right what nearly is. What stands there goes
                                sign by sign, and the other comes → a promise. on.write hears neither of this nor of rename: write it down with slab.text()
     slab.busy                  it does something by itself: one thing at a time. The next one, hurry() and stop() bring what is on to its end at once, and the promise is kept      slab.hurry()   all of it is there
     slab.write(line)           he writes this line now. Without a line, as E at the board does it: the one to blame, the one asked for, the one he left in the middle, the first empty one. write(null): the chalk is
                                put down      slab.writing   the line he writes, or null. When he is done with a line the next empty one follows by itself
     slab.next()                the line that something is still to be done with: to blame, asked for, or empty. null: the lever is next      slab.missing   how many of his lines are empty
     slab.view(w, h)            the picture for this screen: game.frame(slab.view(innerWidth, innerHeight)), again when the window changes. While he writes, and as good for whatever the board does by itself.
                                What is said has the top then, above the first line, and the signs the bottom
     slab.panel()               what hangs on the screen while he writes, or null. A new one each time he takes the chalk     on.panel()   it is another now: game.panel(slab.panel())
     slab.lines   [{ left, body, open }…]      slab.rules()   [{ sign, body }…], as judge() wants it
     slab.text()  slab.load(text)   'S → aSb\nS → ε', a rule in every line, for the memory. What he has not written yet is not in it: whoever makes a board out of a text leaves so many lines empty. load after set:
                                each line of the board takes the next rule of the text with the same sign on the left
     slab.blame(line | null)    it is red until he changes it     slab.shine(line | null)   the crane is at this rule: it is lit until another one is, or none
     slab.hint(line | null)     this one is asked for: it blinks, and E begins there     slab.lock(yes)   nobody writes, while the crane works. His keys are given back at once
     slab.where(line)           { x, y, z } for the arrow of a goal, the whole board without a line. null while he writes: then the chalk shows where

   on   write({ line, body, was, leaves })   he has left a line that says something else than before. leaves: because he is going away from this place. Then write it down and say nothing: the scenes of
                                     this place are over, and what begins now would go on in the next one      panel()   see above
        heard(what, { x, y, z })     a sound is due. If nobody takes it, it is game.sound(what). 'chalk' each sign, and for a stone its letter: 'a' 'b' 'c' 'd' · 'wipe' a sign goes · 'tock' the hand stops at
                                     another line · 'switch' the chalk is put down · 'stuck' that does not go · 'blame'
   His keys while he writes: 1 to 7 the signs (and their own letters, Shift+D for D), Z or Backspace the last one goes, E or Enter done with the line, ↑ ↓ or a press on it: another line, Q or a step (W, and
   A S D where they are no signs): he puts the chalk down. While somebody talks E is the talk's. All of it is on buttons too. The slab takes the keys and gives them back, and has him stand before it. The frame is
   the place's */
import { LENS } from '../../../engine/camera.js';
import { batch, flat } from '../../../engine/batch.js';
import { dice, texture } from '../../../engine/paint.js';
import { block, loft, placed, pose } from '../../../engine/shapes.js';
import { button } from '../../../ui/pieces.js';
import { paint } from '../../../world/kit.js';
import { bake, createLook } from '../mountain/look.js';
import { MOST, capital, createRules, spell } from './rules.js';
import { C, THREE, bar, ease, lying, moving, pulse, stand } from './tools.js';

export const SIZE = { w: 5.2, d: 1.7, h: 4.6, before: 5 }, MOST_LINES = 7;
export const CHALK = { stone: '#fff8e8', board: '#8fd2ff', arrow: '#c9c3ea', slot: '#9a93c6' };
/* The light on a line: he writes there, the crane is at it, it is to blame, it is asked for. How strong, and how much of that comes and goes. */
const LIGHT = { writes: ['#6a66b4', .5, 0], crane: ['#c08a3c', .5, 0], blamed: ['#ff5a3c', .52, .2], asked: ['#ffd21f', .24, .24] };
/* The slate, how high the lowest line may reach and how high the ledge under it lies, how thick a beam is. A line as it is painted: how far it is to the next one, the picture of it, the size of its letters, and where they stand, from its left end.
   On the slate it is as large as the lines have room, up to BIG times that. PALE: how strong a line is that is not his, while he writes. REST: seconds. An E is often pressed once
   more than is needed: the one that finished the last line must not take the chalk up again, and the one that sent on what somebody said must not finish the line. */
const W = 3.6, H = 2.8, FOOT = .8, LEDGE = .7, POST = .24, PITCH = .6, RW = 3.6, RH = .56, SIGN = .54, LEFT = .2, ARROW = .47, FIRST = .98, WIDE = .3, WIDER = .37, EDGE = .24, BIG = 1.3, PALE = .55, REST = .6;
const wide = s => capital(s) ? WIDER : WIDE;
/** The middle of every sign after the arrow, and of the place for the next one. */
function cells(body) { let x = FIRST; const out = body.map(s => { const at = x + wide(s) / 2; x += wide(s); return at; }); return [...out, x + WIDE / 2]; }

let mat = null;
/** Split from the violet rock: dark, its grain level, a cloud of dust wherever something was wiped off. */
function slate() {
  const T = ['#3a3459', '#524c76', '#5f5984', '#6b6590', '#7d77a2', '#9f9abf'], rnd = dice(31);
  return paint(128, 96, T, (g, w, h) => {
    g.fillStyle = T[2]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = T[1 + 2 * (i % 2)]; g.fillRect(rnd() * w - 20, rnd() * h, 18 + rnd() * 50, 1); }
    g.lineCap = 'round'; g.lineWidth = 7; for (let i = 0; i < 11; i++) { const x = 14 + rnd() * 84, y = 8 + rnd() * 78; g.strokeStyle = T[i % 3 ? 3 : 1]; g.beginPath(); g.arc(x, y + 14, 16 + rnd() * 10, -2.3, -.8); g.stroke(); }
    g.lineWidth = 1; for (let i = 0; i < 40; i++) { g.fillStyle = T[4 + (i % 4 === 0)]; g.fillRect(rnd() * w, h - 1 - rnd() * rnd() * 9, 1 + rnd() * 3, 1); }
    g.fillStyle = T[0]; for (const r of [[0, 0, w, 2], [0, h - 1, w, 1], [0, 0, 1, h], [w - 1, 0, 1, h]]) g.fillRect(...r);
  }, { grain: 5 });
}

/* What hangs on the screen: the signs, and what else a key does. It stands at the bottom, one row like the keys themselves, and what is said has the top. With a finger on a phone on its side the signs
   are under the left thumb and the rest under the right one, on one held upright there are two rows. */
const STYLE = `#ui .panel:has(.slate){top:auto;bottom:max(1rem,env(safe-area-inset-bottom) + 8px);justify-content:center;padding:0 1rem}#ui:has(.slate) :is(.talk,.toasts){--panel:0px!important}
.slate{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem 1.5rem}.slate>div{display:flex;gap:.4rem}.slate>p{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
#ui .slate .press{min-height:3.4rem}#ui .slate .signs .press{min-width:4.2rem;justify-content:center;padding-right:.6rem}#ui .slate .signs span{font:700 2.3rem/1 var(--big)}#ui .slate .signs .press:not(:active) .turns{color:${CHALK.board}}
#ui .slate .main:not(:disabled){border-color:var(--yellow)}#ui .slate .press:disabled{opacity:1}#ui .slate .press:disabled>*{opacity:.28}.slate .down{border:.32rem solid transparent;border-top:.46rem solid var(--ink);border-bottom:0}
@media(max-width:900px){#ui[data-hands=keys]:has(.slate) .talk{top:calc(2.3rem + var(--goal,0px));bottom:auto}}
@media(max-height:480px){#ui[data-hands=touch] .panel:has(.slate){top:0;bottom:0;padding:0}[data-hands=touch] .slate{position:absolute;inset:0;display:block}
[data-hands=touch] .slate .signs{position:absolute;left:var(--l);bottom:var(--b);display:grid;grid-template-columns:58px 58px;gap:7px}#ui[data-hands=touch]:has(.slate) .talk{right:calc(var(--r) + 122px)}#ui[data-hands=touch] .slate .signs .press{min-width:0;min-height:52px;padding:.2rem 0 .3rem}
[data-hands=touch] .slate .acts{position:absolute;right:var(--r);bottom:var(--b);flex-direction:column;align-items:stretch;gap:7px}#ui[data-hands=touch] .slate .acts .press{min-height:46px;justify-content:center}}
@media(max-aspect-ratio:1/1){#ui[data-hands=touch] .panel:has(.slate){padding:0 var(--l)}[data-hands=touch] .slate{width:100%;flex-direction:column;gap:8px}[data-hands=touch] .slate>div{gap:6px}
#ui[data-hands=touch] .slate .signs .press{flex:1;min-width:0;min-height:56px;padding:.2rem 0 .3rem}#ui[data-hands=touch] .slate .acts .press{flex:1 1 auto;min-height:48px;justify-content:center;padding-inline:.4rem}}`;

export function createSlab(game, board = null, { id = 'slab', x = 0, y = 0, z = 0, face = 0, beside = null, title = 'Στον πίνακα του γερανού', heads = null, on = {} } = {}) {
  const S = stand({ x, y, z }, face), { group } = S, { hero } = game, sin = Math.sin(face), cos = Math.cos(face), TOP = FOOT + H;
  /* He stands before the right half, where no line reaches down to him. */
  const seat = S.world(.95, 0, 1.15), front = S.world(0, 0, .9);
  let stale = true, still = true, holds = false, came = false, leaves = false, work = null, lit = null, desk = null, nod = 0, rests = 0, talked = 0, aim = null, at = null;   /* holds: he has the chalk. came: and stands there. leaves: he is going away from this place. aim: where the next sign comes, and is an ε there now. work: what the board does by itself, and at: the sign it is at then. rests: so long E does not take the chalk up again. talked: so long after a line of talk E is not «Έτοιμο» yet */
  const heard = (what, p = front) => { if (on.heard) on.heard(what, p); else game.sound?.(what, { x: p.x, z: p.z }); };
  const hands = createRules({ on: { changed() { stale = true; }, write: e => on.write?.(leaves ? { ...e, leaves } : e) } });
  group.name = `slab ${id}`;

  /* ---------- What stands still ---------- */
  mat ??= { ...createLook().mat, board: flat(texture(slate(), { repeat: false })) };
  {
    const k = batch(([nx, ny, nz], [a, up, b]) => bake([nx * cos + nz * sin, ny, nz * cos - nx * sin], [x + a * cos + b * sin, y + up]), { whole: true }), add = (s, m = 'plain', tint = '#ffffff', line = true) => k.add(s, mat[m] ?? mat.plain, { tint, line }), out = W / 2 + POST;
    add(block(-W / 2, W / 2, LEDGE, TOP, -.1, 0, { size: 0, skip: 'xXyYz' }), 'board', '#ffffff', false); add(block(-W / 2, W / 2, LEDGE, TOP, -.14, -.06, { size: 1.1, skip: 'xXyYZ' }), 'plank', '#c9a48c', false);
    for (const s of [-1, 1]) {
      const m = s * (W / 2 + POST / 2);
      add(block(m - POST / 2, m + POST / 2, .3, TOP + .3, -.2, .1, { size: 1.1, skip: 'yY' }), 'plank', '#e8c9ae'); add(block(m - .38, m + .38, 0, .5, -.5, .44, { size: 0, skip: 'y' }), 'block');
      add(lying(bar(-.07, .07, -1.24, 1.24, -.07, .07), m, 1.14, -.62, .33), 'plank', '#c9a48c');   /* it leans on this one from behind, and that one stands on the ground */
      for (const up of [FOOT + .12, TOP - .3]) add(bar(m - POST / 2 - .025, m + POST / 2 + .025, up, up + .13, -.225, .125), 'plain', C.iron);
    }
    add(block(-out - .2, out + .2, TOP, TOP + .25, -.23, .13, { size: 1.1 }), 'plank', '#d9b79c'); add(block(-out - .08, out + .08, LEDGE - .17, LEDGE, -.18, .32, { size: 1.1 }), 'plank', '#f0d2b6');
    for (const s of [-1, 1]) add(lying(block(-out - .42, out + .42, -.05, .05, -.4, .4, { size: 1.6 }), 0, TOP + .5, s * .33 - .05, s * .5), 'slate');
    add(bar(-out - .46, out + .46, TOP + .64, TOP + .8, -.13, .03), 'plain', '#5b3f6c');
    add(bar(-W / 2 - .145, -W / 2 - .105, FOOT + .1, TOP, .1, .14), 'plain', C.iron, false);   /* the rail of the hand */
    for (const [a, w, tint] of [[-.35, .2, CHALK.board], [-.02, .13, CHALK.stone]]) add(bar(a, a + w, LEDGE, LEDGE + .05, .16, .21, 'y'), 'plain', tint);
    group.add(k.build({ line: .02 }));
  }

  /* ---------- What moves: the hand that shows the line and the wheel its cord runs over, the light on the line, the chalk, the sponge, and the sign that is being written or wiped off ---------- */
  const hand = moving([[bar(-.13, .16, -.035, .035, 0, .06), C.brass], [bar(-.17, -.09, -.1, .1, -.02, .09), C.brass], [lying(loft([[0, .12], [.24, .012]], 4), .16, 0, .03, 0, 0), C.brass]], .016); hand.position.set(-W / 2 - .12, TOP - .5, .13);
  const wheel = moving([[lying(loft([[-.03, .19], [.03, .19]], 10), 0, 0, 0), C.iron], ...[0, 1, 2].map(i => [placed(bar(-.17, .17, -.022, .022, .03, .055), pose(0, 0, 0, 0, 1, 0, i * Math.PI / 3)), C.brass])], .016); wheel.position.set(-W / 2 - .12, TOP + .13, .17);
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); band.position.z = .006; band.renderOrder = -1; band.name = 'light';
  const tool = (parts, a, up, b, lie) => { const t = moving(parts, .012); t.rest = { x: a, y: up, z: b, lie }; t.position.set(a, up, b); t.rotation.z = lie; return t; };
  const stick = tool([[loft([[0, .022], [.03, .036], [.3, .036]], 6), '#fffdf4']], .45, LEDGE + .04, .19, -Math.PI / 2), sponge = tool([[bar(-.17, .17, -.07, .07, -.04, .05), '#e6b45c']], -1.2, LEDGE + .07, .18, 0);
  const over = new THREE.Group(); over.sign = game.writing({ on: over, at: { x: 0, y: 0, z: .03 }, face: 0, w: .5, h: RH, fine: 150, ink: '#ffffff', draw: () => {} }); over.t = 1; over.visible = false;
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36), 3)), new THREE.PointsMaterial({ color: '#fff8e8', size: .035, transparent: true })); dust.t = 1; dust.visible = false; dust.frustumCulled = false; dust.name = 'dust';
  group.add(hand, wheel, band, stick, sponge, over, dust);

  /* ---------- The lines ---------- */
  let rows = [], size = 1; const leaving = [];
  function row() {
    const g = new THREE.Group(), r = { g, y: 0, s: 1, k: 1, late: 0, open: true, dim: 1, drawn: '' };
    r.sign = game.writing({ on: g, at: { x: RW / 2, y: 0, z: 0 }, face: 0, w: RW, h: RH, fine: hands.lines.length > 4 ? 130 : 180, worn: .14, ink: CHALK.stone, draw: () => {} }); group.add(g);
    return r;
  }
  const head = new THREE.Group(); head.k = 0; head.visible = false; group.add(head);
  head.sign = heads && game.writing({ on: head, at: { x: 1.1, y: 0, z: 0 }, face: 0, w: 2.2, h: .3, fine: 150, worn: .14, draw(p) { heads.forEach((s, i) => p.text(s, i ? FIRST + .02 : .07, .15, { size: .21, ink: CHALK.arrow, align: 'left' })); } });
  /** As large as all of them have room, one under the other, and so that the longest one ends on the slate. */
  function fit() { const long = Math.max(...hands.lines.map(({ body }, i) => { const c = cells(body ?? []); return (hands.pen === i ? c.at(-1) : c.at(-2) ?? c[0]) + WIDER / 2; }), 1); size = Math.min(BIG, (H - .1) / PITCH / Math.max(1, hands.lines.length), (W - EDGE - .1) / long); }
  const pitch = () => PITCH * size, yOf = i => TOP - Math.max(.05, (H - pitch() * rows.length) * .4) - pitch() * (i + .5);
  /** Where a sign of a line stands on the slate: at −1 is left of the arrow. */
  function spot(i, k) { const { body } = hands.lines[i]; return { x: -W / 2 + EDGE + size * (k < 0 ? LEFT : cells(body ?? [])[k]), y: yOf(i), s: size }; }
  const put = p => S.world(p.x, p.y, .2);
  /** cell: the place of the next sign, if he is at this line. gone: a sign that has just been wiped off. */
  function chalk(p, { left, body, open }, cell, gone) {
    const m = RH / 2, c = cells(body ?? []), sign = (s, k, a) => { if (k !== gone) p.text(s, a, m, { size: SIGN, ink: capital(s) ? CHALK.board : CHALK.stone }); }, next = cell ?? (open && body === null ? 0 : MOST);
    if (next < MOST) p.box(c[next] - WIDE / 2 + .01, .04, WIDE - .02, RH - .08, { line: .02, dash: [.065, .05], ink: cell === null ? CHALK.slot : C.hot });
    sign(left, -1, LEFT); p.arrow([[ARROW, m], [ARROW + .38, m]], { line: .036, ink: CHALK.arrow, tip: .15 });
    if (body?.length === 0) sign('ε', 0, c[0]); body?.forEach((s, k) => sign(s, k, c[k]));
  }
  function dress() {
    stale = false; fit();
    const { lines, pen, cell } = hands; aim = pen === null ? null : { ...spot(pen, cell), bare: lines[pen].body?.length === 0 };
    lines.forEach((l, i) => { const r = rows[i], c = pen === i ? cell : null, gone = at?.line === i && at.gone ? at.at : null, now = JSON.stringify([l, c, gone]); r.open = l.open; if (now !== r.drawn) { r.drawn = now; r.sign.draw(p => chalk(p, l, c, gone)); } });
    if (holds) { desk.draw(); if (came) looks(); }
  }
  /** The chalk or the sponge goes to p, { x, y, lie, s }, and is moved a little there, or back to the ledge. */
  function carry(t, p, by, go) {
    const { rest } = t, q = t.position, v = p ? 16 : 7;
    q.set(go(q.x, p ? p.x + by : rest.x, v), go(q.y, p ? p.y + by * .7 : rest.y, v), go(q.z, p ? .08 : rest.z, v));
    t.rotation.set(p && t === stick ? .35 : 0, 0, go(t.rotation.z, p ? p.lie : rest.lie, 9)); t.scale.setScalar(p ? p.s : 1);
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
  function type(s) {
    if (!hands.can(s)) return no();
    const p = [hands.pen, hands.cell]; hands.sign(s); fit(); show(spot(...p), s);
    if (came) hero.act('peck');
  }
  function wipe() { const { pen } = hands, body = hands.lines[pen]?.body; if (!body) return no(); const k = Math.max(0, body.length - 1), p = spot(pen, k), s = body[k] ?? 'ε'; hands.unsign(); show(p, s, true); }
  function done() { if (!hands.whole) return no(); hands.finish(); heard(hands.pen === null ? 'switch' : 'tock'); }
  const other = by => { if (hands.other(by)) heard('tock'); }, leave = () => { hands.write(null); heard('switch'); };
  function write(line) { const was = hands.pen, ok = (line === null || !work) && hands.write(line); if (line === null) settle(); else if (ok && was !== hands.pen) heard('tock'); return ok; }   /* down it goes at any time, also while the lines of Y are still coming */
  function keys() {
    const map = {}, up = () => { leave(); return false; }, go = () => game.ui?.waiting ? false : void (talked > 0 || done()), by = d => () => hands.opens > 1 ? other(d) : up(), both = {};
    let shift = false;
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) map[k] = up;
    hands.letters.forEach((s, i) => { map[`Digit${i + 1}`] = map[`Numpad${i + 1}`] = () => type(s); if (/[a-z]/i.test(s)) (both[`Key${s.toUpperCase()}`] ??= []).push(s); });
    for (const [k, list] of Object.entries(both)) map[k] = () => type(list.find(s => capital(s) === shift) ?? list[0]);
    const shifts = { down() { shift = true; }, up() { shift = false; } };
    return { ...map, ArrowUp: by(-1), ArrowDown: by(1), ArrowLeft: no, ArrowRight: no, KeyZ: wipe, Backspace: wipe, Delete: wipe, KeyE: go, Enter: go, NumpadEnter: go, KeyQ: leave, ShiftLeft: shifts, ShiftRight: shifts };
  }
  /** A finger, or the mouse, on a line of the slate: that is the one he writes. The game does not hear of it, or it would do what E does as well: pull the lever beside him, talk to somebody. */
  function point(e) {
    if (e.button || game.ui?.saying) return;   /* while somebody talks it sends the talk on */
    const lens = game.view.camera, b = e.currentTarget.getBoundingClientRect(), eye = group.worldToLocal(lens.position.clone()), to = group.worldToLocal(new THREE.Vector3((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, .5).unproject(lens)).sub(eye);
    const k = -eye.z / to.z, up = eye.y + to.y * k, i = rows.findIndex((_, i) => Math.abs(up - yOf(i)) < pitch() / 2);
    if (!(k > 0) || Math.abs(eye.x + to.x * k) > W / 2 || up < LEDGE || up > TOP) return;
    e.stopImmediatePropagation();
    if (i >= 0 && i !== hands.pen && !write(i)) no();
  }
  /** He takes the chalk, or puts it down: once in a frame, because the pen leaves one line before it comes to the next. */
  function settle() {
    const now = hands.pen !== null, picture = game.view?.renderer?.domElement;
    if (now === holds) return;
    holds = now; came = false;
    if (now) { desk = createDesk(); game.keys(keys()); picture?.addEventListener('pointerdown', point, true); on.panel?.(); comes(); }
    else { desk = null; rests = REST; game.keys(null); picture?.removeEventListener('pointerdown', point, true); hero.freeze(false); on.panel?.(); }
  }
  async function comes() {
    if (Math.hypot(hero.x - seat.x, hero.z - seat.z) > .3) await game.scene(`to ${id}`, s => s.walk(hero, seat.x, seat.z), { free: true });
    if (holds) { came = true; looks(); hero.freeze('calm'); }
  }
  /** He turns to where the chalk is. */
  function looks() { const p = S.world(aim?.x ?? 0, 0, 0); hero.face(p.x, p.z); }
  function createDesk() {
    const el = (tag, name, ...inside) => { const e = document.createElement(tag); e.className = name; e.append(...inside); return e; }, { letters } = hands, style = document.createElement('style'), said = el('p', ''); style.textContent = STYLE; said.setAttribute('role', 'status');
    const tiles = letters.map((s, i) => { const b = button(s, () => type(s), { key: `Digit${i + 1}` }); b.children[1].classList.toggle('turns', capital(s)); return b; });
    const back = button('Σβήσε ένα', wipe, { key: 'KeyZ' }), go = button('Έτοιμο', done, { key: 'KeyE' }), next = button('Άλλη γραμμή', () => other(1), { key: 'ArrowDown' }), up = button('Άφησέ το', leave, { key: 'KeyQ' });
    next.firstChild.replaceChildren(el('i', 'down')); go.classList.add('main'); delete up.dataset.key;   /* else ui.js would take it away, to where E is */
    const element = el('div', 'slate', style, said, el('div', 'signs', ...tiles), el('div', 'acts', back, go, next, up));
    return { element, draw() { tiles.forEach((b, i) => { b.disabled = !hands.can(letters[i]); }); back.disabled = go.disabled = !hands.whole; next.hidden = hands.opens < 2; const t = spell(hands.lines[hands.pen] ?? { left: '', body: null }); if (said.textContent !== t) said.textContent = t; } };
  }

  /* ---------- What it does by itself ---------- */
  /** One thing at a time, [[what, secs]…]: each happens and then takes so long, or everything at once from the moment that fast() says so → a promise: it is over. What is left of it happens
      in the same moment as soon as somebody wants the next thing, hurries it or leaves the place: nothing of it can come later, over another board. */
  function does(steps, fast = () => false) {
    if (work) goes(true);
    return new Promise(ok => { work = { steps, fast, ok, left: 0 }; goes(); });
  }
  function goes(quick = false) {
    const w = work;
    while (w.steps.length) { const [what, secs] = w.steps.shift(), now = quick || !!w.fast(); what(now); if (!now) return void (w.left = secs); }
    work = at = null; stale = true; w.ok();
  }
  function set(next, { now = false } = {}) {
    if (work) goes(true);
    const old = hands.lines.map((l, i) => ({ r: rows[i], is: spell(l) })), fresh = [];
    hands.set(next); lit = null; settle();   /* whoever was writing begins anew, with the signs of this board */
    rows = hands.lines.map(l => { const i = old.findIndex(o => o.is === spell(l)); if (i >= 0) return old.splice(i, 1)[0].r; const r = row(); fresh.push(r); return r; });
    for (const { r } of old) { r.late = 0; leaving.push(r); }
    fit();
    fresh.forEach((r, i) => { r.y = yOf(rows.indexOf(r)); r.s = size; r.k = 0; r.late = now ? 0 : (old.length || rows.length > fresh.length ? .5 : .1) + i * .28; });
    if (now) { still = true; return Promise.resolve(); }
    return does([[() => {}, fresh.length ? fresh.at(-1).late + .4 : .6]]);
  }
  /** Nobody writes now, and what the board does by itself is over: only then is it known what stands there. */
  function quiet() { hands.write(null); if (work) goes(true); }
  const begins = (line, k) => [now => { at = { line, at: k }; if (!now) heard('tock', put(spot(line, k))); }, .45], all = () => true;
  function rename(from, to, { now = false, fast } = {}) {
    quiet();
    return does(hands.places(from).flatMap(p => [begins(p.line, p.at),
      [now => { if (now) return; at.gone = true; stale = true; show(spot(p.line, p.at), from, true); }, .5],
      [now => { at.gone = false; hands.change(p, to); if (!now) show(spot(p.line, p.at), to); }, .5]
    ]), now ? all : fast);
  }
  /** Line after line: from its end what stands there goes, and then the other comes. */
  function rewrite(fix, { now = false, fast } = {}) {
    quiet();
    const is = b => b?.length === 0 ? ['ε'] : b ?? [], cut = (b, n) => n ? b.slice(0, n) : null, steps = [];
    for (const { line, body } of [fix].flat()) {
      const old = hands.lines[line].body, one = (k, sign, then, gone) => [now => { at = { line, at: k, gone }; const p = gone && spot(line, k); hands.put(line, then); fit(); if (!now) show(p || spot(line, k), sign, gone); }, .5];
      if (is(old).join('') !== is(body).join('')) steps.push(begins(line, Math.max(0, is(old).length - 1)), ...is(old).map((sign, k) => one(k, sign, cut(old, k), true)).reverse(), ...is(body).map((sign, k) => one(k, sign, cut(body, k + 1), false)));
    }
    return does(steps, now ? all : fast);
  }

  /** The whole slate from the front, between what is said and the signs. On the wide side he sees what he builds for: the board lies at the other edge of the picture, or at the thumb, and the lens stands so
      far aside that `beside` comes into the middle of the room that is left. On a phone on its side the thumbs have both sides. */
  function view(w, h) {
    const tall = w <= h, low = !tall && h <= 480, lens = Math.max(Math.tan(LENS.fov * Math.PI / 360), Math.min(1, .62 * h / w)), [top, foot] = tall ? [Math.max(.255, 222 / h), .8] : low ? [.1, .745] : [.215, w < 1000 ? .78 : .9];   /* parts of the screen: here the slate begins, and here it ends */
    const m = Math.min((foot - top) * h / H, w / (W + .68)), near = h / (2 * lens * m), px = beside ? (beside.x - x) * cos - (beside.z - z) * sin : 0, pz = beside ? (beside.x - x) * sin + (beside.z - z) * cos : 0, far = tall ? 0 : Math.sign(px);
    const [edge, free] = (low ? [172, w - 160] : [w * .015, w]).map(v => far < 0 ? w - v : v), end = -far * W / 2;
    /** The lens is d metres before the slate, a of them aside: how far does it turn, and where in the picture is then a point of the ground? */
    const turn = (a, d) => far ? Math.atan((-far * (W / 2 + .4) - a) / d) - Math.atan((edge - w / 2) * 2 * lens / h) : -.05 / d, seen = (x, z, a, d) => w / 2 + Math.tan(Math.atan2(x - a, d - z) - turn(a, d)) * h / (2 * lens);
    let a = 0, d = near, best = Infinity;
    if (far) for (let k = -.34; k < .35; k += .02) {
      let to = near; for (let i = 0; i < 4; i++) { const t = turn(k * to, to); to = (near - end * Math.sin(t)) / (Math.cos(t) - k * Math.sin(t)); }   /* the end that is nearer to the lens is as large as there is room */
      const miss = Math.abs(seen(px, pz, k * to, to) - (seen(far * (W / 2 + POST + .15), 0, k * to, to) + free) / 2); if (miss < best) { best = miss; a = k * to; d = to; }
    }
    const t = turn(a, d), up = TOP - (.5 - top) * h / m;
    return { from: S.world(a, up + .3, d), at: S.world(a + d * Math.tan(t), up, 0), across: 1, talk: 'top' };
  }
  const along = Math.abs(sin) > .7, empty = () => { const i = hands.next(); return i !== null && hands.lines[i].body === null; };   /* what E at the board begins with */
  const slab = {
    id, group, solids: [S.solid(0, -.32, W + 2 * POST + .56, 1.54, TOP + .8, { cam: true })],
    spots: [{ id: `${id}-slab`, x: front.x, z: front.z, y, w: along ? .4 : W - .4, d: along ? W - .4 : .4, reach: 1.35, verb: () => empty() ? 'Γράψε' : 'Άλλαξε', title: () => empty() ? title : `Κανόνα ${title[0].toLowerCase()}${title.slice(1)}`,
      when: () => !work && !holds && rests <= 0 && hands.pen === null && hands.opens > 0, do() { write(); } }],
    set, rename, rewrite, write, view, next: hands.next, panel: () => holds ? desk.element : null,
    get writing() { return hands.pen; }, get lines() { return hands.lines; }, get missing() { return hands.missing; }, get busy() { return !!work; }, rules: hands.rules, text: hands.text,
    load(text) { quiet(); hands.load(text); still = true; return slab; }, lock(yes = true) { hands.lock(yes); settle(); return slab; }, get locked() { return hands.locked; },
    blame(line = null) { if (line !== null && line !== hands.blamed) heard('blame'); hands.blamed = line; return slab; }, hint(line = null) { hands.hinted = line; return slab; },
    shine(line = null) { if (line !== null && line !== lit) heard('tock', rows[line] ? put({ x: -W / 2, y: yOf(line) }) : front); lit = line; return slab; },
    where: line => hands.pen !== null ? null : line === undefined ? S.world(0, SIZE.h + .5, 0) : rows[line] ? S.world(-W / 2 + .3, yOf(line) + .2, .3) : null,
    /** The signs as a player presses them, for the tools: type('a')  wipe()  done()  other(1)  leave() */
    type, wipe, done, other, leave,
    hurry() { if (work) goes(true); still = true; for (const r of rows) r.late = 0; return slab; },
    stop() { leaves = true; hands.write(null); leaves = false; settle(); slab.hurry(); },
    update(dt, time, who = hero) {
      if (work && ((work.left -= dt) <= 0 || work.fast())) goes();
      rests -= dt; talked = game.ui?.waiting ? REST : talked - dt;
      if (came && Math.hypot(who.x - seat.x, who.z - seat.z) > 3) hands.write(null);   /* somebody has taken him away */
      settle(); if (stale) dress();
      const go = (now, to, speed) => still ? to : ease(now, to, dt, speed), blink = pulse(time), { pen, blamed, hinted } = hands, here = pen ?? at?.line ?? lit ?? blamed ?? hinted;
      rows.forEach((r, i) => {
        if (r.late > 0 && (r.late -= dt) <= 0) heard('chalk', put({ x: -W / 2 + .6, y: r.y }));
        r.y = go(r.y, yOf(i), 9); r.s = go(r.s, size, 9); r.dim = go(r.dim, pen === null || r.open ? 1 : PALE, 6); if (r.late <= 0) r.k = go(r.k, 1, 8);
        r.g.position.set(-W / 2 + EDGE, r.y, .012); r.g.scale.setScalar(r.s); r.sign.fade?.(r.k * r.dim);
      });
      if (head.sign) { head.k = go(head.k, rows.length && H - pitch() * rows.length > .9 ? 1 : 0, 6); head.visible = head.k > .02; head.sign.fade?.(head.k); head.scale.setScalar(size); head.position.set(-W / 2 + EDGE, yOf(-.5) + .15 * size, .012); }
      for (const r of [...leaving]) { r.k = still ? 0 : ease(r.k, 0, dt, 9); r.sign.fade?.(r.k); if (r.k < .02) { r.sign.remove(); r.g.removeFromParent(); leaving.splice(leaving.indexOf(r), 1); } }
      /* the light lies on the line that is meant, and the hand stands beside it */
      const r = rows[here], red = here === blamed && !at && lit === null, why = LIGHT[red ? 'blamed' : pen !== null || at ? 'writes' : lit !== null ? 'crane' : 'asked'], beat = pen === null ? blink : 0, glow = band.material, y1 = r ? yOf(here) : hand.position.y;
      if (r) { glow.color.set(why[0]); if (glow.opacity < .02) band.position.y = y1; } glow.opacity = ease(glow.opacity, r ? why[1] - why[2] * beat : 0, dt, 9); band.visible = glow.opacity > .01;
      band.position.y = go(band.position.y, y1, 12); band.scale.set(W - .06, go(band.scale.y, pitch() - .03, 12), 1); hand.position.y = go(hand.position.y, y1, 10); hand.position.x = -W / 2 - .12 + (r && why[2] ? .05 * beat : 0); wheel.rotation.z = hand.position.y * 5;
      /* the chalk: before the next sign, at the sign that is being changed, or on the ledge. The sponge: where something is wiped off. Beside an ε there is nothing to write, only over it */
      nod = Math.max(0, nod - dt * 2.5); if (over.t < 1) over.t = Math.min(1, over.t + dt / (over.off ? .42 : .5));
      const to = pen !== null ? aim : at ? spot(at.line, at.gone ? hands.lines[at.line].body?.length ?? 0 : at.at) : null, rubs = over.off && over.t < 1;   /* while the sponge is at it the chalk waits at the end of the line */
      carry(stick, to && { x: to.x + (to.bare ? .3 : .06) * to.s, y: to.y - .2 * to.s + (pen === null ? 0 : .012 * Math.sin(time * 3)), lie: -.62, s: .6 + .4 * to.s }, !over.off && over.t < .6 ? Math.sin(over.t * 38) * .035 : Math.sin(nod * 22) * .05 * nod, go);
      carry(sponge, rubs && { x: over.position.x, y: over.position.y, lie: .25, s: .7 + .3 * over.s }, rubs ? Math.sin(over.t * 26) * .09 : 0, go);
      if (over.t < 1 || over.visible) { const k = 1 - over.t, s = over.s * (over.off ? 1 : 1 + .3 * k * k); over.visible = k > 0; over.sign.fade?.(k); over.sign.tint(over.off ? '#cfc9ea' : C.hot); over.scale.set(s, s, 1); }
      if (dust.t < 1) { dust.t = Math.min(1, dust.t + dt / .6); dust.visible = dust.t < 1; dust.material.opacity = 1 - dust.t; const a = dust.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - dt * (.35 + (i % 5) * .16) * (.4 + dust.t)); a.needsUpdate = true; }
      still = false;
    }
  };
  if (board) set(board, { now: true });
  return slab;
}

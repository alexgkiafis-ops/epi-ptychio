/* What lies on the desks of the class, what whoever is awake is busy with, and what the awards bring. Also stand-ins for whoever src/people
   cannot make: somebody in a hood, with two eyes in the dark of it, who does not move. All of it is part of the furniture.
     pictures()                  what they and their things are painted with, to go on the room's sheet
     THINGS, thing(put, at, name, M)   one thing on a desk, a name from LAID in seats.js. M: where it lies, on the top of the desk
     sitter(put, at, seat, M)    adds a stand-in. put(shape, { at, tint, line }): into the room's batch. at: the sheet. M: where the chair
                                 stands, facing the desk. Everything below is in that space: x to its left, z ahead, the floor at 0
     award(put, at, kind, M)     a cup, a frame, a plant or a rosette, standing or hanging at M */
import { fill } from '../../../engine/paint.js';
import { loft, pose, shape } from '../../../engine/shapes.js';
import { TAU, card, crate, join, mix, paint, part, pipe, tones, wear, write } from '../../../world/kit.js';
import { C } from '../../../world/palette.js';

const DESK = .76, HIP = .5, SHOULDER = .47, DARK = '#1c1826';

/* ---------- Pictures ---------- */

export function pictures() {
  const P = {}, K = ['#8f8a94', '#b9b4bc', '#dcd8dc', '#f4f1f0'];
  /* cloth, pale, so that every one of them can have a colour of its own */
  P.knit = paint(16, 16, K, (g, w, h) => { fill(g, w, h, K[3], K[2], K[2], K[1]); g.fillStyle = K[1]; for (let y = 3; y < h; y += 4) g.fillRect(0, y, w, 1); g.fillStyle = K[0]; g.fillRect(0, h - 2, w, 2); }, { grain: 7 });
  const eyes = (name, draw) => { P[name] = paint(20, 14, [DARK, '#2c2638', '#fff6d8', '#ffd45e', '#0c0a10'], (g, w, h) => { fill(g, w, h, '#2c2638', DARK, DARK); g.fillStyle = '#fff6d8'; draw(g); }, { grain: 3 }); };
  eyes('eyes', g => { for (const x of [4, 12]) { g.fillRect(x, 4, 4, 5); g.fillStyle = '#0c0a10'; g.fillRect(x + 1.5, 5.5, 1.6, 2.6); g.fillStyle = '#fff6d8'; } });
  eyes('shut', g => { for (const x of [4, 12]) g.fillRect(x, 7.4, 4, 1.1); });
  eyes('down', g => { for (const x of [4, 12]) { g.fillRect(x, 6, 4, 4); g.fillStyle = '#0c0a10'; g.fillRect(x + 1.2, 8, 1.6, 2); g.fillStyle = '#fff6d8'; } });
  eyes('wide', g => { for (const x of [3.4, 11.6]) { g.fillRect(x, 3, 5, 6.4); g.fillStyle = '#0c0a10'; g.fillRect(x + 1.8, 5, 1.5, 2); g.fillStyle = '#fff6d8'; } });
  eyes('side', g => { for (const x of [4, 12]) { g.fillRect(x, 4.6, 4, 4); g.fillStyle = '#0c0a10'; g.fillRect(x + 2.5, 5.4, 1.5, 2.4); g.fillStyle = '#fff6d8'; } });
  eyes('lit', g => { g.fillStyle = '#8fb8e8'; g.fillRect(2, 9, 16, 5); g.fillStyle = '#fff6d8'; for (const x of [4, 12]) { g.fillRect(x, 6, 4, 4); g.fillStyle = '#0c0a10'; g.fillRect(x + 1.2, 8, 1.6, 2); g.fillStyle = '#fff6d8'; } });
  const J = tones('#44506e', .6, .8, 1, 1.2);
  P.jeans = paint(8, 8, J, (g, w, h) => { fill(g, w, h, J[3], J[2], J[1]); g.fillStyle = J[0]; g.fillRect(6, 0, 1, h); }, { grain: 8 });
  P.shoe = paint(12, 8, ['#ffffff', '#d8d4cc', '#a09a92', C.red], (g, w, h) => { fill(g, w, h, '#ffffff', '#d8d4cc'); g.fillStyle = '#a09a92'; g.fillRect(0, h - 2, w, 2); g.fillStyle = C.red; g.fillRect(0, 2, w, 1.2); }, { grain: 4 });
  const paper = ['#f6f1e4', '#e4dcc8', '#9fb0d0', '#c0584a', C.ink];
  P.page = paint(14, 18, paper, (g, w, h) => { fill(g, w, h, '#f6f1e4', '#f6f1e4', '#e4dcc8'); g.fillStyle = '#9fb0d0'; for (let y = 4; y < h - 1; y += 3) g.fillRect(1, y, w - 2, .8); g.fillStyle = '#c0584a'; g.fillRect(3, 0, .8, h); g.fillStyle = C.ink; g.fillRect(4.6, 4, 6, 1); g.fillRect(4.6, 7, 7.4, 1); g.fillRect(4.6, 10, 4, 1); }, { grain: 4 });
  const B = tones('#9a3c34', .6, .85, 1, 1.25);
  P.cover = paint(14, 18, [...B, '#f2dc7a'], (g, w, h) => { fill(g, w, h, B[3], B[2], B[1]); g.fillStyle = B[0]; g.fillRect(0, 0, 2, h); g.fillStyle = '#f2dc7a'; g.fillRect(4, 10.6, 8, 2.4); g.fillRect(5, 5, 6, 1); g.fillRect(5, 14.4, 4, .9); }, { grain: 6 });
  P.spines = paint(16, 12, ['#9a3c34', '#3f6a8f', '#5f8a4a', '#d9b048', '#e4dcc8', '#5a3a6a', C.ink], (g, w, h) => { ['#3f6a8f', '#d9b048', '#9a3c34', '#5f8a4a', '#5a3a6a', '#3f6a8f'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 2, w, 2); g.fillStyle = '#e4dcc8'; g.fillRect(3 + i % 3 * 2, i * 2 + .6, 5, .7); }); }, { grain: 3 });
  P.cup = paint(8, 12, ['#f4efe2', '#d8d0bc', '#6a4a32', '#3f8a5c', '#2a5a3c'], (g, w, h) => { fill(g, w, h, '#f4efe2', '#d8d0bc'); g.fillStyle = '#6a4a32'; g.fillRect(0, 5, w, 7); g.fillStyle = '#3f8a5c'; g.fillRect(0, 3, w, 2.4); g.fillStyle = '#2a5a3c'; g.fillRect(0, 5, w, .7); }, { grain: 4 });
  P.playing = paint(8, 10, ['#f6f1e4', '#d8d0bc', '#c0392f', '#2f4f9a'], (g, w, h) => { g.fillStyle = '#f6f1e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f4f9a'; g.fillRect(1, 1, w - 2, h - 2); g.fillStyle = '#f6f1e4'; for (let y = 2; y < h - 2; y += 2) for (let x = 2 + y % 4 / 2; x < w - 2; x += 2) g.fillRect(x, y, 1, 1); g.fillStyle = '#c0392f'; g.fillRect(3, 4, 2, 2); }, { grain: 2 });
  /* the tape of a machine: ▷ first, then what has been written, then blanks for ever */
  P.tape = paint(64, 8, ['#f6f1e4', '#d8d0bc', '#8f8778', C.ink], (g, w, h) => { fill(g, w, h, '#f6f1e4', '#d8d0bc'); g.fillStyle = '#8f8778'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); g.fillRect(0, 0, w, 1); g.fillRect(0, h - 1, w, 1); },
    { grain: 3, after: g => { g.fillStyle = C.ink; for (const [x, y] of [[2, 2], [2, 3], [3, 3], [2, 4], [3, 4], [4, 4], [2, 5], [3, 5], [2, 6]]) g.fillRect(x, y - 1, 1, 1); ['α', 'β', 'β', 'α'].forEach((c, i) => write(g, c, 10 + i * 8, 1, C.ink)); for (let x = 42; x < 64; x += 8) g.fillRect(x, 5, 4, 1); } });
  P.phone = paint(6, 10, ['#14141c', '#8fb8e8', '#d8ecff'], (g, w, h) => { g.fillStyle = '#14141c'; g.fillRect(0, 0, w, h); fill(g, w, h, '#d8ecff', '#8fb8e8'); g.fillRect(1, 1, w - 2, h - 2); }, { grain: 3 });
  const G = tones('#d9a938', .55, .8, 1, 1.3);
  P.gold = paint(8, 12, G, (g, w, h) => { fill(g, w, h, G[3], G[2], G[1], G[2]); g.fillStyle = G[3]; g.fillRect(1.4, 0, 1.4, h); g.fillStyle = G[0]; g.fillRect(6, 0, 2, h); }, { grain: 6 });
  P.diploma = paint(20, 14, ['#f6f1e4', '#e4dcc8', '#c0392f', '#8f8778', '#d9a938'], (g, w, h) => { fill(g, w, h, '#f6f1e4', '#e4dcc8'); g.fillStyle = '#8f8778'; for (const [y, a, b] of [[3, 5, 15], [5.4, 3, 17], [7.4, 4, 16]]) g.fillRect(a, y, b - a, .9); g.fillStyle = '#c0392f'; g.beginPath(); g.arc(15, 10.4, 2, 0, TAU); g.fill(); g.fillStyle = '#d9a938'; g.fillRect(3, 10, 7, 1); }, { grain: 3 });
  const T = tones('#b8643a', .6, .85, 1, 1.2);
  P.pot = paint(8, 8, T, (g, w, h) => { fill(g, w, h, T[3], T[2], T[1]); g.fillStyle = T[0]; g.fillRect(0, 1.6, w, 1); }, { grain: 6 });
  const L = tones(C.leaf, .7, 1, 1.3);
  P.leaf = paint(8, 12, L, (g, w, h) => { fill(g, w, h, L[2], L[1], L[0]); g.fillStyle = L[0]; g.fillRect(3.6, 0, .9, h); }, { grain: 8 });
  P.ribbon = paint(12, 12, ['#2f4f9a', '#4a70c8', '#f2dc7a', '#1f3470'], (g, w, h) => { g.fillStyle = '#4a70c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3470'; g.fillRect(0, 0, w, 1.4); g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = '#f2dc7a'; g.beginPath(); g.arc(6, 6, 2.6, 0, TAU); g.fill(); }, { grain: 4 });
  return P;
}

/* ---------- Shapes ---------- */

const ball = (r, sides = 6) => loft([[-r, r * .3], [-r * .55, r * .86], [0, r], [r * .55, r * .86], [r, r * .3]], sides);
/** A flat eight-sided picture that faces +z. */
const oval = (rx, ry, [u0, v0, u1, v1]) => shape(tri => {
  const p = i => { const a = i / 8 * TAU; return [Math.cos(a) * rx, Math.sin(a) * ry, 0, (u0 + u1) / 2 + Math.cos(a) * (u1 - u0) / 2, (v0 + v1) / 2 + Math.sin(a) * (v1 - v0) / 2]; };
  for (let i = 0; i < 8; i++) tri([0, 0, 0, (u0 + u1) / 2, (v0 + v1) / 2], p(i), p(i + 1));
}, { flat: true });
const moved = (m, x, y, z) => { const e = m.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };

/* What each is busy with. lean: the back, forwards. turn: the chest, to its left. head: [nod, turn, tilt]. L, R: where the hands
   are. eL, eR: where the elbows are pushed to, from halfway. eyes: a picture. things(put, at): what is on the desk or in a hand.
   held: its things are in the hands, so somebody from src/people brings them along (look.extras) and these are left out. */
const UP = [0, -.1, -.05];
export const BUSY = {
  sleep: { lean: 1.02, head: [.3, .9, .3], L: [.2, DESK + .05, .56], R: [-.16, DESK + .05, .5], eyes: 'shut' },
  write: { lean: .38, head: [.5, -.1, 0], L: [.2, DESK + .03, .46], R: [-.1, DESK + .06, .42], eyes: 'down',
    things(put, at) { put(card([-.13, DESK + .004, .32], [.13, DESK + .004, .32], [.13, DESK + .004, .62], [-.13, DESK + .004, .62], at.page), { at: pose(-.02, 0, 0, .12) }); put(wear(loft([[0, .008], [.15, .008]], 3), at.spines), { at: pose(-.1, DESK + .06, .42, 0, 1, .9, .5) }); } },
  read: { held: true, lean: .1, head: [.18, 0, 0], L: [.15, .97, .34], R: [-.15, .97, .34], eyes: 'eyes',
    /* the title is on the side that the blackboard sees, and it is the wrong way up */
    things(put, at) { put(crate(-.15, .15, -.2, .2, -.012, .012, { Z: [at.cover[2], at.cover[3], at.cover[0], at.cover[1]], z: at.page, all: part(at.page, 0, 0, .3, 1) }), { at: pose(0, 1, .36, 0, 1, -.3), line: true }); } },
  /* an open book on the desk, and it is still at its first page */
  page: { lean: .3, head: [.5, 0, 0], L: [.2, DESK + .04, .44], R: [-.2, DESK + .04, .44], eyes: 'down',
    things(put, at) { const M = pose(0, DESK, .52, -.08); THINGS.open((s, o = {}) => put(s, { ...o, at: o.at ? M.clone().multiply(o.at) : M }), at); } },
  hand: { lean: -.02, head: [-.12, 0, 0], L: [.17, DESK + .04, .4], R: [-.24, 1.74, .04], eR: [-.04, .12, .02], eyes: 'wide' },
  think: { lean: .2, turn: .28, head: [-.08, .75, -.16], L: [.2, DESK + .04, .42], R: [-.02, 1.09, .23], eR: [-.1, -.16, .1], eyes: 'side' },
  phone: { held: true, lean: .3, head: [.8, 0, 0], L: [.07, .64, .3], R: [-.07, .64, .3], eyes: 'lit',
    things(put, at) { put(crate(-.04, .04, -.07, .07, -.006, .006, { z: at.phone, all: part(at.phone, 0, 0, .15, .1) }), { at: pose(0, .66, .31, 0, 1, -1.05) }); } },
  coffee: { held: true, lean: .04, head: [.1, 0, 0], L: [.2, DESK + .04, .42], R: [-.12, 1.02, .3], eyes: 'eyes',
    things(put, at) { put(wear(loft([[0, .036], [.14, .046], [.15, .03]], 6), at.cup), { at: pose(-.12, .97, .3), line: true }); put(wear(loft([[.13, .007], [.3, .007]], 3), at.shoe), { at: pose(-.12, .97, .3, 0, 1, .3, .1) }); } },
  cards: { lean: .3, head: [.42, 0, 0], L: [.17, 1, .42], R: [-.12, .9, .46], eyes: 'wide',
    things(put, at) {
      const tent = (x, y, z) => { for (const s of [-1, 1]) put(card([-.04, 0, 0], [.04, 0, 0], [.04, .11, 0], [-.04, .11, 0], at.playing, true), { at: pose(x, y, z + s * .03, 0, 1, -s * .28) }); };
      const floor = (x, y, z) => put(card([-.045, 0, -.05], [.045, 0, -.05], [.045, 0, .05], [-.045, 0, .05], at.playing, true), { at: pose(x, y, z, .2) });
      for (const x of [-.1, 0, .1]) tent(x, DESK, .56);
      for (const x of [-.05, .05]) { floor(x, DESK + .108, .56); tent(x, DESK + .11, .56); }
      floor(0, DESK + .218, .56); tent(0, DESK + .22, .56);
    } },
  tower: { lean: .05, head: [-.06, 0, 0], L: [.23, DESK + .04, .4], R: [-.23, DESK + .04, .4], eyes: 'eyes',
    things(put, at) { for (let i = 0; i < 7; i++) put(crate(-.11, .11, 0, .06, -.15, .15, { all: part(at.spines, 0, (i % 6) / 6, 1, (i % 6 + 1) / 6), Y: at.cover }), { at: pose(.02 * Math.sin(i * 2.1), DESK + i * .06, .54, .3 * Math.sin(i * 1.7)), line: i % 3 === 0 }); } },
  /* it runs across the desk, over the far edge and away along the floor */
  tape: { lean: .22, head: [.45, .15, 0], L: [.2, DESK + .07, .44], R: [-.1, DESK + .06, .44], eyes: 'down',
    things(put, at) {
      const w = .04, y = DESK + .006, run = [[.34, y], [.722, y], [.76, y - .1], [.77, .03], [1.5, .012]], cut = [0, .28, .36, .8, 1];
      put(join(...run.slice(1).map(([z, h], i) => { const [z0, h0] = run[i]; return card([.12 - w, h0, z0], [.12 + w, h0, z0], [.12 + w, h, z], [.12 - w, h, z], part(at.tape, cut[i], 0, cut[i + 1], 1), true); })), {});
    } },
  back: { lean: -.34, head: [-.3, 0, 0], L: [.2, 1.17, -.3], R: [-.2, 1.17, -.3], eL: [.2, .12, .1], eR: [-.2, .12, .1], eyes: 'shut' },
  draw: { lean: .56, turn: -.2, head: [.3, -.5, .25], L: [.1, 1.02, .34], eL: [.12, -.18, .08], R: [-.3, DESK + .05, .64], eyes: 'down',
    things(put, at) { put(wear(loft([[0, .012], [.07, .012]], 4), at.page), { at: pose(-.33, DESK + .04, .68, .4, 1, 1.2) }); } }
};

/** seat: { doing, colour }. M: the chair's place on the floor, looking at the desk. */
export function sitter(put, at, seat, M) {
  const o = BUSY[seat.doing] ?? BUSY.write, cloth = seat.colour ?? '#8f9ab8', pale = mix(cloth, '#ffffff', .4);
  const add = (s, more = {}) => put(s, { ...more, at: more.at ? M.clone().multiply(more.at) : M });
  const T = pose(0, HIP, .02, o.turn ?? 0, 1, o.lean ?? 0), [nod, look, tilt] = o.head ?? [0, 0, 0];
  /* legs under the desk, feet on the floor */
  for (const s of [-1, 1]) {
    add(pipe([[s * .09, HIP - .02, 0, .07], [s * .1, HIP - .03, .36, .06], [s * .1, .1, .4, .05]], 5, at.jeans, { ends: [null, null] }));
    add(crate(s * .1 - .05, s * .1 + .05, 0, .09, .32, .56, { all: at.shoe }), { line: true });
  }
  add(wear(loft([[-.06, .17, .14], [.12, .2, .15], [.34, .2, .14], [SHOULDER, .17, .12], [SHOULDER + .06, .09, .08]], 8), at.knit), { at: T, tint: cloth, line: true });
  /* the hood, and what looks out of it */
  const H = T.clone().multiply(pose(0, SHOULDER + .03, .01, look, 1, nod, tilt));
  add(wear(loft([[0, .1, .1], [.07, .17, .17, 0, .01], [.18, .19, .2, 0, .01], [.29, .16, .17], [.35, .07, .08, 0, -.02]], 8), at.knit), { at: H, tint: cloth, line: true });
  add(oval(.115, .095, at[o.eyes ?? 'eyes']), { at: H.clone().multiply(pose(0, .17, .195, 0, 1, -.08)) });
  /* arms: shoulder, elbow, hand */
  for (const [s, hand, push] of [[1, o.L, o.eL], [-1, o.R, o.eR]]) {
    const a = moved(T, s * .2, SHOULDER - .03, 0), e = push ?? UP, mid = [(a[0] + hand[0]) / 2 + (push ? e[0] : s * .05), (a[1] + hand[1]) / 2 + e[1], (a[2] + hand[2]) / 2 + e[2]];
    add(pipe([[...a, .06], [...mid, .052], [...hand, .045]], 5, at.knit, { ends: [null, null] }), { tint: cloth, line: true });
    add(wear(ball(.055, 5), at.knit), { at: pose(...hand), tint: pale, line: true });
  }
  o.things?.(add, at, o);
}

/* ---------- What lies on a desk ---------- */

const closed = (put, at, y, turn, k = 0) => put(crate(-.11, .11, y, y + .04, -.15, .15, { all: part(at.spines, 0, k / 6, 1, (k + 1) / 6), Y: at.cover }), { at: pose(0, 0, 0, turn), line: true });
export const THINGS = {
  /* a pencil case with its zip open */
  case(put, at) { put(wear(loft([[-.1, .012], [-.085, .034], [.085, .034], [.1, .012]], 5), at.knit), { at: pose(0, .034, 0, .3, 1, 0, Math.PI / 2), tint: '#c0584a', line: true }); put(wear(loft([[0, .008], [.15, .008]], 3), at.spines), { at: pose(.07, .012, .07, -.5, 1, 0, Math.PI / 2) }); },
  /* what was being written, and the pen that fell out of the hand */
  notes(put, at) { put(card([-.13, .004, -.15], [.13, .004, -.15], [.13, .004, .15], [-.13, .004, .15], at.page), {}); put(wear(loft([[0, .008], [.15, .008]], 3), at.spines), { at: pose(.17, .012, -.02, .7, 1, 0, Math.PI / 2) }); },
  book(put, at) { closed(put, at, 0, .2, 2); },
  books(put, at) { closed(put, at, 0, .12, 0); closed(put, at, .04, -.2, 3); },
  /* open at page one */
  open(put, at) { put(crate(-.16, .16, 0, .012, -.12, .12, { all: part(at.cover, 0, 0, .15, 1), Y: null }), { line: true }); for (const s of [-1, 1]) put(card([s * .155, .02, -.11], [s * .01, .014, -.11], [s * .01, .014, .11], [s * .155, .02, .11], at.page, true), {}); },
  cup(put, at) { put(wear(loft([[0, .036], [.14, .046], [.15, .03]], 6), at.cup), { line: true }); },
  /* a frappé that has been there since the break: cup, lid, straw */
  frappe(put, at) { for (const [rows, tint, r] of [[[[0, .034], [.13, .045]], '#b98a5a', 0], [[[.13, .045], [.165, .043], [.165, .001]], '#f2e6d2', 0], [[[.16, .008], [.25, .008]], '#d8674a', .012]]) put(wear(loft(rows, 7), at.plain ?? at.knit), { at: pose(r, 0, 0), tint, line: !r }); },
  /* face up, and somebody has just written to her */
  phone(put, at) { put(crate(-.04, .04, 0, .012, -.07, .07, { Y: at.phone, all: part(at.phone, 0, 0, .15, .1) }), { lit: false, line: true }); }
};
export function thing(put, at, name, M) { THINGS[name]?.((s, o = {}) => put(s, { ...o, at: o.at ? M.clone().multiply(o.at) : M }), at); }

/* ---------- What awards bring ---------- */

export function award(put, at, kind, M) {
  const add = (s, more = {}) => put(s, { ...more, at: more.at ? M.clone().multiply(more.at) : M });
  if (kind === 'frame') {
    add(crate(-.24, .24, -.18, .18, 0, .03, { all: part(at.gold, 0, 0, 1, .3), Z: null }), { line: true });
    add(card([-.2, -.14, .031], [.2, -.14, .031], [.2, .14, .031], [-.2, .14, .031], at.diploma));
  } else if (kind === 'rosette') {
    add(oval(.14, .14, at.ribbon), { at: pose(0, 0, .02) });
    for (const s of [-1, 1]) add(card([-.04, -.3, .01], [.04, -.3, .01], [.04, 0, .01], [-.04, 0, .01], part(at.ribbon, 0, 0, .3, 1)), { at: pose(s * .05, -.08, 0, 0, 1, 0, s * .22) });
  } else if (kind === 'plant') {
    add(wear(loft([[0, .07], [.13, .1], [.15, .1]], 6), at.pot), { line: true });
    for (let i = 0; i < 5; i++) add(wear(loft([[0, .012, .03], [.12, .012, .05], [.26, .004, .01]], 3), at.leaf), { at: pose(0, .13, 0, i * 1.26, 1, .5 + (i % 2) * .3) });
  } else {
    add(wear(join(loft([[0, .09], [.03, .09], [.05, .03], [.14, .025], [.17, .07], [.3, .11], [.31, .1]], 6), loft([[.19, .015, .03, .13, 0], [.27, .015, .03, .13, 0]], 4), loft([[.19, .015, .03, -.13, 0], [.27, .015, .03, -.13, 0]], 4)), at.gold), { line: true });
  }
}

/* Whoever is met on the way through the doors (docs/places/opening.md, 7). Only Argyris so far: a tortoise, the first who got stuck.

   argyris(more) → { id, name, voice, model }    to spread into game.actor({ ...argyris(), x, z }). Thick glasses, a pencil taped to the side
                                                 of his head, on his shell the stamps of the exams he has been to. `more` goes over his looks
   book() → THREE.Group                          the one he reads, open at page 1, for actor.carry()
   cargo() → THREE.Group                         his desk upside down with him inside his shell, as the pigeon carries it on its head: lengthwise,
                                                 .45 wide, 1.2 long, under .8 high. Origin on the floor under its middle, his face towards +z.
                                                 One and the same object every time */
import { flat, batch } from '../../../engine/batch.js';
import { pose } from '../../../engine/shapes.js';
import { fill } from '../../../engine/paint.js';
import { card, lens, stick, tube } from '../../../people/form.js';
import { person } from '../../../people/people.js';
import { furniture } from '../../../world/desks.js';
import { centred, crate, pack, paint, pipe, tones, wear } from '../../../world/kit.js';
import { PEOPLE } from './lines.js';

const LOOK = {
  species: 'tortoise', build: ['short', { tall: 1.24, round: .85, legs: .27 }], top: ['vest', '#5b6a8a', '#e8d6b0'], bottom: ['trousers', '#4a4038'], shoes: ['slippers', '#7a3a2c', '#e8d6b0'],
  extras: ['glasses'], frames: '#2a2430', marks: ['bags'], face: { lids: .58, frown: -.1 }, style: { bounce: .3, swing: .3 }
};

/* which, where round the shell (.5 is its top), how far along from the tail, how crooked */
const STAMPS = [['june', .5, .42, .2], ['sept', .39, .5, -.25], ['feb', .62, .46, .1], ['june', .5, .16, -.12]];

let kit = null;
function pictures() {
  if (kit) return kit;
  const S = tones('#6a7a3a', .5, .75, 1, 1.25), P = {}, INK = ['#a8332c', '#2f4f96', '#3a7a4a'];
  P.shell = paint(64, 32, [...S, '#c8b86a', ...INK], (g, w, h) => {
    fill(g, w, h, S[3], S[2], S[1]);
    g.strokeStyle = '#c8b86a'; g.lineWidth = 1.4;
    for (let y = 0; y < h; y += 10) for (let i = -1; i < 7; i++) g.strokeRect(i * 10 + (y % 20 ? 5 : 0), y, 10, 10);
  }, { grain: 8 });
  for (const [name, text, ink] of [['june', 'ΙΟΥΝ', INK[0]], ['sept', 'ΣΕΠ', INK[1]], ['feb', 'ΦΕΒ', INK[2]]]) P[name] = paint(32, 16, ['#e8dfc0', ink], (g, w, h) => { g.fillStyle = '#e8dfc0'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeRect(1.4, 1.4, w - 2.8, h - 2.8); }, { grain: 3, after: g => centred(g, text, 16, 2, ink, { size: 12, weight: 700 }) });
  P.skin = paint(16, 16, tones('#a3ab5e', .7, 1, 1.2), (g, w, h) => fill(g, w, h, '#b9c070', '#a3ab5e', '#7d8446'), { grain: 5 });
  P.dark = paint(8, 8, ['#2a2430', '#4a4256'], (g, w, h) => fill(g, w, h, '#4a4256', '#2a2430', '#2a2430'), { grain: 4 });
  P.glass = paint(12, 12, ['#dff0ea', '#ffffff', '#2a2430', '#a3ab5e'], (g, w, h) => { g.fillStyle = '#dff0ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#a3ab5e'; g.fillRect(0, 0, w, 4); g.fillStyle = '#2a2430'; g.fillRect(4, 4, 4, 5); g.fillStyle = '#ffffff'; g.fillRect(2, 5, 1.4, 3); }, { grain: 4 });
  P.book = paint(16, 16, ['#8a2238', '#f1e9d0', '#c8b890'], (g, w, h) => { g.fillStyle = '#8a2238'; g.fillRect(0, 0, w, h); g.fillStyle = '#f1e9d0'; g.fillRect(2, 3, w - 4, 4); }, { grain: 5 });
  P.page = paint(16, 12, ['#f1e9d0', '#8a7a5a'], (g, w, h) => { g.fillStyle = '#f1e9d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#8a7a5a'; for (let y = 2; y < h - 1; y += 2) g.fillRect(2, y, w - 4 - (y % 3) * 2, .7); }, { grain: 4 });
  P.pencil = paint(8, 16, ['#e8b21e', '#d98aa0', '#2a2430'], (g, w, h) => { g.fillStyle = '#e8b21e'; g.fillRect(0, 0, w, h); g.fillStyle = '#d98aa0'; g.fillRect(0, 0, w, 3); g.fillStyle = '#2a2430'; g.fillRect(0, h - 2, w, 2); }, { grain: 4 });
  const S2 = pack(P, 128);
  return kit = { at: S2.at, material: flat(S2.map) };
}

export function argyris(more) {
  const model = person({ ...LOOK, ...more }), { at, material } = pictures(), { T, br, rz, S } = model.measures;
  const extra = (joint, put, line = .008) => { const b = batch(); put(b); joint.add(b.build({ line })); };
  /* The pencil sits where he taped it, and the stamps where they fell: on the shell that wear.js gives every tortoise. */
  extra(model.joints.head, b => b.add(pipe([[S * .35, S * .44, -S * .2, S * .035], [S * .37, S * .56, S * .34, S * .035]], 4, at.pencil, { smooth: false }), material, { line: true }));
  const shell = tube([[-rz * 1.5, br * .2, T * .12], [-rz * 1.2, br * .82, T * .4], [-rz * .5, br * 1.12, T * .56]], 8, { axis: 'z', spin: .5 }), seat = pose(0, T * .48, -rz * .2);
  extra(model.joints.chest, b => STAMPS.forEach(([name, a, v, turn], i) => b.add(wear(card(T * .34, T * .17), at[name]), material, { at: seat.clone().multiply(stick(shell.at(a, v), .008 + i * .002, { turn })) })));
  return { id: 'argyris', name: PEOPLE.argyris.name, voice: PEOPLE.argyris.voice, model };
}

export function book() {
  const { at, material } = pictures(), b = batch();
  for (const s of [-1, 1]) b.add(crate(-.115, .115, 0, .022, -.085, .085, { all: at.book, Y: at.page }), material, { at: pose(s * .11, .02, 0, 0, 1, 0, s * .22), line: true });
  return b.build({ line: .008 });
}

let load = null;
export function cargo() {
  if (load) return load;
  const F = furniture(), { at, material } = pictures(), b = batch(n => { const k = .72 + .28 * Math.max(0, n[1]); return [k, k, k]; }), turned = pose(0, .76, 0, Math.PI / 2, 1, Math.PI);
  b.add(F.desk.wood, F.material, { at: turned, line: true }); b.add(F.desk.legs, F.material, { at: turned });
  /* What sticks out: the shell, the glasses on the edge of it, and the book, still open at page 1. The top of the desk is the floor now: y .05. */
  b.add(wear(tube([[-.4, .1, .06, 0, .06], [-.3, .185, .24, 0, .06], [0, .205, .42, 0, .06], [.26, .19, .3, 0, .06], [.38, .13, .16, 0, .06]], 8, { axis: 'z', spin: .5 }), at.shell), material, { line: true });
  b.add(wear(tube([[0, .1, .08], [.12, .09, .07]], 6, { axis: 'z', spin: .5 }), at.skin), material, { at: pose(0, .15, .34), line: true });
  for (const s of [-1, 1]) {
    b.add(wear(lens(.062, .062, 8, .012, .012), at.dark), material, { at: pose(s * .068, .2, .462) });
    b.add(wear(lens(.05, .05, 8, .014, .004), at.glass), material, { at: pose(s * .068, .2, .47) });
  }
  b.add(crate(-.13, .13, 0, .03, -.09, .09, { all: at.book }), material, { at: pose(0, .115, .545, 0, 1, .5), line: true });
  load = b.build({ line: .014 });
  return load;
}

/* The five drawings of the Κάμπος (docs/places/plain.md, 2 and 3), ready to be laid: where every circle stands, its loop, the post. Plain data, so test/land-plain.test.js holds each
   of them against src/theory. x to the right and y down for whoever reads the drawing, in metres from the middle of its ground: the same numbers whichever way he looks.

     placed(ENTRY, room.floors.signalIn)   → the machine for createDiscs, createFloor, createMany or createCounter: x, y of its circles are x, z of the world, and so is its post. The
                 ground { x0, x1, z0, z1, face } only says where the middle is and which way one looks. Its post has room under both lamps for the words of five small trains (rows)
     ENTRY       for createDiscs: which trains come in. p0 is there, p1 to p5 are empty. NAMES: what its circles are called. IN: what it has to be in the end
     meaning(text)      what somebody has built there, from its text(): { clear: 'p0', cargo: 'p2' | null, mess: 'p4' | null }
     exitOf(text)       for createMany: the same drawing, circle for circle where he has put them at the entry, with the new start on one of the places that are left. Its circles are
                 called clear cargo mess fresh. TURNS: the two arrows that are to be turned round. OUT: what it has to be in the end
     SILO MOUNTAIN      for createFloor, side by side, the same drawing. MOUNTAIN with yours: { finals: true }: it begins without double circles, and its finals say what is right
     COUNTER     for createCounter */
import { SLIP } from './plan.js';
const AB = ['a', 'b'], N = Math.PI, S = 0;

/* ---------- The signal: the way in ---------- */
export const NAMES = { clear: 'Χωρίς φορτίο', cargo: 'Με φορτίο', mess: 'Λάθος σειρά' };
export const IN = { alphabet: AB, states: ['clear', 'cargo', 'mess'], start: 'clear', finals: ['clear', 'cargo'], moves: [['clear', 'a', 'cargo'], ['clear', 'b', 'clear'], ['cargo', 'a', 'cargo'], ['cargo', 'b', 'mess'], ['mess', 'a', 'mess'], ['mess', 'b', 'mess']] };
/* Two rows, the lower one half a step further. Whichever two of the five empty places he picks: the arrows are straight and cross nothing, and every name has a place of its own,
   also when he lays something wrong (test/land-plain.test.js tries all of it). The loops look outwards, the names inwards, and the tiles of the missing arrows lie where the least
   of what may come runs over them. */
const X = 4.5, Y = 2, W = 5.51, up = { loop: 0, side: 'down', stubs: { a: 0, b: 75 } }, low = { loop: 180, side: 'up', stubs: { a: 180, b: 90 } };
export const ENTRY = {
  id: 'signalIn', face: S, r: 1.4, rows: 2, near: true, alphabet: AB, start: 'p0', post: { x: 5.85, y: -5, tall: 1 + 2 * SLIP, rows: 2, wide: true, tilt: .69, asks: 'Σωστή σειρά;' },
  places: [{ id: 'p0', name: NAMES.clear, x: -W, y: -Y, ...up, stubs: { a: 75, b: 0 } }, { id: 'p1', x: X - W, y: -Y, ...up }, { id: 'p2', x: 2 * X - W, y: -Y, ...up }, { id: 'p3', x: W - 2 * X, y: Y, ...low }, { id: 'p4', x: W - X, y: Y, ...low }, { id: 'p5', x: W, y: Y, ...low }]
};
export function meaning(text) {
  let t = null;
  try { t = JSON.parse(text); } catch { /* nothing yet, or cut off */ }
  const to = (p, l) => (Array.isArray(t?.moves) ? t.moves : []).find(m => m[0] === p && m[1] === l)?.[2] ?? null, cargo = to('p0', 'a');
  return { clear: 'p0', cargo: cargo === 'p0' ? null : cargo, mess: cargo && [cargo, 'p0'].includes(to(cargo, 'b')) ? null : cargo && to(cargo, 'b') };
}

/* ---------- The signal: the way out ---------- */
export const TURNS = [['clear', 'a', 'cargo'], ['cargo', 'b', 'mess']];
export const OUT = { alphabet: AB, states: ['clear', 'cargo', 'fresh'], start: 'fresh', finals: ['clear'], moves: [['fresh', '', 'clear'], ['fresh', '', 'cargo'], ['clear', 'b', 'clear'], ['cargo', 'a', 'cargo'], ['cargo', 'a', 'clear']] };
/* The new start: on the place from where its two arrows run clear of the one that leads back. Its > and its two sockets are where nothing leaves it. */
const FRESH = { 'p1 p2': 'p3', 'p1 p3': 'p4', 'p1 p4': 'p3', 'p1 p5': 'p3', 'p2 p3': 'p4', 'p2 p4': 'p3', 'p2 p5': 'p4', 'p3 p1': 'p4', 'p3 p2': 'p4', 'p3 p4': 'p1', 'p3 p5': 'p4', 'p4 p1': 'p3', 'p4 p2': 'p3', 'p4 p3': 'p1', 'p4 p5': 'p3', 'p5 p1': 'p2', 'p5 p2': 'p3', 'p5 p3': 'p1' };
export function exitOf(text, fresh = null) {
  const m = meaning(text), at = m.cargo && m.mess ? m : { clear: 'p0', cargo: 'p1', mess: 'p2' }, place = id => ENTRY.places.find(p => p.id === id), here = place(fresh ?? FRESH[`${at.cargo} ${at.mess}`]);
  const two = [at.clear, at.cargo].map(place), to = q => Math.atan2(q.x - here.x, here.y - q.y) * 180 / Math.PI, apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  /* Clear of its own two arrows, and of the one that runs back between those two circles. */
  const back = d => { const [a, b] = two, x = here.x + Math.sin(d * Math.PI / 180) * 2.2, y = here.y - Math.cos(d * Math.PI / 180) * 2.2, u = b.x - a.x, v = b.y - a.y, k = Math.max(0, Math.min(1, ((x - a.x) * u + (y - a.y) * v) / (u * u + v * v))); return Math.hypot(x - a.x - k * u, y - a.y - k * v); };
  const far = (d, want) => Math.min(...two.map(q => apart(d, to(q) + 20) / want), back(d) / 1.5, 1), round = Array.from({ length: 24 }, (_, i) => i * 15);
  let best = null;
  for (const arms of round) for (const one of round) for (const other of round) if (one < other) { const n = Math.min(far(arms, 40), far(one, 45), far(other, 45), apart(one, other) / 60, apart(arms, one) / 48, apart(arms, other) / 48) - apart(arms, 270) / 2000; if (!best || n > best.n) best = { n, arms, one, other }; }
  /* The post right behind the last loop of the upper row: the nearer it is to them, the nearer comes the picture of a phone that is held upright. */
  const last = Math.max(...[...two, place(at.mess), here].filter(q => q.y < 0).map(q => q.x));
  return {
    id: 'signalOut', face: N, r: ENTRY.r, rows: 2, near: true, finds: true, alphabet: AB, start: 'clear', finals: ['clear', 'cargo'], moves: IN.moves, miss: [['fresh', 'ε'], ['fresh', 'ε2']], post: { ...ENTRY.post, x: last + 2.71, tall: 1, tilt: .34, rows: 0, asks: 'Σωστή σειρά,\nανάποδα;' },
    states: ['clear', 'cargo', 'mess'].map(q => { const { stubs, ...p } = place(at[q]); return { ...p, id: q, name: NAMES[q] }; }),
    begin: { id: 'fresh', name: ' ', x: here.x, y: here.y, loop: here.loop, arms: best.arms, stubs: { ε: best.one, ε2: best.other } }
  };
}

/* ---------- Where the lines part ---------- */
const THREE = [{ id: 'engine', name: 'Μόνο η μηχανή', x: -2.7, y: -2.1, loop: 0 }, { id: 'cargo', name: 'Μόνο φορτίο', x: 2.7, y: -2.1, loop: 0 }, { id: 'people', name: 'Έχει επιβάτες', x: 0, y: 2.6, loop: 75 }];
const MOVES = [['engine', 'a', 'cargo'], ['engine', 'b', 'people'], ['cargo', 'a', 'cargo'], ['cargo', 'b', 'people'], ['people', 'a', 'people'], ['people', 'b', 'people']];
export const SILO = { id: 'toSilo', face: N, r: 1.55, rows: 2, near: true, alphabet: AB, start: 'engine', finals: ['cargo'], states: THREE, moves: MOVES, miss: [], post: { x: -2.7, y: -5.3, tall: 1, wide: true, tilt: .34, asks: 'Πάει στο σιλό;' } };
export const MOUNTAIN = { ...SILO, id: 'toMountain', finals: ['engine', 'people'], post: { ...SILO.post, asks: 'Πάει στο Βουνό;' } };

/* ---------- The silo ---------- */
export const COUNTER = { id: 'counter', face: N, r: 1.3, step: 3.7, x: 0, y: .2, upto: 2, most: 4, post: { x: -1.85, y: -3.7, tall: 1, wide: true, tilt: .34, asks: 'Μπήκαν όλα;' } };

/** Onto its ground in the world. A loop is told in degrees from the top of the drawing here, and from the north there. */
export function placed(m, { x0, x1, z0, z1, face = m.face }) {
  const cos = Math.cos(face), sin = Math.sin(face), north = 180 - face * 180 / Math.PI, onto = ({ x, y }) => ({ x: (x0 + x1) / 2 - x * cos - y * sin, y: (z0 + z1) / 2 + x * sin - y * cos });
  const lie = q => ({ ...q, ...onto(q), loop: (((q.loop ?? 0) + north) % 360 + 360) % 360 }), out = { ...m, face };
  for (const k of ['places', 'states']) if (m[k]) out[k] = m[k].map(lie);
  if (m.begin) out.begin = lie(m.begin);
  if (m.x !== undefined) Object.assign(out, onto(m));
  if (m.post) { const { x, y: z } = onto(m.post), { y, ...post } = m.post; out.post = { ...post, x, z, face: face + Math.PI }; }
  return out;
}

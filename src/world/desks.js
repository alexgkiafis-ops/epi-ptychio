/* Every desk and chair of classroom K25, carried out so the floor could dry, and stacked the only way
   a stack is allowed to be touched: from the top. Where each piece stands, and when it leaves, is in layout.js (PILE).
     furniture()        the pieces themselves, also used indoors
     createPile(bake)   { group, set(step), step, triangles }: the pile as two objects that draw less and less.
                        set(step): how many desks have gone back, 0 to STEPS
     pileSays(step)     what the pigeon makes of it when it leans on it */
import { batch, flat } from '../engine/batch.js';
import { dice, fill } from '../engine/paint.js';
import { pose } from '../engine/shapes.js';
import { PILE, STEPS } from './layout.js';
import { C } from './palette.js';
import { TAU, crate, join, mix, pack, paint, part, pipe, tones, write } from './kit.js';

/* ---------- Pictures ---------- */

function pictures() {
  const rnd = dice(98), P = {}, T = tones(mix(C.rust, '#ecd29a', .62), .58, .8, 1, 1.14), pen = '#2c3f8f';
  const grain = (g, w, h) => { g.fillStyle = T[1]; for (let i = 0; i < w / 3; i++) g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 10, .7); };
  /* The top of a desk for two: laminate, and everything written on it since 1998. */
  P.top = paint(52, 20, [...T, pen, C.ink, '#d98aa0'], (g, w, h) => {
    fill(g, w, h, T[3], T[2], T[2]); grain(g, w, h);
    g.fillStyle = T[0]; g.fillRect(0, h - 1.6, w, 2); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h); g.fillRect(w / 2 - 4, 1, 8, 1.6);
    g.strokeStyle = pen; g.lineWidth = .9;
    g.beginPath(); g.arc(9, 8, 3.4, 0, TAU); g.moveTo(12.4, 8); g.lineTo(19, 8); g.arc(22.4, 8, 3.4, Math.PI, Math.PI * 3); g.moveTo(15, 7); g.lineTo(17, 8); g.lineTo(15, 9); g.stroke();
    g.strokeStyle = C.ink; g.beginPath(); g.moveTo(33, 13); g.lineTo(36, 9); g.lineTo(39, 14); g.lineTo(42, 8); g.lineTo(45, 13); g.stroke();
    g.fillStyle = '#d98aa0'; g.fillRect(44, 4, 2.4, 2); g.fillRect(6, 15, 2, 1.6);
  }, { grain: 9 });
  /* The board at the front of one of them, and what somebody cut into it. */
  P.carved = paint(72, 19, [...T, C.ink, pen], (g, w, h) => {
    fill(g, w, h, T[3], T[2], T[1]); grain(g, w, h);
    g.fillStyle = T[0]; g.fillRect(0, h - 1.2, w, 2); g.fillRect(0, 0, 1, h); g.fillRect(w - 1, 0, 1, h);
    g.strokeStyle = pen; g.lineWidth = .9; g.beginPath(); g.moveTo(4, 16); g.lineTo(7, 12); g.lineTo(10, 16); g.lineTo(13, 12); g.lineTo(16, 16); g.stroke();
  }, { grain: 8, after: g => { write(g, 'ΦΕΤΟΣ ΤΕΛΕΙΩΝΩ.', 2, 2, C.ink); write(g, '1998', 50, 11, C.ink); } });
  P.board = paint(24, 8, T, (g, w, h) => { fill(g, w, h, T[3], T[2], T[1]); grain(g, w, h); g.fillStyle = T[0]; g.fillRect(0, h - 1, w, 1); }, { grain: 8 });
  const S = tones(mix(C.rust, '#b86a2c', .4), .56, .78, 1, 1.2);
  P.seat = paint(20, 20, S, (g, w, h) => {
    fill(g, w, h, S[3], S[2], S[1]);
    g.fillStyle = S[1]; for (let i = 0; i < 7; i++) g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 8, .7);
    g.fillStyle = S[0]; g.fillRect(0, h - 1.4, w, 1.4); for (const [x, y] of [[3, 3], [16, 3], [3, 16], [16, 16]]) g.fillRect(x, y, 1.2, 1.2);
  }, { grain: 9 });
  P.under = paint(8, 8, [T[0], '#5a4a36', '#d98aa0'], (g, w, h) => { g.fillStyle = '#5a4a36'; g.fillRect(0, 0, w, h); g.fillStyle = T[0]; g.fillRect(0, 0, w, 1); g.fillStyle = '#d98aa0'; g.fillRect(5, 4, 1.4, 1.2); }, { grain: 6 });
  const M = tones(C.green, .7, 1, 1.35);
  P.tube = paint(6, 12, M, (g, w, h) => { g.fillStyle = M[1]; g.fillRect(0, 0, w, h); g.fillStyle = M[2]; g.fillRect(1, 0, 1.4, h); g.fillStyle = M[0]; g.fillRect(4, 0, 2, h); g.fillRect(0, h - 1.4, w, 1.4); }, { grain: 5 });
  return P;
}

let kit = null;
/** { material, desk, bare, carved, chair }: each piece is { wood, legs }. Wood takes the outline, legs do not need one.
    A desk is 1.2 long (x) and .45 deep, .76 high. `bare` has lost the board at the front. A chair's back is at -z. */
export function furniture() {
  if (kit) return kit;
  const { map, at } = pack(pictures(), 128), leg = (x, z, y0, y1, r = .027) => pipe([[x, y0, z, r], [x, y1, z, r]], 3, at.tube, { ends: [null, null], smooth: false });
  const top = crate(-.6, .6, .71, .76, -.225, .225, { Y: at.top, y: at.under, all: part(at.top, 0, .9, 1, 1) });
  const legs = join(leg(-.55, -.19, 0, .71), leg(.55, -.19, 0, .71), leg(-.55, .19, 0, .71), leg(.55, .19, 0, .71));
  const desk = board => ({ wood: join(top, crate(-.54, .54, .36, .64, .18, .21, { all: at.board, Z: board })), legs });
  const chair = {
    wood: join(crate(-.2, .2, .43, .465, -.2, .2, { all: at.seat }), crate(-.2, .2, .62, .85, -.22, -.185, { all: part(at.seat, 0, 0, 1, .55) })),
    legs: join(leg(-.18, .18, 0, .43, .022), leg(.18, .18, 0, .43, .022), leg(-.18, -.2, 0, .85, .022), leg(.18, -.2, 0, .85, .022))
  };
  return kit = { at, material: flat(map), desk: desk(at.board), bare: { wood: top, legs }, carved: desk(at.carved), chair };
}

/* ---------- The pile ---------- */

/** bake: the yard's light (light.js). What leaves last is drawn first, so that taking a step away is drawing a little less. */
export function createPile(bake) {
  const F = furniture(), b = batch(bake), left = Array(STEPS + 1).fill(null);
  let body = 0, line = 0;
  for (let goes = STEPS; goes > 0; goes--) {
    for (const p of PILE.pieces) {
      if (p.goes !== goes) continue;
      const thing = F[p.what], at = pose(p.x, p.y, p.z, p.turn, 1, p.tip, p.lean);
      b.add(thing.wood, F.material, { at, line: true }); b.add(thing.legs, F.material, { at });
      body += (thing.wood.pos.length + thing.legs.pos.length) / 3; line += thing.wood.pos.length / 3;
    }
    left[goes - 1] = [body, line];
  }
  left[STEPS] = [0, 0];
  const group = b.build(), [wood, ink] = group.children;
  group.name = 'pile';
  const pile = {
    group, step: 0, triangles: (body + line) / 3,
    set(step) {
      pile.step = step = Math.max(0, Math.min(STEPS, Math.round(step)));
      wood.geometry.setDrawRange(0, left[step][0]); ink.geometry.setDrawRange(0, left[step][1]);
      group.visible = step < STEPS;
    }
  };
  return pile;
}

/** Lines for the barrier 'desks' at this step, in the shape of src/content/talk.js. The second one knows how high the top is. */
export function pileSays(step) {
  const last = step >= STEPS - 1, top = 'Σε στοίβα πειράζεις μόνο το πάνω πάνω. Και το πάνω πάνω είναι ';
  return [
    { text: last ? 'Η κάτω σειρά, από την κολόνα ως τον τοίχο. Με καρέκλες ανάποδα σε κάθε θρανίο.'
      : step ? 'Τα θρανία της Κ25 που δεν γύρισαν ακόμα. Όποιος γυρίζει στην τάξη παίρνει το δικό του.'
        : 'Όλα τα θρανία της Κ25, το ένα πάνω στο άλλο. Βγήκαν για να στεγνώσει η αίθουσα.' },
    { text: last ? 'Ούτε από πάνω περνάς, ούτε από κάτω. Τα πόδια από τις καρέκλες σού φτάνουν ως το στήθος.' : top + (step < 5 ? 'στα τρία μέτρα.' : 'στα δύο μέτρα.') },
    { text: 'Κάποιος έχει χαράξει σε ένα: «Φέτος τελειώνω. 1998».' }
  ];
}

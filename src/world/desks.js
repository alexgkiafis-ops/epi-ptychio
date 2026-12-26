/* Desks and chairs of the department: the pieces themselves, which stand in classroom Κ25 too, and the heap of old ones that nobody wants, thrown
   across the way to the arcade. The heap has nothing to do with the class and never changes in the game. What one bumps into is in layout.js (DESKS).
   It lies as it lay on the first day. For two days it was a neat wall of three storeys, and the user missed the disorder (docs/lobby.md): do not tidy it up.
     furniture()   the pieces themselves, also used indoors
     addDesks(b)   the heap, into a batch (yard.js) */
import { flat } from '../engine/batch.js';
import { dice, fill } from '../engine/paint.js';
import { pose } from '../engine/shapes.js';
import { DESKS } from './layout.js';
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
/** { material, desk, bare, carved, chair, stool }: each piece is { wood, legs }. Wood takes the outline, legs do not need one.
    A desk is 1.2 long (x) and .45 deep, .76 high. `bare` has lost the board at the front. A chair's back is at -z, and a stool is a chair without one. */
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
  const stool = { wood: crate(-.2, .2, .43, .465, -.2, .2, { all: at.seat }), legs: join(...[[-.18, .18], [.18, .18], [-.18, -.18], [.18, -.18]].map(([x, z]) => leg(x, z, 0, .43, .022))) };
  return kit = { at, material: flat(map), desk: desk(at.board), bare: { wood: top, legs }, carved: desk(at.carved), chair, stool };
}

/* ---------- The heap ---------- */

export function addDesks(b) {
  const F = furniture(), rnd = dice(1998), j = k => (rnd() - .5) * k, [A, B] = DESKS, H = .76, SIDE = Math.PI / 2;
  /** turn: about the vertical. tip: over its long edge. lean: one end up. */
  const put = (thing, x, y, z, turn = 0, tip = 0, lean = 0, line = true, height = H) => {
    const m = pose(x, y, z, turn, [1, height / H, 1], tip, lean);
    b.add(thing.wood, F.material, { at: m, line }); b.add(thing.legs, F.material, { at: m });
  };
  const over = (thing, x, y, z, turn, tall, line) => put(thing, x, y + tall, z, turn, j(.08), Math.PI + j(.08), line);
  const hat = (x, y, z, turn = SIDE) => over(F.chair, x - .06 * Math.sin(turn), y, z - .06 * Math.cos(turn), turn + j(.3), .465);

  /* Across the way east. Six ways to stack three desks, none of them recommended. */
  const front = A.x0 + .56, back = A.x1 - .48, z0 = A.z0 + .68, step = (A.z1 - A.z0 - .5) / 6, at = i => z0 + i * step;
  /* 0: one on another on another, each a little more turned than the last */
  put(F.desk, front, 0, at(0), SIDE + Math.PI); put(F.bare, front + .05, H, at(0) + .05, SIDE + .45); put(F.bare, front + .08, H * 2, at(0), SIDE + .95);
  hat(front + .08, H * 3, at(0), SIDE + 1.2);
  /* 1: two on end with one across, like something older than the university */
  for (const s of [-1, 1]) put(F.bare, front + .42, .6, at(1) + s * .4 + .05, 0, j(.06), SIDE + j(.05));
  put(F.desk, front + .02, 1.21, at(1) + .05, SIDE + j(.1) + Math.PI); over(F.bare, front + .05, 1.21 + H, at(1) + .1, SIDE + .3, H);
  put(F.chair, front - .05, 0, at(1) + .05, -SIDE + .3, 0, 0);
  /* 2: the proper way, feet to feet, and then chairs */
  put(F.carved, front, 0, at(2), SIDE + Math.PI); over(F.bare, front + .04, H, at(2) + .06, SIDE + .1, H); put(F.bare, front + .1, H * 2 - .02, at(2) - .04, SIDE - .16, j(.05), .05);
  hat(front + .1, H * 3, at(2) - .32); hat(front + .1, H * 3, at(2) + .26);
  /* 3: one leaning on its neighbours, and on top of everything somebody's seat, to admire the work */
  put(F.desk, front, 0, at(3), SIDE); put(F.bare, front + .1, H + .34, at(3) - .1, SIDE, j(.1), .55); put(F.bare, front + .06, H * 2 + .2, at(3) + .12, SIDE + .2, 0, -.12);
  put(F.chair, front + .06, H * 3 + .16, at(3) + .1, -SIDE + .4, .08, -.12); hat(front + .06, H * 3 + .6, at(3) + .1, .8);
  /* 4: on end again, with the next one hung over it like washing */
  put(F.bare, front + .4, .6, at(4) - .3, .15, 0, SIDE); put(F.desk, front + .02, 0, at(4) + .42, SIDE + Math.PI + .1, 0, 0, true, H - .006); put(F.bare, front + .12, 1.24, at(4) + .1, SIDE + .1, 0, -.2);
  over(F.bare, front + .1, 1.24 + H + .06, at(4) + .1, SIDE - .25, H); put(F.chair, front - .02, H, at(4) + .46, -SIDE - .5, 0, .1);
  /* 5: by the wall, what did not fit anywhere: a spiral */
  put(F.desk, front, 0, at(5), SIDE + Math.PI); put(F.bare, front + .04, H, at(5) - .04, .25); put(F.bare, front + .06, H * 2, at(5), SIDE - .5); hat(front + .06, H * 3, at(5) - .1, .4);
  for (let i = 0; i < 3; i++) put(F.chair, front - .2 + j(.05), i * .31, A.z1 - .32, SIDE + j(.25));
  /* chairs that fell out of it and were left where they landed */
  put(F.chair, front - .28, .2, at(0) + .66, .4, 0, SIDE); put(F.chair, front - .3, .2, at(2) + .7, 2.6, 0, -SIDE); put(F.chair, front - .26, .22, at(3) + .64, -.5, SIDE + .2, 0);
  /* behind them, the rest, so that nobody thinks of squeezing through */
  for (let i = 0; i < 6; i++) {
    put(F.bare, back + j(.1), 0, at(i) + .45 + j(.2), j(.5), 0, 0, false, H - .012);
    if (i % 2) over(F.bare, back + j(.16), H - .012, at(i) + .3 + j(.3), SIDE + j(.6), H, false); else put(F.bare, back + j(.1), H + .3, at(i) + .3, SIDE + j(.3), j(.3), .5 + j(.3), false);
    if (i % 3 === 1) put(F.bare, back, H * 2, at(i) + .2, j(1), 0, 0, false);
  }

  /* And on round the corner of the arcade, lower, until the haze. */
  const n = Math.floor((B.x1 - B.x0 - .2) / 1.3), zb = (B.z0 + B.z1) / 2;
  for (let i = 0; i < n; i++) {
    const x = B.x0 + .72 + i * 1.3, near = i < 3;
    /* The desks are only 45 cm deep. Keep the four feet over the plank, and nest chairs between upturned legs. */
    const dx = x + j(.1), z = zb + j(.16), turn = j(.14);
    put(near ? F.desk : F.bare, dx, 0, z, turn, 0, 0, near);
    if (i % 2) put(F.bare, dx + j(.04), H, z + j(.02), turn + j(.08), 0, 0, near);
    else over(F.bare, dx + j(.08), H, z + j(.04), turn + j(.14), H, near);
    if (i % 2 === 0 || near) put(F.chair, dx, i % 2 ? H * 2 : H + .05, z + (i % 2 ? 0 : .04), turn + j(.12), 0, 0, near);
  }
}

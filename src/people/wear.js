/* What people wear and carry. Clothes are paint on the body, plus a few pieces where the outline has to change.
     TOPS, BOTTOMS, SHOES, EXTRAS    the names that person() understands
     dress(look, C, B) → { torso, upper, fore, thigh, shin, foot, skirt }   pictures for the body (people.js)
     plume(look, C) → { garment, hood, tails, foot, sock, shod, colours }      the same for a bird (bird.js): no sleeves, no trousers
     EXTRA[name]                      { before(x), make(x) }: before may ask for paint on the chest or the face, make adds pieces.
   x is { add, B, C, k, look, chest: [], habit: { L, R }, tall }. B: the measures of the body, C: colours, k: the head (heads.js).
   x.fowl: it is a bird, and x.wing what its wings are like. What it holds in one hand is in that wing, always upright. What takes both is
   pressed to its breast with a wing at each side (hug: x.ahead is how far it reaches then), and the left one never lets go. Its scarf
   goes round its neck outside what it wears, its bag hangs from a strap of its own in front of the wing, which stays out of it, and the
   rims of its glasses have depth.
   x.tool: what is worked with in both hands, a scythe. It follows a joint of its own, and people.js says where that is and brings the hands
   to its grips: { long, lie, grips: { L, R }, far }. Only for whoever has hands.
   A picture is drawn upright: its top is the top of the piece. The chest is 64 × 40 with its middle in front. */
import { fill } from '../engine/paint.js';
import { pose, shape } from '../engine/shapes.js';
import { INK } from '../engine/ink.js';
import { mix, paint } from '../world/kit.js';
import { armTo, ends, girth } from './bird.js';
import { RAD, TAU, disc, lens, slab, tube } from './form.js';
import { ramp } from './heads.js';
import { miss } from './names.js';

const WHITE = ramp('#f1ede2'), PAPER = '#f7f2e4';
const cloth = (w, h, colours, draw, grain = 8, pattern) => paint(w, h, colours, draw, { grain, pattern });
const plain = (c, w = 16, h = 12, draw) => cloth(w, h, [...c, INK, PAPER], (g, a, b) => { fill(g, a, b, c[3], c[2], c[1]); draw?.(g, a, b); }, 8, !draw && 'plain');

/* ---------- Tops ---------- */
/* sleeves: 'long', 'short' or 'none'. chest(g, w, h, c, a): c is the colour of the cloth as [deep, dark, mid, light], a the second colour.
   arm(g, w, h, c, a, lower): the sleeve, upper or lower half. waist: how far down the chest it reaches, 1 covers the trousers. */
const collar = (g, w, c, open = 7, deep = 12) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2 - open, 0); g.lineTo(w / 2, deep); g.lineTo(w / 2 + open, 0); g.fill(); };
const buttons = (g, w, c, from, to, n) => { g.fillStyle = c; for (let i = 0; i < n; i++) g.fillRect(w / 2 - 1, from + (to - from) * i / Math.max(1, n - 1) - 1, 2, 2); };
const cuff = c => (g, w, h, k, a, lower) => { if (lower) { g.fillStyle = c ?? k[0]; g.fillRect(0, h - 3, w, 3); } };
const jacket = (patches, pocket) => ({
  sleeves: 'long', waist: .9,
  chest(g, w, h, c, a) {
    collar(g, w, WHITE[3], 8, 17); g.fillStyle = a[2]; g.fillRect(w / 2 - 1.6, 2, 3.2, 14); g.fillRect(w / 2 - 2.4, 0, 4.8, 3.4);
    g.fillStyle = c[0]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 8, 0); g.lineTo(w / 2 + s * 14, 0); g.lineTo(w / 2 + s * 5, 14); g.lineTo(w / 2, 17); g.fill(); }
    g.fillRect(w / 2 - .6, 17, 1.2, h); buttons(g, w, a[3], 22, 29, 2);
    g.fillStyle = c[1]; g.fillRect(w / 2 + 8, 13, 8, 1.4); g.fillRect(w / 2 - 17, 25, 9, 1.4); g.fillRect(w / 2 + 8, 25, 9, 1.4);
    if (pocket) { g.fillStyle = pocket; g.fillRect(w / 2 + 10, 10.6, 4, 2.6); }
  },
  arm(g, w, h, c, a, lower) { if (lower && patches) { g.fillStyle = a[1]; g.fillRect(0, 0, 4, 7); g.fillRect(w - 4, 0, 4, 7); } if (lower) { g.fillStyle = c[0]; g.fillRect(0, h - 2, w, 2); } }
});
export const TOP = {
  hoodie: { sleeves: 'long', waist: .88, hood: true,
    chest(g, w, h, c, a) {
      g.fillStyle = c[0]; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 9, w, 4); g.fillStyle = c[1]; for (let x = 1; x < w; x += 3) g.fillRect(x, h - 9, 1, 4);
      g.fillStyle = c[1]; g.beginPath(); g.moveTo(w / 2 - 12, 27); g.lineTo(w / 2 - 8, 19); g.lineTo(w / 2 + 8, 19); g.lineTo(w / 2 + 12, 27); g.fill();
      g.fillStyle = c[0]; g.fillRect(w / 2 - 8, 19, 16, 1);
      g.fillStyle = a[3]; for (const s of [-1, 1]) { g.fillRect(w / 2 + s * 3 - .6, 2, 1.2, 10); g.fillRect(w / 2 + s * 3 - 1, 11, 2, 2); }
    }, arm: cuff() },
  blazer: jacket(true, '#d8321f'), suit: jacket(false, PAPER),
  /* What somebody wears who has taught for thirty years: tweed with leather at the elbows, a knitted vest under it (the second
     colour), two pieces of chalk in the breast pocket, and chalk on the cuff and the hem. */
  tweed: { sleeves: 'long', waist: .92,
    chest(g, w, h, c, a) {
      g.fillStyle = c[1]; for (let y = 1; y < h; y += 3) for (let x = y % 2 ? 0 : 2; x < w; x += 4) g.fillRect(x, y, 1.6, 1);
      /* the vest shows in the V of the jacket, which is done up with one button */
      g.fillStyle = a[2]; g.beginPath(); g.moveTo(w / 2 - 9, 0); g.lineTo(w / 2 + 9, 0); g.lineTo(w / 2 + 2, 25); g.lineTo(w / 2 - 2, 25); g.fill();
      g.fillStyle = a[1]; for (let y = 9; y < 24; y += 3) g.fillRect(w / 2 - 7, y, 14, .8);
      collar(g, w, WHITE[3], 7, 8); buttons(g, w, a[0], 12, 21, 3);
      g.fillStyle = c[0]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 9, 0); g.lineTo(w / 2 + s * 15, 0); g.lineTo(w / 2 + s * 3, 26); g.lineTo(w / 2 + s * 1.5, 25); g.fill(); }
      g.fillRect(w / 2 - .6, 25, 1.2, h); g.fillStyle = '#b8742a'; g.fillRect(w / 2 - 1.4, 27, 2.8, 2.8);
      g.fillStyle = c[0]; g.fillRect(w / 2 + 10, 15, 8, 1.4); g.fillRect(w / 2 - 20, 28, 9, 1.4); g.fillRect(w / 2 + 11, 28, 9, 1.4);
      g.fillStyle = PAPER; g.fillRect(w / 2 + 11.6, 11.4, 2, 3.8); g.fillRect(w / 2 + 14.6, 12.2, 2, 3);
      for (const [x, y] of [[-19, 32], [-16, 34], [-21, 35], [14, 33], [-13, 31]]) g.fillRect(w / 2 + x, y, 1.6, 1.2);
    },
    arm(g, w, h, c, a, lower) {
      g.fillStyle = c[1]; for (let y = 1; y < h; y += 3) for (let x = y % 2 ? 0 : 2; x < w; x += 4) g.fillRect(x, y, 1.6, 1);
      if (!lower) return;
      g.fillStyle = '#b8742a'; g.fillRect(0, 0, 5, 6); g.fillRect(w - 5, 0, 5, 6);
      g.fillStyle = WHITE[3]; g.fillRect(0, h - 2, w, 2); g.fillStyle = PAPER; for (const [x, y] of [[3, 7], [8, 8.4], [12, 6.6], [6, 5.4]]) g.fillRect(x, y, 1.6, 1.2);
    } },
  tracksuit: { sleeves: 'long', waist: .86,
    chest(g, w, h, c, a) {
      g.fillStyle = a[3]; g.fillRect(0, 0, w, 3.4); g.fillRect(w / 2 - .7, 0, 1.4, h); g.fillRect(0, h - 8, w, 1.6);
      g.fillStyle = c[0]; g.fillRect(0, h - 6.4, w, 2); g.fillStyle = a[3]; g.fillRect(w / 2 + 8, 9, 6, 1.6); g.fillRect(w / 2 + 8, 12, 6, 1.6);
    },
    arm(g, w, h, c, a) { g.fillStyle = a[3]; for (const x of [.25, .75]) { g.fillRect(w * x - 2.4, 0, 1.6, h); g.fillRect(w * x + .8, 0, 1.6, h); } } },
  tee: { sleeves: 'short', waist: .84,
    chest(g, w, h, c, a) {
      g.fillStyle = c[0]; g.fillRect(0, 0, w, 2); g.fillStyle = a[3];
      /* what it says on the chest: λ */
      g.beginPath(); g.moveTo(w / 2 - 4, 10); g.lineTo(w / 2 - 1.6, 10); g.lineTo(w / 2 + 5, 23); g.lineTo(w / 2 + 2.4, 23); g.lineTo(w / 2 - .4, 16.6); g.lineTo(w / 2 - 3.4, 23); g.lineTo(w / 2 - 5.8, 23); g.lineTo(w / 2 - 1.6, 14.4); g.fill();
    }, arm: cuff() },
  shirt: { sleeves: 'short', waist: .86,
    chest(g, w, h, c, a) {
      collar(g, w, c[3], 8, 7); g.fillStyle = c[1]; g.fillRect(w / 2 - .6, 6, 1.2, h); buttons(g, w, c[0], 10, 28, 4);
      g.fillStyle = c[1]; g.fillRect(w / 2 + 7, 12, 7, 1.2); g.fillRect(w / 2 + 7, 12, 1.2, 7); g.fillRect(w / 2 + 12.8, 12, 1.2, 7); g.fillRect(w / 2 + 7, 18, 7, 1.2);
      g.fillStyle = a[2]; g.fillRect(w / 2 + 11, 9, 1.4, 4);
    }, arm: cuff() },
  sweater: { sleeves: 'long', waist: .9,
    chest(g, w, h, c, a) {
      collar(g, w, WHITE[3], 6, 6);
      for (let x = 0; x < w; x += 8) { g.fillStyle = a[2]; g.beginPath(); g.moveTo(x, 17); g.lineTo(x + 4, 11); g.lineTo(x + 8, 17); g.lineTo(x + 4, 23); g.fill(); g.fillStyle = a[3]; g.fillRect(x + 3.2, 16.2, 1.6, 1.6); }
      g.fillStyle = c[0]; for (let x = 1; x < w; x += 3) g.fillRect(x, h - 8, 1, 4);
    }, arm: (g, w, h, c, a, lower) => { if (lower) { g.fillStyle = c[0]; for (let x = 1; x < w; x += 3) g.fillRect(x, h - 4, 1, 4); } } },
  vest: { sleeves: 'long', sleeve: WHITE, waist: .86,
    chest(g, w, h, c, a) {
      collar(g, w, WHITE[3], 9, 15); g.fillStyle = a[2]; g.fillRect(w / 2 - 1.6, 2, 3.2, 12); g.fillStyle = c[0]; g.fillRect(0, h - 8, w, 2);
      g.fillStyle = WHITE[3]; g.fillRect(0, 0, 9, 16); g.fillRect(w - 9, 0, 9, 16); g.fillRect(w * .25 - 5, 0, 10, 20); g.fillRect(w * .75 - 5, 0, 10, 20);
    }, arm: cuff(WHITE[1]) },
  coat: { sleeves: 'long', waist: 1, skirt: .78,
    chest(g, w, h, c, a) {
      collar(g, w, a[2], 7, 14); g.fillStyle = c[1]; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 7, 0); g.lineTo(w / 2 + s * 13, 0); g.lineTo(w / 2 + s * 3, 13); g.lineTo(w / 2, 14); g.fill(); }
      g.fillRect(w / 2 - .6, 14, 1.2, h); buttons(g, w, c[0], 19, 35, 3);
      g.fillStyle = c[1]; g.fillRect(w / 2 + 7, 12, 8, 1.2); g.fillStyle = '#2a4fa8'; g.fillRect(w / 2 + 9, 8.6, 1.4, 4); g.fillStyle = '#d8321f'; g.fillRect(w / 2 + 12, 9.4, 1.4, 3.2);
    }, arm: cuff() },
  uniform: { sleeves: 'long', waist: .9,
    chest(g, w, h, c, a) {
      collar(g, w, c[0], 6, 5); g.fillStyle = a[3]; for (const y of [9, 15, 21, 27]) for (const s of [-1, 1]) g.fillRect(w / 2 + s * 4 - 1, y, 2, 2);
      g.fillStyle = INK; g.fillRect(0, h - 9, w, 3); g.fillStyle = a[3]; g.fillRect(w / 2 - 2.4, h - 9.6, 4.8, 4.2);
      g.fillStyle = a[3]; g.fillRect(w / 2 + 9, 9, 5, 6); g.fillRect(w * .25 - 5, 0, 10, 2.4); g.fillRect(w * .75 - 5, 0, 10, 2.4);
    }, arm: (g, w, h, c, a, lower) => { if (lower) { g.fillStyle = a[3]; g.fillRect(0, h - 5, w, 1.4); } } },
  apron: { sleeves: 'short', waist: 1, skirt: .5,
    chest(g, w, h, c, a) {
      g.fillStyle = a[3]; g.fillRect(w / 2 - 11, 8, 22, h); g.fillRect(w / 2 - 9, 0, 2.4, 9); g.fillRect(w / 2 + 6.6, 0, 2.4, 9); g.fillRect(0, 24, w, 2.4);
      g.fillStyle = a[1]; g.fillRect(w / 2 - 6, 22, 12, 1.2); g.fillStyle = '#b8742a'; g.beginPath(); g.ellipse(w / 2 + 5, 15, 3, 2, .4, 0, TAU); g.fill();
    }, arm: cuff() },
  bare: { sleeves: 'none', waist: 1, chest(g, w, h, c, a) { g.fillStyle = a[3]; g.beginPath(); g.ellipse(w / 2, h * .56, 12, 15, 0, 0, TAU); g.fill(); } }
};

/* leg(g, w, h, c, a, lower). bare: the shin shows. skirt: a piece that hangs from the hips, as part of the thigh's length. */
export const BOTTOM = {
  jeans: { leg(g, w, h, c, a, lower) { g.fillStyle = c[1]; g.fillRect(w * .25 - .6, 0, 1.2, h); g.fillRect(w * .75 - .6, 0, 1.2, h); if (lower) { g.fillStyle = c[3]; g.fillRect(0, h - 3, w, 3); } } },
  trousers: { leg(g, w, h, c) { g.fillStyle = c[3]; g.fillRect(w / 2 - .5, 0, 1, h); } },
  tracksuit: { leg(g, w, h, c, a, lower) { g.fillStyle = a[3]; for (const x of [.25, .75]) { g.fillRect(w * x - 2.4, 0, 1.6, h); g.fillRect(w * x + .8, 0, 1.6, h); } if (lower) { g.fillStyle = c[0]; g.fillRect(0, h - 3, w, 3); } } },
  shorts: { bare: true, leg(g, w, h, c) { g.fillStyle = c[0]; g.fillRect(0, h - 2, w, 2); } },
  skirt: { bare: true, skirt: .8, leg() {} },
  bare: { bare: true, fur: true, leg() {} }
};

/* foot(g, w, h, c, a): seen from the side, toes at the top of the picture's middle. */
export const SHOE = {
  sneakers(g, w, h, c, a) { g.fillStyle = PAPER; g.fillRect(0, h - 3, w, 3); g.fillRect(w / 2 - 3, 0, 6, 5); g.fillStyle = a[3]; g.fillRect(w * .2, 4, 4, 2); g.fillRect(w * .64, 4, 4, 2); g.fillStyle = c[0]; g.fillRect(w / 2 - 2.4, 1.4, 4.8, 1); g.fillRect(w / 2 - 2.4, 3.4, 4.8, 1); },
  loafers(g, w, h, c, a) { g.fillStyle = c[0]; g.fillRect(0, h - 2, w, 2); g.fillStyle = a[3]; g.fillRect(w / 2 - 3.4, 3, 6.8, 1.6); },
  boots(g, w, h, c) { g.fillStyle = c[0]; g.fillRect(0, h - 3, w, 3); g.fillStyle = c[3]; g.fillRect(w / 2 - 2, 0, 4, 1.4); g.fillRect(w / 2 - 2, 3, 4, 1.4); },
  slippers(g, w, h, c, a) { g.fillStyle = c[0]; for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1.2, h); for (const y of [3, 8]) g.fillRect(0, y, w, 1.2); g.fillStyle = a[3]; g.fillRect(0, 0, w, 1.6); },
  sandals(g, w, h, c) { fill(g, w, h, PAPER, PAPER, '#d8d2c0'); g.fillStyle = c[1]; g.fillRect(0, h - 2.4, w, 2.4); g.fillRect(0, 3, w, 2.4); g.fillRect(w / 2 - 1.2, 0, 2.4, 4); g.fillStyle = '#d8321f'; g.fillRect(0, .6, w, 1); }
};
const FEET = {
  paw: (g, w, h, c) => { g.fillStyle = c[0]; for (const x of [.36, .5, .64]) g.fillRect(w * x - .5, h - 5, 1, 5); },
  hoof: (g, w, h) => { g.fillStyle = '#3a2c2a'; g.fillRect(0, h - 6, w, 6); g.fillStyle = '#5a4a44'; g.fillRect(0, h - 6, w, 1.4); g.fillStyle = INK; g.fillRect(w / 2 - .6, h - 6, 1.2, 6); },
  claw: (g, w, h) => { fill(g, w, h, '#f0b23a', '#e89a1e', '#b8741a'); g.fillStyle = '#8a5412'; for (const x of [.3, .5, .7]) g.fillRect(w * x - .5, 0, 1, h); },
  web: (g, w, h, c, a, bird) => { if (bird) fill(g, w, h, '#f0a23a', '#e8861e', '#b8641a'); g.fillStyle = bird ? '#8a4a12' : c[0]; for (const x of [.3, .5, .7]) g.fillRect(w * x - .5, 0, 1, h); }
};

export const TOPS = Object.keys(TOP), BOTTOMS = Object.keys(BOTTOM), SHOES = [...Object.keys(SHOE), 'bare'];
const named = (v, what, table, names) => { const [name, colour, second] = Array.isArray(v) ? v : [v]; return { kind: table[name] || name === 'bare' || miss(what, name, names) ? name : 'bare', colour, second }; };

/** The pictures the body wears. look.top, look.bottom, look.shoes: a name, or [name, colour, second colour]. */
export function dress(look, C, R) {
  const t = named(look.top ?? 'bare', 'top', TOP, TOPS), b = named(look.bottom ?? 'bare', 'bottom', BOTTOM, BOTTOMS), s = named(look.shoes ?? 'bare', 'shoes', SHOE, SHOES);
  const top = TOP[t.kind], bottom = BOTTOM[b.kind], fur = C.fur, bare = t.kind === 'bare';
  const tc = bare ? fur : ramp(t.colour ?? '#7a2a3a'), ta = bare ? C.alt : ramp(t.second ?? '#f1ede2'), bc = bottom.fur ? fur : ramp(b.colour ?? '#3d4f7a'), ba = ramp(b.second ?? '#f1ede2');
  const sc = ramp(s.colour ?? '#d8321f'), sa = ramp(s.second ?? '#f1ede2'), waist = top.waist ?? 1;
  const torso = cloth(64, 40, [...tc, ...ta, ...bc, ...WHITE, INK, PAPER, '#d8321f', '#2a4fa8', '#b8742a', '#f2c230', ...(look.chest?.colours ?? [])], (g, w, h) => {
    fill(g, w, h, tc[3], tc[2], tc[2], tc[1]);
    top.chest(g, w, h, tc, ta);
    if (waist < 1) { g.fillStyle = bc[2]; g.fillRect(0, h * waist, w, h); g.fillStyle = bc[0]; g.fillRect(0, h * waist, w, 1.4); }
    for (const d of look.chest?.draw ?? []) d(g, w, h, tc, ta);
  }, 8, !look.chest?.draw?.length && ['top', t.kind]);
  const arm = (c, lower) => cloth(16, 12, [...c, ...ta, ...tc, INK], (g, w, h) => { fill(g, w, h, lower ? c[2] : c[3], c[2], lower ? c[1] : c[2]); top.arm?.(g, w, h, c, ta, lower); }, 8, ['sleeve', t.kind, lower]);
  const sleeve = top.sleeve ?? tc, skin = plain(fur);
  const leg = lower => cloth(16, 12, [...bc, ...ba, INK], (g, w, h) => { fill(g, w, h, lower ? bc[2] : bc[3], bc[2], lower ? bc[1] : bc[2]); bottom.leg(g, w, h, bc, ba, lower); }, 8, ['leg', b.kind, lower]);
  const shod = s.kind !== 'bare', kind = R.feet in FEET ? R.feet : 'paw', bird = R.hands === 'wing';
  const foot = shod ? cloth(24, 12, [...sc, ...sa, INK, PAPER, '#d8d2c0', '#d8321f'], (g, w, h) => { fill(g, w, h, sc[3], sc[2], sc[1]); SHOE[s.kind](g, w, h, sc, sa); }, 8, ['shoe', s.kind])
    : cloth(24, 12, [...fur, '#3a2c2a', '#5a4a44', INK, '#f0b23a', '#e89a1e', '#b8741a', '#8a5412', '#f0a23a', '#e8861e', '#b8641a', '#8a4a12'], (g, w, h) => { fill(g, w, h, fur[3], fur[2], fur[1]); FEET[kind](g, w, h, fur, C.alt, bird); });
  const skirt = top.skirt ? { part: top.skirt, pic: plain(tc, 32, 16, (g, w, h) => { g.fillStyle = tc[1]; g.fillRect(w / 2 - .6, 0, 1.2, h); g.fillRect(0, h - 1.6, w, 1.6); }), flare: 1.12 }
    : bottom.skirt ? { part: bottom.skirt, pic: plain(bc, 32, 16, (g, w, h) => { g.fillStyle = bc[1]; for (let x = 2; x < w; x += 5) g.fillRect(x, 3, 1.2, h); g.fillStyle = bc[0]; g.fillRect(0, h - 1.6, w, 1.6); }), flare: 1.35 } : null;
  const legs = kind === 'claw' || kind === 'web' && bird ? plain(ramp('#e89a1e')) : skin;
  return {
    torso, skirt, shod, hood: top.hood ? plain(tc, 16, 12, (g, w, h) => { g.fillStyle = tc[0]; g.fillRect(0, h - 2, w, 2); }) : null,
    upper: top.sleeves === 'none' ? skin : arm(sleeve, false), fore: top.sleeves === 'long' ? arm(sleeve, true) : skin,
    thigh: bottom.fur ? (bird ? plain(fur) : skin) : bottom.skirt ? legs : leg(false), shin: bottom.bare ? legs : leg(true), foot
  };
}

/** What a bird wears (bird.js). The same top, drawn down to its hem with no trousers under it: it goes round the breast and the back, and
    the wings are free. No bottom: thin legs wear a sock in a shoe. → { garment, hood, tails, foot, sock, shod, colours }, garment null on
    bare feathers. colours: what a tie or a lanyard needs if it is drawn on the feathers themselves. */
export function plume(look, C) {
  const t = named(look.top ?? 'bare', 'top', TOP, TOPS), s = named(look.shoes ?? 'bare', 'shoes', SHOE, SHOES), top = TOP[t.kind], bare = t.kind === 'bare';
  if (look.bottom) named(look.bottom, 'bottom', BOTTOM, BOTTOMS);   /* a wrong name is said all the same */
  const tc = ramp(t.colour ?? '#7a2a3a'), ta = ramp(t.second ?? '#f1ede2'), sc = ramp(s.colour ?? '#d8321f'), sa = ramp(s.second ?? '#f1ede2'), waist = top.waist ?? 1, shod = s.kind !== 'bare';
  const garment = bare ? null : cloth(64, 40, [...tc, ...ta, ...WHITE, INK, PAPER, '#d8321f', '#2a4fa8', '#b8742a', '#f2c230', ...(look.chest?.colours ?? [])], (g, w, h) => {
    fill(g, w, h, tc[3], tc[2], tc[2], tc[1]);
    g.save(); g.scale(1, 1 / waist); top.chest(g, w, h, tc, ta); g.restore();
    /* it ends above the belly, on feathers: a hem, so that cloth of their colour is still cloth. And a shirt has a collar one can see */
    g.fillStyle = tc[1]; g.fillRect(0, h - 3, w, 1.2); g.fillStyle = tc[0]; g.fillRect(0, h - 1.6, w, 1.6);
    /* a coat is done up with two rows of brass buttons under a broad collar, and its front edge goes down to the hem */
    if (t.kind === 'coat') {
      g.fillStyle = tc[0]; g.fillRect(w / 2 + 5.2, 13, 1.4, h); g.fillRect(w / 2 - 15, 26.4, 8, 1.4); g.fillRect(w / 2 + 9, 26.4, 8, 1.4);
      g.fillStyle = '#f2c230'; for (const y of [17, 23.5, 30]) for (const side of [-1, 1]) g.fillRect(w / 2 + side * 3.6 - 1.3, y, 2.6, 2.6);
    }
    /* a knitted vest has a back, up to the neck: on arms the white there is the shirt going into its sleeves, and a bird has none */
    if (t.kind === 'vest') {
      g.save(); g.beginPath(); g.rect(0, 0, w * .25 + 6, h - 3); g.rect(w * .75 - 6, 0, w * .25 + 6, h - 3); g.clip(); fill(g, w, h, tc[3], tc[2], tc[2], tc[1]); g.restore();
      g.fillStyle = WHITE[3]; g.fillRect(0, 0, w * .25 + 2, 2.4); g.fillRect(w * .75 - 2, 0, w * .25 + 2, 2.4); g.fillStyle = tc[0]; g.fillRect(0, 2.4, w * .25 + 2, 1.2); g.fillRect(w * .75 - 2, 2.4, w * .25 + 2, 1.2);
    }
    if (t.kind === 'shirt') {
      g.fillStyle = tc[0]; g.fillRect(0, 0, w, 3.2); g.fillStyle = tc[3]; g.fillRect(0, 0, w, 2);
      for (const side of [-1, 1]) { g.fillStyle = tc[0]; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2 + side * 13, 0); g.lineTo(w / 2 + side * 9.4, 10.4); g.lineTo(w / 2, 4.2); g.fill(); g.fillStyle = tc[3]; g.beginPath(); g.moveTo(w / 2 + side * .8, 0); g.lineTo(w / 2 + side * 11.6, 0); g.lineTo(w / 2 + side * 8.8, 8.6); g.lineTo(w / 2 + side * .8, 3); g.fill(); }
    }
    for (const d of look.chest?.draw ?? []) d(g, w, h, tc, ta);
  });
  /* a boot goes up the leg, a sock is white with two stripes in the colour of its shoe, or of what is on the shoe if that is white too */
  const high = s.kind === 'boots', pale = c => Math.min(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))) > 190, stripe = pale(sc[2]) ? sa : sc;
  const sock = shod ? cloth(16, 8, [...WHITE, ...sc, ...stripe], (g, w, h) => { if (high) { fill(g, w, h, sc[3], sc[2], sc[1]); g.fillStyle = sc[0]; g.fillRect(0, 0, w, 1.4); } else { fill(g, w, h, WHITE[3], WHITE[3], WHITE[2]); g.fillStyle = stripe[2]; g.fillRect(0, 1.4, w, 1.2); g.fillRect(0, 3.8, w, 1.2); } }, 5) : null;
  return {
    garment, shod, sock, colours: [INK, PAPER, '#d8321f', '#2a4fa8', '#b8742a', '#f2c230', ...(look.chest?.colours ?? [])], hood: top.hood && !bare ? plain(tc, 16, 12, (g, w, h) => { g.fillStyle = tc[0]; g.fillRect(0, h - 2, w, 2); }) : null,
    /* the tails of a coat (bird.js): the picture goes all the way round, and they are the two quarters of it at the sides. A darker edge
       in front and behind, a hem, and the flap of a pocket */
    tails: top.skirt && !bare ? { part: top.skirt, pic: plain(tc, 32, 16, (g, w, h) => { g.fillStyle = tc[1]; for (const x of [2, 9, 22, 29]) g.fillRect(x, 0, 1.2, h); g.fillRect(0, h - 2.6, w, 1); g.fillStyle = tc[0]; g.fillRect(0, h - 1.6, w, 1.6); g.fillRect(5, 3, 3.4, 1.2); g.fillRect(23.6, 3, 3.4, 1.2); }) } : null,
    foot: shod ? cloth(24, 12, [...sc, ...sa, INK, PAPER, '#d8d2c0', '#d8321f'], (g, w, h) => { fill(g, w, h, sc[3], sc[2], sc[1]); SHOE[s.kind](g, w, h, sc, sa); }) : null
  };
}

/* ---------- Things ---------- */
const ring = (r0, r1, sides, ry = 1) => shape(tri => {
  const at = (i, r) => { const g = (i + .5) / sides * TAU; return [Math.sin(g) * r, Math.cos(g) * r * ry, 0, .5, .5]; };
  for (let i = 0; i < sides; i++) { tri(at(i + 1, r1), at(i, r1), at(i, r0)); tri(at(i + 1, r1), at(i, r0), at(i + 1, r0)); }
});
/* The same ring with a wall behind its outer edge: from the side it is still a rim and not a line in the air. */
const hoop = (r0, r1, sides, ry, deep) => shape(tri => {
  const at = (i, r, z) => { const g = (i + .5) / sides * TAU; return [Math.sin(g) * r, Math.cos(g) * r * ry, z, .5, .5]; };
  for (let i = 0; i < sides; i++) {
    tri(at(i + 1, r1, 0), at(i, r1, 0), at(i, r0, 0)); tri(at(i + 1, r1, 0), at(i, r0, 0), at(i + 1, r0, 0));
    tri(at(i, r1, 0), at(i + 1, r1, 0), at(i + 1, r1, -deep)); tri(at(i, r1, 0), at(i + 1, r1, -deep), at(i, r1, -deep));
  }
});
/* A ring round the skull at v, a little larger than it: [y, rx, rz, 0, cz] */
const band = (k, v, grow = 1.06, lift = 0) => { const f = k.skin.at(.5, v).p, b = k.skin.at(0, v).p, s = k.skin.at(.25, v).p; return [f[1] + lift, Math.abs(s[0]) * grow, (f[2] - b[2]) / 2 * grow, 0, (f[2] + b[2]) / 2]; };
const ink = plain(ramp('#2a2430'), 8, 8);
const hat = (x, from, colour, second, pom, brim) => {
  const { k, add } = x, c = ramp(colour), a = ramp(second), S = k.S, [y, rx, rz, , cz] = band(k, from, 1.1), up = (h, f) => [y + S * h, rx * f, rz * f, 0, cz];
  /* on feathers of its own colour the band of a wool hat would be lost: there it has a dark edge above and below */
  const pic = cloth(32, 16, [...c, ...a], (g, w, h) => { fill(g, w, h, c[3], c[2], c[2]); g.fillStyle = a[2]; g.fillRect(0, h - 6, w, 6); g.fillStyle = a[1]; for (let i = 1; i < w; i += 3) g.fillRect(i, h - 6, 1, 6); if (!pom) { g.fillStyle = c[1]; g.fillRect(0, h - 6, w, 1); } else if (x.fowl) { g.fillStyle = a[0]; g.fillRect(0, h - 1.4, w, 1.4); g.fillStyle = c[0]; g.fillRect(0, h - 7, w, 1); } });
  /* a wool hat is round, a cap has a flat top and a peak */
  add('head', tube(pom ? [up(0, 1), up(.15, 1.04), up(.32, .74), up(.42, .22)] : [up(0, 1), up(.06, 1.02), up(.27, 1.06), up(.33, .3)], 8, { spin: .5, ends: [false, true] }), pic);
  if (pom) add('head', tube([[0, S * .03], [S * .08, S * .1], [S * .17, S * .03]], 4), plain(a, 8, 8), pose(0, y + S * .4, cz));
  if (brim) add('head', lens(rx * .82, rz * .62, 6, S * .025, S * .025), plain(c, 8, 8), pose(0, y + S * .03, cz + rz * .98, 0, 1, -Math.PI / 2 + .22));
};
/* A hat of straw for the fields: a low crown, a ribbon, and a brim all the way round that keeps the sun out of the eyes, worn pushed back so that one still
   sees them. colour: the straw, second: the ribbon. wide: the brim, in heads. */
const sunhat = (x, colour, second, wide = .42) => {
  const { k, add } = x, c = ramp(colour), a = ramp(second), S = k.S, [y, rx, rz, , cz] = band(k, .74, 1.06), W = S * wide;
  const rings = [[-S * .02, rx * .96, rz * .96], [-S * .07, rx + W, rz + W], [S * .01, rx * 1.02, rz * 1.02], [S * .21, rx * .9, rz * .9]];
  /* where along the picture each ring is, as tube() lays it: the ribbon is round the foot of the crown */
  const len = [0]; for (let i = 1; i < rings.length; i++) len.push(len[i - 1] + Math.hypot(rings[i][0] - rings[i - 1][0], rings[i][1] - rings[i - 1][1]) + 1e-6);
  const v = i => 1 - len[i] / len[rings.length - 1];
  const pic = cloth(32, 32, [...c, ...a], (g, w, h) => {
    fill(g, w, h, c[3], c[2], c[2]);
    g.fillStyle = c[1]; for (let j = 1; j < h; j += 3) for (let i = j % 2 ? 0 : 2; i < w; i += 4) g.fillRect(i, j, 2, 1);
    g.fillStyle = c[1]; g.fillRect(0, v(1) * h, w, h);         /* what is under the brim is in its own shade */
    g.fillStyle = c[0]; g.fillRect(0, v(1) * h - 1.6, w, 1.6);   /* the rim, plaited round */
    const top = v(2) * h, deep = (v(2) - v(3)) * h * .46; g.fillStyle = a[2]; g.fillRect(0, top - deep, w, deep); g.fillStyle = a[0]; g.fillRect(0, top - 1, w, 1); g.fillStyle = a[3]; g.fillRect(0, top - deep, w, 1);
  });
  add('head', tube(rings, 8, { spin: .5, ends: [false, true] }), pic, pose(0, y, cz - S * .02, 0, 1, -.13));
};
const inHand = (x, side, shape, picture, at = pose(), habit) => { x.add('prop' + side, shape, picture, at); if (habit) x.habit[side] = habit; };
const size = x => x.B.H / 1.6 * (x.B.H > 2.2 ? .75 : 1);
/* What a bird carries with both wings is before its breast, in the middle, pressed to it, and the end of a wing is at each side of it
   (bird.js): low, or higher where a broad bird is narrower. w, h, d: the size of the thing. → where it stands on the chest.
   Both wings get the habit of the arm that ends there. */
function hug(x, w, h, d) {
  const { B, wing: M } = x, side = w / 2 + M.thick * .8, z0 = B.rz * .9 + B.bulge + .01, near = Math.min(d / 2, .07);
  let to = null, least = Infinity;
  for (const up of [.5, .62, .74]) { const t = [side, B.T * up, z0 + near], off = ends(M, t, true)[0] - side; if (off < least - .004) { least = off; to = t; } if (off < .02) break; }
  const arm = armTo(B, to);
  /* the left wing never lets go, whatever the right one is asked to do (people.js) */
  x.habit.L = { arm, press: true }; x.habit.R = { arm, press: true };
  x.ahead = z0 + d;   /* so far it reaches in front now */
  return pose(0, to[1] - h / 2, z0 + d / 2);
}

/* ---------- Glasses ---------- */
const SIDES = 8, sum = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
const turned = (X, Y, Z, p) => pose().makeBasis(...[X, Y, Z].map(([x, y, z]) => ({ x, y, z }))).setPosition(...p);
/** A flat band through the points, `half` to each side of them along `up`: the bridge and the arms. It is seen from the side
    that has `up` on its left as it goes. */
const strap = (points, half, up = [0, 1, 0]) => shape(tri => {
  const lo = p => [...sum(p, up, -half), .5, .5], hi = p => [...sum(p, up, half), .5, .5];
  for (let i = 0; i + 1 < points.length; i++) { const a = points[i], b = points[i + 1]; tri(lo(a), lo(b), hi(b)); tri(lo(a), hi(b), hi(a)); }
}, { flat: true });
/** A lens in its rim, for a disc() of SIDES corners: the glass is the coat seen through it, a shade lighter. thick: the rim's share. */
const glass = (rim, coat, thick) => cloth(16, 16, [...rim, coat, '#ffffff'], (g, w, h) => {
  g.fillStyle = rim[2]; g.fillRect(0, 0, w, h);
  g.fillStyle = coat; g.beginPath();
  for (let i = 0; i < SIDES; i++) { const a = (i + .5) / SIDES * TAU; g.lineTo(w / 2 + Math.sin(a) * w / 2 * (1 - thick), h / 2 - Math.cos(a) * h / 2 * (1 - thick)); }
  g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(4, 8.6); g.lineTo(7.6, 4.4); g.lineTo(9, 5.4); g.lineTo(5.4, 9.6); g.fill();
}, 0);

/* Where the eyes look ahead, a rim stands in front of each. A long face with its eyes at its sides (perch, in heads.js) wears
   the pair down its nose and looks over it: two rings on its temples would read as sore eyes. Shades cover the eyes on everybody.
   Either way it is one pair: a bridge over the nose and an arm back to each ear. */
function spectacles(x, dark) {
  const { k, add } = x, S = k.S, thick = S * .045, tint = ramp(x.look.frames ?? '#2a2430'), rim = dark ? ink : plain(tint, 8, 8);
  const shade = dark && cloth(8, 8, ['#1c1830', '#3a3660', '#8a8ac0'], (g, w, h) => { g.fillStyle = '#1c1830'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3660'; g.fillRect(0, 0, w, 3); g.fillStyle = '#8a8ac0'; g.fillRect(1, 1, 3, 1); }, 0);
  const perched = !!k.perch && !!k.muzzle && !dark;
  /* Shades on a bird whose eyes are at the sides of its head: two discs there are two lumps at its temples, and a bar between them.
     It wears one dark band round its face instead, from temple to temple, high at each eye and narrow over the beak, with a short arm
     back from each end. It lies off the feathers by as much as the eyes stand out, and covers them with their rims. */
  if (dark && x.fowl && Math.abs(k.eyes[0].a ?? 0) > .122) {
    const e = k.eyes.find(o => o.side > 0), a = Math.abs(e.a), r = e.r, up = r / S, skin = (u, v, lift) => { const q = k.skin.at(.5 + u, e.v + v); return sum(q.p, q.n, lift); };
    /* over the eye the band is flat and stands before it, as a glass does: the eye is turned ahead and stands off the head at its outer
       edge, and nothing of it, its lid or the feathers behind it is outside the band. From there it goes back to the head */
    const glass = (out, high) => sum(sum(sum(e.c, e.Z, r * .42 + S * .016), e.X, r * out), e.Y, r * high);
    /* [top, bottom] of the left half: the bridge, the inner corner, the two edges of the eye, the outer corner. A head is round and
       the band is flat between these, so there are five */
    const half = [[skin(.026, up * .74, S * .03), skin(.026, up * .24, S * .03)], [skin(a - .082, up * 1.04, S * .04), skin(a - .082, up * -.92, S * .04)],
      [glass(-.86, 1.14), glass(-.86, -1.2)], [glass(1.22, 1.12), glass(1.22, -1.16)], [skin(a + .125, up * .86, S * .03), skin(a + .125, up * -.7, S * .03)]];
    const flip = p => [-p[0], p[1], p[2]], cols = [...half.map(([t, b]) => [flip(t), flip(b)]).reverse(), ...half];
    add('head', shape(tri => {
      for (let i = 0; i + 1 < cols.length; i++) {
        const [t0, b0] = cols[i], [t1, b1] = cols[i + 1], s0 = i / (cols.length - 1), s1 = (i + 1) / (cols.length - 1);
        const A = [...b0, s0, 0], B = [...b1, s1, 0], C = [...t1, s1, 1], D = [...t0, s0, 1];
        tri(A, B, C); tri(A, C, D);
      }
    }), shade);
    for (const side of [1, -1]) { const from = skin(side * (a + .125), up * .3, S * .03), to = skin(side * (a + .215), up * .3, S * .012); add('head', strap(side > 0 ? [from, to] : [to, from], thick / 2), rim); }
    return;
  }
  let pair, front = -Infinity;
  if (perched) {
    /* on the ridge of the muzzle, `perch` heads along it, standing a little back as the face slopes */
    const [my, mz, pitch, , rings] = k.muzzle, t = k.perch, cos = Math.cos(pitch * RAD), sin = Math.sin(pitch * RAD);
    let i = 1; while (i + 1 < rings.length && rings[i][0] < t) i++;
    const [z0, , r0, , c0 = 0] = rings[i - 1], [z1, , r1, , c1 = 0] = rings[i], f = Math.max(0, Math.min(1, (t - z0) / (z1 - z0))), ridge = c0 + r0 + (c1 + r1 - c0 - r0) * f;
    const top = [0, (my + ridge * cos - t * sin) * S, (mz + ridge * sin + t * cos) * S], lean = .2, wrap = .3, Y = [0, Math.cos(lean), -Math.sin(lean)], ahead = [0, Math.sin(lean), Math.cos(lean)];
    const R = S * .135, ry = R * .9, lens = glass(tint, mix(x.C.fur[2], '#f4fbff', .55), thick / R);
    pair = k.eyes.map(e => {
      /* each glass turned a little outwards, so that from the side it is not only an edge */
      const X = sum([Math.cos(wrap), 0, 0], ahead, -e.side * Math.sin(wrap)), Z = sum([e.side * Math.sin(wrap), 0, 0], ahead, Math.cos(wrap));
      return { e, X, Y, Z, R, ry, c: sum(sum(top, Y, ry * .45), [e.side, 0, 0], S * .03 + R * Math.cos(wrap)) };
    });
    for (const { X, Y, Z, c } of pair) {
      add('head', disc(R, ry, SIDES), lens, turned(X, Y, Z, sum(c, Z, S * .004)));
      add('head', disc(R, ry, SIDES), lens, turned(sum([0, 0, 0], X, -1), Y, sum([0, 0, 0], Z, -1), sum(c, Z, -S * .004)));   /* and seen from behind */
    }
  } else {
    pair = k.eyes.map(e => { const R = Math.max(e.r * (dark ? 1.5 : 1.4), S * (dark ? .14 : .125)); return { e, X: e.X, Y: e.Y, Z: e.Z, R, ry: R * (dark ? .86 : .92), c: sum(e.c, e.Z, e.r * .62) }; });
    /* a bird's eyes are large and turned outwards: its rims are seen from the side more than anybody's, and have depth */
    for (const { X, Y, Z, R, ry, c } of pair) add('head', dark ? disc(R, ry, SIDES) : x.fowl ? hoop(R - thick, R, 6, ry / R, thick * 1.8) : ring(R - thick, R, SIDES, ry / R), dark ? shade : rim, turned(X, Y, Z, c));
    front = k.skin.at(.5, k.eyes[0].v).p[2] + S * .03;   /* the bridge goes round the brow, not through it */
  }
  const edge = ({ e, X, Y, R, ry, c }, out, up) => sum(sum(c, X, e.side * out * (R - thick / 2)), Y, ry * up);
  /* An arm ends at the side of the head, under the eye if the pair sits lower, and never out on a spike or a curl of wool. */
  const ear = o => {
    const { e } = o, a = perched ? .27 : Math.min(.32, Math.max(.25, Math.abs(e.a ?? .1) + .13)), s = k.skin.at(.5 + a, e.v - (perched ? .14 : 0));
    const p = sum(s.p, s.n, S * (perched ? -.02 : .01));   /* from the muzzle it goes in behind the cheek */
    p[0] = e.side * Math.min(p[0], Math.abs(edge(o, 1, 0)[0]) + S * .1);
    return p;
  };
  const [l, r] = pair, il = edge(l, -1, .3), ir = edge(r, -1, .3);
  add('head', strap([ir, [0, Math.max(il[1], ir[1]) + thick * .3, Math.max(il[2], front)], il], thick / 2), rim);
  add('head', strap([edge(l, 1, .1), ear(l)], thick / 2), rim);
  add('head', strap([ear(r), edge(r, 1, .1)], thick / 2), rim);
}

export const EXTRA = {
  glasses: { make(x) { spectacles(x, false); } },
  shades: { make(x) { spectacles(x, true); } },
  beanie: { make(x) { hat(x, .66, x.look.hat ?? '#c8442a', x.look.hat2 ?? x.look.hat ?? '#c8442a', true); } },
  cap: { make(x) { hat(x, .74, x.look.hat ?? '#2a4fa8', x.look.hat2 ?? x.look.hat ?? '#2a4fa8', false, true); } },
  straw: { make(x) { sunhat(x, x.look.hat ?? '#e3bd62', x.look.hat2 ?? '#8a4a2a'); } },
  headphones: { make(x) {
    const { k, add } = x, S = k.S, c = plain(ramp(x.look.phones ?? '#2a2430'), 8, 8), soft = plain(ramp('#d8321f'), 8, 8);
    for (const s of [1, -1]) { const p = k.skin.at(.5 + s * .25, .5); add('head', tube([[0, S * .14, S * .16], [S * .09, S * .11, S * .13]], 6, { ends: [false, true] }), soft, pose(p.p[0], p.p[1], p.p[2], 0, 1, 0, -s * Math.PI / 2)); }
    const pts = [.5, .7, .88, .97].map(v => k.skin.at(.75, v).p), top = k.skin.at(.5, 1).p, path = [...pts.map(p => [p[0] * 1.08 + S * .03, p[1] + S * .03]), [0, top[1] + S * .07], ...pts.reverse().map(p => [-p[0] * 1.08 - S * .03, p[1] + S * .03])], z = pts[0][2], w = S * .05;
    add('head', shape(tri => { for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], A = [a[0], a[1], z + w, 0, 0], B = [b[0], b[1], z + w, 1, 0], C = [b[0], b[1], z - w, 1, 1], D = [a[0], a[1], z - w, 0, 1]; tri(B, A, D); tri(B, D, C); } }), c);
  } },
  backpack: { before(x) { x.chest.push((g, w, h) => { g.fillStyle = x.pack[1]; g.fillRect(w / 2 - 13, 0, 3, 17); g.fillRect(w / 2 + 10, 0, 3, 17); }); x.pack = ramp(x.look.pack ?? '#3a7a5a'); },
    make(x) {
      const { B, add } = x, c = x.pack, w = B.br * 1.5, h = B.T * .7;
      add('chest', slab(w, h, B.rz * .9, { taper: .8 }), cloth(32, 24, [...c, INK, '#f2c230'], (g, a, b) => { fill(g, a, b, c[3], c[2], c[1]); g.fillStyle = c[1]; g.fillRect(4, 12, 8, 9); g.fillRect(0, 7, a, 1.2); g.fillStyle = '#f2c230'; g.fillRect(7, 11, 2, 3); }), pose(0, B.T * .22, -B.rz * 1.15));
    } },
  frappe: { make(x) {
    const k = size(x), cup = cloth(16, 16, ['#5a3418', '#8a5a2a', '#e8d6b0', '#f7f2e4', '#d8321f'], (g, w, h) => { fill(g, w, h, '#f7f2e4', '#e8d6b0', '#8a5a2a', '#5a3418'); g.fillStyle = '#f7f2e4'; g.fillRect(0, 0, w, 2); });
    inHand(x, 'R', tube([[-.06 * k, .03 * k], [.07 * k, .042 * k], [.085 * k, .02 * k]], 6), cup, pose(0, 0, .02 * k), { arm: [14, 2, 96, 8], sip: [58, 16, 142, 26], every: 9 });
    x.add('propR', slab(.012 * k, .11 * k, .012 * k), plain(ramp('#d8321f'), 8, 8), pose(.012 * k, .04 * k, .02 * k, 0, 1, 0, -.22));
  } },
  phone: { make(x) {
    const k = size(x), screen = cloth(8, 12, ['#1c1830', '#8ad0f0', '#f7f2e4', '#2a2430'], (g, w, h) => { g.fillStyle = '#2a2430'; g.fillRect(0, 0, w, h); g.fillStyle = '#8ad0f0'; g.fillRect(1, 1, w - 2, h - 3); g.fillStyle = '#f7f2e4'; g.fillRect(2, 3, 4, 1); g.fillRect(2, 5, 3, 1); }, 0);
    inHand(x, 'R', slab(.075 * k, .14 * k, .014 * k), screen, pose(0, -.03 * k, .03 * k, Math.PI, 1, -.5), { arm: [34, -6, 112, 24], head: 20, tilted: true });
  } },
  clipboard: { make(x) {
    const k = size(x), board = cloth(16, 20, ['#8a5a2a', '#f7f2e4', '#b8b0a0', '#6a6a76', INK], (g, w, h) => { g.fillStyle = '#8a5a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f2e4'; g.fillRect(1.6, 2.4, w - 3.2, h - 4); g.fillStyle = '#6a6a76'; g.fillRect(w / 2 - 3, 0, 6, 3); g.fillStyle = '#b8b0a0'; for (let y = 6; y < h - 3; y += 2.6) g.fillRect(3.4, y, w - 7, 1); });
    inHand(x, 'L', slab(.21 * k, .29 * k, .018 * k), board, pose(-.02 * k, -.06 * k, .06 * k, .3, 1, -.3), { arm: [26, -4, 104, 46], tilted: true });
  } },
  papers: { make(x) {
    const k = size(x), pile = cloth(16, 16, ['#f7f2e4', '#d8d2c0', '#b8b0a0', '#f2c230', '#8ad0f0'], (g, w, h) => { g.fillStyle = '#f7f2e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8b0a0'; for (let y = 1; y < h; y += 2) g.fillRect(0, y, w, .7); g.fillStyle = '#f2c230'; g.fillRect(0, 5, w, 1.6); g.fillStyle = '#8ad0f0'; g.fillRect(0, 10, w, 1.2); });
    if (x.fowl) return x.add('chest', slab(.29 * k, .18 * k, .22 * k), pile, hug(x, .29 * k, .18 * k, .22 * k));   /* the long side across the breast */
    inHand(x, 'L', slab(.24 * k, .2 * k, .3 * k), pile, pose(-.1 * k, -.08 * k, .1 * k), { arm: [24, 2, 92, 30] });
    x.habit.R = { arm: [24, 2, 92, 30] };
  } },
  /* A box of food from home, carried with both hands and not to be refused. */
  tupper: { make(x) {
    const k = size(x), box = cloth(16, 12, ['#f7f2e4', '#d8d2c0', '#4a8ac8', '#2a5a98', '#d8742a', '#8a9a3a'], (g, w, h) => { g.fillStyle = '#f7f2e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8742a'; g.fillRect(0, 5, w, 5); g.fillStyle = '#8a9a3a'; for (let i = 1; i < w; i += 5) g.fillRect(i, 6, 2, 2); g.fillStyle = '#4a8ac8'; g.fillRect(0, 0, w, 3.4); g.fillStyle = '#2a5a98'; g.fillRect(0, 3, w, 1); });
    if (x.fowl) return x.add('chest', slab(.3 * k, .13 * k, .22 * k), box, hug(x, .3 * k, .13 * k, .22 * k));
    inHand(x, 'L', slab(.3 * k, .13 * k, .22 * k), box, pose(-.14 * k, -.02 * k, .12 * k), { arm: [26, 0, 88, 24] });
    x.habit.R = { arm: [26, 0, 88, 24] };
  } },
  lanyard: { before(x) { x.chest.push((g, w, h) => {
    g.strokeStyle = x.look.lanyard ?? '#2a4fa8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w / 2 - 7, 0); g.lineTo(w / 2, 17); g.lineTo(w / 2 + 7, 0); g.stroke();
    g.fillStyle = PAPER; g.fillRect(w / 2 - 3.4, 16, 6.8, 8.6); g.fillStyle = x.C.fur[2]; g.fillRect(w / 2 - 1.6, 17.6, 3.2, 3); g.fillStyle = INK; g.fillRect(w / 2 - 2.2, 22, 4.4, .9);
  }); } },
  tie: { before(x) { x.chest.push((g, w) => { const c = ramp(x.look.tie ?? '#d8321f'); g.fillStyle = c[2]; g.beginPath(); g.moveTo(w / 2 - 2.4, 1); g.lineTo(w / 2 + 2.4, 1); g.lineTo(w / 2 + 3, 20); g.lineTo(w / 2, 24); g.lineTo(w / 2 - 3, 20); g.fill(); g.fillStyle = c[0]; g.fillRect(w / 2 - 2.6, 3.6, 5.2, 1.2); }); } },
  /* The whites of somebody who paints: what has dripped on them, in the pencils of the coat, the red and the yellow of every chest, and the colour of its collar. */
  splashes: { before(x) { x.chest.push((g, w, h, c, a) => { for (const [k, u, v, r] of [['#f2c230', .4, .5, 2.2], [a[2], .62, .6, 2], ['#d8321f', .56, .38, 1.3], ['#2a4fa8', .35, .64, 1.4], ['#f2c230', .7, .42, 1.5], ['#f2c230', .08, .5, 2], [a[2], .92, .58, 1.8], ['#d8321f', .16, .36, 1.2]]) { g.fillStyle = k; g.beginPath(); g.ellipse(u * w, v * h, r, r * .8, .5, 0, TAU); g.fill(); } }); } },
  badge: { before(x) { x.chest.push((g, w) => { g.fillStyle = '#f2c230'; g.beginPath(); g.arc(w / 2 - 10, 12, 3, 0, TAU); g.fill(); g.fillStyle = '#b8742a'; g.fillRect(w / 2 - 11, 11, 2, 2); }); } },
  scarf: { make(x) {
    const { B, add } = x, c = ramp(x.look.scarf ?? '#d8a02a'), a = ramp(x.look.scarf2 ?? '#7a2a3a'), y = B.T * .9, r = B.br * .78;
    const pic = cloth(16, 16, [...c, ...a], (g, w, h) => { fill(g, w, h, c[3], c[2], c[1]); g.fillStyle = a[2]; for (let i = 0; i < h; i += 5) g.fillRect(0, i, w, 2); });
    if (x.fowl) {
      /* round the neck of a bird, outside whatever it wears: a thick roll between the egg and the head, and its end lying on the breast */
      const M = x.wing, m = B.rx * .07 + .012, y0 = B.T * .8, y1 = B.T * 1.08, lo = girth(M, y0), mid = girth(M, B.T * .93), hi = girth(M, B.T * 1.02);
      add('chest', tube([[y0, lo[0] + m * .5, lo[1] + m * .5, 0, lo[2]], [B.T * .93, mid[0] + m * 1.5, mid[1] + m * 1.5, 0, mid[2]], [y1, hi[0] + m * .9, hi[1] + m * .9, 0, hi[2]]], 8, { spin: .5, ends: [false, false] }), pic);
      const wide = B.rx * .34, long = B.T * .42, at = B.rx * .3, front = y => { const g = girth(M, y); return g[2] + g[1] * Math.sqrt(Math.max(0, 1 - (at / g[0]) ** 2)); };
      const top = y0 + B.T * .06, zt = front(top), zb = front(top - long);
      return add('chest', slab(wide, Math.hypot(long, zt - zb), .034), pic, pose(at, top - long, zb + .024, 0, 1, Math.atan2(zt - zb, long), .06));
    }
    add('chest', tube([[y, r * 1.04, r * .86], [y + B.T * .2, r * .9, r * .74]], 8, { spin: .5, ends: [false, false] }), pic);
    add('chest', slab(r * .5, B.T * .42, r * .16), pic, pose(r * .46, y - B.T * .38, B.rz * .98, 0, 1, -.08, .1));
  } },
  /* What a grandmother has: her hair in a knot, and a knitted shawl over her shoulders that is pinned in front. */
  bun: { make(x) { const { k, add } = x, S = k.S, p = k.skin.at(0, .84).p; add('head', tube([[-S * .15, S * .07], [0, S * .2], [S * .16, S * .1]], 6), plain(ramp(x.look.hair ?? '#dcdce0'), 12, 8), pose(0, p[1] + S * .12, p[2] + S * .02, 0, 1, -.5)); } },
  shawl: { make(x) {
    const { B, add } = x, { T, br, rx, rz } = B, c = ramp(x.look.shawl ?? '#8d57b4'), a = ramp(x.look.shawl2 ?? '#b586d6'), wide = Math.max(br, rx);
    add('chest', tube([[T * .36, wide * 1.1, rz * 1.2, 0, B.bulge], [T * .72, wide * 1.12, rz * 1.12, 0, B.bulge * .5], [T * .98, br * .74, br * .7], [T * 1.08, br * .5, br * .48]], 9, { spin: .5, ends: [false, false], warp: (i, j) => j ? 1 : i % 2 ? 1.05 : .97 }),
      cloth(64, 24, [...c, ...a, '#d99a35'], (g, w, h) => {
        fill(g, w, h, c[3], c[2], c[1]);
        g.strokeStyle = a[3]; g.lineWidth = 1; for (const y of [7, 12, 17]) { g.beginPath(); for (let i = 0; i <= w; i += 4) g.lineTo(i, y + (i / 4 % 2 ? 1.6 : -1.6)); g.stroke(); }
        g.fillStyle = c[0]; for (let i = 0; i < w; i += 4) g.fillRect(i, h - 3, 2, 3);
        g.fillRect(w / 2 - .6, 5, 1.2, h); g.fillStyle = '#d99a35'; g.fillRect(w / 2 - 2, 4, 4, 4);
      }));
  } },
  bowtie: { make(x) { const { B, add } = x, r = B.br * .3, c = plain(ramp(x.look.tie ?? '#d8321f'), 8, 8); for (const s of [1, -1]) add('chest', tube([[0, r * .12, r * .12], [r, r * .2, r * .62]], 4, { spin: .5 }), c, pose(0, B.T * .92, B.rz * .78, 0, 1, 0, -s * Math.PI / 2)); } },
  /* On a bird it is the bag of the pigeon of the yard (src/player/bag.js): a leather strap that lies on whatever it wears, in a slanted
     loop from its right shoulder to its left hip, and the bag on it there, in front of the wing. The wing stays out of it. */
  bag: { before(x) { if (!x.fowl) x.chest.push((g, w, h) => { const [u, v] = [w * .75 + 4, h * .78]; g.strokeStyle = '#5a3a22'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(w * .25, 0); g.lineTo(u, v); g.moveTo(w * .25, 0); g.lineTo(-6, h * .2); g.moveTo(w + 4, h * .15); g.lineTo(u, v); g.stroke(); }); },
    make(x) {
      const { B, add } = x, c = ramp(x.look.pack ?? '#8a5a2a'), picture = cloth(16, 12, [...c, '#f2c230'], (g, w, h) => { fill(g, w, h, c[3], c[2], c[1]); g.fillStyle = c[0]; g.fillRect(0, 3, w, 1.2); g.fillStyle = '#f2c230'; g.fillRect(w / 2 - 1, 3, 2, 2.4); });
      if (!x.fowl) { const [wide, high, deep, at] = [B.rz * 1.5, B.T * .42, B.br * .5, pose(B.rx * 1.12, -B.T * .16, 0, Math.PI / 2)]; return add('chest', slab(wide, high, deep), picture, at); }
      const M = x.wing, HIGH = B.T * .99, LOW = B.T * .1, TOP = TAU * .13, HIP = TOP + Math.PI, n = 12, half = Math.max(.016, B.H * .013), wide = B.rx * 1.05, high = B.T * .34, deep = B.rx * .36;
      const height = a => (HIGH + LOW) / 2 + (HIGH - LOW) / 2 * Math.cos(a - TOP);
      const point = (a, dy, out) => { const y = height(a) + dy, [rx, rz, cz] = girth(M, y); return [-Math.sin(a) * (rx + out), y, cz - Math.cos(a) * (rz + out)]; };
      add('chest', shape(tri => {
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU, b = (i + 1) / n * TAU, u = i % 2, v = 1 - u, p = [[a, -half, u, 0], [b, -half, v, 0], [b, half, v, 1], [a, half, u, 1]].map(([t, dy, s, r]) => [...point(t, dy, .014), s, r]);
          tri(p[0], p[1], p[2]); tri(p[0], p[2], p[3]);
        }
      }), cloth(12, 6, ['#6b3f20', '#8a5429', '#a86c36', '#c68b4c'], (g, w, h) => { fill(g, w, h, '#a86c36', '#8a5429', '#6b3f20'); g.fillStyle = '#c68b4c'; g.fillRect(0, 1, w, .8); g.fillRect(0, h - 1.8, w, .8); }));
      const [px, py, pz] = point(HIP, 0, deep / 2 + .012), y = py - high * .62;
      add('chest', slab(wide, high, deep), picture, pose(px, y, pz, Math.atan2(-Math.sin(HIP), -Math.cos(HIP))));
      M.round.push([px, y + high / 2, pz, Math.hypot(wide, high) * .46]);
    } },
  /* A piece of chalk, small in a large hand, and its dust on the sleeve. A wing that hangs lies back, so a bird holds it out a little further. */
  chalk: { make(x) { const k = size(x); inHand(x, 'R', tube([[-.06 * k, .017 * k], [.08 * k, .017 * k]], 3), plain(WHITE, 8, 8), pose(0, -.01 * k, .05 * k, 0, 1, 1.35), { arm: x.fowl ? [36, 4, 62, 10] : [12, 6, 44, 10], tilted: true }); } },
  /* A scythe, made to his measure: a shaft of ash with two grips, the left hand at the upper one and the right hand at the lower, and a blade that lies flat on the
     ground when the shaft comes up to his hands. It is drawn with the heel of its blade in the middle, the blade along x, to his left, and the shaft coming back
     and up. people.js holds it: at work as the pose says ('mow'), on his shoulder when he walks, and beside him on its blade when he stands. */
  scythe: { make(x) {
    if (x.fowl) return;   /* a wing has no grip */
    const k = size(x), long = 1.06 * k, whole = long + .08 * k, lie = 37 * RAD, low = .8 * k, sag = .04 * k, knee = .36 * whole, set = pose(0, 0, 0, 0, 1, lie - Math.PI / 2);
    const wood = plain(ramp('#b98a4c'), 8, 8), dark = plain(ramp('#7d5630'), 8, 8), bent = at => at < knee ? sag * at / knee : sag * (whole - at) / (whole - knee);
    x.add('tool', tube([[-.02 * k, .024 * k], [knee, .025 * k, .025 * k, 0, sag], [whole, .02 * k]], 3, { ends: [false, true] }), wood, set);
    /* a grip stands off the shaft, the upper one a little to his left and the lower one to his right: a hand closes round its middle */
    const grips = {};
    for (const [side, at, lean] of [['L', long, -.5], ['R', low, .5]]) {
      const peg = set.clone().multiply(pose(0, at, bent(at), 0, 1, Math.PI / 2, lean)), m = peg.elements, mid = .058 * k;
      x.add('tool', tube([[0, .02 * k], [.11 * k, .023 * k]], 3, { ends: [false, true] }), dark, peg);
      grips[side] = [m[4] * mid + m[12], m[5] * mid + m[13], m[6] * mid + m[14]];
    }
    /* the blade: its back is thick and away from him, its edge thin and towards him, and its point comes round to him */
    const B = [[0, .058, -.042], [.24, .046, -.058], [.47, -.006, -.084], [.66, -.108, -.108]].map(p => p.map(v => v * k)), rib = .016 * k, n = B.length - 1;
    x.add('tool', shape(tri => {
      for (let i = 0; i < n; i++) {
        const [x0, b0, e0] = B[i], [x1, b1, e1] = B[i + 1], u0 = i / n, u1 = (i + 1) / n, r1 = i + 1 < n ? rib : .002 * k;
        const A = [x0, 0, e0, u0, 0], C = [x1, 0, e1, u1, 0], D = [x1, r1, b1, u1, 1], E = [x0, rib, b0, u0, 1], F = [x0, -.002 * k, b0, u0, .6], G = [x1, -.002 * k, b1, u1, .6];
        tri(A, D, C); tri(A, E, D); tri(A, C, G); tri(A, G, F); tri(E, F, G); tri(E, G, D);
      }
      const [, b0, e0] = B[0]; tri([0, 0, e0, 0, 0], [0, -.002 * k, b0, 0, .6], [0, rib, b0, 0, 1]);
    }, { flat: true }), cloth(16, 8, ['#e9eef0', '#b9c1c6', '#8d979e', '#5e686f'], (g, w, h) => { fill(g, w, h, '#8d979e', '#b9c1c6', '#b9c1c6'); g.fillStyle = '#5e686f'; g.fillRect(0, 0, w, 1.4); g.fillStyle = '#e9eef0'; g.fillRect(0, h - 2, w, 2); }, 4));
    x.tool = { long, lie, grips, far: .66 * k };
  } },
  moustache: { make(x) { const { k, add } = x, S = k.S, t = k.lip ?? [0, S * .3, S * .5]; for (const s of [1, -1]) add('head', lens(S * .15, S * .055, 5, S * .03, S * .01), plain(ramp(x.look.hair ?? '#3a2a22'), 8, 8), pose(s * S * .12, t[1], t[2], 0, 1, 0, -s * .3)); } }
};
export const EXTRAS = Object.keys(EXTRA);

/* What grows on some of them by itself. */
export const BODY = {
  /* The shell is worn like a rucksack that was never taken off. */
  shell(x) {
    const { B, add } = x, c = ramp('#6a7a3a'), a = ramp('#c8b86a');
    add('chest', tube([[-B.rz * 1.5, B.br * .2, B.T * .12], [-B.rz * 1.2, B.br * .82, B.T * .4], [-B.rz * .5, B.br * 1.12, B.T * .56], [0, B.br * 1.16, B.T * .6]], 8, { axis: 'z', spin: .5, ends: [true, false] }),
      cloth(32, 32, [...c, ...a], (g, w, h) => { fill(g, w, h, c[2], c[2], c[1]); g.strokeStyle = a[2]; g.lineWidth = 1.6; for (let y = 4; y < h; y += 9) for (let i = 0; i < 5; i++) { g.beginPath(); g.rect(i * 8 - (y % 2 ? 4 : 0), y, 8, 9); g.stroke(); } g.fillStyle = c[0]; g.fillRect(0, h - 3, w, 3); }), pose(0, B.T * .48, -B.rz * .2));
  },
  /* A goldfish that leans out of its bowl. The bowl sits on the shoulders, and only the fish turns. */
  bowl(x) {
    const { B, k, add } = x, S = k.S, [bx, by, bz] = x.base;
    const glass = cloth(48, 32, ['#bfe8ec', '#8fd0dc', '#5aa8c4', '#3a7aa8', '#ffffff', '#c8b890', '#5a9a4a', '#e8dcc0'], (g, w, h) => {
      fill(g, w, h, '#bfe8ec', '#8fd0dc', '#5aa8c4', '#3a7aa8');
      g.fillStyle = '#c8b890'; g.fillRect(0, h - 4, w, 4); g.fillStyle = '#e8dcc0'; for (let i = 0; i < 12; i++) g.fillRect((i * 13) % w, h - 4 + (i % 2) * 2, 2, 1.4);
      g.strokeStyle = '#5a9a4a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w * .2, h - 3); g.quadraticCurveTo(w * .14, h - 12, w * .22, h - 18); g.moveTo(w * .8, h - 3); g.quadraticCurveTo(w * .86, h - 10, w * .78, h - 15); g.stroke();
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 2); g.fillRect(w * .36, 6, 2, 9); g.fillRect(w * .41, 8, 1.2, 4); g.fillRect(w * .68, 12, 1.4, 1.4); g.fillRect(w * .72, 8, 2, 2);
    });
    add('chest', tube([[-.06, .3, .3], [.14, .52, .5], [.44, .6, .58], [.72, .5, .48], [.84, .4, .38]].map(r => r.map(v => v * S)), 10, { spin: .5, ends: [true, false] }), glass, pose(bx, by, bz));
    add('chest', disc(S * .46, S * .44, 8), plain(ramp('#8fd0dc'), 8, 8), pose(bx, by + S * .74, bz, 0, 1, -Math.PI / 2));
  }
};

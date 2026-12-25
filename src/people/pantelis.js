/* Παντελής, «ο Διευθυντής του Πύργου»: a magpie. Black and white like a tailcoat he was born in, tall and thin beside the round pigeons, with a
   long tail that he carries high off the ground, blue on his wings and green on his tail. Under his left wing he keeps a flat case of
   calling cards and printed strips, and so whatever he does, he does with the right one. He is not made from the kit: like Γιαγιά he has shapes
   and pictures of his own. He takes every pose of poses.js in his own manner, and answers as person() does (cast.js: role('pantelis')).
     pantelis() → { root, joints, body, line, triangles, strike(pose, t, extra), tail(up), sign(high), free(), hold, tall, eye, r, girth, berth, beak, gait, poses, look, measures }
       strike   every pose of poses.js, and his own (OWN). extra: { look, talk, seat, carry } as for person()
                  idle    he stands very straight and waits. Only his lids move, and now and then the end of his tail
                  walk    small quick steps, tail high. run: the same, quicker: he is never seen running
                  talk    the end of his right wing makes the point, once, and is put back
                  sit     stiffly, at the front of the seat: the case on his knees with both wings on it, his tail straight up between his back and the wall
                  point   the right wing, stretched at what is straight ahead of him, and it stays there
                  bow     a little, from the hips, his eyes shut, the wing across his waist, and up again: BOW seconds, then he stands as in idle
                  card    the right wing goes to the case, comes out with a card and holds it out to whoever stands before him: out
                          after CARD seconds, and it stays out. give is the same
                  paste   takes a strip from the case, puts it on a sign REACH ahead of his middle and smooths it flat with the wing, twice
                          across. The strip is on the sign PASTE.on seconds after he began: add strip() to the sign then. Done at PASTE.done.
                          One sees it best from behind him, a little from his left
                  watch   the watch comes out of his feathers on its chain, and he looks down at it for as long as he is left to
       tail(up) 1: carried high, as always. 0: he lets it down, once, at the end, and it stays down in whatever he does. It takes a second, he sinks a
                little with it, and his eyes, which have seen everything before, are wide open for the first time
       sign(high)   metres over his feet where the middle of the sign is that he pastes on: 1.45 if not told, 1 to 1.7
       Standing, his tail reaches 1.05 m behind him, at the height of a table and up: not with his back to a wall.
     card(o) → Object3D        his calling card, .34 × .2 m if not told (o.w), upright, facing +z, its middle at the origin. o.line: a sentence more, under what he is
     strip(text, width, o) → Object3D   the printed strip he pastes over a sign: paper of that width, as high as its letters need, one corner lifted off. \n
                               begins a second line. It lies in the xy plane facing +z with its middle at the origin: put it LIFT in front of the sign.
                               o.high: another height. o.corner: which one is off, 'tr' tl br bl. o.turn: radians it is askew, a hair if not told
       Both: o.game writes it as game.writing does, so that it is on the list of the place and goes with it. They have w, h, words, tint(colour) for the
       light of the hour, and off(), which takes them away and gives back their picture. Two draw calls each
   He himself: two draw calls, 843 triangles, and 70 more while something is out of the case. Metres, facing +z, his left is +x. */
import * as THREE from 'three';
import { rig } from '../engine/rig.js';
import { placed, pose, shape } from '../engine/shapes.js';
import { fill } from '../engine/paint.js';
import { createWriting } from '../engine/writing.js';
import { centred, crate, join, paint, pipe } from '../world/kit.js';
import { lens, tube } from './form.js';
import { miss } from './names.js';
import { NAMES, POSE, RATE, blank, mixed } from './poses.js';

export const OWN = ['bow', 'card', 'paste', 'watch'];
/** Seconds after the pose began: when the card is out, when the strip is on the sign and when he has finished with it, how long a bow is.
    REACH: how far ahead of his middle the sign is that he pastes on. LIFT: how far a strip is in front of what it is glued to. */
export const CARD = .95, PASTE = { on: 1, done: 3 }, BOW = 1.6, REACH = .6, LIFT = .02;

const RAD = Math.PI / 180, TAU = Math.PI * 2;
/* His leg from the top to the knee, to the ankle, and the sole under it. L: his hips over the ground in the poses, HIP: half the way between his legs. */
const T1 = .32, T2 = .365, ANKLE = .05, L = (T1 + T2 + ANKLE) / .955, HIP = .085;
/* He is one piece from the rump to the head: [above his hips, half as wide, half as deep, 0, its middle ahead]. The breast stands out and the back is
   straight. From NECK on it follows the neck. */
const EGG = [[-.16, .055, .07, 0, -.135], [-.07, .145, .165, 0, -.08], [.1, .203, .232, 0, -.012], [.33, .214, .248, 0, .036], [.53, .2, .226, 0, .05], [.67, .152, .166, 0, .024], [.78, .108, .114, 0, .004], [.88, .089, .095, 0, 0], [1.02, .092, .098, 0, .006]];
const NECK = [0, .74, .01], HEAD = [[-.2, .066, .07, 0, -.004], [-.125, .132, .145, 0, .004], [-.04, .166, .192, 0, .013], [.04, .166, .191, 0, .008], [.107, .14, .166, 0, -.008], [.158, .088, .112, 0, -.026], [.182, .026, .034, 0, -.036]], SKULL = 10;
/* A wing: where it grows, and its rings. It is one skin over four joints, at the lengths SEG of each other, and curls a third as far at each of the last
   three: a wing has no elbow. BOWL: its two edges lie round him, so many metres for a metre squared. It is folded shorter only when it cannot curl further. */
const SHOULDER = [.152, .645, -.005], SEG = [.24, .22, .22, .12], WING = .8, FOLD = .6, MOST = 115, SWEEP = [-.02, -.055, -.1, -.13], BOWL = 2.2, THICK = .027;
const BLADE = [[-.8, .004, .012, 0, SWEEP[3]], [-.68, .013, .06, 0, SWEEP[2]], [-.46, .021, .118, 0, SWEEP[1]], [-.24, THICK, .15, 0, SWEEP[0]], [-.06, .024, .126, 0, -.004], [.045, .008, .045, 0, .004]];
/* His tail: how long it is to the first joint in it, to the second and to its end, how many degrees over level he carries it and how far it curves up from there,
   how far under level he lets it down, and straight up behind him on a seat. */
const TAIL = [.34, .36, .4], LONG = TAIL[0] + TAIL[1] + TAIL[2], HIGH = 31, CURVE = 15, DOWN = -44, UPRIGHT = 88, ROOT = [0, -.05, -.17], BEHIND = [0, .02, -.25];
/* Where things are on him, [to his left, over his hips, ahead]: the end of a wing that hangs, the case under his left wing and the end of that wing over it, where
   the right one takes something out of it, where the watch sleeps in his feathers, and the case and both wings on his knees. */
const REST = [.245, -.125, -.085], CASE = [.257, .25, .075], KEEP = [.33, -.1, -.08], TAKE = [.21, .33, .28], FOB = [-.17, .27, .2], LAP = [0, .045, .3], KNEE = [.1, .1, .27];
/* On a seat: his hips over it and ahead of its middle, so that his tail goes up between him and the back of it. */
const SAT = .08, FORTH = .15, NOD = [0, -3, 1, -2], NONE = {};
/* How far his beak is open, pose after pose, while he speaks: small, and shut again after every syllable. AJAR: degrees at most. */
const SPEAKS = [0, .9, .2, 1, 0, .6, .15, .8, 0, .5], AJAR = 15;

const BLACK = ['#0f1019', '#1b1d2b', '#282b3d', '#3a3f58'], SHEEN = '#3a4a82', WHITE = ['#b7b3ac', '#dcd8cd', '#faf7ee'], BLUE = ['#1b3468', '#2856a8', '#4f8fdc'];
const GREEN = ['#174a47', '#217a68', '#4cb891'], PURPLE = ['#4c3f86', '#7f5cb0'], GOLD = ['#a9701f', '#d99a35', '#ffd98a'];
const HIDE = ['#4a1620', '#6e2230', '#8f3040'], SLATE = ['#2a2b38', '#414457', '#5d6178', '#888ca4'], PAPER = '#fff8ea', INK = '#2a2430';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), set = (list, ...v) => { for (let i = 0; i < v.length; i++) list[i] = v[i]; };
const ease = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
/** Half his width and his depth at a height over his hips, and where the middle of that is: [rx, rz, cz], or null above and below him. */
export function across(y) {
  if (y < EGG[0][0] || y > EGG[EGG.length - 1][0]) return null;
  let i = 1; while (i + 1 < EGG.length && EGG[i][0] < y) i++;
  const a = EGG[i - 1], b = EGG[i], k = (y - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[4] + (b[4] - a[4]) * k];
}

/* ---------- His shapes and his pictures ---------- */

/** A shape whose corners were moved, with its shading worked out again. */
const moved = (s, to) => shape(tri => { for (let i = 0; i < s.pos.length / 3; i += 3) tri(...[i, i + 1, i + 2].map(k => [...to(s.pos[k * 3], s.pos[k * 3 + 1], s.pos[k * 3 + 2]), s.uv[k * 2], s.uv[k * 2 + 1]])); });
/** How far up the picture of a tube a height of it is, 0 to 1. */
const upTo = rings => { const at = [0]; for (let i = 1; i < rings.length; i++) at.push(at[i - 1] + Math.hypot(rings[i][0] - rings[i - 1][0], rings[i][1] - rings[i - 1][1]));
  return y => { let i = 1; while (i + 1 < rings.length && rings[i][0] < y) i++; const k = (y - rings[i - 1][0]) / (rings[i][0] - rings[i - 1][0]); return (at[i - 1] + (at[i] - at[i - 1]) * clamp(k, 0, 1)) / at[at.length - 1]; }; };

/** Feathers lying over each other, dot by dot: small bows of six dots, each row half a feather further on. One in `shine` of them catches the light. */
const scales = (g, w, from, to, c, light = c, shine = 4) => { for (let y = Math.round(from), r = 0; y < to; y += 4, r++) for (let x = r % 2 ? -3 : 0, i = 0; x < w; x += 6, i++) { g.fillStyle = ((i % 15) * 7 + r * 5) % shine ? c : light; for (const [a, b, n] of [[0, 0, 1], [1, 1, 1], [2, 2, 2], [4, 1, 1], [5, 0, 1]]) g.fillRect(x + a, y + b, n, 1); } };
/* The cut of the coat he was born in: how far from the middle of his front the white is, as a part of the way round him, at a height over his hips. It closes at one
   button on his breast, and from there both edges sweep back to the tail: each point is [that, a height]. */
const COAT = [[0, .5], [.035, .475], [.082, .42], [.128, .34], [.168, .24], [.205, .13], [.243, .02], [.285, -.06], [.31, -.1]];
/* And over the button the front of his shirt, as far as his throat. */
const SHIRT = [[0, .53], [.02, .565], [.043, .625], [.062, .685], [.076, .745], [0, .725]];
/* Where the watch is when he looks at it, seen from where its chain is sewn on. */
const CHAIN = new THREE.Vector3(.13, .32, .39), CHAINED = CHAIN.clone().normalize();
/* An eye, from the beak to the back of his head, dot by dot. As it always is: the lid straight across it and a little down, he has seen it before. Shut, only the line of
   the lashes. And wide: only when his tail is down, for the first time. L: the lid. k: the lashes. w, W: the white. P: the pupil, h: the light in it. g: the rim under it. */
const EYES = {
  sure: ['............', '.LLLLLLL....', 'kkkkkkkLLLL.', 'wWPPPwwkkkkk', 'WWPhPWWWWWWk', 'WWPPPWWWWWW.', 'WWPPPWWWWWw.', '.WPPPWWWWw..', '..gPgWWwg...', '...gggg.....'],
  shut: ['............', '............', '............', '............', '............', '............', '.LL......LL.', '...LLLLLL...'],
  wide: ['............', '..kkkkk.....', '.kWWWWWkk...', 'kWWWWWWWWk..', 'WWWPPPWWWWk.', 'WWWPhPWWWWW.', 'WWWPPPWWWWW.', 'wWWPPPWWWWw.', '.gWPPPWWWg..', '..ggggggg...']
}, IRIS = { L: '#3f445c', k: '#08080e', w: '#cfd2da', W: '#fffdf4', P: '#08080e', h: '#fffdf4', g: '#8b8fa0' }, OFF = 4, TOP = 10;

function art() {
  const head = tube(HEAD, SKULL, { ends: [false, true], face: true }), rise = upTo(EGG);
  const skull = (g, w, h) => {
    fill(g, w, h, BLACK[2], BLACK[2], BLACK[1], BLACK[1], BLACK[2]); scales(g, w, h * .62, h, BLACK[0]);
    /* the light on his crown */
    g.strokeStyle = SHEEN; g.lineWidth = 1.6; g.beginPath(); g.ellipse(w / 2, h * .3, w * .2, h * .2, 0, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
    g.strokeStyle = BLACK[3]; g.lineWidth = 1.2; g.beginPath(); g.ellipse(w / 2, h * .36, w * .34, h * .22, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  }, tones = [...BLACK, SHEEN];
  /* the two eyes: the same on both sides, so that one sees them from in front and from the side */
  const face = how => paint(72, 36, tones, skull, { grain: 4, after: (g, w) => { for (const side of [-1, 1]) EYES[how].forEach((row, y) => [...row].forEach((c, n) => { if (c !== '.') { g.fillStyle = IRIS[c]; g.fillRect(side < 0 ? w / 2 - 1 - OFF - n : w / 2 + OFF + n, TOP + y, 1, 1); } })); } });
  /* his lids are a piece of his head a little further out: the four panels round each eye */
  const keep = [2, 3].flatMap(row => [-2, -1, 0, 1].flatMap(i => [0, 1].map(k => (row * SKULL + SKULL / 2 + i) * 2 + k))), take = (list, n) => keep.flatMap(t => list.slice(t * n, t * n + n)), out = take(head.nor, 9);
  const lids = { pos: take(head.pos, 9).map((v, i) => v + out[i] * .007), uv: take(head.uv, 6), nor: out, soft: take(head.soft, 9) };
  /* a wing, and its picture in a mirror: its edges are nearer to him than its middle */
  const blade = side => { const s = tube(BLADE, 6), ring = y => BLADE.find(r => Math.abs(r[0] - y) < 1e-6); return moved(s, (x, y, z) => [x - side * BOWL * (z - ring(y)[4]) ** 2, y, z]); };
  const toe = (turn, long, r) => placed(tube([[-.006, r, r], [long, r * .5, r * .46, 0, -.02]], 3, { axis: 'z', spin: .5, ends: [false, true] }), pose(0, -.026, 0, turn));
  const plain = (...c) => paint(8, 8, c, (g, w, h) => fill(g, w, h, ...c), { grain: 4 });
  return {
    /* black, and the white of his waistcoat where the coat is cut away. From its button the chain of his watch goes to where the watch sleeps, at his right */
    body: [tube(EGG, 12, { ends: [true, false] }), paint(88, 64, [...BLACK, ...WHITE], (g, w, h) => {
      const Y = y => h * (1 - rise(y)), cut = (list, wider = 0) => { g.beginPath(); [...list.map(p => [-1, p]), ...[...list].reverse().map(p => [1, p])].forEach(([side, [u, y]], i) => { const x = w * (.5 + side * (u && u + wider)); i ? g.lineTo(x, Y(y)) : g.moveTo(x, Y(y)); }); g.closePath(); };
      fill(g, w, h, BLACK[1], BLACK[2], BLACK[2], BLACK[1], BLACK[1]); scales(g, w, 1, h, BLACK[1], BLACK[3]);
      const l = g.createLinearGradient(0, Y(.5), 0, Y(-.1)); [WHITE[2], WHITE[2], WHITE[2], WHITE[1], WHITE[0]].forEach((c, i) => l.addColorStop(i / 4, c));
      for (const [list, c] of [[COAT, l], [SHIRT, WHITE[2]]]) { g.fillStyle = BLACK[0]; cut(list, .012); g.fill(); g.fillStyle = c; cut(list); g.fill(); }
      g.save(); cut(COAT); g.clip(); scales(g, w, Y(.12), h, WHITE[1], WHITE[2], 2); g.restore();
    }, { grain: 4, after: (g, w, h) => {
      const Y = y => h * (1 - rise(y)), dot = (x, y, c, n = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), n, n); };
      for (let i = 0, was = ''; i <= 80; i++) { const k = i / 80, x = Math.round(w * (.5 - .15 * k * (.5 + .5 * k)) - .5), y = Math.round(Y(.475 - .175 * k - .17 * 4 * k * (1 - k))); if (was !== (was = `${x} ${y}`)) dot(x, y, GOLD[(x + y) % 3 ? 1 : 0]); }
      dot(w / 2 - 1, Y(.488) - 1, GOLD[1], 2); dot(w / 2 - 1, Y(.488) - 1, GOLD[2]);
    } })],
    head: [head, face('sure')], lids: [lids, face('shut')], wide: [lids, face('wide')],
    /* the beak is strong, with the light along its ridge and the end of it bent over. The lower one is dark, and moves when he speaks */
    beak: [tube([[.12, .074, .054, 0, -.02], [.24, .06, .046, 0, -.025], [.345, .036, .032, 0, -.038], [.42, .009, .015, 0, -.069]], 6, { axis: 'z', ends: [false, true] }), paint(24, 14, SLATE, (g, w, h) => {
      fill(g, w, h, SLATE[1], SLATE[2], SLATE[2]); g.fillStyle = SLATE[3]; g.fillRect(w * .43, h * .12, w * .14, h); g.fillStyle = SLATE[0]; g.fillRect(0, 0, w * .18, h); g.fillRect(w * .82, 0, w * .18, h);
    }, { grain: 4 })],
    jaw: [tube([[-.01, .062, .024, 0, -.004], [.13, .046, .02, 0, -.006], [.25, .014, .01, 0, -.004]], 5, { axis: 'z', ends: [false, true] }), paint(16, 8, [...SLATE, '#7a3440'], (g, w, h) => { fill(g, w, h, SLATE[0], SLATE[1]); g.fillStyle = '#7a3440'; g.fillRect(w * .4, h * .2, w * .2, h); }, { grain: 4 })],
    /* on his shoulder the white of a magpie, then blue feathers one beside the other, and black to the end. The picture goes round it: from the edge behind to the one in front and back */
    wing: paint(44, 48, [...BLACK, ...WHITE, ...BLUE], (g, w, h) => {
      fill(g, w, h, BLACK[2], BLACK[1], BLACK[1], BLACK[0]); scales(g, w, 1, h * .5, BLACK[0], BLACK[3], 3);
      for (const at of [k => k * w, k => (1 - k) * w]) {
        for (let i = 0; i < 6; i++) { const k = .02 + i * .08, up = h * (.42 + .012 * i), down = h * (.86 - .028 * Math.abs(i - 1)); for (const [c, a, b, y] of [[BLACK[0], 0, .08, 0], [BLUE[0], .008, .07, 0], [BLUE[1], .012, .06, .06], [BLUE[2], .018, .038, .1]]) { g.fillStyle = c; const p = [at(k + a), at(k + b)]; g.fillRect(Math.min(...p), up + h * y, Math.abs(p[1] - p[0]), down - up - h * y * 1.6); } }
        g.fillStyle = BLACK[0]; g.beginPath(); g.ellipse(at(.235), h * .265, w * .125, h * .175, 0, 0, TAU); g.fill();
        g.fillStyle = WHITE[2]; g.beginPath(); g.ellipse(at(.235), h * .255, w * .108, h * .16, 0, 0, TAU); g.fill(); g.fillStyle = WHITE[1]; g.beginPath(); g.ellipse(at(.235), h * .35, w * .08, h * .055, 0, 0, TAU); g.fill();
      }
    }, { grain: 4 }), wingL: [blade(1)], wingR: [blade(-1)],
    /* the long tail, narrow where it grows and widest two thirds along. Its feathers lie in steps, the middle ones longest: green, then a band of purple, and black at the end of each */
    tail: [tube([[-LONG, .012, .006], [-1.02, .06, .016], [-.88, .102, .024], [-.7, .117, .032], [-.52, .102, .038], [-.34, .081, .042], [-.16, .062, .046], [0, .046, .046]], 6, { ends: [true, false] }), paint(36, 64, [...BLACK, ...GREEN, ...BLUE, ...PURPLE], (g, w, h) => {
      const bands = [[0, BLACK[1]], [.1, GREEN[0]], [.2, GREEN[1]], [.36, GREEN[2]], [.56, GREEN[1]], [.66, BLUE[1]], [.73, PURPLE[1]], [.85, PURPLE[0]], [.92, BLACK[1]]];
      for (let x = 0; x < w; x += 3) { const n = Math.floor(Math.abs((x + 1.5) / w * 4 % 2 - 1) * 3), off = -(2 - n) * .07;
        bands.forEach(([y, c], i) => { g.fillStyle = c; const a = i ? y + off * Math.min(1, y * 1.6) : 0; g.fillRect(x, h * a, 3, h); }); g.fillStyle = BLACK[0]; g.fillRect(x + 2.2, h * .12, .8, h); }
    }, { grain: 4 })],
    /* thin dark legs out of two black drumsticks, and the bare feet of a bird: three toes ahead and one behind */
    drum: [tube([[-.2, .028], [-.1, .06, .066], [.04, .08, .085]], 6, { ends: [false, false] }), paint(16, 12, BLACK, (g, w, h) => { fill(g, w, h, BLACK[1], BLACK[2], BLACK[1]); scales(g, w, 2, h, BLACK[0], BLACK[3], 3); }, { grain: 4 })],
    thigh: [tube([[-T1, .02], [-.17, .022]], 4, { ends: [false, false] })], shin: [tube([[-T2, .017], [0, .023]], 4, { ends: [false, false] })],
    foot: [join(toe(0, .165, .024), toe(.55, .14, .022), toe(-.55, .14, .022), toe(Math.PI, .085, .022))], bare: plain(SLATE[2], SLATE[1], SLATE[0]),
    /* the case: leather with brass corners, his letter on it. The narrow sides are the right end of the same picture */
    case: [crate(-.028, .028, -.14, .14, -.2, .2, { X: [0, 0, 40 / 48, 1], x: [0, 0, 40 / 48, 1], all: [42 / 48, 0, 1, 1] }), paint(48, 28, [...HIDE, ...GOLD], (g, w, h) => {
      fill(g, 40, h, HIDE[2], HIDE[1], HIDE[1], HIDE[0]); g.fillStyle = HIDE[0]; g.fillRect(40, 0, 8, h); g.fillStyle = GOLD[1]; g.fillRect(43.4, 0, 1.2, h);
      g.strokeStyle = HIDE[0]; g.lineWidth = 1; g.setLineDash([2, 2]); g.strokeRect(2.5, 2.5, 35, h - 5); g.setLineDash([]);
      g.fillStyle = GOLD[1]; for (const [x, y] of [[0, 0], [36, 0], [0, h - 4], [36, h - 4]]) g.fillRect(x, y, 4, 4);
      g.fillRect(17, 0, 6, 5); g.fillStyle = GOLD[2]; g.fillRect(18, 1, 4, 2);
    }, { grain: 6, after: g => centred(g, 'Π', 20, 11, GOLD[2], { size: 10, weight: 700 }) })],
    handle: [crate(-.012, .012, .14, .172, -.07, .07, [42 / 48, 0, 1, 1])],
    /* what comes out of it, and the watch on the end of its chain. Paper has a thickness, or there is no line round it */
    card: [crate(-.115, .115, -.07, .07, -.004, .004, { Z: [0, 0, 1, 1], z: [0, 0, 1, 1], all: [0, 0, 1 / 20, 1 / 12] }), paint(20, 12, [PAPER, '#e4dcc8', INK, '#b9a98c'], (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); }, { grain: 0, after: (g, w, h) => { g.fillStyle = '#b9a98c'; g.fillRect(1, 1, w - 2, 1); g.fillRect(1, h - 2, w - 2, 1); g.fillStyle = INK; g.fillRect(5, 4, 10, 2); g.fillRect(4, 8, 12, 1); } })],
    slip: [crate(-.2, .2, -.042, .042, -.004, .004, { Z: [0, 0, 1, 1], z: [0, 0, 1, 1], all: [0, 0, 1 / 40, 1 / 9] }), paint(40, 9, [PAPER, '#e4dcc8', INK], (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); }, { grain: 0, after: (g, w) => { g.fillStyle = INK; g.fillRect(1, 1, w - 2, 1); g.fillRect(1, 7, w - 2, 1); for (let x = 5; x < w - 6; x += 5) g.fillRect(x, 3, x % 3 ? 4 : 3, 3); } })],
    watch: [lens(.076, .076, 8, .018, .016), paint(16, 16, [...GOLD, '#fffdf4', INK], (g, w, h) => {
      const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, r, 0, TAU); g.fill(); };
      ring(8, GOLD[1]); ring(7.2, GOLD[2]); ring(5.6, GOLD[0]); ring(5, '#fffdf4'); g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(w / 2, h / 2 - 3.6); g.lineTo(w / 2, h / 2); g.lineTo(w / 2 + 2.6, h / 2 + 1.2); g.stroke();
    }, { grain: 0 })],
    chain: [pipe([0, .2, .45, .7, .9, 1].map(k => [CHAIN.x * k, CHAIN.y * k - .2 * 4 * k * (1 - k) * .55, CHAIN.z * k, .008]), 3, [0, 0, 1, 1], { ends: [null, null] }), paint(4, 8, GOLD, (g, w, h) => { for (let y = 0; y < h; y += 2) { g.fillStyle = GOLD[y % 4 ? 0 : 2]; g.fillRect(0, y, w, 2); } }, { grain: 0 })]
  };
}

const JOINTS = {
  hips: [null, 0, L, 0], chest: ['hips', 0, 0, 0], neck: ['chest', ...NECK], head: ['neck', 0, .235, .004], lids: ['head', 0, 0, 0], wide: ['head', 0, 0, 0], jaw: ['head', 0, -.055, .11],
  tail: ['chest', ...ROOT], fan: ['tail', 0, -TAIL[0], 0], tip: ['fan', 0, -TAIL[1], 0], case: ['chest', ...CASE], card: ['chest', 0, .3, 0], slip: ['chest', 0, .3, 0], watch: ['chest', 0, .3, 0], chain: ['chest', ...FOB]
};
for (const [s, side] of [['L', 1], ['R', -1]]) Object.assign(JOINTS, {
  ['wing' + s]: ['chest', side * SHOULDER[0], SHOULDER[1], SHOULDER[2]], ['bend' + s]: ['wing' + s, 0, -SEG[0], SWEEP[0]], ['bow' + s]: ['bend' + s, 0, -SEG[1], SWEEP[1] - SWEEP[0]], ['tip' + s]: ['bow' + s, 0, -SEG[2], SWEEP[2] - SWEEP[1]],
  ['leg' + s]: ['hips', side * HIP, 0, 0], ['shin' + s]: ['leg' + s, 0, -T1, 0], ['foot' + s]: ['shin' + s, 0, -T2, 0]
});

/* ---------- His manner ---------- */

/* What his record has more than everybody's (blank() in poses.js). rw, lw: where the end of a wing is asked to be, from its shoulder, in wing lengths:
   [to his left, up, ahead]. rf, lf: which way the inner side of that wing looks, 0 0 0 as it comes: to that side it curls,
   rc, lc degrees at most, and is folded for the rest. lift: degrees his tail is over level, curve: and its end over that. lap: the case is on his knees.
   out: what is in his right wing, [card, strip, watch]. */
const record = () => Object.assign(blank(), { rw: [0, -1, 0], lw: [0, -1, 0], rf: [0, 0, 0], lf: [0, 0, 0], rc: MOST, lc: MOST, lift: HIGH, curve: CURVE, lap: 0, out: [0, 0, 0] });
const RIGHT = [-SHOULDER[0], SHOULDER[1], SHOULDER[2]], ASIDE = [-REST[0], REST[1], REST[2]];
/** The end of a wing lies at a point on him, or goes k of the way to it. */
const lay = (w, to, from = RIGHT) => { for (let i = 0; i < 3; i++) w[i] = (to[i] - from[i]) / WING; }, reach = (w, to, k) => { for (let i = 0; i < 3; i++) w[i] += ((to[i] - RIGHT[i]) / WING - w[i]) * k; };
/* Small quick steps: half of one in leg lengths, seconds for two of them, and how high a foot is lifted. */
const STEP = { walk: [.19, 8 / RATE, .075], run: [.24, 6 / RATE, .11] };
/** One foot through a step, half of the time on the ground: there it goes straight back, so that he goes straight on. */
function step(f, s, half, lift) {
  s = (s % 1 + 1) % 1;
  if (s < .5) { const k = s * 2; f[1] = 0; f[2] = half * (1 - 2 * k); f[3] = k > .7 ? 28 * (k - .7) / .3 : 0; }
  else { const k = s * 2 - 1, e = k * k * (3 - 2 * k); f[1] = lift * Math.sin(Math.PI * k); f[2] = half * (2 * e - 1); f[3] = 28 * (1 - k) ** 2 - 8 * Math.sin(Math.PI * k); }
}
const qa = new THREE.Quaternion(), qf = new THREE.Quaternion(), eu = new THREE.Euler(), V = new THREE.Vector3();

/** As everybody stands, but straight: the weight on both feet, heels together, the beak a little up. The case under the left wing, the right one at his side. */
function straight(q, t, S) {
  POSE.idle(q, t, S);
  const b = Math.sin((t / 4 + S.phase) * 3 * Math.PI);
  q.hx = q.hz = 0; q.hy = .975; q.sit = 0; set(q.pelvis, 0, 0, 0); q.roll = q.twist = 0; q.lean = -3; q.squash = 1 + .012 * b;
  set(q.head, -4, 0, 0); set(q.fL, 0, 0, 0, 0, 13); set(q.fR, 0, 0, 0, 0, 13); set(q.tail, 0, 0); q.brow = 0;
  lay(q.rw, ASIDE); set(q.rf, 0, 0, 0); lay(q.lw, KEEP, SHOULDER); set(q.lf, 0, 0, 0); q.rc = q.lc = MOST;
  q.lift = HIGH; q.curve = CURVE; q.lap = 0; set(q.out, 0, 0, 0);
}

/** On a seat: the case across his knees with the ends of both wings on it, and his tail straight up behind his back. */
function seated(q) {
  q.lap = 1; lay(q.rw, [-KNEE[0], KNEE[1], KNEE[2]]); lay(q.lw, KNEE, SHOULDER); set(q.rf, 1, 0, -.35); set(q.lf, -1, 0, -.35); q.rc = q.lc = 48; q.lift = UPRIGHT; q.curve = 6;
}

const MANNER = {
  idle(q, t, S) {
    straight(q, t, S);
    /* the end of his tail, as a magpie does: up and down again before anybody is sure */
    const n = Math.floor(t * RATE + S.phase * 97) % 92;
    if (n === 60 || n === 61) { q.lift += 8; q.curve += 6; }
  },
  walk(q, t, S) { MANNER.steps(q, t, S, STEP.walk, 8, 1); },
  run(q, t, S) { MANNER.steps(q, t, S, STEP.run, 12, 5); },
  steps(q, t, S, [half, loop, lift], up, lean) {
    straight(q, t, S);
    const u = t / loop, two = Math.cos((u - .22) * 2 * TAU), c = Math.cos(u * TAU);
    step(q.fL, u, half, lift); step(q.fR, u + .5, half, lift);
    q.fL[4] = q.fR[4] = 7; q.hy = .958 + .008 * two; q.pelvis[1] = -4 * c; q.lean = lean; q.squash = 1 + .01 * two;
    /* his head stays behind for half a step and catches up, as a bird's does */
    q.head[0] = -4 + 2.5 * two; q.lift = HIGH + up + 2.5 * two; q.curve = CURVE + 1 + 2 * two;
  },
  talk(q, t, S) {
    straight(q, t, S);
    const c = (t + S.phase * 3) % 3.4, beat = ease(.15, .45, c) - ease(1.1, 1.5, c), tap = Math.max(0, Math.sin((c - .45) * TAU * 1.5)) * (c > .45 && c < 1.1 ? 1 : 0);
    reach(q.rw, [-.33, .3 + .04 * tap, .56], beat); set(q.rf, .7 * beat, .5 * beat, 0);
    q.head[0] = -4 + 2 * beat + 2 * tap; q.head[2] = 1.5 * Math.sin(t * 1.3);
  },
  sit(q, t, S) {
    straight(q, t, S);
    q.sit = 1; q.lean = 0; set(q.head, -4, 0, 0); set(q.fL, -.045, 0, 0, 0, 2); set(q.fR, -.045, 0, 0, 0, 2);
    seated(q);
  },
  point(q, t, S) {
    straight(q, t, S);
    const a = ease(0, .35, t);
    reach(q.rw, [-.27, .76, .8], a); set(q.rf, .85 * a, .5 * a, 0); q.head[1] = -7 * a; q.lean = -3 + 4 * a;
  },
  bow(q, t, S) {
    straight(q, t, S);
    const k = ease(0, .45, t) - ease(1.05, BOW - .05, t);
    q.lean = -3 + 25 * k; q.hz = -.04 * k; q.head[0] = -4 + 20 * k; q.lift = HIGH - 9 * k; q.curve = CURVE + 2 * k;
    reach(q.rw, [.07, .27, .33], k); set(q.rf, .75 * k, 0, -.65 * k);
    if (k > .9) q.brow = 1;
  },
  card(q, t, S) {
    straight(q, t, S);
    const a = ease(0, .4, t), b = ease(.55, CARD, t);
    reach(q.rw, TAKE, a); reach(q.rw, [-.1, .55, .78], b);
    set(q.rf, .3 * a * (1 - b) + .55 * b, .85 * b, -a * (1 - b));
    q.out[0] = t > .4 ? 1 : 0; q.lean = -3 + 7 * b; q.head[0] = -4 + 9 * a * (1 - b) + 4 * b; q.head[1] = 10 * a * (1 - b);
  },
  give(q, t, S) { MANNER.card(q, t, S); },
  paste(q, t, S) {
    straight(q, t, S);
    const high = clamp(S.sign - L, .23, .93), a = ease(0, .4, t), b = ease(.5, PASTE.on, t), c = ease(2.4, PASTE.done, t), on = b * (1 - c);
    const wipe = t > PASTE.on && t < 2.4 ? Math.sin((t - PASTE.on) / (2.4 - PASTE.on) * 2 * TAU) : 0;
    q.twist = 7 * wipe * on; q.lean = -3 + 6 * on; q.head[0] = -4 + 9 * a * (1 - b) + (high < .5 ? 14 : 2) * on; q.head[1] = 10 * a * (1 - b) + 5 * wipe * on;
    /* the sign does not lean and turn with him */
    V.set(.14 + .17 * wipe, high + .01, REACH - .05).applyQuaternion(qa.setFromEuler(eu.set(q.lean * RAD, q.twist * RAD, 0, 'XYZ')).invert());
    reach(q.rw, TAKE, a); reach(q.rw, [V.x, V.y, V.z], b); reach(q.rw, ASIDE, c);
    set(q.rf, .3 * a * (1 - b) + on, 0, -a * (1 - b) - .3 * on);
    q.out[1] = t > .38 && t < PASTE.on ? 1 : 0;
  },
  /* The end of his wing under his beak, his head a little up: he knows already, and lets one see that he thinks about it. */
  think(q, t, S) {
    straight(q, t, S);
    const a = ease(0, .4, t), tap = Math.max(0, Math.sin(t * TAU * .8) - .8) * 5;
    reach(q.rw, [-.03, .77 + .015 * tap, .45], a); set(q.rf, .35 * a, .75 * a, -.55 * a); q.head[0] = -4 - 5 * a; q.head[1] = 9 * a; q.head[2] = -3 * a;
  },
  /* What is beside him, at his right: the open wing shows it, and stays there while it is being said. The left one keeps the case. */
  show(q, t, S) {
    straight(q, t, S);
    const a = ease(0, .4, t);
    reach(q.rw, [-.78, .78 + .015 * Math.sin(t * 2.2), .3], a); set(q.rf, .25 * a, .1 * a, .9 * a); q.twist = -8 * a; q.head[1] = 6 * a; q.lean = -3 + 2 * a;
  },
  watch(q, t, S) {
    straight(q, t, S);
    const a = ease(0, .3, t), b = ease(.3, .75, t), tick = Math.floor(t * RATE) % 40 < 2 && t > 1.5 ? 1 : 0;
    reach(q.rw, FOB, a); reach(q.rw, [.04, .57, .6], b); set(q.rf, .6 * a, .4 * b, -.7 * a);
    q.out[2] = t > .3 ? 1 : 0; q.lean = -3 + 4 * b; q.head[0] = -4 + 33 * b + 2 * tick; q.head[1] = 3 * b;
  }
};
/** What a pose of the kit asks of an arm, his right wing does: it goes to where the wrist would be. The left one keeps the case, and his feet stay near each other. */
function taken(name) {
  return (q, t, S) => {
    POSE[name](q, t, S);
    const a = q.aR;
    qa.setFromEuler(eu.set(-a[0] * RAD, 0, -a[1] * RAD, 'XYZ')); qf.setFromEuler(eu.set(-a[2] * RAD, a[3] * RAD, 0, 'YXZ'));
    V.set(0, -.5, 0).applyQuaternion(qf); V.y -= .5; V.applyQuaternion(qa);
    set(q.rw, V.x, V.y, V.z); reach(q.rw, ASIDE, ease(.86, .97, -V.y / (V.length() || 1))); set(q.rf, 0, 0, 0); lay(q.lw, KEEP, SHOULDER); set(q.lf, 0, 0, 0); q.rc = q.lc = MOST;
    q.lift = HIGH + 24 * q.tail[0]; q.curve = CURVE + 6 * q.tail[0]; q.lap = 0; set(q.out, 0, 0, 0);
    if (q.sit > .5) seated(q);
  };
}
const POSES = [...NAMES, ...OWN], MINE = Object.fromEntries(POSES.map(name => [name, MANNER[name] ?? taken(name)]));
/** How fast he walks, so that his feet do not skate: gait() of poses.js for steps like his. */
const GAIT = { walk: STEP.walk[1], run: STEP.run[1], speed: { walk: 4 * STEP.walk[0] * L / STEP.walk[1], run: 4 * STEP.run[0] * L / STEP.run[1] } };

/* The line of a wing that is curled by so many radians: LINE gets where its joints and its end are, [to the side it curls to, down], and it gives back how far
   its end is from its shoulder. bent(far): how far it has to curl for that to be `far`. */
const LINE = SEG.map(() => [0, 0]);
function curled(by) { let x = 0, y = 0; for (let i = 0; i < SEG.length; i++) { x += SEG[i] * Math.sin(by * i / 3); y += SEG[i] * Math.cos(by * i / 3); LINE[i][0] = x; LINE[i][1] = y; } return Math.hypot(x, y); }
function bent(far, most) { let low = 0, high = most * RAD; if (far >= WING) return 0; if (curled(high) >= far) return high; for (let i = 0; i < 9; i++) { const by = (low + high) / 2; if (curled(by) > far) low = by; else high = by; } return high; }

const e = new THREE.Euler(), a4 = new THREE.Matrix4(), qp = new THREE.Quaternion(), qt = new THREE.Quaternion(), qs = new THREE.Quaternion(), qi = new THREE.Quaternion();
const Hp = new THREE.Vector3(), A = new THREE.Vector3(), d = new THREE.Vector3(), P = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), K = new THREE.Vector3(), W = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0), AZ = new THREE.Vector3(0, 0, 1);
/* The case under his wing, and flat on his knees. A card stands in his wing with its face to whoever he gives it to, a strip to the sign, the watch to his own eyes. */
const TUCKED = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.1, 0, .06)), FLAT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
const SHOWN = [new THREE.Quaternion().setFromEuler(new THREE.Euler(-.2, 0, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.08, 0, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-144 * RAD, 0, 0))];
/** How far the middle line of a wing stays outside his feathers: half of its thickness is in them. */
const CLEAR = .012;
let born = 0;

export function pantelis() {
  const kit = art(), one = (joint, name) => [joint, kit[name][0], kit[name][1] ?? kit.bare];
  const late = [one('card', 'card'), one('slip', 'slip'), one('watch', 'watch'), one('chain', 'chain')];
  const r = rig(JOINTS, [
    one('chest', 'body'), one('head', 'head'), one('head', 'beak'), one('jaw', 'jaw'), one('lids', 'lids'), one('wide', 'wide'),
    ...['L', 'R'].flatMap(s => [['wing' + s, kit['wing' + s][0], kit.wing], one('leg' + s, 'drum'), one('leg' + s, 'thigh'), one('shin' + s, 'shin'), one('foot' + s, 'foot')]),
    one('tail', 'tail'), one('case', 'case'), ['case', kit.handle[0], kit.case[1]], ...late
  ], { line: .02, tall: 2.2 }), j = r.joints, hold = new THREE.Group();
  r.root.add(hold);
  j.head.rotation.order = 'YXZ';

  /* His neck, his wings and his tail are one skin each over joints of their own: a corner follows the joint that `to` names for its height on the piece. */
  const names = Object.keys(j), skin = (joint, y0, to) => { const own = names.indexOf(joint); for (const m of [r.body, r.line]) { const { position: p, skinIndex: k } = m.geometry.attributes;
    for (let v = 0; v < p.count; v++) if (k.getX(v) === own) { const at = to(p.getY(v) - y0); if (at) k.setX(v, names.indexOf(at)); } } };
  skin('chest', L, y => y > NECK[1] ? 'neck' : null);
  skin('tail', L + ROOT[1], y => y < .01 - TAIL[0] - TAIL[1] ? 'tip' : y < .01 - TAIL[0] ? 'fan' : null);
  for (const s of ['L', 'R']) skin('wing' + s, L + SHOULDER[1], y => y > -.15 ? null : (y > -.35 ? 'bend' : y > -.57 ? 'bow' : 'tip') + s);

  /* What comes out of the case is the end of the list of corners: put away, it is not drawn. */
  const always = r.triangles - late.reduce((n, p) => n + p[1].pos.length / 9, 0);
  let shows = -1;
  const take = yes => { if (yes === shows) return; shows = yes; for (const m of [r.body, r.line]) m.geometry.setDrawRange(0, (yes ? r.triangles : always) * 3); };

  const seed = ++born, S = { phase: seed * .618 % 1, walk: GAIT.walk, run: GAIT.run, bounce: .5, swagger: .3, swing: .3, sign: 1.45 };
  const q = record(), shown = record(), gaze = [0, 0, 0], grip = new THREE.Vector3(), props = [j.card, j.slip, j.watch], holds = ['tipR', 'bowR', 'bendR', 'wingR'].map(n => j[n]);
  let last = null, n = Math.floor(S.phase * 97), high = 1, low = 0;

  /* One leg from his hip to where the foot has to be, the knee forwards: as the kit does it (people.js). */
  function leg(s, side, f, sit, chair, yaw) {
    const toes = side * f[4] * RAD;
    Hp.set(side * HIP, 0, 0).applyQuaternion(qp).add(j.hips.position);
    if (!sit) { A.set(side * (HIP + f[0] * L), ANKLE + f[1] * L, f[2] * L); P.set(Math.sin(toes), 0, Math.cos(toes)); }
    /* on a seat his feet are flat on the floor before it, if his legs are as long as it is high */
    else if (chair) { A.set(side * (HIP + f[0] * L), ANKLE, Hp.z + T1 * .86); P.set(Math.sin(toes) * .4, 1, .3); }
    else { A.set(side * (HIP * 1.5 + f[0] * L), ANKLE * .8, Hp.z + (T1 + T2) * .9); P.set(side * .25, 1, 0); }
    d.subVectors(A, Hp);
    const far = clamp(d.length(), .02, T1 + T2 - .001);
    d.normalize();
    P.addScaledVector(d, -P.dot(d));
    if (P.lengthSq() < 1e-6) P.set(0, 0, 1).addScaledVector(d, -d.z);
    P.normalize();
    const cos = (T1 * T1 + far * far - T2 * T2) / (2 * T1 * far), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    X.crossVectors(P, d);
    Y.copy(d).multiplyScalar(-cos).addScaledVector(P, -sin);
    K.copy(Hp).addScaledVector(Y, -T1);
    qt.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    j['leg' + s].quaternion.copy(qi.copy(qp).invert()).multiply(qt);
    A.copy(Hp).addScaledVector(d, far);
    Y.subVectors(K, A).normalize();
    qs.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
    j['shin' + s].quaternion.copy(qi.copy(qt).invert()).multiply(qs);
    e.set((sit && !chair ? -70 : sit ? 0 : f[3]) * RAD, toes + yaw, 0, 'YXZ');
    j['foot' + s].quaternion.copy(qi.copy(qs).invert()).multiply(qt.setFromEuler(e));
  }

  /* A wing goes to where its end is asked to be: `to`, from the shoulder in wing lengths. Nearer than it is long it curls, to the side its inner side looks to, and
     lies round him. Only when it cannot curl any further it is folded shorter. face: where its inner side looks, otherwise to him where it hangs or points ahead, and
     forwards where it is raised to the side. Its middle line is kept out of his feathers, whatever it is asked. */
  function wing(s, side, to, face, most) {
    /* worked out for the right one. The left one is its picture in a mirror */
    const w = j['wing' + s], m = -side, quat = w.quaternion;
    W.set(to[0] * m, to[1], to[2]).multiplyScalar(WING); if (W.lengthSq() < 1e-6) W.set(0, -WING, 0);
    const far = W.length(), by = bent(far, most), chord = curled(by), off = Math.atan2(LINE[3][0], LINE[3][1]), len = clamp(far / chord, FOLD, 1.03), told = Math.min(1, Math.hypot(face[0], face[1], face[2]));
    d.copy(W).normalize();
    for (let pass = 0; pass < 5; pass++) {
      const k = ease(.3, .7, -d.x), raised = Math.max(told, 1 - ease(.45, .95, -d.y));
      Y.copy(d).negate(); X.set(1 - k, 0, k).multiplyScalar(1 - told); X.x += face[0] * m; X.y += face[1]; X.z += face[2];
      X.addScaledVector(Y, -X.dot(Y));
      if (X.lengthSq() < 1e-6) X.set(1, 0, 0).addScaledVector(Y, -Y.x);
      X.normalize(); quat.setFromRotationMatrix(a4.makeBasis(X, Y, Z.crossVectors(X, Y)));
      /* raised, its end is on the line and not swept back off it. Curled, its end is on the line too */
      if (raised > .01) quat.multiply(qt.setFromAxisAngle(AX, raised * Math.atan2(SWEEP[3], chord)));
      if (off) quat.multiply(qt.setFromAxisAngle(AZ, -off));
      let least = 1, px = 0, pz = 0;
      for (let i = 0; i < 4; i++) {
        P.set(LINE[i][0], -LINE[i][1] * len, SWEEP[i]).applyQuaternion(quat); P.x -= SHOULDER[0]; P.y += SHOULDER[1]; P.z += SHOULDER[2];
        const o = across(P.y); if (!o) continue;
        const z = P.z - o[2], in1 = Math.hypot(P.x / (o[0] + CLEAR), z / (o[1] + CLEAR));
        if (in1 < least) { least = in1; const g = (1 / Math.max(in1, .25) - 1) * chord / Math.hypot(LINE[i][0], LINE[i][1]); px = P.x * g; pz = z * g; }
      }
      if (least > .99) break;
      d.multiplyScalar(far); d.x += px; d.z += pz; d.normalize();
    }
    if (m < 0) quat.set(quat.x, -quat.y, -quat.z, quat.w);
    w.scale.y = len;
    for (const joint of ['bend', 'bow', 'tip']) j[joint + s].rotation.z = by / 3 * m;
  }

  function apply(s, x) {
    const sit = s.sit > .5, seat = x.seat ?? 0, chair = sit && seat > T2 * .5, squash = s.squash, wide = 1 / Math.sqrt(squash);
    const want = x.look, nod = x.talk ? NOD[n % 4] : 0;
    gaze[0] += ((want ? clamp(want[0], -1.3, 1.3) : 0) - gaze[0]) * .45; gaze[1] += ((want ? clamp(want[1], -.6, .6) : 0) - gaze[1]) * .45; gaze[2] += ((want?.[2] ?? 0) - gaze[2]) * .45;
    low += ((1 - high) - low) * .14;

    /* his hips, as high as his legs reach, so that they are straight when he stands. On a seat he sits at the front of it */
    const up = (f, side) => ANKLE + f[1] * L + Math.sqrt(Math.max(0, (T1 + T2 - .002) ** 2 - ((side * f[0] - s.hx) * L) ** 2 - ((f[2] - s.hz) * L) ** 2));
    j.hips.position.set(s.hx * L, sit ? seat + SAT : Math.min(s.hy * L, up(s.fL, 1), up(s.fR, -1)), sit ? (chair ? FORTH : -L * .2) : s.hz * L);
    j.hips.rotation.set(s.pelvis[0] * RAD, s.pelvis[1] * RAD, s.pelvis[2] * RAD * .5);
    qp.copy(j.hips.quaternion);
    leg('L', 1, s.fL, sit, chair, s.pelvis[1] * RAD * .5); leg('R', -1, s.fR, sit, chair, s.pelvis[1] * RAD * .5);

    /* all of him leans a little when his tail is down, and his neck takes a third of what his head does. Whoever he looks at gets his head, and hardly anything of the rest */
    const lean = s.lean + 4 * low, nods = (s.head[0] - lean * .6 + nod + 7 * low) * RAD - gaze[1] * .7;
    j.chest.rotation.set((lean - s.pelvis[0]) * RAD, (s.twist - s.pelvis[1]) * RAD + gaze[0] * .1, (s.roll - s.pelvis[2]) * RAD);
    j.chest.scale.set(wide, squash, wide);
    j.neck.rotation.x = nods * .33;
    j.head.rotation.set(nods * .67, (s.head[1] - s.twist * .7) * RAD + clamp(gaze[0] * .8 + gaze[2], -1.3, 1.3), (s.head[2] - s.roll * .8) * RAD);
    j.jaw.rotation.x = (x.talk ? SPEAKS[n % SPEAKS.length] : clamp(s.mouth, 0, 1) * .8) * AJAR * RAD;
    /* his lids are behind his eyes, and come out to blink and to sleep. With his tail down his eyes are wide */
    const shut = s.brow > .6 || !s.still && (n % 67 === 5 || n % 67 === 6 || n % 113 === 40), lost = !shut && low > .6;
    j.lids.scale.setScalar(shut ? 1 : .001); j.wide.scale.setScalar(lost ? 1 : .001);

    /* his wings. Whatever he carries for somebody lies on the right one */
    const carry = x.carry || hold.children.length > 0;
    if (carry) { lay(s.rw, [-.1, .36, .52]); set(s.rf, .2, 1, 0); }
    wing('R', -1, s.rw, s.rf, s.rc); wing('L', 1, s.lw, s.lf, s.lc);
    /* where the right one holds: in the blade, near its end */
    grip.set(0, -.03, -.01); for (const b of holds) { b.updateMatrix(); grip.applyMatrix4(b.matrix); }
    qi.copy(qp).multiply(j.chest.quaternion).invert();
    take(!carry && s.out.some(v => v > .5));
    props.forEach((p, i) => {
      if (s.out[i] > .5 && !carry) { p.scale.setScalar(1); p.position.copy(grip).addScaledVector(P.set(0, i === 2 ? .04 : .07, i === 2 ? 0 : .025).applyQuaternion(qi), 1); p.quaternion.copy(qi).multiply(SHOWN[i]); }
      else { p.scale.setScalar(.001); p.position.set(0, .3, 0); }
    });
    /* the chain is sewn on where the watch sleeps, and always ends at the watch */
    if (s.out[2] > .5 && !carry) { j.chain.position.set(...FOB); P.copy(j.watch.position).sub(j.chain.position); j.chain.scale.setScalar(P.length() / CHAIN.length()); j.chain.quaternion.setFromUnitVectors(CHAINED, P.normalize()); } else { j.chain.position.set(0, .3, 0); j.chain.scale.setScalar(.001); }

    /* the case: under his left wing, or flat on his knees */
    const lap = s.lap;
    j.case.position.set(CASE[0] + (LAP[0] - CASE[0]) * lap, CASE[1] + (LAP[1] - CASE[1]) * lap, CASE[2] + (LAP[2] - CASE[2]) * lap);
    j.case.quaternion.copy(TUCKED).slerp(FLAT, lap);

    /* his tail: high, and higher as he walks. Let down, it stays down, and its end is just over the ground. On a seat it grows further back, so that it stands behind his back and not in it */
    const down = Math.max(DOWN, -Math.asin(clamp((j.hips.position.y + ROOT[1] - .06) / LONG, 0, 1)) / RAD), lift = s.lift + (down - s.lift) * low * (sit ? 0 : 1);
    j.tail.position.set(ROOT[0] + (BEHIND[0] - ROOT[0]) * s.sit, ROOT[1] + (BEHIND[1] - ROOT[1]) * s.sit, ROOT[2] + (BEHIND[2] - ROOT[2]) * s.sit);
    j.tail.rotation.set((90 + lift) * RAD - (sit ? 0 : j.chest.rotation.x), s.tail[1] * .25, 0); j.fan.rotation.set(s.curve * .5 * (1 - low) * RAD, s.tail[1] * .15, 0); j.tip.rotation.set(s.curve * .5 * (1 - low) * RAD, s.tail[1] * .15, 0);

    if (hold.children.length) {
      r.root.updateMatrixWorld(true);
      hold.position.copy(grip); j.chest.localToWorld(hold.position); r.root.worldToLocal(hold.position);
      hold.position.y += .05;
    }
  }

  function strike(name = 'idle', t = 0, extra = NONE) {
    (MINE[name] ?? (miss('pose', name, POSES), MINE.idle))(q, t, S);
    /* the first pose of something new is halfway there, so nothing pops */
    if (last !== null && name !== last) mixed(shown, shown, q, .5); else mixed(shown, q, q, 0);
    last = name; n++;
    apply(shown, extra);
  }
  strike('idle', 0);

  function free() {
    r.root.traverse(o => { if (o.isMesh && !inHold(o)) o.geometry.dispose(); });
    r.body.material.map.dispose(); r.body.material.dispose(); r.line.material.dispose(); r.body.skeleton.dispose();
  }
  const inHold = o => { for (; o; o = o.parent) if (o === hold) return true; return false; };
  const tall = L + NECK[1] + JOINTS.head[2] + HEAD[HEAD.length - 1][0];
  return { ...r, triangles: always, strike, tail(up = 1) { high = clamp(+up, 0, 1); }, sign(high = 1.45) { S.sign = high; }, free, hold, tall, eye: tall - .13, r: .3, girth: .36, berth: .72, beak: .46, gait: GAIT, poses: POSES, look: { species: 'magpie' },
    measures: { H: tall, S: .38, hipY: L, ankle: ANKLE, thigh: T1, shin: T2, rx: EGG[3][1] } };
}

/* ---------- What he leaves behind ---------- */

const EDGE = '#33283a', BACK = '#e9dfca';
/** Something written on paper, as game.writing writes it: with o.game it is on the list of the place. pieces: what is there besides the writing, [corners, colour], flat, seen
    from both sides and all one mesh: the dark edge of the paper, its back, and a corner that came off. fine: dots for a metre. Small letters that one reads from near need more than a sign. */
function sheet(w, h, fine, o, draw, pieces) {
  const write = o.game ? p => o.game.writing(p) : createWriting, on = new THREE.Group(), pos = [], tones = [], c = new THREE.Color(), rim = .007;
  const face = write({ ...o.game && { on }, at: { x: 0, y: 0, z: 0 }, w, h, lift: 0, ground: PAPER, ink: INK, fine, draw });
  if (!o.game) on.add(face.mesh);
  const flat = (e, z) => [[-w / 2 - e, -h / 2 - e, z], [w / 2 + e, -h / 2 - e, z], [w / 2 + e, h / 2 + e, z], [-w / 2 - e, h / 2 + e, z]];
  for (const [p, tone] of [[flat(rim, -.003), EDGE], [flat(0, -.006), BACK], ...pieces]) { c.set(tone); for (let i = 1; i + 1 < p.length; i++) for (const v of [p[0], p[i], p[i + 1]]) { pos.push(...v); tones.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(), paper = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3)); on.add(paper);
  return Object.assign(on, { w, h, writing: face, get words() { return face.words; }, tint(tone) { face.tint(tone); paper.material.color.set(tone); return on; }, off() { on.removeFromParent(); face.remove(); g.dispose(); paper.material.dispose(); } });
}

/** His calling card: «Παντελής», under a thin line what he is, and under that whatever o.line says. */
export function card(o = {}) {
  const w = o.w ?? .34, h = w * .6, up = o.line ? -h * .07 : 0;
  return sheet(w, h, 320 / w, o, pen => {
    pen.box(w * .035, w * .035, w * .93, h - w * .07, { line: w * .009, ink: '#b9a98c' });
    pen.text('Παντελής', w / 2, h * .36 + up, { size: h * .32, wide: w * .8 });
    pen.line([[w * .3, h * .57 + up], [w * .7, h * .57 + up]], { line: w * .008, ink: '#b9a98c' });
    pen.text('Διευθυντής του Πύργου', w / 2, h * .73 + up, { size: h * .17, wide: w * .84, weight: 500 });
    if (o.line) pen.text(o.line, w / 2, h * .82, { size: h * .12, wide: w * .86, weight: 500 });
  }, []);
}

/** The strip he pastes over a sign, as high as its letters need. One corner has come off already: it stands up from the sign, with its shadow under it. */
export function strip(text, width = 1, o = {}) {
  const w = width, lines = String(text).split('\n'), most = Math.max(4, ...lines.map(l => l.length)), size = Math.min(w / 10, w * .88 / (most * .46)), h = o.high ?? size * (lines.length * 1.08 + .62);
  const fold = Math.min(h * .55, w * .14), [v, u] = o.corner ?? 'tr', sx = u === 'l' ? -1 : 1, sy = v === 'b' ? -1 : 1;
  /* the corner, the two ends of the fold, and where the corner is now: turned up about the fold by 55 degrees */
  const c = [sx * w / 2, sy * h / 2], a = [c[0] - sx * fold, c[1]], b = [c[0], c[1] - sy * fold], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], up = 55 * RAD;
  const tip = (k, z) => [m[0] + (c[0] - m[0]) * Math.cos(up) * k, m[1] + (c[1] - m[1]) * Math.cos(up) * k, Math.hypot(c[0] - m[0], c[1] - m[1]) * Math.sin(up) * k + z];
  const on = sheet(w, h, Math.max(200, Math.min(900, 60 / size)), o, pen => {
    const X = x => x + w / 2, Y = y => h / 2 - y, rim = Math.min(h * .1, .02), hole = Math.min(h * .045, .008);
    /* printed: a rule along both edges, and at both ends the holes of the machine it came out of */
    for (const y of [rim, h - rim]) pen.line([[rim, y], [w - rim, y]], { line: Math.min(h * .03, .006), ink: '#8d7f74' });
    for (const x of [rim * 1.7, w - rim * 1.7]) for (const y of [.3, .5, .7]) pen.ring(x, h * y, hole, { line: 0, fill: '#a8987f' });
    pen.text(text, w / 2, h / 2, { size: Math.min(size * 1.25, h / (lines.length * 1.08 + .3)), wide: w - rim * 7 });
    /* where the corner was: the shadow of it, and no paper */
    pen.line([[X(a[0]), Y(a[1])], [X(c[0] + sx), Y(c[1] + sy)], [X(b[0]), Y(b[1])]], { line: 0, close: true, fill: EDGE });
  }, [[[[...a, .0005], [...b, .0005], tip(1.12, -.002)], EDGE], [[[...a, .002], [...b, .002], tip(1, 0)], '#e4d8bf']]);
  on.rotation.z = o.turn ?? (([...String(text)].reduce((s, ch) => s * 31 + ch.codePointAt(0), 7) % 9) - 4) * .003;
  return on;
}

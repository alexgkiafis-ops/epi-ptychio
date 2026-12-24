/* The scarf that grandma knits all the way through the country (docs/world.md, «Το κασκόλ») and gives away in the yard at the end: in the two colours
   she knits with, and at its end a stripe for every region, the same five as on her needles (STRIPES of src/people/peristera.js). It goes twice round the
   neck of the pigeon, one end lies on its chest and the long one, with the stripes, hangs down its back, where whoever plays always sees it.
   Ordinary parts of the pigeon like its bag, so it costs no object of its own.
     hasScarf()        has the player got it? True for good, on every page and in every place: the avatar asks (avatar.js). The yard writes it down when he takes it
     scarfParts()      [[joint, shape, picture], …], in the axes of the joints `torso` and `scarf` (pigeon.js). BACK: where the last one is
     bands(n)          what is still on her needles: the first n stripes, at the lower end of what she knits in the yard, as { shape, picture }: .34 wide,
                       standing on 0, and a little thicker than her knitting, so that they lie over it
     createNeedles(granny)   what the grandmother of the yard has in her wings (src/world/granny.js, whose look is not touched): { stripes(n), away(yes): she has
                       finished, offer(yes): she holds the scarf out, give(to, done): it goes to him, may be walking, update(dt, time) }
     folded()          the whole of it over her wing, before it is his: [[shape, picture], …] around its upper edge */
import { rig } from '../engine/rig.js';
import { save } from '../game/save.js';
import { GRANNY, KERB } from '../world/layout.js';
import { fill, paint } from '../engine/paint.js';
import { loft, placed, pose } from '../engine/shapes.js';
import { crate } from '../world/kit.js';

const mem = () => save.course('campus').places.yard ??= {};   /* game.mem of the yard, as for the bag (src/content/bag.js) */
export const hasScarf = () => !!mem().scarf;

/* coral, gold, violet, pale blue, deep blue: the coast, the plain, the mountain, the plateau, the tower */
export const STRIPES = ['#f08a6c', '#e8b030', '#9a6ac8', '#7cc4e8', '#2f4f9a'];
const BLUE = '#6fb4d8', OCHRE = '#e0a030', DARK = '#a8641c', CREAM = '#fff2cf', ROWS = [BLUE, BLUE, OCHRE, BLUE, OCHRE], ALL = [0, 0, 1, 1];
const stitches = (g, w, y, i, c) => { g.fillStyle = c; for (let x = i % 2 ? 0 : 2; x < w; x += 4) g.fillRect(x, y, 2, 1); };
const row = (g, w, y, h, i) => { g.fillStyle = ROWS[i % 5]; g.fillRect(0, y, w, h); stitches(g, w, y + h - 2, i, ROWS[i % 5] === OCHRE ? DARK : CREAM); };
const art = {
  /* Round the neck its rows stand upright. */
  round: () => paint(70, 12, [BLUE, OCHRE, DARK, CREAM, '#3d7fa6'], (g, w, h) => {
    for (let x = 0, i = 0; x < w; x += 5, i++) { g.fillStyle = ROWS[i % 5]; g.fillRect(x, 0, 5, h); g.fillStyle = ROWS[i % 5] === OCHRE ? DARK : CREAM; for (let y = i % 2 ? 0 : 2; y < h; y += 4) g.fillRect(x + 3, y, 1, 2); }
    g.fillStyle = 'rgba(61,127,166,.55)'; g.fillRect(0, h - 2, w, 2);
  }, { grain: 7 }),
  plain: () => paint(16, 20, [BLUE, OCHRE, DARK, CREAM], (g, w, h) => { for (let y = 0, i = 0; y < h; y += 5, i++) row(g, w, y, 5, i); }, { grain: 7 }),
  /* The long end: a little of the pattern, the five stripes, and a fringe. */
  end: () => paint(16, 44, [BLUE, OCHRE, DARK, CREAM, ...STRIPES], (g, w, h) => {
    for (let i = 0; i < 2; i++) row(g, w, i * 5, 5, i + 1);
    STRIPES.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, 10 + i * 6, w, 6); stitches(g, w, 14 + i * 6, i, CREAM); });
    g.fillStyle = CREAM; g.fillRect(0, 40, w, 4); g.fillStyle = DARK; for (let x = 1; x < w; x += 3) g.fillRect(x, 41, 1, 3);
  }, { grain: 6 }),
  bands: () => paint(16, 20, [...STRIPES, CREAM], (g, w) => { STRIPES.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 4, w, 4); stitches(g, w, i * 4 + 2, i, CREAM); }); }, { grain: 5 })
};
const made = {}, pic = name => made[name] ??= art[name]();

/** Where the long end begins to hang: over the hump of the back, to the right of the bag. */
export const BACK = ['torso', -.13, .58, -.42];
export function scarfParts() {
  const ring = (rings, ...at) => placed(loft(rings, 12), pose(...at));
  return [
    ['torso', ring([[-.1, .3, .29], [-.05, .37, .35], [.04, .37, .35], [.1, .29, .28]], 0, .73, .27, .3, 1, .34), pic('round')],
    ['torso', ring([[-.07, .26, .25], [-.02, .32, .3], [.05, .31, .29], [.1, .22, .21]], .01, .87, .31, 2.2, 1, .12), pic('round')],
    ['torso', placed(crate(-.16, .16, -.42, .02, -.03, .035, ALL), pose(-.13, .85, -.1, 0, 1, .84)), pic('plain')],
    ['scarf', crate(-.165, .165, -.68, .02, -.035, .03, ALL), pic('end')],
    ['torso', placed(crate(-.12, .12, -.46, .05, -.03, .03, ALL), pose(.19, .7, .515, .3, 1, -.03, .07)), pic('plain')]
  ];
}
const BAND = .1;
export const bands = n => ({ shape: crate(-.175, .175, 0, n * BAND, -.03, .03, [0, 1 - n / 5, 1, 1]), picture: pic('bands') });
export const folded = () => [
  [crate(-.2, .2, -.3, .05, -.05, .07, ALL), pic('plain')], [placed(crate(-.17, .17, -.62, .03, -.03, .03, ALL), pose(.03, 0, .1, 0, 1, 0, .05)), pic('end')]
];

export function createNeedles(granny) {
  /* Her bones have no names, but what she knits is the last of them, and it hangs from her hands. */
  let skin = null;
  granny.root.traverse(o => { if (o.isSkinnedMesh && o.skeleton.bones.length > 4) skin ??= o; });
  const cloth = skin.skeleton.bones.at(-1), hands = cloth.parent, one = parts => rig({ all: [null, 0, 0, 0] }, parts.map(([s, picture]) => ['all', s, picture]), { line: .02, tall: 1.2 }).root;
  const { x, z, yaw } = GRANNY, sin = Math.sin(yaw), cos = Math.cos(yaw), out = { x: x + sin * .8 + cos * .6, y: KERB + 1.32, z: z + cos * .8 - sin * .6 };
  let shown = 0, end = null, scarf = null, way = null;
  const show = yes => { if (yes && !scarf) { scarf = one(folded()); scarf.scale.setScalar(.8); granny.root.add(scarf); } if (scarf) scarf.visible = !!yes; };
  return {
    stripes(n) { if (n === shown) return; shown = n; end?.removeFromParent(); end = null; if (!n) return; const { shape, picture } = bands(n); end = one([[shape, picture]]); end.position.y = -.8; cloth.add(end); },
    away(yes) { hands.scale.setScalar(yes ? 1e-4 : 1); },
    offer(yes) { granny.offer(!!yes); show(yes); },
    get giving() { return !!way; },
    give(to, done) { if (way) return; show(true); granny.offer(false); way = { to, done, t: 0 }; },
    update(dt, time) {
      if (!scarf?.visible) return;
      const u = way ? Math.min(1, (way.t += dt) / .6) : 0, e = u * u * (3 - 2 * u), to = way?.to ?? out;
      scarf.position.set(out.x + (to.x - out.x) * e, out.y + .03 * Math.sin(time * 3) * (1 - e) + ((to.y ?? 0) + 1.35 - out.y) * e * !!way + 1.4 * u * (1 - u), out.z + (to.z - out.z) * e);
      scarf.rotation.set(0, yaw + e * 2.4, 0);
      if (u >= 1) { const f = way; way = null; show(false); f.done?.(); }
    }
  };
}

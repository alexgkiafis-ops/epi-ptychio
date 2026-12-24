/* Your eyelids: how one falls asleep in the lecture of Κ25 and wakes up in the other country, and back (docs/world.md, moments 1 and 2). They lie over
   the picture and over the curtain between two places, so nobody ever sees the change. They belong to no place: the classroom closes them,
   the hill over the village opens them, and the menu closes them again («Ξύπνα»).

     eyes.open     1 wide open … 0 shut           eyes.dim    0 to 1: how dark it is between them
     eyes.ink      0 to 1: how much of the chalk is seen on the inside of the eyelids       eyes.marks   [[[x, y, wide = 1]…]…], strokes in parts of the
                   picture, 0 to 1 from its top left corner. They are drawn over the lids too. wide: that many times as thick as chalk is, never under a dot
     eyes.faint, eyes.rest   the same for strokes that go away before the others
     eyes.draw()   after a change. Whoever changes them in a scene calls it in every frame: a pause of the game holds it
     shut(secs)    → Promise   they fall, and stay shut            wake(secs)   → Promise   they open, not at the first try, and are gone
     clear()       wide open and gone, at once
     seen(camera)        → ({ x, y, z } of the world) → [x, y] in parts of the picture as that camera stands now, or null behind it
     between(a, b, k)    strokes on their way from one place to another. Both have the same strokes with the same number of points
     thick(w, h)         how many dots wide a stroke of chalk is in a picture of w × h, not yet rounded. It goes by how large things are in it: held upright a phone shows them small */
import * as THREE from 'three';

export const thick = (w, h) => Math.min(h, w * 1.3) / 230;
const LID = '#0d070c', CHALK = '#f6f4e8', STEPS = 40;
let node = null, g = null, turn = 0;

function sheet() {
  if (!node) {
    node = Object.assign(document.createElement('canvas'), { ariaHidden: 'true', className: 'eyelids' });
    node.style.cssText = 'position:fixed;left:0;top:0;z-index:12;pointer-events:none;image-rendering:pixelated';
    /* Behind the menu nobody is asleep. */
    const style = document.createElement('style'); style.textContent = '#ui[data-screen=menu] .eyelids,#ui[data-screen=title] .eyelids{visibility:hidden}';
    document.head.append(style); document.getElementById('ui').append(node); g = node.getContext('2d');
  }
  /* The same pixels as the picture under it. */
  const view = document.getElementById('view');
  if (node.width !== view.width || node.height !== view.height || node.style.width !== view.style.width) { node.width = view.width; node.height = view.height; node.style.width = view.style.width; node.style.height = view.style.height; }
  return node;
}

/** The eye as it is seen from inside: half its height at x, −1 to 1, in parts of the picture. */
const half = (x, open) => open * 1.02 * Math.sqrt(1 - (x / 1.3) ** 2);

function lids(open) {
  const { width: w, height: h } = node, middle = .53 * h;
  for (const [more, alpha] of [[.07, .4], [.035, .55], [0, 1]]) {
    g.globalAlpha = alpha; g.fillStyle = LID; g.beginPath(); g.rect(0, 0, w, h);
    const tall = i => { const x = i / STEPS * 2 - 1; return open <= 0 ? 0 : (half(x, open) + more * Math.min(1, open * 4)) * h; };
    for (let i = 0; i <= STEPS; i++) g[i ? 'lineTo' : 'moveTo'](i / STEPS * w, middle - tall(i));
    for (let i = STEPS; i >= 0; i--) g.lineTo(i / STEPS * w, middle + tall(i) * .92);
    g.closePath(); g.fill('evenodd');
  }
  g.globalAlpha = 1;
}

const rough = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
/** Chalk on a rough ground: a crumb that is missing is missing at that place of the lid, whatever is drawn there. So a line that moves does not crawl, and one that
    gets longer only goes on. A little of the lid stays dark round it, one dot wide, or nobody would see it before the sun. All strokes are one shape and are
    filled once: where dabs lie on each other they are not brighter while they fade. */
function strokes(marks, ink) {
  const { width: w, height: h } = node, own = thick(w, h);
  for (const [more, colour, alpha] of [[1, LID, .36], [0, CHALK, 1]]) {
    g.globalAlpha = Math.min(1, ink) * alpha; g.fillStyle = colour; g.beginPath();
    for (const points of marks) for (let i = 1; i < points.length; i++) {
      const [ax, ay, aw = 1] = points[i - 1], [bx, by, bw = 1] = points[i], dx = (bx - ax) * w, dy = (by - ay) * h, level = Math.abs(dx) >= Math.abs(dy), long = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), dot = Math.abs(dx) + Math.abs(dy) < .3;
      if (long > w * 6) continue;
      for (let k = 0; k <= long; k++) {
        const u = k / long, fat = Math.max(1, Math.round(own * (aw + (bw - aw) * u))), x = Math.round(ax * w + dx * u - fat / 2), y = Math.round(ay * h + dy * u - fat / 2), crumb = dot || more ? .5 : rough(level ? x : y + 4096), thin = fat < 2;   /* of a line one dot wide a whole piece would be missing */
        if (crumb > (thin ? .05 : .16) && x > -fat && x < w) g.rect(x - more + (crumb > .93 && !thin ? 1 : 0), y - more, fat + 2 * more, fat + 2 * more);
      }
    }
    g.fill();
  }
  g.globalAlpha = 1;
}

export const eyes = {
  open: 1, dim: 0, ink: 0, marks: [], faint: 0, rest: [],
  draw() {
    const clear = eyes.open >= 1 && eyes.dim <= 0 && eyes.ink <= 0 && eyes.faint <= 0;
    if (clear) { if (node) node.style.display = 'none'; return; }
    sheet(); node.style.display = '';
    g.clearRect(0, 0, node.width, node.height);
    if (eyes.dim > 0) { g.globalAlpha = Math.min(1, eyes.dim); g.fillStyle = LID; g.fillRect(0, 0, node.width, node.height); g.globalAlpha = 1; }
    if (eyes.open < 1) lids(Math.max(0, eyes.open));
    if (eyes.ink > 0) strokes(eyes.marks, eyes.ink);
    if (eyes.faint > 0) strokes(eyes.rest, eyes.faint);
  }
};

const soft = k => k * k * (3 - 2 * k);
/** By the clock on the wall: these two also run while one place is left and the next one is not there yet. */
function run(secs, each) {
  const mine = ++turn, from = performance.now();
  return new Promise(done => {
    const step = () => {
      if (mine !== turn) return done(false);
      const k = Math.min(1, (performance.now() - from) / 1000 / secs);
      each(k); eyes.draw();
      if (k < 1) requestAnimationFrame(step); else done(true);
    };
    step();
  });
}
export function shut(secs = .5) { const { open, dim } = eyes; return run(secs, k => { eyes.open = open * (1 - soft(k)); eyes.dim = dim + (.5 - dim) * k; }); }
export function wake(secs = 1.6) {
  eyes.ink = eyes.faint = 0;
  return run(secs, k => { eyes.open = k < .3 ? .3 * soft(k / .3) : k < .45 ? .3 - .22 * soft((k - .3) / .15) : .08 + .92 * soft((k - .45) / .55); eyes.dim = .55 * (1 - k); });
}
export function clear() { turn++; Object.assign(eyes, { open: 1, dim: 0, ink: 0, marks: [], faint: 0, rest: [] }); eyes.draw(); }

const all = new THREE.Matrix4();
export function seen(camera) {
  camera.updateMatrixWorld();
  const e = all.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix).elements.slice();
  return ({ x, y, z }) => { const w = e[3] * x + e[7] * y + e[11] * z + e[15]; return w < .05 ? null : [((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) / 2, (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) / 2]; };
}
export const between = (a, b, k) => a.map((stroke, i) => stroke.map(([x, y, wide = 1], j) => { const [u, v, to = 1] = b[i][j]; return [x + (u - x) * k, y + (v - y) * k, wide + (to - wide) * k]; }));

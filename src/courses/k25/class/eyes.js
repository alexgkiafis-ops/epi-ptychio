/* Your eyelids: how one falls asleep in the lecture of Κ25 and wakes up in the other country, and back (docs/world.md, moments 1 and 2). They lie over
   the picture and over the curtain between two places, so nobody ever sees the change. They belong to no place: the classroom closes them,
   the hill over the village opens them, and the menu closes them again («Ξύπνα»).

     eyes.open     1 wide open … 0 shut           eyes.dim    0 to 1: how dark it is between them
     eyes.ink      0 to 1: how much of the chalk is seen on the inside of the eyelids       eyes.marks   [[[x, y]…]…], strokes in parts of the picture,
                   0 to 1 from its top left corner. They are drawn over the lids too
     eyes.faint, eyes.rest   the same for strokes that go away before the others
     eyes.draw()   after a change. Whoever changes them in a scene calls it in every frame: a pause of the game holds it
     shut(secs)    → Promise   they fall, and stay shut            wake(secs)   → Promise   they open, not at the first try, and are gone
     clear()       wide open and gone, at once
     seen(point, view)   { x, y, z } of the world → [x, y] in parts of the picture as the camera stands now, or null behind it
     between(a, b, k)    strokes on their way from one place to another. Both have the same strokes with the same number of points */
import * as THREE from 'three';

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

/** Chalk: a stroke with crumbs missing, always the same ones. */
function strokes(marks, ink) {
  const { width: w, height: h } = node, fat = Math.max(1, Math.round(h / 230));
  g.globalAlpha = Math.min(1, ink); g.fillStyle = CHALK;
  for (const points of marks) for (let i = 1, n = 0; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], dx = (bx - ax) * w, dy = (by - ay) * h, long = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
    if (long > w * 6) continue;
    for (let k = 0; k <= long; k++, n++) { const crumb = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1; if (crumb > .16) g.fillRect(Math.round(ax * w + dx * k / long + (crumb > .93 ? 1 : 0)), Math.round(ay * h + dy * k / long), fat, fat); }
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

const v = new THREE.Vector3();
export function seen({ x, y, z }, { camera }) {
  camera.updateMatrixWorld();
  v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse.copy(camera.matrixWorld).invert());
  if (v.z > -.05) return null;
  v.applyMatrix4(camera.projectionMatrix);
  return [(v.x + 1) / 2, (1 - v.y) / 2];
}
export const between = (a, b, k) => a.map((stroke, i) => stroke.map(([x, y], j) => [x + (b[i][j][0] - x) * k, y + (b[i][j][1] - y) * k]));

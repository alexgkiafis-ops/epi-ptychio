/* Pixel textures, as in demos/stop-motion.html: paint big, shrink, snap to a few colours. */
import * as THREE from 'three';
import { steps } from './steps.js';

export const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/** A canvas we draw on once and read back at once. Kept out of the graphics card, it is ten times faster at that:
    the whole yard is painted in a fraction of a second even on one core. */
const desk = canvas => canvas.getContext('2d', { willReadFrequently: true });
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Repeatable random numbers, so the world looks the same on every visit. */
export function dice(seed = 11) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}
/* Keep a little cloth, before adding the individual grain. Two identical sleeves
   still have their own pixels and use the same roll of the dice as before. */
const cloth = new Map(), KEEP = 80;
const rnd = dice();

/** A costume is made of many small pictures. The tailor needs their dimensions to fit
    them to the figure, but only the finished sheet needs their pixels. Collect the jobs
    synchronously, then do them in order (including the grain) before handing it over.
    No other builder can put a job on this list while we wait for a frame. */
let pending = null;
export function costume(rest, make) { return steps(outfit(make), rest); }
export function* outfit(make) {
  const jobs = [];
  let figure;
  pending = jobs;
  try { figure = make(); } finally { pending = null; }
  for (const job of jobs) { yield; job(); }
  yield;
  return figure;
}

/** Paint a w × h pixel picture. draw(g, w, h) works in final pixels but on a canvas `over` times larger.
    Every pixel then snaps to the nearest of `colours`, after a little noise (`grain`).
    recolour replaces palette entries after matching, keeping the shading and pattern.
    after(g, w, h) may add exact pixels on top. `clear: true` keeps transparent pixels, for alphaTest. */
export function paint(w, h, colours, draw, { grain = 12, over = 8, after, recolour, clear = false, pattern } = {}) {
  const small = sheet(w, h);
  let whole = false;
  small.finish = finish;   /* for whoever needs its dots before its turn: pack() */
  if (pending) pending.push(finish); else finish();
  return small;

  function finish() {
    if (whole) return;
    whole = true;
    const g = desk(small), key = pattern && JSON.stringify([pattern, w, h, over, colours]), kept = key && cloth.get(key);
    let img;
    if (kept) {
      img = kept.img; img.data.set(kept.data);
    } else {
      const big = sheet(w * over, h * over), b = desk(big);
      b.scale(over, over); draw(b, w, h);
      g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, w, h);
      img = g.getImageData(0, 0, w, h);
      if (key) {
        if (cloth.size >= KEEP) cloth.delete(cloth.keys().next().value);
        cloth.set(key, { img, data: img.data.slice() });
      }
    }
    const d = img.data, pal = colours.map(rgb);
    if (recolour) pal.forEach((p, i) => { p.out = rgb(recolour[i]); });
    for (let i = 0; i < d.length; i += 4) {
      if (clear && d[i + 3] < 128) { d[i + 3] = 0; continue; }
      const n = (rnd() - .5) * 2 * grain;
      let best = pal[0], min = Infinity;
      for (const p of pal) {
        const e = (d[i] + n - p[0]) ** 2 + (d[i + 1] + n - p[1]) ** 2 + (d[i + 2] + n - p[2]) ** 2;
        if (e < min) { min = e; best = p; }
      }
      if (recolour) best = best.out;
      d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2]; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    after?.(g, w, h);
  }
}

/** Vertical gradient over the whole picture. */
export const fill = (g, w, h, ...stops) => {
  const l = g.createLinearGradient(0, 0, 0, h);
  stops.forEach((c, i) => l.addColorStop(i / Math.max(1, stops.length - 1), c));
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
};

/** Rows of little arcs: feathers, leaves, roof tiles. */
export const feathers = (g, w, h, colour, sx, sy, from = 0) => {
  g.strokeStyle = colour;
  g.lineWidth = .9;
  for (let y = from, r = 0; y < h; y += sy, r++)
    for (let x = r % 2 ? -sx / 2 : 0; x < w + sx; x += sx) { g.beginPath(); g.arc(x, y, sx / 2, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
};

/** A canvas as a texture with square pixels up close and calm ones far away. */
export function texture(canvas, { repeat = true, mips = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mips ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mips;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  return t;
}

/** docs/tech.md: no picture is larger than this. */
export const LARGEST = 128;

/** Pack pictures into one texture. Returns { map, at: [[u0, v0, u1, v1]…] } in the order given.
    Each picture gets a border of its own edge pixels, and only the mip levels that border protects. */
export function atlas(pictures, width = 256, pad = 4) {
  for (const c of pictures) if (c.width > LARGEST || c.height > LARGEST) console.warn(`A picture of ${c.width}×${c.height} is over the limit of ${LARGEST}.`);
  const order = pictures.map((c, i) => [c, i]).sort((a, b) => b[0].height - a[0].height), at = [];
  /* A row across a full sheet can be almost empty, particularly the last one on each animal.
     Try narrower rows in whole mip blocks. Keep both the pictures and their gutters intact. */
  const least = Math.max(0, ...pictures.map(c => c.width)) + 2 * pad, spots = [];
  function fit(w, save) {
    const rows = [];
    let y = 0;
    for (const [c, i] of order) {
      const span = c.width + 2 * pad;
      let row = rows.find(r => r.x + span <= w);
      if (!row) {
        row = { x: 0, y }; rows.push(row);
        y += c.height + 2 * pad;   /* the tallest picture of the row is always its first */
      }
      if (save) spots.push({ c, i, x: row.x + pad, y: row.y + pad });
      row.x += span;
    }
    return Math.ceil(y / pad) * pad;
  }
  let best = Infinity;
  for (let w = width; w >= least; w -= pad) {
    const h = fit(w), area = w * h;
    if (h > 1024) continue;
    if (area < best) { width = w; best = area; }
  }
  const height = fit(width, true);
  const base = sheet(width, height), g = desk(base);   /* no higher than what is in it: every line of it is there for each figure once more */
  for (const { c, i, x, y } of spots) at[i] = [x / width, 1 - (y + c.height) / height, (x + c.width) / width, 1 - y / height];
  const levels = [base];
  let whole = false, map = null;
  if (pending) pending.push(pack); else pack();
  function pack() {
    if (whole) return;
    whole = true;
    for (const c of pictures) c.finish?.();
    g.imageSmoothingEnabled = false;
    /* Copy even the corners from the small picture. Copying a canvas onto itself
       costs a snapshot of the growing sheet at each edge. */
    for (const { c, x, y } of spots) {
      const { width: w, height: h } = c;
      for (const [a, u, i, m] of [[0, 1, x - pad, pad], [0, w, x, w], [w - 1, 1, x + w, pad]])
        for (const [b, v, j, n] of [[0, 1, y - pad, pad], [0, h, y, h], [h - 1, 1, y + h, pad]]) g.drawImage(c, a, b, u, v, i, j, m, n);
    }
    for (let k = 1; k <= Math.log2(pad); k++) {
      const m = sheet(width >> k, height >> k), q = desk(m);
      q.imageSmoothingQuality = 'medium';
      q.drawImage(levels[k - 1], 0, 0, m.width, m.height);
      levels.push(m);
    }
    if (map) map.needsUpdate = true;   /* it may have been drawn already, with nothing on it */
  }
  map = texture(base, { repeat: false });
  map.generateMipmaps = false;
  map.mipmaps = levels;
  map.name = 'sheet';
  /* 27/12/2026. The yard and the test floor share the maker's easel. Whoever left the yard while it was still being
     put together took its sheet along before anything stood on it, and it stayed black. Whoever sends a sheet to the
     graphics card (game/next.js, heat) has it finished first, also when somebody else had begun it. */
  map.userData.paint = () => { pack(); return true; };
  return { map, at };
}

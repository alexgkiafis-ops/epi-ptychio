/* Pixel textures, as in demos/stop-motion.html: paint big, shrink, snap to a few colours. */
import * as THREE from 'three';

export const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
/** A canvas we draw on once and read back at once. Kept out of the graphics card, it is ten times faster at that:
    the whole yard is painted in a fraction of a second even on one core. */
const desk = canvas => canvas.getContext('2d', { willReadFrequently: true });
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Repeatable random numbers, so the world looks the same on every visit. */
export function dice(seed = 11) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}
const rnd = dice();

/** Paint a w × h pixel picture. draw(g, w, h) works in final pixels but on a canvas `over` times larger.
    Every pixel then snaps to the nearest of `colours`, after a little noise (`grain`).
    recolour replaces palette entries after matching, keeping the shading and pattern.
    after(g, w, h) may add exact pixels on top. `clear: true` keeps transparent pixels, for alphaTest. */
export function paint(w, h, colours, draw, { grain = 12, over = 8, after, recolour, clear = false } = {}) {
  const big = sheet(w * over, h * over), b = desk(big);
  b.scale(over, over);
  draw(b, w, h);
  const small = sheet(w, h), g = desk(small);
  g.imageSmoothingQuality = 'high';
  g.drawImage(big, 0, 0, w, h);
  const img = g.getImageData(0, 0, w, h), d = img.data, pal = colours.map(rgb);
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
  return small;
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
  const base = sheet(width, height), g = desk(base);
  g.imageSmoothingEnabled = false;
  for (const { c, i, x, y } of spots) {
    const { width: w, height: h } = c;
    for (let k = pad; k > 0; k--) {
      g.drawImage(c, 0, 0, 1, h, x - k, y, 1, h); g.drawImage(c, w - 1, 0, 1, h, x + w + k - 1, y, 1, h);
    }
    g.drawImage(c, x, y);
    for (let k = pad; k > 0; k--) {
      g.drawImage(base, x - pad, y, w + pad * 2, 1, x - pad, y - k, w + pad * 2, 1);
      g.drawImage(base, x - pad, y + h - 1, w + pad * 2, 1, x - pad, y + h + k - 1, w + pad * 2, 1);
    }
    at[i] = [x / width, 1 - (y + h) / height, (x + w) / width, 1 - y / height];
  }
  const levels = [base];
  for (let k = 1; k <= Math.log2(pad); k++) {
    const m = sheet(width >> k, height >> k), q = desk(m);
    q.imageSmoothingQuality = 'medium';
    q.drawImage(levels[k - 1], 0, 0, m.width, m.height);
    levels.push(m);
  }
  const map = texture(base, { repeat: false });
  map.generateMipmaps = false;
  map.mipmaps = levels;
  map.name = 'sheet';
  return { map, at };
}

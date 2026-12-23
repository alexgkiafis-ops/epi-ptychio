/* The sky and everything too far to walk to, painted on one ring round the yard as in demos/stop-motion.html.
   Where things are is true to the place: Hymettus fills the east from north-east to south, with its masts on the
   highest part; the haze of Athens lies west, with Lycabettus to the west-north-west and the Acropolis almost
   due west; and the pines of the campus stand all round, closer. Heights are stretched so the roofs do not hide them. */
import * as THREE from 'three';
import { dice, sheet } from '../engine/paint.js';
import { SUN } from './light.js';
import { C } from './palette.js';

const TAU = Math.PI * 2, W = 1536, H = 192, SKY_ROWS = 160, HORIZON = 140;
/** The ring: how far away, and the height of the horizon on it. One pixel of the picture is as tall as it is wide. */
const R = 110, EYE = 1.6, PIXEL = TAU * R / W;

const BANDS = ['#ffcb40', '#ffd35a', '#ffda72', C.haze], PALE = '#fff0bd';
const RANGE = '#fbd27c', FOOT = '#f6ba6c', CITY = '#f1c46c', ROCK = '#e3a654', FAR_PINE = '#b0a243', MAST = '#8a4f3c';

/** Smooth line through [bearing, degrees up] points. Zero outside them. */
const profile = pts => b => {
  if (b <= pts[0][0] || b >= pts[pts.length - 1][0]) return 0;
  let i = 1; while (pts[i][0] < b) i++;
  const [b0, e0] = pts[i - 1], [b1, e1] = pts[i], t = (b - b0) / (b1 - b0);
  return e0 + (e1 - e0) * t * t * (3 - 2 * t);
};
const hymettus = profile([[16, 0], [26, 4.4], [40, 8], [56, 10.6], [74, 12.9], [92, 14.5], [104, 15.3], [110, 15.6], [118, 15.1], [130, 14.1], [145, 12.8], [160, 11.2], [176, 9.3], [192, 7], [205, 4.4], [216, 0]]);
const penteli = profile([[8, 0], [22, 3.6], [38, 6.2], [47, 6.6], [60, 4.4], [74, 0]]);
const parnitha = profile([[292, 0], [308, 3], [326, 5.6], [340, 7.2], [352, 6.4], [360, 4.6]]), parnitha2 = profile([[0, 4.6], [10, 2.6], [20, 0]]);
const aigaleo = profile([[236, 0], [250, 2.2], [270, 3], [290, 2.4], [304, 0]]);
/** How high the nearer pines stand: tall in the east, and low in the west so the city shows over them. */
const pines = profile([[-1, 6.2], [30, 6.6], [55, 7.4], [150, 7.6], [185, 6.4], [225, 5.4], [250, 2.6], [300, 2.6], [322, 5.6], [361, 6.2]]);

function panorama() {
  const r = dice(17), col = b => Math.round((b % 360 + 360) % 360 / 360 * W), up = deg => Math.tan(deg * Math.PI / 180) / PIXEL * R;
  const wave = (x, ...f) => f.reduce((s, [n, a, p]) => s + Math.sin(x / W * TAU * n + p) * a, 0);
  const picture = sheet(W, H), g = picture.getContext('2d', { willReadFrequently: true });
  {
    const column = (x, deg, colour) => { if (deg > 0) { g.fillStyle = colour; const top = Math.round(HORIZON - up(deg)); g.fillRect(x, top, 1, HORIZON - top); } };
    g.fillStyle = C.sky; g.fillRect(0, 0, W, H);

    /* The sky pales towards the horizon in steps, more so in the west, where the light comes from. Each step frays into the next. */
    for (let x = 0; x < W; x++) {
      const b = x / W * 360, west = Math.max(0, Math.cos((b - 235) * Math.PI / 180)) ** 2, k = 1 + .55 * west;
      [19, 13, 8, 3.6].forEach((deg, i) => {
        const y = Math.round(HORIZON - up(deg * k) + wave(x, [3, 1.5, i], [11, .8, i * 2]));
        g.fillStyle = BANDS[i]; g.fillRect(x, y, 1, HORIZON - y);
        if (x + i & 1) g.fillRect(x, y - 2, 1, 1); else { g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y - 4, 1, 1); }
      });
    }

    /* A few flat-bottomed clouds, lit from underneath. */
    for (let i = 0; i < 15; i++) {
      const x = i * W / 15 + r() * 60, y = HORIZON - up(11 + r() * 11), n = 5 + Math.floor(r() * 6);
      const puffs = Array.from({ length: n }, (_, k) => [x + (k - n / 2) * 9 + r() * 6, y - r() * 3, 8 + r() * 10, 3 + r() * 5]);
      g.save(); g.beginPath(); g.rect(0, 0, W, y + 2); g.clip();
      for (const dx of [0, -W]) for (const [cx, cy, rx, ry] of puffs) {
        g.fillStyle = i % 3 ? BANDS[2] : C.haze; g.beginPath(); g.ellipse(cx + dx, cy, rx, ry, 0, 0, TAU); g.fill();
        g.fillStyle = PALE; g.beginPath(); g.ellipse(cx + dx - 2, cy - ry * .5, rx * .6, ry * .35, 0, 0, TAU); g.fill();
      }
      g.restore();
    }

    /* Higher up, long thin streaks, hardly there: the part of the sky you see over the roofs would be empty without them. */
    for (let i = 0; i < 11; i++) {
      const x = (i * W / 11 + r() * 90) % W, y = HORIZON - up(19 + r() * 9), n = 3 + Math.floor(r() * 3);
      const wisps = Array.from({ length: n }, (_, k) => [x + k * 26 + r() * 12, y + (r() - .5) * 5, 22 + r() * 26, 1.2 + r() * 1.6]);
      g.fillStyle = i % 2 ? BANDS[0] : BANDS[1];
      for (const dx of [0, -W]) for (const [cx, cy, rx, ry] of wisps) { g.beginPath(); g.ellipse(cx + dx, cy, rx, ry, 0, 0, TAU); g.fill(); }
    }

    /* Far mountains in the north and west, hardly darker than the haze. */
    for (let x = 0; x < W; x++) {
      const b = x / W * 360, n = wave(x, [23, .35, 1], [61, .18, 0]);
      column(x, Math.max(penteli(b), parnitha(b), parnitha2(b), aigaleo(b)) + n, RANGE);
    }

    /* Hymettus. Its western side is in the afternoon sun; the gullies that face north stay in shade. */
    const crest = x => hymettus(x / W * 360) + wave(x, [29, .4, 2], [67, .22, 1], [131, .1, 0]);
    for (let x = 0; x < W; x++) column(x, crest(x), C.ridge);
    for (let b = 26; b < 208; b += 5 + r() * 7) {
      const x0 = col(b), e = crest(x0), wide = 8 + r() * 16, deep = .35 + r() * .4;
      if (e < 2) continue;
      g.fillStyle = C.ridgeShade; g.beginPath();
      g.moveTo(x0, HORIZON - up(e) + 1); g.lineTo(x0 + wide * .25, HORIZON - up(crest(x0 + wide * .25)) + 1); g.lineTo(x0 + wide, HORIZON - up(e * (1 - deep))); g.lineTo(x0 + wide * .5, HORIZON - up(e * (1 - deep * 1.25))); g.fill();
    }
    for (let x = 0; x < W; x++) column(x, crest(x) * .34 + wave(x, [41, .5, 0]), FOOT);
    /* The masts on the summit, each with its red lamp. */
    for (const [b, h] of [[104.6, 7], [106.1, 11], [107.5, 6], [108.9, 13], [110.2, 8], [111.4, 10], [113, 6]]) {
      const x = col(b), y = Math.round(HORIZON - up(crest(x)));
      g.fillStyle = MAST; g.fillRect(x, y - h, 1, h + 1); if (h > 9) g.fillRect(x - 1, y - h + 4, 3, 1);
      g.fillStyle = C.red; g.fillRect(x, y - h - 1, 1, 1);
    }

    /* Athens: a low line of flat roofs… */
    for (let b = 212; b < 334;) {
      const wide = .5 + r() * 1.4, h = 1 + r() * 1.6 + (r() < .12 ? 1.4 : 0);
      g.fillStyle = CITY; g.fillRect(col(b), Math.round(HORIZON - up(h)), Math.ceil(wide * W / 360), 30);
      b += wide + r() * .3;
    }
    /* …Lycabettus, pointed, with the white chapel on top… */
    const lyc = col(292), peak = Math.round(HORIZON - up(8.2));
    for (let x = lyc - 30; x <= lyc + 30; x++) { const k = Math.max(0, 1 - Math.abs(x - lyc) / 30); column(x, 8.2 * k ** 1.15 + wave(x, [97, .2, 0]) * k, x > lyc + 1 ? C.ridgeShade : ROCK); }
    g.fillStyle = '#fff8e0'; g.fillRect(lyc - 2, peak - 2, 4, 2); g.fillRect(lyc + 1, peak - 4, 1, 2);
    /* …and the Acropolis, small: a flat rock and the temple on it. */
    const acr = col(268), flat = Math.round(HORIZON - up(4.3));
    for (let x = acr - 22; x <= acr + 22; x++) { const k = Math.min(1, (22 - Math.abs(x - acr)) / 7); column(x, 4.3 * k ** .6, x > acr + 12 ? C.ridgeShade : ROCK); }
    g.fillStyle = '#fff8e0'; g.fillRect(acr - 5, flat - 5, 13, 1); g.fillRect(acr - 5, flat - 1, 13, 1);
    for (let x = acr - 5; x < acr + 8; x += 2) g.fillRect(x, flat - 4, 1, 3);
    g.fillRect(acr - 13, flat - 2, 4, 2);

    /* Pines all round: a far row, then a nearer and darker one. Round heads, and here and there a cypress. */
    const row = (lift, colour, dark, step) => {
      for (let x = -8; x < W + 8;) {
        const b = x / W * 360, top = up(pines(Math.max(0, Math.min(360, b))) * lift + (r() - .5) * 1.6), rx = 5 + r() * 8, ry = 3 + r() * 4, y = HORIZON - top;
        g.fillStyle = colour;
        if (r() < .13) { g.beginPath(); g.ellipse(x, y - 3, 2.4, 9, 0, 0, TAU); g.fill(); g.fillRect(x - 2, y - 3, 5, top + 3); }
        else {
          g.beginPath(); g.ellipse(x, y + ry, rx, ry, 0, 0, TAU); g.fill(); g.fillRect(x - rx * .8, y + ry, rx * 1.6, top);
          if (dark) { g.fillStyle = dark; g.beginPath(); g.ellipse(x + rx * .2, y + ry * 1.45, rx * .8, ry * .6, 0, 0, TAU); g.fill(); }
        }
        x += step + r() * step;
      }
    };
    row(1.12, FAR_PINE, null, 5);
    for (let x = 0; x < W; x++) column(x, pines(x / W * 360) * .8, FAR_PINE);
    row(.86, C.pine, C.pineDark, 6);
    for (let x = 0; x < W; x++) column(x, pines(x / W * 360) * .58, C.pine);

    /* Below the horizon there is only haze: the far ground fades into exactly this. */
    g.fillStyle = C.haze; g.fillRect(0, HORIZON, W, SKY_ROWS - HORIZON);
    /* The sun has a corner of the picture to itself. */
    g.fillStyle = C.sky; g.fillRect(0, SKY_ROWS, W, H - SKY_ROWS);
    [[15.5, BANDS[0]], [12.5, BANDS[1]], [10, BANDS[2]], [8, PALE], [5.5, '#fff8e0']].forEach(([rad, c]) => { g.fillStyle = c; g.beginPath(); g.arc(16, SKY_ROWS + 16, rad, 0, TAU); g.fill(); });
  }
  /* Round edges come out of the brush in between colours. Snap every pixel to the nearest of the colours used, as paint() does,
     but remember each answer: nearly all of this big picture is one of them already. */
  const pal = [C.sky, ...BANDS, PALE, RANGE, FOOT, C.ridge, C.ridgeShade, CITY, ROCK, FAR_PINE, C.pine, C.pineDark, MAST, C.red, '#fff8e0'].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const img = g.getImageData(0, 0, W, H), d = img.data, known = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const key = d[i] << 16 | d[i + 1] << 8 | d[i + 2];
    let best = known.get(key);
    if (!best) { let min = Infinity; for (const q of pal) { const e = (d[i] - q[0]) ** 2 + (d[i + 1] - q[1]) ** 2 + (d[i + 2] - q[2]) ** 2; if (e < min) { min = e; best = q; } } known.set(key, best); }
    d[i] = best[0]; d[i + 1] = best[1]; d[i + 2] = best[2]; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return picture;
}

/** The sky as one mesh: the ring, and the sun where the shadows say it is. Nothing here is touched by fog. */
export function createSky() {
  const map = new THREE.CanvasTexture(panorama());
  map.name = 'sky';
  map.magFilter = map.minFilter = THREE.NearestFilter; map.generateMipmaps = false; map.wrapS = THREE.RepeatWrapping;
  const pos = [], uv = [], N = 48, top = EYE + HORIZON * PIXEL, low = EYE - (SKY_ROWS - HORIZON) * PIXEL, v = 1 - SKY_ROWS / H;
  const corner = (i, y, t) => { const a = i / N * TAU; pos.push(Math.sin(a) * R, y, -Math.cos(a) * R); uv.push(i / N, t); };
  for (let i = 0; i < N; i++) { corner(i, low, v); corner(i + 1, low, v); corner(i + 1, top, 1); corner(i, low, v); corner(i + 1, top, 1); corner(i, top, 1); }
  /* The sun: a square that faces the yard. */
  const s = new THREE.Vector3(...SUN).normalize(), a = new THREE.Vector3().crossVectors(s, new THREE.Vector3(0, 1, 0)).normalize(), b = new THREE.Vector3().crossVectors(a, s);
  const size = 16 * PIXEL, p = (i, j) => { const q = s.clone().multiplyScalar(100).addScaledVector(a, i * size).addScaledVector(b, j * size); pos.push(q.x, q.y, q.z); uv.push((16 + i * 16) / W, 1 - (SKY_ROWS + 16 - j * 16) / H); };
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) p(i, j);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, fog: false, side: THREE.DoubleSide, depthWrite: false }));
  sky.frustumCulled = false; sky.matrixAutoUpdate = false; sky.renderOrder = 3;
  return sky;
}

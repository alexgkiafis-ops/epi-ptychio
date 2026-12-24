/* What the village of the coast wears: whitewash, doors, shutters, panes, iron rails, vines, washing, nets, roof tiles, a floor of pebbles.
   Doors, shutters and rails are painted in greys, so that every house gives them its own colour (tint). town.js, green.js, shore.js and
   life.js build with it.

     createSkin() → { at: { name: [u0, v0, u1, v1] }, mat: { wall, pics, cut, tile, slab } }
       wall   whitewash that goes on from wall to wall: 3.2 m to a picture       tile   roof tiles, 1.6 m to a picture
       slab   pale flags for the edges of a square, 3.2 m to a picture
       pics   the sheet                         cut    the same sheet for what has holes: both sides, nothing where the picture is clear
     TRIM     the colours a house may give its woodwork       WASH   the colours of walls */
import * as THREE from 'three';
import { flat } from '../../../engine/batch.js';
import { dice, fill, texture } from '../../../engine/paint.js';
import { pack, paint, tones, write } from '../../../world/kit.js';

const TAU = Math.PI * 2, rnd = dice(73);
export const TRIM = { blue: '#3a6cc0', sea: '#2f9a98', green: '#4a8c5c', ochre: '#eeb040', red: '#b0463a', grey: '#9fb0d0', wood: '#b0764a', iron: '#57506a' };
export const WASH = { white: '#fffaf0', cream: '#fff0d6', ochre: '#f7cf8e', rose: '#f6c2ae', sky: '#dfe8f4' };

const GREY = ['#ffffff', '#e4e4e4', '#c4c4c4', '#9c9c9c', '#6c6c6c', '#343434'];
const FRAME = ['#fffaf0', '#ebe1d2', '#cfc2b8'], GLASS = ['#35345a', '#4d4a78', '#716a9c', '#f2a886', '#ffd9a0'], LACE = ['#f4ecdf', '#dccfc2'];
const dab = (g, colours, n, w, h, rx = 2, ry = 1.2, y0 = 0) => { for (let i = 0; i < n; i++) { g.fillStyle = colours[Math.floor(rnd() * colours.length)]; g.beginPath(); g.ellipse(rnd() * w, y0 + rnd() * (h - y0), rx * (.6 + rnd() * .8), ry * (.6 + rnd() * .8), rnd() * 3, 0, TAU); g.fill(); } };

/** Glass at sunset: dark, with the sky in one corner of it, and lace over its lower half. */
function panes(g, x, y, w, h, { lace = .45, bars = [1, 2] } = {}) {
  const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, GLASS[1]); l.addColorStop(1, GLASS[0]); g.fillStyle = l; g.fillRect(x, y, w, h);
  g.fillStyle = GLASS[2]; g.beginPath(); g.moveTo(x, y + h * .5); g.lineTo(x + w * .7, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * .12); g.lineTo(x, y + h * .72); g.fill();
  g.fillStyle = GLASS[3]; g.beginPath(); g.moveTo(x, y + h * .2); g.lineTo(x + w * .34, y); g.lineTo(x + w * .52, y); g.lineTo(x, y + h * .34); g.fill();
  if (lace) { const top = y + h * (1 - lace); g.fillStyle = LACE[0]; g.fillRect(x, top, w, h * lace); g.fillStyle = LACE[1]; for (let i = x + 1; i < x + w; i += 2.5) g.fillRect(i, top + 1, .8, h * lace - 1); for (let i = x; i < x + w; i += 3) { g.beginPath(); g.arc(i + 1.5, top, 1.5, 0, Math.PI, true); g.fill(); } }
  g.fillStyle = FRAME[0]; for (let i = 1; i <= bars[0]; i++) g.fillRect(x + w * i / (bars[0] + 1) - .5, y, 1, h); for (let i = 1; i <= bars[1]; i++) g.fillRect(x, y + h * i / (bars[1] + 1) - .5, w, 1);
}
/** A leaf of a door or a shutter in greys: its frame, and what fills it. */
function leaf(g, x, y, w, h, inside) {
  g.fillStyle = GREY[1]; g.fillRect(x, y, w, h); g.fillStyle = GREY[0]; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h); g.fillStyle = GREY[3]; g.fillRect(x + w - 1, y, 1, h); g.fillRect(x, y + h - 1, w, 1);
  inside(x + 2, y + 2, w - 4, h - 4);
}
const panel = g => (x, y, w, h) => { g.fillStyle = GREY[3]; g.fillRect(x, y, w, h); g.fillStyle = GREY[2]; g.fillRect(x + 1, y + 1, w - 1, h - 1); g.fillStyle = GREY[1]; g.fillRect(x + 1, y + h - 1, w - 1, 1); g.fillRect(x + w - 1, y + 1, 1, h - 1); };
const slats = g => (x, y, w, h) => { for (let i = 0; i < h; i += 2) { g.fillStyle = GREY[i % 4 ? 2 : 3]; g.fillRect(x, y + i, w, 1); g.fillStyle = GREY[4]; g.fillRect(x, y + i + 1, w, 1); } };

const PICTURES = {
  /* A double door with panels, 1.3 × 2.4 m. */
  door: () => paint(34, 62, GREY, (g, w, h) => {
    g.fillStyle = GREY[5]; g.fillRect(0, 0, w, h);
    for (const x of [1, 17.5]) leaf(g, x, 1, 15.5, h - 1, (a, b, c, d) => { const p = panel(g); p(a + 1, b + 1, c - 2, 11); p(a + 1, b + 15, c - 2, 23); p(a + 1, b + 41, c - 2, d - 43); });
    g.fillStyle = GREY[5]; g.fillRect(14.5, 31, 1.6, 3.4); g.fillRect(18, 31, 1.6, 3.4); g.fillStyle = GREY[4]; g.fillRect(1, h - 3, w - 2, 3);
  }, { grain: 3 }),
  /* The wide door of a store or a boat shed: planks and iron bands, 2.2 × 2.5 m. */
  gate: () => paint(52, 60, GREY, (g, w, h) => {
    g.fillStyle = GREY[5]; g.fillRect(0, 0, w, h);
    for (const x of [1, 26.5]) { g.fillStyle = GREY[1]; g.fillRect(x, 1, 24.5, h - 1); for (let i = 0; i < 24; i += 4) { g.fillStyle = GREY[i % 8 ? 2 : 1]; g.fillRect(x + i, 1, 3.4, h - 1); g.fillStyle = GREY[3]; g.fillRect(x + i + 3.4, 1, .6, h - 1); } g.fillStyle = GREY[4]; g.fillRect(x, 10, 24.5, 2.4); g.fillRect(x, h - 14, 24.5, 2.4); }
    g.fillStyle = GREY[5]; g.fillRect(23, 30, 6, 2.4);
  }, { grain: 4 }),
  /* A shutter with slats, .5 × 1.5 m. */
  shutter: () => paint(13, 40, GREY, (g, w, h) => { g.fillStyle = GREY[5]; g.fillRect(0, 0, w, h); leaf(g, .5, .5, w - 1, h - 1, (a, b, c, d) => { const s = slats(g); s(a, b, c, d / 2 - 1); s(a, b + d / 2 + 1, c, d / 2 - 1); }); }, { grain: 3 }),
  /* A window with its sill, 1 × 1.6 m, and one as tall as a door, for a balcony. */
  window: () => paint(26, 42, [...FRAME, ...GLASS, ...LACE], (g, w, h) => { g.fillStyle = FRAME[1]; g.fillRect(0, 0, w, h - 3); panes(g, 2, 2, w - 4, h - 7); g.fillStyle = FRAME[0]; g.fillRect(0, h - 3, w, 2); g.fillStyle = FRAME[2]; g.fillRect(0, h - 1, w, 1); g.fillRect(0, 0, w, 1); }, { grain: 3 }),
  tall: () => paint(26, 60, [...FRAME, ...GLASS, ...LACE], (g, w, h) => { g.fillStyle = FRAME[1]; g.fillRect(0, 0, w, h); panes(g, 2, 2, w - 4, h - 16, { lace: .6, bars: [1, 2] }); g.fillStyle = FRAME[0]; g.fillRect(2, h - 13, w - 4, 12); g.fillStyle = FRAME[2]; g.fillRect(4, h - 11, 8, 8); g.fillRect(14, h - 11, 8, 8); g.fillRect(12.5, 2, 1, h - 3); g.fillRect(0, 0, w, 1); }, { grain: 3 }),
  /* A small one high up, for a store room or a stair. */
  peep: () => paint(16, 16, [...FRAME, ...GLASS], (g, w, h) => { g.fillStyle = FRAME[1]; g.fillRect(0, 0, w, h); panes(g, 2, 2, w - 4, h - 4, { lace: 0, bars: [1, 1] }); g.fillStyle = FRAME[2]; g.fillRect(0, h - 1, w, 1); }, { grain: 3 }),
  /* The front of a shop: a glazed door between two panes, wood round all of it. 3.2 × 2.5 m. */
  shop: () => paint(80, 62, [...GLASS, ...LACE, ...tones('#b0764a', .5, .75, 1, 1.2), '#2a1420'], (g, w, h) => {
    const T = tones('#b0764a', .5, .75, 1, 1.2); g.fillStyle = T[1]; g.fillRect(0, 0, w, h); g.fillStyle = T[2]; g.fillRect(1, 1, w - 2, h - 1); g.fillStyle = T[3]; g.fillRect(1, 1, w - 2, 1);
    for (const [x, pw, low] of [[4, 22, 18], [30, 20, 3], [54, 22, 18]]) { g.fillStyle = T[0]; g.fillRect(x - 1, 4, pw + 2, h - low - 4); panes(g, x, 5, pw, h - low - 6, { lace: low > 5 ? .3 : .5, bars: [low > 5 ? 2 : 1, 1] }); }
    g.fillStyle = T[1]; for (const x of [4, 54]) g.fillRect(x, h - 15, 22, 12); g.fillStyle = '#2a1420'; g.fillRect(47, 32, 2, 4);
  }, { grain: 4 }),
  /* The window of a church: narrow, round on top, with small coloured panes. */
  arch: () => paint(22, 46, [...FRAME, '#35345a', '#4d4a78', '#c8322a', '#ffd772', '#3a6cc0', '#2f9a98'], (g, w, h) => {
    g.fillStyle = FRAME[1]; g.fillRect(0, 0, w, h); const hole = () => { g.beginPath(); g.moveTo(3, h - 3); g.lineTo(3, 11); g.arc(11, 11, 8, Math.PI, 0); g.lineTo(19, h - 3); g.closePath(); };
    g.fillStyle = '#35345a'; hole(); g.fill(); g.save(); hole(); g.clip(); const C4 = ['#c8322a', '#ffd772', '#3a6cc0', '#2f9a98', '#4d4a78'];
    for (let y = 3, r = 0; y < h; y += 5, r++) for (let x = 3 + (r % 2) * 2.5; x < w; x += 5) { g.fillStyle = C4[(r * 3 + Math.floor(x)) % 5]; g.fillRect(x, y, 4, 4); }
    g.restore(); g.fillStyle = FRAME[2]; g.fillRect(0, h - 2, w, 2);
  }, { grain: 3 }),
  /* An iron rail, 2.4 × 1 m. Clear between the bars. */
  rail: () => paint(64, 26, GREY.slice(1), (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = GREY[1]; g.fillRect(0, 0, w, 2.2); g.fillRect(0, h - 3.4, w, 1.6); g.fillStyle = GREY[2];
    for (let x = 1; x < w; x += 4) g.fillRect(x, 2, 1.3, h - 4); g.strokeStyle = GREY[2]; g.lineWidth = 1.1; for (let x = 5; x < w; x += 8) { g.beginPath(); g.arc(x + .65, 8, 2.1, 0, TAU); g.stroke(); }
  }, { grain: 0, clear: true }),
  /* A vine that hangs from the laths of a pergola, with its grapes. */
  vine: () => paint(64, 40, ['#55783f', '#6f9a4c', '#8fb65a', '#b9d46e', '#5a3a6a', '#8a5a9a', '#6a4a3a'], (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#6a4a3a'; g.fillRect(0, 2, w, 1.6);
    for (let i = 0; i < 150; i++) { const x = rnd() * w, y = rnd() ** 1.7 * (h - 8) * (.55 + .45 * Math.sin(x * .31) ** 2); g.fillStyle = ['#55783f', '#6f9a4c', '#6f9a4c', '#8fb65a', '#b9d46e'][Math.floor(rnd() * 5 * (1 - y / h * .6))]; g.beginPath(); g.ellipse(x, y + 1, 2.6, 2, rnd() * 3, 0, TAU); g.fill(); }
    for (const [x, y] of [[9, 17], [27, 24], [41, 15], [55, 22]]) for (let j = 0; j < 9; j++) { g.fillStyle = j % 3 ? '#5a3a6a' : '#8a5a9a'; g.beginPath(); g.arc(x + (j % 3 - 1) * 1.6 * (1 - j / 12), y + Math.floor(j / 3) * 2.4, 1.3, 0, TAU); g.fill(); }
  }, { grain: 5, clear: true }),
  /* Bougainvillea: a cloud of it over a wall or a door. */
  bloom: () => paint(64, 56, ['#a0286a', '#cf3a86', '#ee62a2', '#ff9cc4', '#55783f', '#6f9a4c'], (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { const a = rnd() * TAU, d = rnd() ** .6, x = w / 2 + Math.cos(a) * d * w * .47, y = h * .46 + Math.sin(a) * d * h * .42 + Math.sin(x * .4) * 3; g.fillStyle = rnd() < .16 ? ['#55783f', '#6f9a4c'][i % 2] : ['#a0286a', '#cf3a86', '#cf3a86', '#ee62a2', '#ff9cc4'][Math.min(4, Math.floor(rnd() * 5 * (1.15 - y / h * .5)))]; g.beginPath(); g.ellipse(x, y, 2.6, 2.1, rnd() * 3, 0, TAU); g.fill(); }
    for (const x of [14, 30, 47]) { g.fillStyle = '#cf3a86'; for (let y = h * .7; y < h - 2 - rnd() * 6; y += 2.2) { g.beginPath(); g.arc(x + Math.sin(y) * 1.5, y, 1.5, 0, TAU); g.fill(); } }
  }, { grain: 5, clear: true }),
  /* Leaves for the edge of a crown, a hedge, a pot of basil. */
  spray: () => paint(48, 32, tones('#ffffff', .5, .68, .84, 1), (g, w, h) => {
    const T = tones('#ffffff', .5, .68, .84, 1); g.clearRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) { const x = rnd() * w, y = h - rnd() ** 1.3 * h * (.5 + .5 * Math.sin(x / w * Math.PI) ** .5); g.fillStyle = T[Math.max(0, Math.min(3, Math.floor(3.6 - y / h * 3 + (rnd() - .5) * 1.5)))]; g.beginPath(); g.ellipse(x, y, 2.5, 1.5, rnd() * 3, 0, TAU); g.fill(); }
  }, { grain: 4, clear: true }),
  /* Washing on a line, 5 m of it: a sheet, shirts, trousers, a towel, socks. */
  wash: () => paint(96, 34, ['#fffaf0', '#e2d8cc', '#3a6cc0', '#2a4f94', '#c8322a', '#8f1f1c', '#ffd772', '#d7a836', '#2f9a98', '#6a4a3a'], (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#6a4a3a'; g.fillRect(0, 1, w, 1);
    const hang = (x, wd, ht, c, d) => { g.fillStyle = c; g.fillRect(x, 2, wd, ht); g.fillStyle = d; g.fillRect(x + wd - 1.4, 2, 1.4, ht); g.fillRect(x, ht + .6, wd, 1.4); };
    hang(2, 19, 25, '#fffaf0', '#e2d8cc');
    g.fillStyle = '#3a6cc0'; g.fillRect(25, 2, 13, 17); g.fillRect(22.5, 2, 18, 6); g.fillStyle = '#2a4f94'; g.fillRect(31, 2, 1, 17); g.fillRect(25, 17.5, 13, 1.5);
    g.fillStyle = '#c8322a'; g.fillRect(44, 2, 11, 8); g.fillRect(44, 2, 4.6, 24); g.fillRect(50.4, 2, 4.6, 24); g.fillStyle = '#8f1f1c'; g.fillRect(44, 24.5, 4.6, 1.5); g.fillRect(50.4, 24.5, 4.6, 1.5);
    for (let i = 0; i < 12; i += 3) { g.fillStyle = i % 6 ? '#ffd772' : '#fffaf0'; g.fillRect(59 + i, 2, 3, 19); } g.fillStyle = '#d7a836'; g.fillRect(59, 20, 12, 1.4);
    g.fillStyle = '#fffaf0'; g.fillRect(75, 2, 9, 13); g.fillRect(73.5, 2, 12, 3); g.fillStyle = '#e2d8cc'; g.fillRect(75, 14, 9, 1.4);
    for (const x of [88, 92]) { g.fillStyle = '#2f9a98'; g.fillRect(x, 2, 2.6, 9); g.fillRect(x, 9, 4, 2.4); }
  }, { grain: 3, clear: true }),
  /* A fishing net hung up to dry: the mesh, and corks along its upper edge. */
  net: () => paint(64, 36, ['#c79a5a', '#a87a44', '#e2bd84', '#c8322a', '#fffaf0'], (g, w, h) => {
    g.clearRect(0, 0, w, h); const edge = x => 3 + Math.sin(x / w * Math.PI) * 6, low = x => h - 3 - Math.abs(Math.sin(x * .22)) * 5;
    g.lineWidth = 1; for (let i = -h; i < w + h; i += 4) for (const s of [1, -1]) { g.strokeStyle = (i >> 2) % 3 ? '#c79a5a' : '#a87a44'; g.beginPath(); for (let t = 0; t <= h; t += 2) { const x = i + s * t; if (x < 0 || x > w) continue; const y = edge(x) + t * (low(x) - edge(x)) / h; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    g.strokeStyle = '#e2bd84'; g.lineWidth = 1.5; g.beginPath(); for (let x = 0; x <= w; x += 2) x ? g.lineTo(x, edge(x)) : g.moveTo(x, edge(x)); g.stroke();
    for (let x = 3; x < w; x += 7) { g.fillStyle = (x >> 1) % 2 ? '#c8322a' : '#fffaf0'; g.beginPath(); g.ellipse(x, edge(x), 2, 1.5, 0, 0, TAU); g.fill(); }
  }, { grain: 4, clear: true }),
  /* A quarter of the floor of pebbles under the plane tree: rings of black and white round its middle, which is the lower left corner. */
  pebbles: () => paint(64, 64, ['#f3e9da', '#e6dac8', '#cfc2b4', '#9a90a2'], (g, w, h) => {
    g.fillStyle = '#e6dac8'; g.fillRect(0, 0, w, h);
    const ring = (r0, r1, c) => { g.fillStyle = c; g.beginPath(); g.arc(0, h, r1, -Math.PI / 2, 0); g.arc(0, h, r0, 0, -Math.PI / 2, true); g.fill(); };
    ring(58, 62, '#9a90a2'); ring(44, 58, '#f3e9da'); ring(41, 44, '#9a90a2'); ring(27, 41, '#e6dac8'); ring(24, 27, '#9a90a2');
    for (let i = 0; i < 6; i++) { const a0 = -Math.PI / 2 + i / 6 * Math.PI / 2, a1 = a0 + Math.PI / 24; g.fillStyle = '#cfc2b4'; g.beginPath(); g.arc(0, h, 58, a0, a1); g.arc(0, h, 44, a1, a0, true); g.fill(); g.beginPath(); g.arc(0, h, 41, a1, a1 + Math.PI / 24); g.arc(0, h, 27, a1 + Math.PI / 24, a1, true); g.fill(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = ['#f3e9da', '#cfc2b4'][i % 2]; g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 1, 1); }
  }, { grain: 3 }),
  /* A crate of fish for the plain, as it is stamped at the pier. */
  crate: () => { const T = tones('#b0764a', .55, .78, 1, 1.18); return paint(32, 24, [...T, '#2a1420'], (g, w, h) => { g.fillStyle = T[0]; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = T[2]; g.fillRect(0, y, w, 7); g.fillStyle = T[3]; g.fillRect(0, y, w, 1); } g.fillStyle = T[1]; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); }, { grain: 6, after: g => write(g, 'ΨΑΡΙΑ', 5, 9, '#2a1420') }); },
  sack: () => { const T = tones('#d9c39a', .6, .8, 1, 1.12); return paint(16, 16, T, (g, w, h) => { fill(g, w, h, T[3], T[2], T[1]); g.fillStyle = T[0]; for (let i = 0; i < 20; i++) g.fillRect(Math.floor(rnd() * w), Math.floor(rnd() * h), 2, 1); }, { grain: 7 }); },
  /* The face of the clock in the bell tower: white, a black rim, 7:12. */
  clock: () => paint(40, 40, ['#fffaf0', '#e2d8cc', '#2a1420', '#3a6cc0'], (g, w, h) => {
    g.fillStyle = '#3a6cc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1420'; g.beginPath(); g.arc(20, 20, 19, 0, TAU); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(20, 20, 16.5, 0, TAU); g.fill();
    g.fillStyle = '#2a1420'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = i % 3 ? 1.2 : 2.2; g.fillRect(20 + Math.sin(a) * 14 - s / 2, 20 - Math.cos(a) * 14 - s / 2, s, s); }
    g.strokeStyle = '#2a1420'; g.lineCap = 'round'; const hand = (a, l, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(20, 20); g.lineTo(20 + Math.sin(a) * l, 20 - Math.cos(a) * l); g.stroke(); };
    hand((7 + 12 / 60) / 12 * TAU, 8, 2.8); hand(12 / 60 * TAU, 12.5, 1.8);
  }, { grain: 2 }),
  /* The trunk of a tree whose foot is whitewashed, as on every quay. */
  trunk: () => { const T = tones('#7d5a52', .62, .82, 1, 1.2); return paint(16, 48, [...T, '#fffaf0', '#e2d8cc'], (g, w, h) => { g.fillStyle = T[2]; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = T[x % 2 ? 1 : 3]; g.fillRect(x, 0, 1, h); } g.fillStyle = T[0]; g.fillRect(5, 9, 2, 5); g.fillRect(11, 20, 2, 4); g.fillStyle = '#fffaf0'; g.fillRect(0, h - 17, w, 17); g.fillStyle = '#e2d8cc'; for (let x = 1; x < w; x += 4) g.fillRect(x, h - 17 + (x % 3), 2, 2); }, { grain: 6 }); },
  leaves: () => { const T = tones('#ffffff', .46, .62, .8, 1); return paint(32, 32, T, (g, w, h) => { fill(g, w, h, T[3], T[2], T[2], T[1], T[0]); for (let i = 0; i < 80; i++) { const x = rnd() * w, y = rnd() * h, k = y / h; g.fillStyle = T[rnd() < .3 ? (k < .5 ? 3 : 1) : k < .3 ? 3 : k < .65 ? 2 : k < .85 ? 1 : 0]; g.beginPath(); g.ellipse(x, y, 2 + rnd(), 1.1 + rnd() * .6, rnd() * 3, 0, TAU); g.fill(); } }, { grain: 9 }); }
};

/** Whitewash: nearly nothing. A brush mark, a patch that was done again last spring, a hairline. */
function wash() {
  const T = ['#fffdf7', '#faf4ea', '#f1e9de', '#e6dccf'];
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { g.fillStyle = T[1]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 5 + rnd() * 9, 3 + rnd() * 5, rnd() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = T[rnd() < .25 ? 2 : 1]; g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 9, 1); }
    g.strokeStyle = T[3]; g.lineWidth = .7; g.beginPath(); g.moveTo(9, 0); g.lineTo(13, 14); g.lineTo(11, 23); g.moveTo(44, 40); g.lineTo(50, 49); g.lineTo(49, 64); g.stroke();
  }, { grain: 3 });
}
/** Roof tiles: rows of half pipes, one over the other. */
function tiles() {
  const T = tones('#d9714a', .6, .8, 1, 1.18);
  return paint(32, 32, T, (g, w, h) => {
    g.fillStyle = T[1]; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 6) { g.fillStyle = T[rnd() < .3 ? 3 : 2]; g.fillRect(x + 1, y, 4, 7); g.fillStyle = T[3]; g.fillRect(x + 2, y, 1.4, 7); g.fillStyle = T[0]; g.fillRect(x, y + 7, 6, 1); }
  }, { grain: 7 });
}
/** Pale flags, .53 × .4 m, for the edge of a square and the top of a quay. */
function flags() {
  const T = tones('#ead2c2', .8, .92, 1, 1.07);
  return paint(64, 64, T, (g, w, h) => {
    g.fillStyle = T[0]; g.fillRect(0, 0, w, h);
    for (let y = 0, r = 0; y < h; y += 8, r++) for (let x = r % 2 ? -5.3 : 0; x < w; x += 10.667) { g.fillStyle = T[1 + Math.floor(rnd() * 2.7)]; g.fillRect(x + .6, y + .6, 10, 7); }
  }, { grain: 5 });
}

export function createSkin() {
  const s = pack(Object.fromEntries(Object.entries(PICTURES).map(([k, f]) => [k, f()])), 256);
  const rep = (c, name) => { const m = flat(texture(c)); m.name = `town ${name}`; return m; };
  const pics = flat(s.map), cut = flat(s.map, { alphaTest: .5, side: THREE.DoubleSide });
  pics.name = 'town pics'; cut.name = 'town cut';
  return { at: s.at, mat: { pics, cut, wall: rep(wash(), 'wall'), tile: rep(tiles(), 'tile'), slab: rep(flags(), 'slab') } };
}

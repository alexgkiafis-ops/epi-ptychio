/* Every picture the buildings and the ground wear, painted here in the recipe of demos/stop-motion.html.
   Nothing is taken from the photos: they were only looked at. */
import { atlas, dice, fill, paint, sheet, texture } from '../engine/paint.js';
import { COURSES } from '../content/talk.js';
import { DOORS } from './layout.js';
import { C } from './palette.js';

const TAU = Math.PI * 2;

/* ---------- Pictures that repeat ---------- */

/** Draw something at (x, y), no bigger than `reach`, and again wherever it runs over an edge, so the picture has no seam when it repeats. */
const around = (g, w, h, x, y, reach, draw) => {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
    if (x + dx + reach < 0 || x + dx - reach > w || y + dy + reach < 0 || y + dy - reach > h) continue;
    g.translate(dx, dy); draw(); g.translate(-dx, -dy);
  }
};

/* Nearly white: the wall's colour comes from the batch. */
function plaster() {
  const r = dice(5);
  return paint(64, 64, ['#ffffff', '#f7f4ee', '#eeeae2', '#e3ded5'], (g, w, h) => {
    g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const x = r() * w, y = r() * h, a = 5 + r() * 12, b = 3 + r() * 6, turn = r() * 3;
      g.fillStyle = ['#ffffff', '#eeeae2', '#f2efe8'][i % 3];
      around(g, w, h, x, y, a, () => { g.beginPath(); g.ellipse(x, y, a, b, turn, 0, TAU); g.fill(); });
    }
    /* Where the rain ran down, and where the paint came off. */
    for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h, len = 8 + r() * 16; g.fillStyle = '#e8e3da'; around(g, w, h, x, y, len, () => g.fillRect(x, y, 1.1, len)); }
    for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, len = 1 + r(); g.fillStyle = '#e3ded5'; around(g, w, h, x, y, 2, () => g.fillRect(x, y, len, 1)); }
  }, { grain: 8 });
}

/* Eight-sided blocks in rows that step sideways, 25 cm each. A few are yellower, as in the real yard. */
function pavers() {
  const r = dice(7), tones = ['#f6f2ea', '#ece7dd', '#e2dcd0', '#d6cfc2'], warm = '#f4e8c0', joint = '#a59c8c';
  return paint(64, 64, [...tones, warm, joint, '#8d8576'], (g, w, h) => {
    g.fillStyle = joint; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = i * 8 + j % 2 * 4, y = j * 8, a = .55, b = 2.2, s = 7.45;
      g.fillStyle = r() < .07 ? warm : tones[Math.floor(r() * 4)];
      for (const o of [x, x - w]) {
        g.beginPath();
        [[a + b, a], [s - b, a], [s, a + b], [s, s - b], [s - b, s], [a + b, s], [a, s - b], [a, a + b]].forEach(([p, q], n) => n ? g.lineTo(o + p, y + q) : g.moveTo(o + p, y + q));
        g.fill();
      }
    }
    g.fillStyle = '#8d8576';
    for (let i = 0; i < 9; i++) g.fillRect(Math.floor(r() * 8) * 8 + 3, Math.floor(r() * 8) * 8 + 7.3, 2, .9);
  }, { grain: 9 });
}

/* Square slabs, 40 cm each. */
function tiles() {
  const r = dice(9), tones = ['#f7f2e8', '#eee7d9', '#e4dccb'], joint = '#b3a791';
  return paint(64, 64, [...tones, joint, '#fffdf7', '#d3c9b4'], (g, w, h) => {
    g.fillStyle = joint; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 16, y = j * 16;
      g.fillStyle = tones[Math.floor(r() * 3)]; g.fillRect(x + .6, y + .6, 14.9, 14.9);
      g.fillStyle = '#fffdf7'; g.fillRect(x + .6, y + .6, 14.9, 1);
      g.fillStyle = '#d3c9b4'; g.fillRect(x + .6, y + 14.4, 14.9, 1.1);
      if (r() < .3) { g.fillRect(x + 3 + r() * 8, y + 4 + r() * 8, 2 + r() * 3, 1); }
    }
  }, { grain: 8 });
}

/* ---------- Pieces of pictures ---------- */

const GLASS = ['#1b2d3a', C.glass, '#41697a', C.glassLight, '#bfd8cc'], WARM = ['#ffc94a', '#ffe27a', C.glow, '#fffbe6'];
const WOOD = ['#16282a', C.greenDark, C.green, '#42695f', '#5e8a79'], BRASS = '#d9b24a', IRON = ['#0f1518', '#2b3639', '#5d6b6c'];

/* One pane: sky at the top, the shaded yard at the bottom, and a stripe of glare across it. lit: the lights are on inside. */
function pane(g, x, y, w, h, { lit = false, glare = .3, blind = 0 } = {}) {
  const t = lit ? [WARM[0], WARM[1], WARM[2]] : [GLASS[2], GLASS[1], GLASS[0]], l = g.createLinearGradient(0, y, 0, y + h);
  t.forEach((c, i) => l.addColorStop(i / 2, c));
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = l; g.fillRect(x, y, w, h);
  if (lit) { g.fillStyle = WARM[3]; g.fillRect(x + w * .2, y + h * .2, w * .6, h * .5); }
  else {
    const s = x + w * glare, k = h * .55;
    g.fillStyle = GLASS[3]; g.beginPath(); g.moveTo(s, y + h); g.lineTo(s + k, y); g.lineTo(s + k + w * .22, y); g.lineTo(s + w * .22, y + h); g.fill();
    g.fillStyle = GLASS[4]; g.beginPath(); g.moveTo(s + w * .3, y + h); g.lineTo(s + w * .3 + k, y); g.lineTo(s + w * .36 + k, y); g.lineTo(s + w * .36, y + h); g.fill();
    if (blind) { g.fillStyle = '#d9d3c0'; g.fillRect(x, y, w, h * blind); g.fillStyle = '#b9b3a2'; for (let q = y + 1.5; q < y + h * blind; q += 2) g.fillRect(x, q, w, .7); }
  }
  /* The wall is thick, so the top of the glass is in its shadow. */
  g.fillStyle = lit ? 'rgba(170,96,20,.5)' : 'rgba(8,16,22,.6)'; g.fillRect(x, y, w, 1.4);
  g.restore();
}

/* A frame of green wood round some panes. cols: how many panes. */
function casement(w, h, cols, opt = {}) {
  return paint(w, h, [...WOOD.slice(0, 4), ...GLASS, ...(opt.lit ? WARM : ['#d9d3c0', '#b9b3a2'])], (g, w, h) => {
    g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h);
    g.fillStyle = WOOD[1]; g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, w, 1);
    const f = opt.frame ?? 3, pw = (w - f * (cols + 1)) / cols;
    for (let i = 0; i < cols; i++) pane(g, f + i * (pw + f), f, pw, h - f * 2, { ...opt, glare: [.08, .42, .2][i % 3], blind: opt.blinds?.[i] ?? 0 });
    g.fillStyle = WOOD[3]; g.fillRect(1, 1, w - 2, 1);
  }, { grain: 7 });
}

/* Iron bars in front of whatever is already painted. */
function bars(g, x, y, w, h, step = 3.5, rails = [.12, .5, .88]) {
  g.fillStyle = IRON[0];
  for (let i = x + step / 2; i < x + w; i += step) g.fillRect(i - .55, y, 1.1, h);
  for (const k of rails) g.fillRect(x, y + h * k - .7, w, 1.4);
  g.fillStyle = IRON[2];
  for (const k of rails) g.fillRect(x, y + h * k - .7, w, .4);
}

/* One leaf of a wooden door: three sunk panels, the top one of glass, and a brass handle. hinge: -1 left, 1 right. */
function leaf(g, x, y, w, h, hinge, lit = false) {
  g.fillStyle = WOOD[2]; g.fillRect(x, y, w, h);
  g.fillStyle = WOOD[3]; g.fillRect(x, y, w, 1); g.fillRect(hinge < 0 ? x : x + w - 1, y, 1, h);
  g.fillStyle = WOOD[0]; g.fillRect(hinge < 0 ? x + w - .8 : x, y, .8, h);
  const m = Math.max(3, w * .17), pw = w - m * 2, rows = [[.07, .2], [.33, .27], [.66, .25]];
  rows.forEach(([a, b], i) => {
    const px = x + m, py = y + h * a, ph = h * b;
    if (!i) { g.fillStyle = WOOD[0]; g.fillRect(px - 1, py - 1, pw + 2, ph + 2); pane(g, px, py, pw, ph, { lit, glare: .1 }); return; }
    g.fillStyle = WOOD[1]; g.fillRect(px, py, pw, ph);
    g.fillStyle = WOOD[0]; g.fillRect(px, py, pw, 1.3); g.fillRect(px, py, 1.3, ph);
    g.fillStyle = WOOD[4]; g.fillRect(px, py + ph - 1, pw, 1); g.fillRect(px + pw - 1, py, 1, ph);
    g.fillStyle = WOOD[2]; g.fillRect(px + 2.6, py + 2.6, pw - 5.2, ph - 5.2);
  });
  /* Scuffed at the bottom by forty years of shoes. */
  g.fillStyle = WOOD[1]; g.fillRect(x, y + h - 3, w, 3);
  g.fillStyle = BRASS; g.fillRect(hinge < 0 ? x + w - 3.6 : x + 1.6, y + h * .56, 2, 4.5);
}

function door(w, h, leaves, lit = false) {
  return paint(w, h, [...WOOD, ...GLASS, BRASS, ...(lit ? WARM : [])], (g, w, h) => {
    g.fillStyle = WOOD[0]; g.fillRect(0, 0, w, h);
    const lw = (w - 2) / leaves;
    for (let i = 0; i < leaves; i++) leaf(g, 1 + i * lw, 1.5, lw, h - 1.5, leaves === 1 ? -1 : i ? 1 : -1, lit);
  }, { grain: 6 });
}

/* An iron gate in front of a dark doorway, with a notice taped behind the bars. */
function gate(w, h, leaves) {
  return paint(w, h, [...WOOD.slice(0, 3), ...IRON, '#1d2a30', '#2f4248', '#efe9d6', '#b9b3a2'], (g, w, h) => {
    g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h);
    g.fillStyle = WOOD[0]; g.fillRect(2, 2, w - 4, h - 2);
    fill(g, w, h, '#2f4248', '#1d2a30', '#1d2a30'); g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, 2.5); g.fillRect(0, 0, 2.5, h); g.fillRect(w - 2.5, 0, 2.5, h);
    g.fillStyle = WOOD[1]; g.fillRect(4, h * .16, w - 8, h * .84);
    g.fillStyle = '#efe9d6'; g.fillRect(w * .5 - 4, h * .36, 7, 9); g.fillStyle = '#b9b3a2'; for (let i = 0; i < 3; i++) g.fillRect(w * .5 - 3, h * .36 + 2 + i * 2, 5, .7);
    bars(g, 2.5, 2.5, w - 5, h - 2.5, leaves > 1 ? 3.4 : 3.2, [.03, .5, .97]);
    if (leaves > 1) { g.fillStyle = IRON[0]; g.fillRect(w / 2 - 1, 2.5, 2, h); }
    g.fillStyle = IRON[2]; g.fillRect(w / 2 + (leaves > 1 ? 2 : w * .3), h * .52, 2.5, 3);
  }, { grain: 5 });
}

/* The glass doors of the office: metal frames, a dim hall behind, and papers taped to the glass. */
function entrance(w, h) {
  return paint(w, h, [...WOOD.slice(0, 4), ...GLASS, '#efe9d6', '#b9b3a2', C.red, BRASS], (g, w, h) => {
    g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h);
    const top = h * .2, side = w * .2, f = 2.2;
    pane(g, f, f, w - f * 2, top - f * 1.5, { glare: .5 });
    for (const [x, pw] of [[f, side - f * 1.5], [w - side + f * .5, side - f * 1.5]]) pane(g, x, top + f * .5, pw, h - top - f * .5, { glare: .1 });
    const dw = (w - side * 2 - f) / 2;
    for (let i = 0; i < 2; i++) {
      const x = side + i * (dw + f);
      pane(g, x, top + f * .5, dw, h - top - f * .5 - 3, { glare: i ? .55 : .25 });
      g.fillStyle = WOOD[0]; g.fillRect(x, h - 5, dw, 5);
      g.fillStyle = BRASS; g.fillRect(i ? x + 1.5 : x + dw - 3.5, top + (h - top) * .42, 2, 9);
    }
    const paper = (x, y, pw, ph, red) => { g.fillStyle = '#efe9d6'; g.fillRect(x, y, pw, ph); g.fillStyle = red ? C.red : '#b9b3a2'; g.fillRect(x + 1, y + 1.2, pw - 2, red ? 2 : .8); g.fillStyle = '#b9b3a2'; for (let q = y + 4; q < y + ph - 1; q += 2) g.fillRect(x + 1, q, pw - 2 - (q % 3), .7); };
    paper(side + 2.5, top + 9, 7, 9, true); paper(side + dw + f + 3, top + 13, 6, 8, false); paper(w - side + 3, top + 12, 6, 7, false);
  }, { grain: 6 });
}

/* A long window behind white slats, on the low east wing. */
function slats(w, h) {
  return paint(w, h, ['#fffdf5', '#e9e3d3', '#c9c2b0', ...GLASS.slice(0, 3)], (g, w, h) => {
    fill(g, w, h, GLASS[2], GLASS[0]);
    g.fillStyle = 'rgba(8,16,22,.55)'; g.fillRect(0, 0, w, 3);
    for (let y = 2.5; y < h - 1; y += 3.4) { g.fillStyle = '#fffdf5'; g.fillRect(0, y, w, 1.6); g.fillStyle = '#c9c2b0'; g.fillRect(0, y + 1.6, w, .6); }
    g.fillStyle = '#e9e3d3';
    for (let x = 0; x <= w; x += w / 3) g.fillRect(Math.min(w - 2, Math.max(0, x - 1)), 0, 2, h);
    g.fillRect(0, 0, w, 1.6); g.fillRect(0, h - 1.6, w, 1.6);
  }, { grain: 5 });
}

/* A window of the ground floor behind an iron grid. */
function grille(w, h) {
  return paint(w, h, [...WOOD.slice(0, 4), ...GLASS, ...IRON], (g, w, h) => {
    g.fillStyle = WOOD[2]; g.fillRect(0, 0, w, h);
    pane(g, 3, 3, w / 2 - 4.5, h - 6, { glare: .1 }); pane(g, w / 2 + 1.5, 3, w / 2 - 4.5, h - 6, { glare: .45 });
    bars(g, 1, 1, w - 2, h - 2, 3.5, [.06, .5, .94]);
  }, { grain: 6 });
}

/* The metal drain: one metre of it. */
function grate(w, h) {
  return paint(w, h, ['#23282b', '#3a4145', '#5a6266', '#858c8c'], (g, w, h) => {
    g.fillStyle = '#5a6266'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#858c8c'; g.fillRect(0, 0, w, 1); g.fillStyle = '#3a4145'; g.fillRect(0, h - 1, w, 1);
    g.fillStyle = '#23282b';
    for (let x = 1; x < w; x += 2) for (let y = 2; y < h - 2; y += 3) g.fillRect(x + (y % 2 ? .5 : 0), y, 1.1, 2);
    g.fillStyle = '#3a4145'; g.fillRect(w - 1, 0, 1, h);
  }, { grain: 5 });
}

/* A plate over a door. bright: the one that is lit. */
function plate(text, w, h, bright = false) {
  const [bg, edge, ink] = bright ? [C.glow, '#c9861c', C.ink] : [WOOD[1], '#e9dcae', '#fff6d8'];
  return paint(w, h, [bg, edge, ink, ...(bright ? ['#fffbe6', C.lamp] : [WOOD[0]])], (g, w, h) => {
    g.fillStyle = edge; g.fillRect(0, 0, w, h);
    g.fillStyle = bg; g.fillRect(1.2, 1.2, w - 2.4, h - 2.4);
    if (bright) { g.fillStyle = '#fffbe6'; g.fillRect(2.5, 2.5, w - 5, h * .3); }
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    let size = h * 1.02;
    g.font = `700 ${size}px Handjet, sans-serif`;
    const wide = g.measureText(text).width;
    if (wide > w - 7) { size *= (w - 7) / wide; g.font = `700 ${size}px Handjet, sans-serif`; }
    const m = g.measureText(text), up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent;
    g.fillText(text, w / 2, h / 2 + (up - down) / 2 + .2);
  }, { grain: 0 });
}

/* The wall of the passage. Not the real one: a machine that reads pigeons, in sky blue, with its tape along the top
   where it shows over a parked van. Painted whole, then cut in two: the half by the yard is seen from close by. */
function mural() {
  const blue = [C.graffiti, '#a9dde8', '#4f9fc2', '#2f6f9c', '#1d3557'], paper = '#f6f1e4', hot = '#f0884a', W = 256, H = 112;
  const whole = paint(W, H, [...blue, paper, hot, '#ffd45e'], (g, w, h) => {
    const r = dice(41);
    g.fillStyle = blue[0]; g.fillRect(0, 0, w, h);
    /* Shards, like a broken mirror. */
    for (let i = 0; i < 44; i++) {
      const x = r() * w, y = r() * h, s = 12 + r() * 30, a = r() * TAU;
      g.fillStyle = [blue[1], blue[2], blue[1], blue[3], blue[0]][i % 5];
      g.beginPath();
      for (let k = 0; k < 3; k++) { const q = a + k * 2.1 + r() * .6; g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s * .8); }
      g.fill();
    }
    /* A rising sun, bottom left, where you come in. */
    for (const [rad, c] of [[40, '#ffd45e'], [27, hot]]) { g.fillStyle = c; g.beginPath(); g.arc(18, h + 6, rad, 0, TAU); g.fill(); }
    /* The tape, and the head that reads it. */
    g.fillStyle = blue[4]; g.fillRect(0, 5, w, 20);
    const marks = '1O11O1OO1O11OOO1O1';
    for (let i = 0; i < 18; i++) {
      g.fillStyle = paper; g.fillRect(i * 14.3 + 2, 7, 12.4, 16);
      g.fillStyle = blue[4]; g.font = '700 17px Handjet, sans-serif'; g.textAlign = 'center'; g.fillText(marks[i], i * 14.3 + 8.2, 21);
    }
    g.fillStyle = hot; g.beginPath(); g.moveTo(51, 39); g.lineTo(58.5, 27); g.lineTo(66, 39); g.fill(); g.fillRect(55.5, 38, 6, 9);
    /* Three states and what leads from one to the next. */
    const Q = [[58, 70], [140, 72], [214, 66]], R = 19;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const arrow = (x0, y0, x1, y1, bend = 0) => {
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - bend, a = Math.atan2(y1 - my, x1 - mx);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - Math.cos(a - .5) * 9, y1 - Math.sin(a - .5) * 9); g.lineTo(x1 - Math.cos(a + .5) * 9, y1 - Math.sin(a + .5) * 9); g.closePath(); g.fill();
    };
    for (const [colour, width] of [[blue[4], 8], [paper, 3.4]]) {
      g.strokeStyle = g.fillStyle = colour; g.lineWidth = width;
      arrow(6, 62, Q[0][0] - R - 3, Q[0][1] - 2);
      arrow(Q[0][0] + R, Q[0][1] + 4, Q[1][0] - R - 3, Q[1][1] - 2, 12);
      arrow(Q[1][0] + R, Q[1][1] - 4, Q[2][0] - R - 3, Q[2][1] + 2, 12);
      g.beginPath(); g.arc(Q[1][0], Q[1][1] - R - 7, 9, Math.PI * .75, Math.PI * 2.25); g.stroke();
    }
    Q.forEach(([x, y], i) => {
      g.fillStyle = blue[4]; g.beginPath(); g.arc(x, y, R + 3, 0, TAU); g.fill();
      g.fillStyle = paper; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
      if (i === 2) { g.strokeStyle = blue[4]; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, R - 5, 0, TAU); g.stroke(); }
    });
    /* The pigeon it accepts: an eye, a beak, nothing else. */
    const [x, y] = Q[2];
    g.fillStyle = hot; g.beginPath(); g.moveTo(x + 2, y + 2); g.lineTo(x + 12, y + 6); g.lineTo(x + 2, y + 9); g.fill();
    g.fillStyle = blue[4]; g.beginPath(); g.arc(x - 4, y - 3, 3.2, 0, TAU); g.fill();
    for (const [i, t] of [[0, 'q0'], [1, 'q1']]) { g.fillStyle = blue[4]; g.font = '700 22px Handjet, sans-serif'; g.textAlign = 'center'; g.fillText(t.replace('0', 'O'), Q[i][0], Q[i][1] + 7); }
    /* Drips, sparks, and the floor's dirt. */
    g.fillStyle = blue[4];
    for (const [dx, len] of [[44, 14], [124, 20], [150, 11], [222, 17]]) g.fillRect(dx, Q[1][1] + R, 3, len);
    g.fillStyle = paper; for (let i = 0; i < 12; i++) g.fillRect(84 + r() * 160, 30 + r() * 16, 2.4, 2.4);
    g.fillStyle = blue[3]; g.fillRect(0, h - 5, w, 5);
  }, { grain: 9, over: 4 });
  const near = sheet(W / 2, H), far = sheet(W / 4, H / 2), f = far.getContext('2d');
  near.getContext('2d').drawImage(whole, 0, 0);
  f.imageSmoothingEnabled = false; f.drawImage(whole, W / 2, 0, W / 2, H, 0, 0, W / 4, H / 2);
  return [near, far];
}

/* What you see through the open door of K25: an empty classroom with every light on. */
function inside(w, h) {
  return paint(w, h, ['#fffbe6', C.glow, '#ffe27a', '#ffc94a', '#e9a13a', '#b9742a', '#3f6b57', '#2c4f43'], (g, w, h) => {
    fill(g, w, h, '#ffe27a', C.glow, '#fffbe6', C.glow, '#ffc94a');
    const cx = w / 2, cy = h * .46, a = w * .22, b = h * .2;
    /* Far wall, floor and ceiling running to it. */
    g.fillStyle = '#fffbe6'; g.fillRect(cx - a, cy - b, a * 2, b * 2);
    g.fillStyle = '#ffc94a'; g.beginPath(); g.moveTo(0, h); g.lineTo(cx - a, cy + b); g.lineTo(cx + a, cy + b); g.lineTo(w, h); g.fill();
    g.fillStyle = '#e9a13a';
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * a / 3, cy + b); g.lineTo(cx + i * w / 3.2 - .8, h); g.lineTo(cx + i * w / 3.2 + .8, h); g.fill(); }
    for (const k of [.3, .62]) g.fillRect(0, cy + b + (h - cy - b) * k, w, .9);
    g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(cx - a, cy - b); g.lineTo(cx + a, cy - b); g.lineTo(w, 0); g.fill();
    g.fillStyle = '#fffbe6'; g.fillRect(cx - a * .5, cy - b - 3.5, a, 1.6);
    /* The blackboard. */
    g.fillStyle = '#b9742a'; g.fillRect(cx - a * .72, cy - b * .55, a * 1.44, b * 1.1);
    g.fillStyle = '#3f6b57'; g.fillRect(cx - a * .72 + 1, cy - b * .55 + 1, a * 1.44 - 2, b * 1.1 - 2);
    g.fillStyle = '#fffbe6'; g.fillRect(cx - a * .4, cy - 1.5, a * .5, .8); g.fillRect(cx - a * .4, cy + 1, a * .8, .8);
  }, { grain: 10 });
}

/* Rings of light, for the glow round the open door. Added to what is behind it, so black adds nothing. */
function halo() {
  return paint(64, 64, ['#000000', '#1f1403', '#3a2606', '#5a3c0a', '#8a6418', '#b98a26', '#e0b040', '#ffd45e'], (g, w, h) => {
    const l = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    l.addColorStop(0, '#ffd45e'); l.addColorStop(.25, '#c9982c'); l.addColorStop(.55, '#5a3c0a'); l.addColorStop(.85, '#120b02'); l.addColorStop(1, '#000000');
    g.fillStyle = l; g.fillRect(0, 0, w, h);
  }, { grain: 20 });
}

/* Trees from far away, cut out of the air and stood up flat, like scenery in a theatre: a stone pine and a cypress. */
function pine(w, h) {
  const green = ['#2c4226', '#435a2a', '#5f7531', '#84903f'], bark = ['#4e382b', '#70523a'];
  return paint(w, h, [...green, ...bark], (g, w, h) => {
    const blob = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * w, y * h, a * w, b * h, 0, 0, TAU); g.fill(); };
    const bough = (thick, x0, y0, cx, cy, x1, y1) => { g.lineWidth = thick; g.beginPath(); g.moveTo(x0 * w, y0 * h); g.quadraticCurveTo(cx * w, cy * h, x1 * w, y1 * h); g.stroke(); };
    g.lineCap = 'round';
    for (const [c, k, dx] of [[bark[0], 1, 0], [bark[1], .28, .016]]) {
      g.strokeStyle = c;
      bough(4.6 * k, .5 + dx, 1, .46 + dx, .6, .38 + dx, .27); bough(3.2 * k, .47 + dx, .6, .6 + dx, .46, .69 + dx, .22); bough(2.2 * k, .44 + dx, .46, .3 + dx, .38, .18 + dx, .31);
    }
    /* Flat heads of needles with sky between them: dark underneath, lit on top. */
    const heads = [[.27, .23, .25, .08], [.68, .17, .29, .095], [.45, .1, .22, .07], [.86, .29, .13, .05], [.11, .32, .1, .04]];
    for (const [x, y, a, b] of heads) blob(x, y + .02, a, b * .8, green[0]);
    for (const [x, y, a, b] of heads) blob(x, y, a * .97, b * .9, green[1]);
    for (const [x, y, a, b] of heads) blob(x - .02, y - b * .32, a * .78, b * .55, green[2]);
    for (const [x, y, a, b] of heads) blob(x - .05, y - b * .58, a * .4, b * .22, green[3]);
  }, { clear: true, grain: 14, over: 4 });
}
function cypress(w, h) {
  const green = ['#1f3326', '#2b452d', '#3b5a35', '#557340'];
  return paint(w, h, [...green, '#4e382b'], (g, w, h) => {
    g.fillStyle = '#4e382b'; g.fillRect(w / 2 - 1.2, h * .9, 2.4, h * .1);
    const spire = (k, dx, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2 + dx, 1); g.bezierCurveTo(w / 2 + dx + w * .2 * k, h * .3, w / 2 + dx + w * .46 * k, h * .62, w / 2 + dx + w * .3 * k, h * .93); g.lineTo(w / 2 + dx - w * .3 * k, h * .93); g.bezierCurveTo(w / 2 + dx - w * .46 * k, h * .62, w / 2 + dx - w * .2 * k, h * .3, w / 2 + dx, 1); g.fill(); };
    spire(1, 0, green[0]); spire(.86, -.6, green[1]); spire(.5, -2.2, green[2]); spire(.2, -3.4, green[3]);
  }, { clear: true, grain: 12 });
}

/* Glints on a wet floor: short streaks of light, lying the way you look down the arcade. Added to what is under them. */
function glints() {
  const r = dice(77);
  return paint(64, 32, ['#000000', '#33290f', '#7d6a2e', '#d9c27a'], (g, w, h) => {
    g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) {
      const x = r() * w, y = Math.floor(r() * h) + .5, len = 3 + r() * 10, c = ['#33290f', '#33290f', '#7d6a2e', '#d9c27a'][Math.floor(r() * 4)];
      g.fillStyle = c; for (const dx of [-w, 0]) g.fillRect(x + dx, y - .5, len, 1);
    }
  }, { grain: 0 });
}

/* ---------- Everything together ---------- */

const bare = text => text.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();

/** Words on the plate of a door. The font strikes its zeros through, which reads as an 8 from across the yard, so a round O stands in. */
export const label = id => (COURSES[id]?.code || bare(COURSES[id]?.name ?? id)).replace(/0/g, 'O');

/** Makes all the pictures. Returns the textures that repeat, and one sheet with everything else: sheet.at[name] = [u0, v0, u1, v1]. */
export function createSkins() {
  const [mural1, mural2] = mural(), named = {
    window: casement(64, 36, 2), window2: casement(64, 36, 2, { blinds: [.45, 0] }), window3: casement(84, 32, 3, { blinds: [0, 0, .6] }),
    strip: casement(72, 16, 3, { frame: 2 }), stripLit: casement(72, 16, 3, { frame: 2, lit: true }),
    door2: door(48, 60, 2), door1: door(26, 60, 1), leaf: door(25, 58, 1, true),
    gate1: gate(30, 60, 1), gate2: gate(46, 60, 2), entrance: entrance(62, 68),
    slats: slats(72, 30), grille: grille(64, 36), grate: grate(32, 13),
    mural1, mural2, inside: inside(48, 58), pine: pine(64, 96), cypress: cypress(20, 96)
  };
  for (const d of DOORS) named['plate:' + d.id] = d.id === 'office' ? plate(label(d.id), 112, 22) : plate(label(d.id), d.open ? 60 : 52, d.open ? 26 : 22, !!d.open);
  const names = Object.keys(named), packed = atlas(names.map(n => named[n]), 256), at = {};
  names.forEach((n, i) => { at[n] = packed.at[i]; });
  const wall = texture(plaster()), stone = texture(pavers()), slab = texture(tiles()), glow = texture(halo(), { repeat: false, mips: false }), glint = texture(glints(), { mips: false });
  return { map: packed.map, at, wall, stone, slab, glow, glint };
}

/** The same piece of a picture, mirrored left to right. */
export const mirrored = ([u0, v0, u1, v1]) => [u1, v0, u0, v1];
/** Part of a picture: from a to b of its width. */
export const part = ([u0, v0, u1, v1], a, b) => [u0 + (u1 - u0) * a, v0, u0 + (u1 - u0) * b, v1];

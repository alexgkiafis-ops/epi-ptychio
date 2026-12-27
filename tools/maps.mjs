/* The two maps of docs/places/town.md and docs/places/wheel.md, drawn from the numbers below and from the ground of the far country (src/courses/k25/land/far/ground.js),
   so that the heights in the picture are the ones the game has. Nothing here is used by the game: whoever builds the places takes the numbers from the two documents.
     tools/turn.sh node tools/maps.mjs [folder]    town.png and wheel.png, by default into docs/places, drawn by the Chrome of tools/browser.mjs
     node tools/maps.mjs [folder] --svg            town.svg and wheel.svg instead, without a browser: a megabyte each, so they are not kept beside the documents
   Each place in its own metres, x east, z south, as its region will have them: TOWN.at and WHEEL.at are where their 0, 0 lies in the country. */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { terrain } from '../src/courses/k25/land/far/ground.js';

const R = Math.PI / 180, esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** The hill of the clock is an ellipse (ground.js, «knoll»): a point on it, d of the way out from its middle, so many degrees from the south towards the east. */
const HILL = { x: 0, z: -35, rx: 88, rz: 71 }, on = (d, deg) => [HILL.rx * d * Math.sin(deg * R), HILL.z + HILL.rz * d * Math.cos(deg * R)];
const arc = (d, from, to, step = 3) => { const l = []; for (let a = from; a <= to + 1e-6; a += step) l.push(on(d, a)); return l; };
/** A house on the hill: its middle between two rings, w metres along the ring. */
const plot = (d0, d1, deg, w) => { const h = w / 2 / (HILL.rx * (d0 + d1) / 2) / R * 1.08; return [on(d1, deg - h), on(d1, deg + h), on(d0, deg + h), on(d0, deg - h)]; };

export const TOWN = {
  at: [-48, -272], box: [-80, 84, -74, 172], px: 6.2, title: 'Ρολογάδες · k25/town · μέτρα της περιοχής, 0,0 στη χώρα (−48, −272)',
  levels: [['Κάτω δρόμος', 3.0, .80], ['Μεσαίος δρόμος', 8.5, .607], ['Πλατεία και ταράτσες', 14.0, .40]],
  road: [[68.7, 165.9], [68.7, 159.2], [64, 158], [64, 125.6], [64, 98.2], [64, 94], [48, 86], [26, 78], [14, 62], [4, 44], [0, 34], [0, 24.3]],
  streets: [[arc(.80, -42, 42), 5], [arc(.607, -40, 40), 4.4]],
  stairs: [[[0, 19.3], [0, 10.3], 'σκάλα Β · 28 σκαλιά'], [[0, 5.9], [0, -3.1], 'σκάλα Γ · 28 σκαλιά']],
  houses: [
    ...[[7.5, 9, 'Φούρνος'], [17, 8], [27, 8], [36, 8], [-7.5, 9, 'Σπιτάκι του καιρού'], [-17, 8], [-27, 8], [-36, 8]].map(([a, w, n]) => ({ p: plot(.672, .765, a, w), roof: 'flat', top: 8.5, n })),
    ...[-1, 1].map(s => ({ p: [[5.57,25.95],[12.15,25.95],[12.15,30.78],[5.57,30.78]].map(([x,z]) => [s*x,z]), roof: 'tile', top: 8.2 })),
    ...[[14, 9], [31, 8], [-14, 9], [-31, 8]].map(([a, w]) => ({ p: plot(.84, .92, a, w), roof: 'tile', top: 8.2 })),
    ...[[9, 9, 'Μουσικά κουτιά'], [21, 8], [33, 8], [-23, 8], [-34, 8]].map(([a, w, n]) => ({ p: plot(.50, .578, a, w), roof: 'flat', top: 14, n })),
    { p: [[-14, -35], [14, -35], [14, -21], [-14, -21]], roof: 'tile', top: 24.3, n: '' },
    { p: [[-30, -26], [-21, -26], [-21, -18], [-30, -18]], roof: 'tile', top: 20, n: 'Γρανάζια' },
    { p: [[35, 74], [44, 74], [44, 81], [35, 81]], roof: 'tile', top: 6.6, n: 'Έδωσα και στον Ταχυδρόμο μερικά, να τα' }, { p: [[-12, 52], [-3, 52], [-3, 59], [-12, 59]], roof: 'tile', top: 7, n: 'αχυρώνας' },
    { p: [[10, 42], [18, 42], [18, 49], [10, 49]], roof: 'tile', top: 6.4 }, { p: [[-14, 40], [-6, 40], [-6, 47], [-14, 47]], roof: 'tile', top: 6.4 },
    { p: [[69, 103], [78, 103], [78, 110], [69, 110]], roof: 'tile', top: 6.6, n: 'της σταθμάρχισσας', plain: true }
  ],
  tower: [[-6.9, -34.1], [6.9, -34.1], [6.9, -21.9], [-6.9, -21.9]],
  plain: { ditch: [94, 98.2], yard: [29.7, 76.5, 125.6, 159.6], store: [33.6, 57.6, 119.6, 126.3], shed: [65.6, 75.6, 136.2, 153.8], platform: [40, 68, 163.9, 168.2], line: 162, planks: [67.2, 70.2, 160.6, 163.4] },
  things: [
    ['ring', -13, -10, 4.2, 'καρουζέλ'], ['ring', -15, 2.6, 2.2, 'κρήνη'], ['box', 7, 72, 8, 3.6, 'αλωνιστική'], ['ring', -10, 72, 5, 'θημωνιά'], ['box', 0, -20.3, 13, 1.8, 'σκαλωσιά ως τα 37'],
    ['dot', 6, 3.9, 'παγκάκι'], ['dot', 19, 2.4, 'κιάλι'], ['dot', -4, 33, 'ποτίστρα'], ['dot', 38.5, 82.5, 'γραμματοκιβώτια'], ['dot', 71.4, 165.5, 'καμπανάκι']
  ],
  errands: [[1, 7, 22], [2, -15, 7.6], [3, 8, 8.3], [4, -11, 21], [5, -13, -3.6], [6, -22, -15]],
  people: [['Φουρνάρισσα', 9, 19.6], ['Έδωσα και στον Ταχυδρόμο μερικά, να τα', 24, 79], ['Μάστορας', 10, -19], ['Κάλφας', -6, -19.2], ['δίδυμα', 22, 12.5], ['οι δύο του πάγκου', 6, 0.6], ['Κουρδίστρα', 13, 6.6], ['Καρουζελάς', -7.6, -8], ['Γραναζάς', -23, -16.5]],
  notes: [[0, -28, 'ΡΟΛΟΪ', 'ως τα 71'], [4, -14.5, 'ΠΛΑΤΕΙΑ', '14,0 ως 15,3'], [40, 92, 'γεφυράκι: εδώ αλλάζει η περιοχή', ''], [50, 141, 'Κάμπος: αυλή του σταθμού', ''], [52, 170.5, 'αποβάθρα', ''], [80, 162, 'πέρασμα', ''], [-52, 96, 'χαντάκι του Κάμπου', '']]
};

export const WHEEL = {
  at: [126, -98], box: [-126, 122, -56, 62], px: 4.4, title: 'Ο Τροχός · k25/wheel · μέτρα της περιοχής, 0,0 στη χώρα (126, −98), εκεί που είναι ο άξονας',
  r: 12, axle: 11.8, tray: 10.9, trays: 15, turn: 20.9, deck: 20.6,
  stream: [[-48, 48], [-36, 32], [-24, 8], [-6, 0], [8, -1], [21, -10], [23, -40], [14, -56]],
  pond: [[-15, -9], [10, -12], [25, -11], [27, 9], [20, 15], [-12, 15], [-16, 9]],
  path: [[-118, 20], [-91.8, 20], [-87.6, 20], [-66, 24], [-46, 30], [-38, 34], [-26, 28], [-14, 20], [-8, 16]],
  pier: [-12, -3.5, 1.7, 3.4], trough: [-2, 12, -5.8, -3], aqueduct: [[11, -5], [88, -9]], basin: [88, 97, -14, -4],
  slide: [[86, -3, 20.6], [80, 2, 20.0], [70, 6, 15.7], [60, 9, 10.4], [50, 11, 5.9], [40, 12, 4.6], [30, 12, 3.1], [22, 10, 1.6]],
  ditch: [-91.8, -87.6], poplars: [-29, -26, 40], hut: [[24, 20], [33, 20], [33, 27], [24, 27]], home: [[-110, 8], [-100, 8], [-100, 17], [-110, 17]],
  orchard: [[76, -48], [114, -48], [114, 2], [100, 2], [100, -16], [76, -16]],
  notes: [[-105, 4, 'σπίτι των θεριστών', '(Κάμπος)'], [-78, 14, 'γεφυράκι:', 'αλλάζει η περιοχή'], [-40, 40, 'γεφυράκι του ρέματος', ''], [-13, 19, 'εξέδρα 2,6', ''], [4, -14.5, 'σκάφη 20,6', ''], [48, -12, 'υδραγωγείο: 77 m, πλάτος 2,2, ύψος 20,6', ''], [100, -19, 'στέρνα', 'παγκάκι, καμπάνα'], [56, 20, 'τσουλήθρα: 76 m', 'από 20,6 ως 0,9'], [7, 9, 'γούρνα: νερό στο 0,9', 'βάθος 1,6'], [29, 31, 'καλύβα του Νερουλά', ''], [95, -40, 'πάνω περιβόλια', ''], [-106, 44, 'από τον δρόμο της γέφυρας', '']]
};

const TINT = [[0, '#e9cf6a'], [2, '#e4c768'], [4, '#d9be66'], [6, '#cdb565'], [8, '#c1ad66'], [10, '#b6a568'], [12, '#ab9e6b'], [14, '#a39770'], [17, '#b3a67a'], [20, '#c0b386'], [24, '#cbbf94'], [28, '#d5cba3'], [99, '#ded6b3']];
const tint = h => TINT.find(([top]) => h < top + 2)?.[1] ?? TINT.at(-1)[1];

function sheet(P, draw) {
  const [x0, x1, z0, z1] = P.box, k = P.px, W = Math.round((x1 - x0) * k), H = Math.round((z1 - z0) * k) + 26, X = x => ((x - x0) * k).toFixed(1), Z = z => ((z - z0) * k + 26).toFixed(1), out = [];
  const pts = l => l.map(([x, z]) => `${X(x)},${Z(z)}`).join(' ');
  const s = {
    k, X, Z, pts, push: t => out.push(t),
    poly: (l, fill, stroke = '#3b2f2a', w = 1, more = '') => out.push(`<polygon points="${pts(l)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${more}/>`),
    line: (l, stroke, w, more = '') => out.push(`<polyline points="${pts(l)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`),
    rect: ([a, b, c, d], fill, stroke = '#3b2f2a', w = 1, more = '') => s.poly([[a, c], [b, c], [b, d], [a, d]], fill, stroke, w, more),
    ring: (x, z, r, fill, stroke = '#3b2f2a', w = 1) => out.push(`<circle cx="${X(x)}" cy="${Z(z)}" r="${(r * k).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`),
    text: (x, z, t, { size = 11, fill = '#2a211d', anchor = 'middle', bold = false, dy = 0, halo = true } = {}) => out.push(`<text x="${X(x)}" y="${(+Z(z) + dy).toFixed(1)}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" ${bold ? 'font-weight="bold"' : ''} ${halo ? 'paint-order="stroke" stroke="#fff8e8" stroke-width="3" stroke-linejoin="round"' : ''}>${esc(t)}</text>`)
  };
  /* the ground of the far country, as it is: a square every two metres */
  const step = 2;
  for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) out.push(`<rect x="${X(x)}" y="${Z(z)}" width="${step * k + .6}" height="${step * k + .6}" fill="${tint(terrain(x + step / 2 + P.at[0], z + step / 2 + P.at[1]) ?? 1)}"/>`);
  draw(s);
  /* frame: metres along the edges, north, scale */
  for (let x = Math.ceil(x0 / 20) * 20; x < x1; x += 20) { out.push(`<line x1="${X(x)}" y1="26" x2="${X(x)}" y2="${H}" stroke="#00000014"/>`); s.text(x, z0, String(x), { size: 9, dy: 10, fill: '#6b5a4c' }); }
  for (let z = Math.ceil(z0 / 20) * 20; z < z1; z += 20) { out.push(`<line x1="0" y1="${Z(z)}" x2="${W}" y2="${Z(z)}" stroke="#00000014"/>`); s.text(x0, z, String(z), { size: 9, anchor: 'start', dy: 3, fill: '#6b5a4c' }); }
  out.push(`<rect x="0" y="0" width="${W}" height="26" fill="#2f2622"/><text x="8" y="17" font-size="12" fill="#fff3d6" font-weight="bold">${esc(P.title)}</text>`);
  out.push(`<g transform="translate(${W - 30},${H - 40})"><path d="M0,-22 L7,6 L0,1 L-7,6 Z" fill="#2f2622"/><text x="0" y="20" font-size="11" text-anchor="middle" fill="#2f2622" font-weight="bold">Β</text></g>`);
  out.push(`<g transform="translate(14,${H - 16})"><rect x="0" y="0" width="${20 * k}" height="4" fill="#2f2622"/><text x="${20 * k + 6}" y="6" font-size="10" fill="#2f2622">20 m</text></g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="DejaVu Sans, Arial, sans-serif">${out.join('')}</svg>`;
}

const town = () => sheet(TOWN, s => {
  const T = TOWN, G = T.plain;
  /* the plain south of its ditch: only what the way to the town passes */
  s.rect([T.box[0], T.box[1], G.ditch[1], T.box[3]], '#e7c75c', 'none'); s.rect(G.yard, '#b9a182', 'none'); s.rect(G.store, '#c2543c'); s.rect(G.shed, '#c2543c'); s.rect(G.platform, '#d9c9a8');
  s.line([[T.box[0], G.line], [80.3, G.line]], '#5b4a44', 3, 'stroke-dasharray="2 3"'); s.rect(G.planks, '#8a6a4a'); s.rect([T.box[0], T.box[1], ...G.ditch], '#5f9aa8', 'none'); s.rect([62.5, 65.5, G.ditch[0] - .4, G.ditch[1] + .4], '#8a6a4a');
  /* the three levels of the hill, as rings of it */
  for (const [, , d] of T.levels) s.line(arc(d, -180, 180, 4), '#6b5a4c66', 1, 'stroke-dasharray="3 4"');
  s.poly([...arc(.40, -38, 38), [21, -21.2], [-21, -21.2]], '#d8cdb4', '#6b5a4c', 1);
  for (const [l, w] of T.streets) s.line(l, '#cdbf9f', w * s.k);
  s.line(T.road, '#cdbf9f', 3.4 * s.k);
  for (const [a, b, n] of T.stairs) { s.rect([-1.75, 1.75, b[1], a[1]], '#efe6cf', '#6b5a4c'); for (let z = b[1] + .6; z < a[1]; z += .9) s.line([[-1.75, z], [1.75, z]], '#6b5a4c', .5); s.text(2.6, (a[1] + b[1]) / 2, n, { size: 8.5, anchor: 'start', dy: 3 }); }
  for (const h of T.houses) { s.poly(h.p, h.roof === 'flat' ? '#f3e7d2' : '#c8674a'); const cx = h.p.reduce((v, q) => v + q[0], 0) / 4, cz = h.p.reduce((v, q) => v + q[1], 0) / 4; s.text(cx, cz, String(h.top).replace('.', ','), { size: 8, dy: 3, halo: false, fill: h.roof === 'flat' ? '#5b4a44' : '#fff3e0' }); if (h.n) s.text(cx, cz, h.n, { size: 8.5, dy: -7, bold: true }); }
  /* The three places and the word post on the landing. */
  for (const [x,z] of [[-2.1,22.4],[2.1,22.4],[0,26.1]]) s.ring(x,z,1.2,'#fff4cd','#473028',1.4);
  s.rect([-8.73,-4.63,21.88,22.88],'#583855');
  s.poly(T.tower, '#efe2c8', '#2f2622', 2);
  for (const [kind, x, z, a, b, c] of T.things) {
    if (kind === 'ring') { s.ring(x, z, a, '#e9d9a8'); s.text(x, z + a, b, { size: 8.5, dy: 10 }); }
    if (kind === 'box') { s.rect([x - a / 2, x + a / 2, z - b / 2, z + b / 2], '#a8553f'); s.text(x, z + b / 2, c, { size: 8.5, dy: 10 }); }
    if (kind === 'dot') { s.ring(x, z, .7, '#2f2622'); s.text(x + 1.2, z, a, { size: 8, anchor: 'start', dy: 3 }); }
  }
  s.line([[9.4, 72], [-6, 72]], '#7a4a3a', 3);
  for (const [name, x, z] of T.people) { s.ring(x, z, .9, '#2c6fb0', '#fff', 1); s.text(x + 1.4, z, name, { size: 8.5, anchor: 'start', dy: 3, fill: '#1f4f80' }); }
  for (const [n, x, z] of T.errands) { s.ring(x, z, 1.9, '#d1483a', '#fff', 1.2); s.text(x, z, String(n), { size: 11, dy: 4, fill: '#fff', bold: true, halo: false }); }
  for (const [x, z, a, b] of T.notes) { s.text(x, z, a, { size: a === a.toUpperCase() ? 11 : 9, bold: a === a.toUpperCase() }); if (b) s.text(x, z, b, { size: 8.5, dy: 11 }); }
  T.levels.forEach(([name, h, d]) => { const [x, z] = on(d, -47); s.text(x, z, `${name} · ${String(h).replace('.', ',')}`, { size: 9, anchor: 'end', dy: -3, bold: true, fill: '#4a3a30' }); });
  ['κόκκινος κύκλος: παραγγελία, με τον αριθμό της', 'μπλε τελεία: άνθρωπος, εκεί που στέκεται συνήθως', 'αριθμός πάνω σε στέγη: το ύψος της από τη θάλασσα', 'άσπρη στέγη: ταράτσα που περπατιέται', 'κεραμιδί στέγη: γλιστράει', 'ο Κάμπος είναι στο 1,0'].forEach((t, i) => s.text(-76, 112 + i * 3.4, t, { size: 10.5, anchor: 'start' }));
});

const wheel = () => sheet(WHEEL, s => {
  const Wh = WHEEL, [x0, x1, z0, z1] = Wh.box;
  s.rect([x0, Wh.ditch[0], z0, z1], '#e7c75c', 'none'); s.rect([...Wh.ditch, z0, z1], '#5f9aa8', 'none'); s.rect([Wh.ditch[0] - .4, Wh.ditch[1] + .4, 18.5, 21.5], '#8a6a4a'); s.poly(Wh.home, '#c8674a');
  s.poly(Wh.orchard, '#a9b56a88', '#6b7a3a', 1); for (let z = -44; z < -17; z += 7) for (let x = 80; x < 112; x += 7) s.ring(x, z, 1.6, '#6f8a45', 'none');
  s.line(Wh.stream, '#6fa8b8', 6 * s.k); s.poly(Wh.pond, '#6fa8b8', '#4f8898');
  for (let z = -26; z <= Wh.poplars[2]; z += 5.5) s.ring(-29, z, 1.7, '#4f7a45', 'none');
  s.line(Wh.path, '#cdbf9f', 2.4 * s.k); s.rect([-41, -35, 32.6, 35.4], '#8a6a4a');
  s.line(Wh.slide.map(([x, z]) => [x, z]), '#8fc4d2', 2 * s.k); s.line(Wh.slide.map(([x, z]) => [x, z]), '#3f7f92', 1, 'stroke-dasharray="6 4"');
  for (const [x, z, y] of Wh.slide.slice(1, -1)) s.text(x, z, String(y).replace('.', ','), { size: 8, dy: -6 });
  s.line(Wh.aqueduct, '#b9ab94', 2.2 * s.k); s.line(Wh.aqueduct, '#6fa8b8', 1.1 * s.k); for (let i = 0; i <= 7; i++) { const t = i / 7, x = 11 + 77 * t, z = -5 - 4 * t; s.rect([x - 1.2, x + 1.2, z - 2, z + 2], '#8c7f6c'); }
  s.rect(Wh.basin, '#6fa8b8', '#4f4038', 1.5); s.rect(Wh.trough, '#7a5a44'); s.rect(Wh.pier, '#a8845c'); s.line([[-8, 3.4], [-8, 15.5]], '#a8845c', 1.6 * s.k);
  s.rect([-12.5, 12.5, -1.5, 1.5], '#5b3f3a', '#2f2622', 1.5); s.text(0, 0, 'ΤΡΟΧΟΣ', { size: 10, bold: true, dy: 4, fill: '#fff3e0', halo: false });
  s.poly(Wh.hut, '#c8674a');
  for (const [x, z, a, b] of Wh.notes) { s.text(x, z, a, { size: 9 }); if (b) s.text(x, z, b, { size: 8.5, dy: 11 }); }
  for (const [name, x, z] of [['Νερουλάς', 20, 18], ['ο μικρός του', -6, 2.6]]) { s.ring(x, z, .9, '#2c6fb0', '#fff', 1); s.text(x + 1.4, z, name, { size: 8.5, anchor: 'start', dy: 3, fill: '#1f4f80' }); }
  s.ring(24, 29, 1.9, '#d1483a', '#fff', 1.2); s.text(24, 29, '7', { size: 11, dy: 4, fill: '#fff', bold: true, halo: false });
  /* from the side, as one sees it from the south: how it carries */
  const k = 5.2, ox = (-124 - x0) * s.k, oy = (-54 - z0) * s.k + 26, w = 84 * k, h = 34 * k, U = x => (ox + (x + 44) * k).toFixed(1), V = y => (oy + h - 8 - y * k).toFixed(1), a = d => [-Wh.tray * Math.sin(d * R), Wh.axle - Wh.tray * Math.cos(d * R)];
  s.push(`<rect x="${ox}" y="${oy}" width="${w}" height="${h}" fill="#fff8e8" stroke="#2f2622"/><text x="${ox + 6}" y="${oy + 13}" font-size="11" font-weight="bold" fill="#2f2622">Από τον νότο · γύρος 20,9 δευτ. · κουβάδες 3,3 m/s, εσύ 4,6</text>`);
  s.push(`<line x1="${U(-44)}" y1="${V(1.2)}" x2="${U(40)}" y2="${V(1.2)}" stroke="#8c7f6c"/><rect x="${U(-16)}" y="${V(.9)}" width="${40 * k}" height="${.9 * k + 4}" fill="#6fa8b8"/>`);
  s.push(`<circle cx="${U(0)}" cy="${V(Wh.axle)}" r="${Wh.r * k}" fill="none" stroke="#5b3f3a" stroke-width="3"/><circle cx="${U(0)}" cy="${V(Wh.axle)}" r="${1 * k}" fill="#5b3f3a"/>`);
  for (let i = 0; i < Wh.trays; i++) { const [x, y] = a(i * 360 / Wh.trays + 8); s.push(`<rect x="${(+U(x) - 5.6).toFixed(1)}" y="${(+V(y) - 1).toFixed(1)}" width="11.2" height="4" fill="#a8553f"/>`); }
  const bow = (from, to, colour) => { const l = []; for (let d = from; d <= to; d += 3) { const [x, y] = [-(Wh.r + 1.6) * Math.sin(d * R), Wh.axle - (Wh.r + 1.6) * Math.cos(d * R)]; l.push(`${U(x)},${V(y)}`); } s.push(`<polyline points="${l.join(' ')}" fill="none" stroke="${colour}" stroke-width="3"/>`); };
  bow(21, 40, '#2c9a4b'); bow(170, 215, '#d1483a');
  s.push(`<rect x="${U(-12)}" y="${V(2.6)}" width="${8.5 * k}" height="2.5" fill="#a8845c"/><rect x="${U(-2)}" y="${V(20.9)}" width="${14 * k}" height="3" fill="#7a5a44"/><rect x="${U(11)}" y="${V(20.6)}" width="${23 * k}" height="2.5" fill="#b9ab94"/>`);
  for (const x of [11, 22, 33]) s.push(`<rect x="${(+U(x) - 2).toFixed(1)}" y="${V(20.6)}" width="4" height="${19.4 * k}" fill="#b9ab94"/>`);
  const tag = (x, y, t, anchor = 'start') => s.push(`<text x="${U(x)}" y="${V(y)}" font-size="10" text-anchor="${anchor}" fill="#2a211d">${esc(t)}</text>`);
  tag(-14.5, 13, '8,6 δευτ. ως πάνω', 'end'); tag(-14, 5.2, 'ανεβαίνεις εδώ (πράσινο)', 'end'); tag(-14, 3, 'από την εξέδρα, στα 2,6', 'end'); tag(9, 26.4, 'σε αδειάζει στη σκάφη (κόκκινο)'); tag(9, 24.2, 'από 22,7 ως 20,7'); tag(15, 18.2, 'υδραγωγείο 20,6'); tag(15, 10.5, 'όποιος μείνει μέσα κατεβαίνει'); tag(15, 8.4, 'ως το νερό, στα 0,9'); tag(-43, -1.5, 'όχθη 1,2 · νερό 0,9', 'start');
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), folder = resolve(args.find(a => !a.startsWith('--')) ?? 'docs/places'), svg = args.includes('--svg');
  await mkdir(folder, { recursive: true });
  const made = { town: town(), wheel: wheel() }, from = svg ? folder : await mkdtemp(join(tmpdir(), 'study-maps-'));
  for (const [name, text] of Object.entries(made)) await writeFile(join(from, `${name}.svg`), text);
  if (!svg) try {
    const { launch } = await import('./browser.mjs');
    for (const [name, text] of Object.entries(made)) {
      const [width, height] = text.match(/width="(\d+)" height="(\d+)"/).slice(1).map(Number), chrome = await launch({ width, height, gpu: false });
      try { const p = await chrome.page(pathToFileURL(join(from, `${name}.svg`)).href); await new Promise(r => setTimeout(r, 900)); await p.shot(join(folder, `${name}.png`)); await p.close(); } finally { await chrome.close(); }
    }
  } finally { await rm(from, { recursive: true, force: true }); }
  console.log(Object.keys(made).map(n => join(folder, `${n}.${svg ? 'svg' : 'png'}`)).join('\n'));
}

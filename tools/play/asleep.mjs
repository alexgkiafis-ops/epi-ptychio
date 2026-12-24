/* Falling asleep in the lecture and waking up on the hill (docs/feedback.md, 25): from the chair to the open eyes, a picture ten times a second, and the proof
   that the chalk lies on the mountains. When the lids are open and the chalk is still there, everything far is painted red, the sky and the sun magenta, and what is
   near black. Then the red that meets the magenta is the edge of the land in this very picture, and in every column where nothing near hides it the chalk has to be there.
     tools/turn.sh node tools/play.mjs tools/play/asleep.mjs <folder> [--sharp] [--phone] [--size=390x844] [--from=hill|nap] [--sizes=2560x1080,1024x768] [--late=1.5] [--every=.1]
   --from=hill   without the lecture: the strokes lie on the lids as the class leaves them, and at once to the hill
   --from=nap    he has heard the lecture before, but has never seen the hill: the lids close at once, and the chalk is the same
   --sizes       more windows: it is made that large while the lids are open, and has to be right again in the next frame. A phone is turned round by itself
   --late        every file comes so many seconds late: the next place is not there yet when he sleeps, and until then he sees the chalk and nothing else
   The last proof is taken while the camera is shaken: the chalk stays on the mountains whatever the picture does.
   What stands on the land (the tower, a mill, trees) is told with its place. There the line goes on along the land behind it, and under the tower's box it is open. */
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const APART = 2;   /* drawn pixels */
const LIDS = `(await import('/src/courses/k25/class/eyes.js')).eyes`;
/** What the class leaves on the lids (onLids in class/index.js), as it was seen on a computer. */
const LEFT = `(async () => { const e = ${LIDS}, y = .335, ring = cy => Array.from({ length: 19 }, (_, i) => [.482 + Math.cos(i / 9 * Math.PI) * .0125, cy + Math.sin(i / 9 * Math.PI) * .0222]);
  Object.assign(e, { open: 0, dim: .74, ink: 1, faint: 0, marks: [[[.27, y], [.385, y], [.505, y], [.64, y + .003], [.762, y + .005]], [[.461, y], [.461, y - .075], [.462, y - .15], [.482, y - .152], [.502, y - .15], [.503, y - .075], [.503, y]], ring(y - .122), ring(y - .073)] }); e.draw(); })()`;

export default async p => {
  const every = +(p.options.every ?? .1), sizes = (p.options.sizes ?? (p.phone ? '390x844,844x390' : '')).split(',').filter(Boolean).map(s => s.split('x').map(Number));
  const state = () => p.page.run(`(async () => { const e = ${LIDS}, l = e.marks.length > 4 ? e.marks.slice(0, 2) : e.marks.slice(0, 1), x = l.flat().map(q => q[0]); return { place: game.name, mode: game.mode, open: e.open, ink: e.ink, shown: document.querySelector('.eyelids')?.style.display === '',
    line: x.length ? [Math.min(...x), Math.max(...x), Math.min(...l.flat().map(q => q[1]))] : null }; })()`);
  await p.begin();
  if (p.options.late) await p.page.send('Network.enable').then(() => p.page.send('Network.emulateNetworkConditions', { offline: false, latency: p.options.late * 1000, downloadThroughput: -1, uploadThroughput: -1 }));
  if (p.options.from === 'hill') { await p.page.run(LEFT); await p.travel('k25/coast'); } else {
    if (p.options.from === 'nap') await p.page.run(`(async () => { const { save } = await import('/src/game/save.js'); save.course('k25').places.k25 = { slept: true }; save.keep(); })()`);
    await p.travel('k25'); await p.wait(1); await p.use('chair'); await p.wait(p.options.from === 'nap' ? 0 : 1);
    for (let i = 0; i < (p.options.from === 'nap' ? 0 : 90) && !(await state()).shown; i++) { await p.key('KeyE'); await p.wait(.25); }
  }
  let n = 0, was = null, proved = false, loads = 0;
  for (let i = 0; i < 400; i++) {
    const s = await state(), hill = s.place === 'k25/coast' && s.mode !== 'travel';
    if (s.mode !== 'travel') {
      await p.shot(`f${String(n++).padStart(3, '0')}`);
      if (s.line) console.log(`           lids ${s.open.toFixed(2)} open, chalk ${s.ink.toFixed(2)}: the line goes from ${s.line[0].toFixed(2)} to ${s.line[1].toFixed(2)} and up to ${s.line[2].toFixed(3)}`);
    }
    else if (loads++ % 40 === 5) await p.shot(`loads-${loads}`);
    if (hill && s.open >= .999 && s.ink > .9 && !proved) {
      proved = true; await prove(p, 'proof');
      const own = await p.page.run('[innerWidth, innerHeight]');
      /* the page hears of its new size with the next picture, and only then a frame of the game goes by */
      const window = async (w, h) => { await p.page.size(w, h); await p.page.run('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))'); await p.wait(1 / 60); };
      for (const [w, h] of sizes) { await window(w, h); await p.shot(`window-${w}x${h}`); await prove(p, `proof-${w}x${h}`); }
      if (sizes.length) await window(...own);
      await p.page.run('game.shake(1)'); await p.wait(.1); await p.shot('shaken'); await prove(p, 'proof-shaken'); await p.wait(.6);
    }
    if (hill && was?.shown && !s.shown) break;
    was = s; await p.wait(every);
  }
  p.ok('the lids open with the chalk still there', proved);
};

/** Measures the picture that is on the screen now, and says what came out. */
export async function prove(p, name) {
  const { edge, chalk, size: [w, h], url, marks, lamps } = await p.page.run(MEASURE), rows = [], runs = []; let hidden = 0, run = null;
  await writeFile(join(p.folder, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  /** How far the chalk is from the row y in column x: from the middle of the stroke, or from the nearest dot of it where it goes steeply up. */
  const off = (x, y) => { let d = Infinity; for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) for (const [a, b] of chalk[u]) d = Math.min(d, Math.max(Math.abs(u - x), b - a > h / 90 ? Math.max(0, a - y, y - b) : Math.abs((a + b) / 2 - y))); return d; };
  for (let x = 0; x < w; x++) {
    if (!edge[x]) { hidden++; continue; }
    const d = off(x, edge[x][0]), hangs = d > APART && edge[x].slice(1).some(y => off(x, y) <= APART);   /* there is sky again under it, and then comes the land with the chalk on it */
    if (d <= APART) rows.push(d); else if (run && x - run.x1 < 4 && run.hangs === hangs) { run.x1 = x; run.far = Math.max(run.far, d); } else runs.push(run = { x0: x, x1: x, far: d, hangs });
  }
  /* What stands on the land is narrow, and higher than it is wide, or nearly. Anything else is a line that has missed the mountain. */
  const wide = r => r.x1 - r.x0 + 1, stands = runs.filter(r => r.hangs || wide(r) < w * .06 && r.far > wide(r) * .4), missed = runs.filter(r => !stands.includes(r)), over = r => Number.isFinite(r.far) ? `${r.far.toFixed(0)} dots over the line` : 'the line is open there';
  console.log(`  ${name}, ${w} × ${h} dots: the chalk is ${(rows.reduce((a, b) => a + b, 0) / rows.length).toFixed(2)} from the edge of the land on average, ${Math.max(...rows).toFixed(1)} at most. ${rows.length} columns of ${w}, ${hidden} behind something near${stands.map(r => `, x ${r.x0}…${r.x1} something ${r.hangs ? 'hangs' : 'stands'} there (${over(r)})`).join('')}`);
  for (const r of missed) console.log(`  MISSED: x ${r.x0}…${r.x1}, ${wide(r)} columns, ${over(r)}`);
  p.ok(`${name}: nowhere more than ${APART} dots between the chalk and the edge of the land`, !missed.length && rows.length > w * .4, missed.length || `${rows.length} columns`);
  p.ok(`${name}: the line goes from one side of the picture to the other`, chalk.slice(0, 6).some(c => c.length) && chalk.slice(-6).some(c => c.length));
  p.ok(`${name}: two marks, one on each lamp of the tower, that do not touch`, marks.length === 2 && marks.every((m, i) => Math.hypot(m.x - lamps[i][0], m.y - lamps[i][1]) < 2), `${marks.map(m => `${m.n} dots at ${m.x.toFixed(1)}, ${m.y.toFixed(1)}`).join(' and ')}, the lamps at ${lamps.map(l => l.map(v => v.toFixed(1)).join(', ')).join(' and ')}`);
}

/* edge: in every column the rows where sky ends and land begins, the highest first, or null if something near is there. chalk: [from, to] of each piece of the line in it. */
const MEASURE = `(async () => {
  const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => import('three')), e = ${LIDS}, s = game.place.scene, view = document.getElementById('view'), lid = document.querySelector('.eyelids'), w = view.width, h = view.height, back = [], black = new Set();
  const paint = (o, c) => { const m = o.material; back.push(() => { o.material = m; }); o.material = m.clone(); Object.assign(o.material.uniforms, m.uniforms); o.material.fragmentShader = 'void main() { gl_FragColor = vec4(' + c + ', 1.); }'; o.material.needsUpdate = true; };
  s.traverse(o => {
    const n = o.name ?? '';
    if (o.isSprite || o.isPoints || /^far beam/.test(n)) { const was = o.visible; back.push(() => { o.visible = was; }); o.visible = false; return; }
    if (!o.isMesh && !o.isLine || /^far (end|surface)/.test(n)) return;
    if (/^far (sky|sun)/.test(n) || o.isLine && /^far/.test(n)) return void paint(o, '1., 0., 1.');   /* a wire before the sky is no land */
    if (/^far/.test(n)) return void paint(o, '1., 0., 0.');
    for (const m of [o.material].flat()) if (m.color && !black.has(m)) { black.add(m); const c = m.color.clone(); back.push(() => { m.color.copy(c); }); m.color.set('#000'); }
  });
  const pixels = from => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(from, 0, 0); return [g.getImageData(0, 0, w, h).data, c, g]; };
  const done = play.paint(), [px, sheet, g] = pixels(view); await done;
  for (const f of back.reverse()) f();
  /* from the top down: under a branch of the pine there may be sky again, but if something near reaches down to the land, the edge cannot be seen there */
  const kind = (x, y) => { const i = (y * w + x) * 4; return px[i] > 200 && px[i + 2] > 200 ? 'sky' : px[i] > 200 && px[i + 2] < 60 ? 'land' : 'near'; };
  const edge = Array.from({ length: w }, (_, x) => { const all = []; for (let y = 0; y < h;) { while (y < h && kind(x, y) === 'near') y++; if (y >= h || kind(x, y) === 'land' && !all.length) break; while (y < h && kind(x, y) === 'sky') y++; if (y >= h) break; if (kind(x, y) === 'land') { all.push(y); while (y < h && kind(x, y) === 'land') y++; } } return all.length ? all : null; });
  /* only chalk is this bright: the dark edge round it is not counted */
  const all = e.marks, drawn = marks => { e.marks = marks; e.draw(); const [d] = pixels(lid); e.marks = all; e.draw(); return i => d[i * 4] > 200 && d[i * 4 + 3] > 200; };
  const line = drawn(all.slice(0, 2)), chalk = Array.from({ length: w }, (_, x) => { const list = []; for (let y = 0, from = -1; y <= h; y++) { const on = y < h && line(y * w + x); if (on && from < 0) from = y; if (!on && from >= 0) { list.push([from, y]); from = -1; } } return list; });
  const ring = drawn(all.slice(3)), seen = new Uint8Array(w * h), marks = [];
  for (let i = 0; i < w * h; i++) if (!seen[i] && ring(i)) { const q = [i]; seen[i] = 1; let n = 0, X = 0, Y = 0; while (q.length) { const j = q.pop(), x = j % w, y = j / w | 0; n++; X += x + .5; Y += y + .5; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = x + a, v = y + b, k = v * w + u; if (u >= 0 && v >= 0 && u < w && v < h && !seen[k] && ring(k)) { seen[k] = 1; q.push(k); } } } marks.push({ n, x: X / n, y: Y / n }); }
  const lamps = [0, -8.3].map(z => { const { x, y, z: at } = s.userData.country.point('lamps'), v = new THREE.Vector3(x, y, at + z).project(game.view.camera); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; });
  const over = drawn(all), im = g.getImageData(0, 0, w, h); for (let i = 0; i < w * h; i++) if (over(i)) im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; g.putImageData(im, 0, 0);
  return { edge, chalk, size: [w, h], url: sheet.toDataURL('image/png'), marks: marks.sort((a, b) => a.x - b.x), lamps };
})()`;

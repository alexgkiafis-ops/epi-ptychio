/* Gaps in the land: places where one looks through the ground, between two hills or between a mountain and the plain. Two ways of looking for them:
     1. From where a player stands. Every patch of the far country gets a colour of its own, the bare ground under everything is a green that nothing in the
        game has, and the sky magenta. Either of them between two patches is a gap. Bare ground up to
        14 m from the water is the shore, and allowed.
     2. From straight above, on every slope that world.ground() knows: is something drawn there at the height on which one walks?
     3. As he sees it himself, on the hill, in the village and in the plain: every view is painted twice, as it is and with all that the place leaves out
        because it is not in the picture (watch in coast/town.js, engine/sieve.js). A part that one does see leaves a hole in the ground.
     tools/turn.sh node tools/play.mjs tools/play/gaps.mjs <folder> [--place=k25/coast] [--at=hill,path,foot,pier,square,tolls,light,bridge]
   Every gap is written down, the picture has a ring round it, and the script fails if there is one. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
/* x, z, and how high the eyes are over the ground there (over 0 where no slope is) */
const FROM = {
  'k25/coast': { hill: [80.5, 1.5, 1.8], back: [84, 6, 1.8], gate: [78.3, -4, 1.8], turn1: [77, -9.6, 1.8], path: [75.5, 0, 1.8], turn2: [74, 9.6, 1.8], third: [72.8, 0, 1.8], turn3: [71.3, -9.6, 1.8], foot: [70, 2, 1.8], court: [63, 0, 6.8], beach: [6, 36, 2], pier: [-30, 0, 3], square: [12, 0, 3], tolls: [2, -36, 3], light: [-52, 3, 3], bridge: [6, -50, 3] },
  'k25/plain': { start: [40, 55, 3], station: [20, 18, 3], west: [-70, 4, 3] }, 'k25/mountain': { start: [60, 0, 3] }, 'k25/plateau': { start: [58, 0, 3] }, 'k25/tower': { start: [60, 0, 9] }
};
/* where each place lies in the one country (OFFSETS in src/courses/k25/land/country.js) */
const AT = { 'k25/coast': [0, 0, 0], 'k25/plain': [-34, 0, -114], 'k25/mountain': [-520, 4, -110], 'k25/plateau': [-705, 50, -110], 'k25/tower': [-833, 46, -110] };
export default async p => {
  const place = p.options.place ?? 'k25/coast', want = p.options.at?.split(','), folder = process.argv.slice(2).filter(a => !a.startsWith('--'))[1] ?? '.';
  await mkdir(folder, { recursive: true });
  await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const c = save.course('k25').places; Object.assign(c['k25/coast'] ??= {}, { seen: true, hill: 'told', met: true, pier: true, hands: 4, walked: 6, next: true, called: true, lamp: true, wish: true, told: true, bridge: true, sheet: true }); save.keep(); })()`);
  await p.begin(); await p.travel(place); await p.wait(1); await p.read().catch(() => {}); await p.wait(2);   /* who has a scene to show first shows it */

  /* ---------- From above ---------- */
  const holes = await p.run(`(async () => {
    const w = game.place.world; if (!w.ground) return [];
    const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => import('three')), ray = new THREE.Raycaster(), s = game.place.scene, all = [], down = new THREE.Vector3(0, -1, 0), D = .2, bad = new Map(), eye = s.userData.eye; if (eye) { eye.whole = true; play.paint(); }   /* everything, and not only what is in the picture (engine/sieve.js) */
    s.updateMatrixWorld(true);
    s.traverse(o => { if (o.isMesh && o.visible && o.geometry?.attributes?.position && !o.isSkinnedMesh && !o.material?.isShaderMaterial && !/^far/.test(o.name)) all.push(o); });
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let x = -120; x < 130; x += 2) for (let z = -90; z < 90; z += 2) if (w.ground(x, z) !== undefined) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    /* only where somebody can come: the rest of a slope is the far country's */
    x0 = Math.max(x0, 66); x1 = Math.min(x1, 97); z0 = Math.max(z0, -12); z1 = Math.min(z1, 12);
    for (let x = x0; x <= x1; x += D) for (let z = z0; z <= z1; z += D) { const g = w.ground(x, z); if (g === undefined) continue; /* on the face of a terrace a finger's breadth to the side is already a metre lower */ const steep = Math.max(...[[.12, 0], [-.12, 0], [0, .12], [0, -.12]].map(([a, b]) => Math.abs((w.ground(x + a, z + b) ?? g) - g))); if (steep > .3) continue; ray.set(new THREE.Vector3(x + .013, g + 3, z + .017), down); if (!ray.intersectObjects(all, false).some(h => h.point.y > g - .1)) bad.set(Math.round(x / D) + ',' + Math.round(z / D), [x, z, g]); }
    if (eye) eye.whole = false; const out = []; while (bad.size) { const [k0] = bad.keys(), q = [k0], g = []; while (q.length) { const k = q.pop(); if (!bad.has(k)) continue; g.push(bad.get(k)); bad.delete(k); const [a, b] = k.split(',').map(Number); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push((a + i) + ',' + (b + j)); } const X = g.map(h => h[0]), Z = g.map(h => h[1]); out.push({ n: g.length, x: [Math.min(...X), Math.max(...X)], z: [Math.min(...Z), Math.max(...Z)], y: g[0][2] }); }
    return out.sort((a, b) => b.n - a.n); })()`);
  for (const h of holes) console.log(`GAP in the ground: ${h.n} dots, x ${h.x.map(v => v.toFixed(1)).join('…')}, z ${h.z.map(v => v.toFixed(1)).join('…')}, y ${h.y.toFixed(2)}`);
  p.ok('nobody looks through the ground he walks on', !holes.length, holes.length);

  /* ---------- From where he stands ---------- */
  await p.run(`(async () => {
    const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => import('three')), s = game.place.scene; document.getElementById('ui').style.visibility = 'hidden'; s.background = new THREE.Color('#ff00ff'); s.fog = null; let k = 0;
    const paint = (o, c) => { o.material = o.material.clone(); o.material.fragmentShader = 'void main() { gl_FragColor = vec4(' + c + ', 1.); }'; o.material.needsUpdate = true; };
    s.traverse(o => { if (!o.isMesh && !o.isPoints) return; let far = false; for (let a = o; a; a = a.parent) far ||= /^far|country/.test(a.name ?? ''); const n = o.name;
      if (o.isPoints || /far (sky|sun|path|beam|lights)/.test(n)) { o.visible = false; return; }
      if (/far (end|surface)/.test(n)) return;
      if (n === 'far ground') { o.userData.chunk.on = true; paint(o, '0., 1., 0.'); } else if (n === 'far water') paint(o, '.1, .3, 1.'); else if ((far || o.renderOrder < 0) && o.material?.isShaderMaterial) paint(o, ['.7, .2, .1', '.1, .6, .2', '.8, .5, .1', '.5, .2, .6', '.1, .5, .5', '.7, .6, .1'][k++ % 6]); });
  })()`);
  let all = 0;
  for (const [name, [x, z, up]] of Object.entries(FROM[place])) if (!want || want.includes(name)) {
    const y = await p.run(`(game.place.world.ground?.(${x}, ${z}) ?? 0) + ${up}`);
    for (const yaw of [270, 300, 330, 0, 30, 60, 90, 120, 150, 180, 210, 240]) {
      const r = yaw * Math.PI / 180;
      await p.run(`void game.scene('gaps', async s => { await s.look({ from: { x: ${x}, y: ${y}, z: ${z} }, at: { x: ${x + Math.sin(r) * 40}, y: ${y - 2}, z: ${z + Math.cos(r) * 40} } }, { secs: .01 }); await s.wait(.6); }, { free: true })`);
      await p.wait(.4);
      /* it has to stand there: an order that comes while the last one ends is not carried out, and the picture is one from the way back */
      const off = await p.run(`game.view.camera.position.distanceTo({ x: ${x}, y: ${y}, z: ${z} })`); if (off > .3) { p.ok(`the lens stands at ${name}-${yaw}`, false, off.toFixed(1)); continue; }
      const got = await p.run(`(async () => {
        const { BAY } = await import('/src/courses/k25/land/country.js'), cam = game.view.camera, V = cam.position.constructor;
        /* where the ground is that one sees there, and how far from the water */
        const shore = (u, v) => { const d = new V(u / 320 - 1, 1 - v / 180, .5).unproject(cam).sub(cam.position); if (d.y > -1e-4) return false; const t = -cam.position.y / d.y, [ox, , oz] = ${JSON.stringify(AT[place])}, x = cam.position.x + d.x * t + ox, z = cam.position.z + d.z * t + oz; return BAY.some(([a, b], i) => { const [e, f] = BAY[(i + 1) % BAY.length], dx = e - a, dz = f - b, k = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a - k * dx, z - b - k * dz) < 14; }); };
        const view = document.getElementById('view'), w = 640, h = 360, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); window.play?.paint?.(); g.imageSmoothingEnabled = false; g.drawImage(view, 0, 0, w, h);
        const px = g.getImageData(0, 0, w, h).data, kind = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2]; kind[i] = gg > 225 && r < 80 && b < 80 ? 1 : r > 230 && gg < 30 && b > 230 ? 2 : b > 230 && r < 110 ? 3 : 0; }
        const seen = new Uint8Array(w * h), out = [];
        for (let i = 0; i < w * h; i++) if ((kind[i] === 1 || kind[i] === 2) && !seen[i]) { const q = [i], me = kind[i]; seen[i] = 1; let n = 0, wet = 0, rim = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; while (q.length) { const j = q.pop(), a = j % w, b = j / w | 0; n++; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); for (const [u, v] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (u >= 0 && v >= 0 && u < w && v < h) { const k = v * w + u; if (kind[k] !== me) { rim++; if (kind[k] === 3) wet++; } else if (!seen[k]) { seen[k] = 1; q.push(k); } } }
          if (n < 3 || me === 2 && y0 === 0 || me === 1 && (wet > rim * .06 || n < 30 && y1 - y0 < 3 || shore((x0 + x1) / 2, (y0 + y1) / 2))) continue;   /* the shore, and a line one dot high at the horizon */ out.push({ me, n, x0, x1, y0, y1 }); }
        g.lineWidth = 2; g.strokeStyle = '#000'; for (const o of out) g.strokeRect(o.x0 - 4, o.y0 - 4, o.x1 - o.x0 + 8, o.y1 - o.y0 + 8);
        return { out: out.sort((a, b) => b.n - a.n).slice(0, 6), count: out.length, url: out.length ? c.toDataURL('image/png') : null }; })()`);
      await p.wait(.7);
      if (got.count) { all += got.count; await writeFile(join(folder, `${name}-${yaw}.png`), Buffer.from(got.url.split(',')[1], 'base64')); console.log(`GAP in the view ${name}-${yaw}: ${got.out.map(o => `${o.me === 1 ? 'ground' : 'sky'} ${o.n} dots at ${o.x0},${o.y0}`).join(' · ')}`); }
    }
  }
  p.ok('nobody looks between two hills', !all, all);

  /* ---------- What is left out ---------- */
  const STAND = { 'k25/coast': { pine: [83.6, 6.3], chapel: [88, -1.6], edge: [81, 0], east: [94, 5], ramp: [75.55, 0], bend: [72.75, 9.6], court: [63, 0], street: [40, 0], square: [20, 0], quay: [-6, 14], light: [-54, 6] }, 'k25/plain': { bridge: [40, 62.6], road: [40, 34], platform: [31, 8.4], entry: [22.8, -9], exit: [22.4, 18.6], telegraph: [25, -28.6], switch: [-51, 20.4], silo: [-75.4, 13] } }[place];
  if (!STAND || want) return;
  await p.run(`(() => { const s = game.place.scene, was = s.onBeforeRender, c = document.createElement('canvas'); let all = false; c.width = 640; c.height = 360; const g = c.getContext('2d', { willReadFrequently: true });
    s.onBeforeRender = function (...a) { was?.apply(this, a); if (all) s.traverse(o => { if (o.userData.box) o.visible = o.userData.on !== false; }); };
    const take = yes => { all = yes; if (s.userData.eye) s.userData.eye.whole = yes; play.paint(); all = false; g.imageSmoothingEnabled = false; g.drawImage(document.getElementById('view'), 0, 0, 640, 360); return g.getImageData(0, 0, 640, 360).data; };
    window.leftOut = () => { const a = take(false).slice(), b = take(true); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; }; })()`);
  let out = 0;
  for (const [name, [x, z]] of Object.entries(STAND)) { await p.warp(x, z, 0); await p.wait(.5); for (const pitch of [9, 30]) for (let yaw = 0; yaw < 360; yaw += 30) { await p.look(yaw, pitch); await p.wait(.3); const n = await p.run('leftOut()'); if (n > 60) { out++; console.log(`LEFT OUT although one sees it, ${name}, yaw ${yaw}, ${pitch} down: ${n} dots`); } } }   /* birds and smoke move a few dots */
  p.ok('nothing is left out that one sees', !out, out);
};

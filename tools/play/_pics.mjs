/* For now only: every picture of the place on the graphics card. Not committed. */
import { before } from '../../src/courses/k25/plain/play.js';
export default async p => {
  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const c = save.course('k25').places; c['k25/plain'] = ${JSON.stringify({ ...before('exit'), red: true })}; save.keep(); })()`);
  await p.travel('k25/plain'); await p.wait(1.5);
  const r = await p.run(() => {
    const all = new Map(), add = (t, o, k) => { if (t?.isTexture) { const e = all.get(t) ?? { n: 0, o: [] }; e.n++; let path = []; for (let q = o; q && q !== game.place.scene; q = q.parent) path.push(q.name || q.type); if (e.o.length < 2) e.o.push(`${path.reverse().join('/')}.${k}`); all.set(t, e); } else if (Array.isArray(t)) t.forEach(x => add(x, o, k)); };
    game.place.scene.traverse(o => { for (const m of [o.material].flat()) if (m) { for (const [k, v] of Object.entries(m)) add(v, o, k); for (const [k, u] of Object.entries(m.uniforms ?? {})) add(u?.value, o, `u:${k}`); } });
    const words = new Map([...game.writings ?? []].map(w => [w.mesh.material.map ?? w.mesh.material.uniforms?.map?.value, w]));
    return [...all].map(([t, e]) => { const i = t.image ?? {}, w = i.width ?? 0, h = i.height ?? 0, mb = w * h * (t.format === 1028 ? 1 : 4) * (t.generateMipmaps || t.mipmaps?.length > 1 ? 4 / 3 : 1) / 2 ** 20, g = words.get(t); let used = null; if (/sheet|letters/.test(t.name)) { try { const g = i.getContext('2d'), d = g.getImageData(0, 0, w, h).data; for (let y = h - 1; y >= 0 && used === null; y--) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; if (d[q + 3] > 0 && (t.name === 'sheet' || d[q] + d[q + 1] > 8)) { used = y + 1; break; } } } catch (e) { used = String(e); } } return { used, mb, w, h, name: t.name, n: e.n, where: e.o.join(' | '), text: g?.words?.map(x => x.text).join(' ').slice(0, 60) }; }).sort((a, b) => b.mb - a.mb);
  });
  let sum = 0; for (const t of r) { sum += t.mb; console.log(`${t.mb.toFixed(3)} ${`${t.w}x${t.h}`.padEnd(10)} ×${t.n} ${t.name || '?'} used ${t.used} «${t.text ?? ''}» ${t.where}`.slice(0, 230)); } console.log('sum', sum.toFixed(2), r.length);
};

/* For now only: where the time goes on a weak computer (with --slow). Not committed. */
import { before } from '../../src/courses/k25/plain/play.js';
export default async p => {
  const spots = (p.options.at ?? '25.4,-25.4,40').split('/').map(a => { const [x, z, yaw, pitch = 6] = a.split(',').map(Number); return { x, z, yaw, pitch }; }), parts = (p.options.parts ?? '').split('/').filter(Boolean).map(Number), N = +(p.options.frames ?? 7);
  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  const tools = `window.T = { one: new Uint8Array(4), med: l => [...l].sort((a, b) => a - b)[l.length >> 1],
    hold() { game.held = true; const p = game.place; if (p.passages?.length) p.passages = []; p.exit = null; },
    stand(v) { game.stage.cut(); game.input.clear?.(); game.warp(v.x, v.z, v.yaw * Math.PI / 180, v.pitch * Math.PI / 180); game.glide = 1; for (let i = 0; i < 24; i++) T.frame(); },
    frame() { const gl = game.view.renderer.getContext(), a = performance.now(); game.step(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, T.one); return performance.now() - a; },
    run: n => T.med(Array.from({ length: n }, T.frame)) }`;
  const yard = async () => { await p.run(tools); return p.run(n => { game.settings.lines = 'normal'; T.hold(); T.stand({ x: -4.6, z: 1.4, yaw: 116, pitch: 9 }); return [T.run(n), T.run(n)]; }, N * 2); };
  const y1 = await yard(); console.log('yard', y1.map(v => v.toFixed(1)).join(' ')); await p.run('game.held = false');
  await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const c = save.course('k25').places; c['k25/plain'] = ${JSON.stringify({ ...before(p.options.from ?? 'exit'), ...(p.options.from ? {} : { red: true }) })}; save.keep(); })()`);
  await p.travel('k25/plain'); await p.wait(2); await p.run(tools);
  for (const [i, v] of spots.entries()) {
    const r = await p.run((v, n) => { T.hold(); T.stand(v); const ms = [T.run(n), T.run(n), T.run(n)], { calls, triangles } = game.view.renderer.info.render; return { ms, calls, triangles }; }, v, N); console.log(`${v.x},${v.z},${v.yaw}: ${r.ms.map(m => m.toFixed(1)).join(' ')} ms, ${r.calls} objects, ${r.triangles} triangles`);
    if (!parts.includes(i)) continue;
    const list = await p.run((v, n) => {
      T.hold(); T.stand(v); const groups = new Map(), seen = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
      game.place.scene.traverse(o => { if (o.geometry && o.material && seen(o)) { const l = []; for (let q = o; q && q !== game.place.scene; q = q.parent) if (q.name) l.push(q.name); const m = [o.material].flat()[0], k = `${l.reverse().join('/') || o.type}:${m.name || m.type}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
      const out = []; for (const [k, l] of groups) { const a = T.run(n), was = l.map(o => o.layers.mask); l.forEach(o => { o.layers.mask = 0; }); T.frame(); const b = T.run(n); l.forEach((o, i) => { o.layers.mask = was[i]; }); T.frame(); const c = T.run(n); out.push([(a + c) / 2 - b, k, l.length, l.reduce((s, o) => s + Math.round((o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1), 0)]); }
      return out.sort((a, b) => b[0] - a[0]);
    }, v, Math.max(3, N >> 1)); for (const [ms, k, n, t] of list.slice(0, 40)) console.log(`   ${ms.toFixed(2).padStart(7)} ms  ${String(t).padStart(6)} triangles in ${n}  ${k}`); console.log(`   the rest ${list.slice(40).reduce((s, l) => s + l[0], 0).toFixed(1)} ms`);
  }
};

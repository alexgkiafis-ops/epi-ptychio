/* For now only: how many objects and triangles there are from everywhere he can stand, station by station. Not committed. */
import { before } from '../../src/courses/k25/plain/play.js';
export default async p => {
  const states = (p.options.states ?? 'road,wire,exit,switch,silo').split(','), gap = +(p.options.gap ?? 7), top = +(p.options.top ?? 6);
  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  for (const s of states) {
    const known = before(s === 'red' ? 'exit' : s); if (s === 'red') known.red = true;
    if (s !== states[0]) { await p.reload(); await p.begin(); }
    await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const c = save.course('k25').places; c['k25/plain'] = ${JSON.stringify(known)}; save.keep(); })()`);
    await p.travel('k25/plain'); await p.wait(1.5); console.log(JSON.stringify(await p.run('Object.keys(game.mem)')), await p.run('game.place.probe.room.train.at'));
    const r = await p.run(async (gap, top, spots) => {
      const { body, floorAt, move } = await import('/src/engine/physics.js'), w = game.place.world, view = game.view, R = view.renderer; let render;
      { const draw = view.draw; view.draw = scene => { render = R.render; return draw(scene); }; await play.paint(); view.draw = draw; }
      const list = []; R.renderBufferDirect = (f => function (c, s, g, m, o, gr) { if (list.on) { const n = (o.count !== undefined && o.isInstancedMesh ? o.count : 1), k = Math.min(g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3 * n; list.push([o, Math.round(k), m]); } return f.call(this, c, s, g, m, o, gr); })(R.renderBufferDirect);
      const look = () => { render.call(R, game.place.scene, view.camera); const { calls, triangles } = R.info.render; return { calls, triangles }; };
      /* where he can stand (tools/fps.mjs) */
      const G = 2, seen = new Map(), key = b => `${Math.round(b.x / G)},${Math.round(b.z / G)},${Math.round(b.y / 2)}`, queue = [], lost = b => b.y < 0 || b.x < -99 || b.x > 68 || b.z > 62 || b.z < -60;
      const go = (x, y, z, dx, dz) => { const b = body(x, y, z); for (let i = 0; i < 26; i++) { b.vx = dx * 4.6; b.vz = dz * 4.6; move(w, b, 1 / 60, 22); } b.vx = b.vz = 0; for (let i = 0; i < 40 && !b.grounded; i++) move(w, b, 1 / 60, 22); return b; };
      const add = b => { const k = key(b); if (seen.has(k) || lost(b) || !b.grounded) return; const q = { x: b.x, y: b.y, z: b.z }; seen.set(k, q); queue.push(q); };
      add(go(40, 1.3, 40, 0, 0)); add(go(24, 1.3, -10, 0, 0));
      while (queue.length && seen.size < 9000) { const q = queue.shift(); for (let i = 0; i < 8; i++) add(go(q.x, q.y + .02, q.z, Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4))); }
      const out = []; for (const q of seen.values()) if (!out.some(o => Math.hypot(q.x - o.x, q.z - o.z) < gap)) out.push(q);
      const found = [], stand = async (q, yaw, pitch = 6) => { game.warp(q.x, q.z, yaw * Math.PI / 180, pitch * Math.PI / 180); await play.pass(1 / 60); };
      for (const q of spots ?? out) { await stand(q, 0); await play.pass(.4); for (let yaw = q.yaw ?? 0; yaw < (q.yaw ?? 359) + 1; yaw += 40) { await stand(q, yaw, q.pitch); found.push({ x: +q.x.toFixed(1), z: +q.z.toFixed(1), yaw, ...look() }); } }
      const by = k => [...found].sort((a, b) => b[k] - a[k]), best = [];
      for (const v of [...by('triangles'), ...by('calls')]) { if (best.filter(b => b.why === (v.triangles > 0 ? 't' : 'c')).length >= top) break; if (!best.some(b => Math.hypot(b.x - v.x, b.z - v.z) < 12)) best.push({ ...v, why: 't' }); }
      const many = by('calls').slice(0, 3);
      /* what is in the heaviest ones */
      const name = o => { const l = []; for (let q = o; q && q !== game.place.scene; q = q.parent) if (q.name) l.push(q.name); return `${l.reverse().join('/') || o.type}:${[o.material].flat()[0]?.name || [o.material].flat()[0]?.type}`; }, parts = [];
      for (const v of best.slice(0, 2)) { await stand(v, v.yaw); await play.pass(.4); await stand(v, v.yaw); list.length = 0; list.on = true; look(); list.on = false; const sum = new Map(); for (const [o, n] of list) { const k = name(o), a = sum.get(k) ?? [0, 0]; sum.set(k, [a[0] + n, a[1] + 1]); } parts.push({ v, parts: [...sum].sort((a, b) => b[1][0] - a[1][0]).map(([k, [n, c]]) => `${n} in ${c} ${k}`) }); }
      const all = new Set(); let bytes = 0; const tex = [], see = t => { if (t?.isTexture && !all.has(t.source)) { all.add(t.source); const i = t.image ?? {}, b = (i.width ?? 0) * (i.height ?? 0) * (t.format === 1028 ? 1 : 4) * (t.generateMipmaps || t.mipmaps?.length > 1 ? 4 / 3 : 1); bytes += b; tex.push([b, `${t.name || '?'} ${i.width}x${i.height}`]); } else if (Array.isArray(t)) t.forEach(see); };
      game.place.scene.traverse(o => { for (const m of [o.material].flat()) if (m) { Object.values(m).forEach(see); for (const u of Object.values(m.uniforms ?? {})) see(u?.value); } });
      return { reached: seen.size, points: (spots ?? out).length, over: found.filter(f => f.triangles > 30000 || f.calls > 300).length, looks: found.length, best, many, parts, mb: +(bytes / 2 ** 20).toFixed(2), tex: Object.entries(tex.reduce((o, [b, n]) => { const k = n.replace(/ \d+x\d+$/, ''); (o[k] ??= [0, 0, 0])[0] += b; o[k][1]++; o[k][2] = Math.max(o[k][2], b); return o; }, {})).sort((a, b) => b[1][0] - a[1][0]).slice(0, 24).map(([k, [b, n, m]]) => `${(b / 2 ** 20).toFixed(2)} in ${n}, the largest ${(m / 2 ** 20).toFixed(2)}: ${k}`), textures: tex.length };
    }, gap, top, p.options.at ? p.options.at.split('/').map(a => { const [x, z, yaw, pitch = 6] = a.split(',').map(Number); return { x, z, yaw, pitch }; }) : null);
    console.log(`\n===== ${s}: ${r.reached} squares, ${r.points} points, ${r.looks} looks, ${r.over} over the limit. Pictures ${r.mb} MB in ${r.textures}: \n    ${r.tex.join('\n    ')}`);
    for (const v of r.best) console.log(`  ${v.triangles} triangles ${v.calls} objects at ${v.x},${v.z} yaw ${v.yaw}`); for (const v of r.many) console.log(`  most objects: ${v.calls} (${v.triangles}) at ${v.x},${v.z} yaw ${v.yaw}`);
    for (const q of r.parts) console.log(`  --- ${q.v.x},${q.v.z} yaw ${q.v.yaw}: ${q.v.triangles}\n    ${q.parts.join('\n    ')}`);
  }
};

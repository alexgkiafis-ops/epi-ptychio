/* Is anybody caught on the edge of a floor, where the picture changes? One key is held down and nothing else is done: from eight sides
   straight over the floor. The picture over a floor stands still, so it may change only once when he comes in and once when he goes out, however an
   arrow carries him about on the way, and he has to get somewhere: away from where he began, or along an arrow. With --old it only reports.
     tools/turn.sh node tools/play.mjs tools/play/edges.mjs <folder> [--floor=turnstile|tolls]
   With --arrows: does every arrow take him from wherever he steps on it? One key held, from the middle of its disc and from both sides at five points
   along it, for every arrow of the three machines (in k25/land). Best one floor at a time: --arrows --floor=light */
async function arrows(p) {
  await p.travel('k25/land'); await p.wait(.5);
  for (const id of (typeof p.options.floor === 'string' && p.options.floor || 'turnstile,light,tolls').split(',')) {
    const moves = await p.run(`(() => { const F = floors['${id}'], M = { light: [['low', 'a', 'high']], tolls: [['locked', 'a', 'alarm'], ['locked', 'b', 'open'], ['open', 'a', 'locked'], ['open', 'b', 'open'], ['alarm', 'a', 'alarm'], ['alarm', 'b', 'alarm']] }['${id}'] ?? []; for (const [a, l, b] of M) { F.take(a, l); F.lay(b); } F.may(null); return F.machine.moves; })()`);
    let ok = 0, all = 0; const bad = [];
    for (const [a, l, b] of moves) {
      const spots = await p.run(`(() => { const f = floors['${id}'], P = f.plan, w = P.rails(f.machine.moves).find(w => w.from === '${a}' && w.letters.includes('${l}')), q = P.state('${a}'), s = P.world(q.x, q.y), out = [];
        const at = k => { let n = k * w.length; for (let i = 1; i < w.pts.length; i++) { const [u, v] = [w.pts[i - 1], w.pts[i]], d = Math.hypot(v[0] - u[0], v[1] - u[1]); if (n <= d || i === w.pts.length - 1) { const t = Math.min(1, n / d); return { x: u[0] + (v[0] - u[0]) * t, y: u[1] + (v[1] - u[1]) * t, dx: (v[0] - u[0]) / d, dy: (v[1] - u[1]) / d }; } n -= d; } };
        const go = (name, from, to) => { const F = P.world(from.x, from.y), T = P.world(to.x, to.y); out.push({ name, x: F.x, z: F.z, yaw: Math.atan2(T.x - F.x, T.z - F.z) }); };
        go('from the middle to its beginning', q, at(.02)); go('from the middle to its plate', q, w.plates['${l}']);
        for (const k of [.12, .3, .5, .7, .9]) for (const side of [1, -1]) { const m = at(k), f = { x: m.x - m.dy * side * 1.5, y: m.y + m.dx * side * 1.5 }, W = P.world(f.x, f.y); if (!P.disc(W.x, W.z)) go('onto it at ' + k + (side > 0 ? ' right' : ' left'), f, m); }
        return { s, out }; })()`);
      for (const o of spots.out) {
        await p.run(`floorLog.length = 0; floors['${id}'].walk('${l}', { from: '${a}' }); void game.hero.place(${spots.s.x}, ${spots.s.z}, ${o.yaw}, .4)`.replace(/$/, "; 0")); await p.wait(.12);
        if (!o.name.startsWith('from')) { await p.run(`game.hero.place(${o.x}, ${o.z}, ${o.yaw}, .4); 0`); await p.wait(.05); }
        await p.look(o.yaw * 180 / Math.PI, 10); await p.down('KeyW'); let t = 0, r = null; while (t < 2.6 && !(r = await p.run(`floorLog.find(e => e[0] === 'step') ? floorLog.map(e => e[0] + (e[1]?.kind ? ':' + e[1].kind : '')).join(' ') : null`))) { await p.wait(.2); t += .2; } await p.up('KeyW');
        all++; const log = r ?? await p.run(`floorLog.map(e => e[0] + (e[1]?.kind ? ':' + e[1].kind : '')).join(' ')`); if (r && !r.includes('wrong')) ok++; else bad.push(`${a} ${l} ${b}, ${o.name}: ${log}`);
        await p.run(`floors['${id}'].rest(); 0`); await p.wait(.5);
      }
    }
    p.ok(`${id}: ${ok} of ${all} ways onto an arrow take him along it`, bad.length === 0, bad.join(' | '));
  }
}

export default async p => {
  if ('arrows' in p.options) return arrows(p);
  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, met = { seen: true, met: true, pier: true, hands: 4, rails, letters: true, ribbon: true };
  const FLOORS = [['turnstile', { ...met, walked: 0 }, 6.5], ['tolls', { ...met, walked: 6, called: true, lamp: true, toll: true, told: true, wish: true }, 10]];
  for (const [id, mem, out] of FLOORS.filter(([id]) => (p.options.floor ?? id) === id)) {
    await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const all = save.course('k25').places, m = all['k25/coast'] ??= {}; for (const k in m) delete m[k]; Object.assign(m, ${JSON.stringify(mem)}); save.keep(); })()`);
    await p.travel('k25/coast'); await p.wait(.6);
    await p.run(`(() => { if (game.frame.counts) return; window.changes = []; window.flights = 0; const f = game.frame; game.frame = (v, s) => { changes.push(v ? 'on' : 'off'); return f(v, s); }; game.frame.counts = true; const fly = game.hero.fly; game.hero.fly = (...a) => { flights++; return fly(...a); }; })()`);
    const c = await p.run(`(f => f.plan.world(f.plan.box.x, f.plan.box.y))(game.place.probe.F.${id})`);
    let somewhere = 0;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, at = d => [c.x - Math.sin(a) * d, c.z - Math.cos(a) * d];
      /* From so far out that the picture is his own again, and then to where he sets off. */
      await p.run(`game.hero.place(${at(out + 7).join()}, ${a}, 1.02)`); await p.wait(.5);
      await p.run(`game.hero.place(${at(out).join()}, ${a}, 1.02)`); await p.wait(.2); await p.look(i * 45, 10); await p.wait(.3);
      const from = await p.run('({ x: game.hero.x, z: game.hero.z })'); await p.run('changes.length = 0; flights = 0');
      await p.down('KeyW'); await p.wait(4); await p.up('KeyW'); await p.wait(.3);
      const to = await p.run('({ x: game.hero.x, z: game.hero.z, n: changes.join(" "), flights })'), gone = Math.hypot(to.x - from.x, to.z - from.z), n = to.n ? to.n.split(' ').length : 0;
      if (gone > 3 || to.flights) somewhere++;
      const line = `${id} ${i * 45}°: ${gone.toFixed(1)} m from where he began${to.flights ? `, ${to.flights} hops along arrows` : ''}, picture: ${to.n || 'the same'}`;
      'old' in p.options ? console.log(line) : p.ok(line, n <= 2);
    }
    'old' in p.options ? console.log(`${id}: ${somewhere} of 8 got somewhere`) : p.ok(`${id}: ${somewhere} of 8 got somewhere, the others met something solid`, somewhere > 4);
  }
};

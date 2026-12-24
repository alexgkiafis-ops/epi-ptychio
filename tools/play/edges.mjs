/* Is anybody caught on the edge of a floor, where the picture changes? One key is held down and nothing else is done: from eight sides
   straight over the floor. The picture over a floor stands still, so it may change only once when he comes in and once when he goes out, however an
   arrow carries him about on the way, and he has to get somewhere: away from where he began, or along an arrow. With --old it only reports.
     tools/turn.sh node tools/play.mjs tools/play/edges.mjs <folder> [--floor=turnstile|tolls] */
export default async p => {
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

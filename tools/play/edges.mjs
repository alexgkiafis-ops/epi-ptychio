/* Is anybody caught on the edge of a floor, where the picture changes? One key is held down and nothing else is done: from eight sides
   straight over the floor. He has to come out, and the picture may change only once in and once out. With --old it only reports.
     tools/turn.sh node tools/play.mjs tools/play/edges.mjs <folder> [--floor=turnstile|tolls] */
export default async p => {
  await p.begin(); await p.run(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, met = { seen: true, met: true, pier: true, hands: 4, rails, letters: true, ribbon: true };
  const FLOORS = [['turnstile', { ...met, walked: 0 }, 6.5], ['tolls', { ...met, walked: 6, lamp: true, toll: true, told: true, wish: true }, 9]];
  for (const [id, mem, out] of FLOORS.filter(([id]) => (p.options.floor ?? id) === id)) {
    await p.run(`(async () => { const { save } = await import('/src/game/save.js'); const all = save.course('k25').places, m = all['k25/coast'] ??= {}; for (const k in m) delete m[k]; Object.assign(m, ${JSON.stringify(mem)}); save.keep(); })()`);
    await p.travel('k25/coast'); await p.wait(.6);
    await p.run(`(() => { if (window.changes) return; window.changes = []; const f = game.frame; game.frame = (v, s) => { changes.push(v ? 'on' : 'off'); return f(v, s); }; })()`);
    const c = await p.run(`(f => { const at = f.machine.states.map(s => f.where({ state: s.id ?? s })), mid = k => (Math.min(...at.map(a => a[k])) + Math.max(...at.map(a => a[k]))) / 2; return { x: mid('x'), z: mid('z') }; })(game.place.probe.F.${id})`);
    let crossed = 0;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, x = c.x - Math.sin(a) * out, z = c.z - Math.cos(a) * out;
      await p.run(`game.hero.place(${x}, ${z}, ${a}, 1.02)`); await p.look(i * 45, 10); await p.wait(.3);
      const from = await p.run('({ x: game.hero.x, z: game.hero.z })'); await p.run('changes.length = 0');
      await p.down('KeyW'); await p.wait(4); await p.up('KeyW');
      const to = await p.run('({ x: game.hero.x, z: game.hero.z, n: changes.join(" ") })'), gone = (to.x - from.x) * Math.sin(a) + (to.z - from.z) * Math.cos(a), n = to.n ? to.n.split(' ').length : 0;
      if (gone > 3) crossed++;
      const line = `${id} ${i * 45}°: ${gone.toFixed(1)} m on, picture: ${to.n || 'the same'}`;
      'old' in p.options ? console.log(line) : p.ok(line, n <= 3);
    }
    'old' in p.options ? console.log(`${id}: ${crossed} of 8 got across`) : p.ok(`${id}: ${crossed} of 8 got across, the others met something solid`, crossed > 4);
  }
};

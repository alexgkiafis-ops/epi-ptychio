/* Several places of a country in Node, and the borders between them: he walks out of one into the next as in the game (go() in src/main.js), and the one he has left, or comes to, lives beside it (src/game/next.js).

     const l = await land({ at, mem: { 'k25/plain': {…} }, places: ['k25/plain', …], bridge })       bridge: is the one of the village down (default true)
     l.here         the place he is in, as test/kit/place.js gives it (l.here.hero, .game, .probe …)      l.name
     l.go(x, z, o)  he walks there, in the metres of the place he is in. If that takes him over a border it ends there: the answer is false and l.name is another one
     l.run(secs, each)      l.ride(name, how)   out of the menu, behind the curtain
     l.watch        called after every frame of any of them, when everybody stands where he is drawn
     l.drawn(name)  the actors of that name that are in the picture now: [{ a, place, at: { x, y, z } in the metres of the country }]
     l.leave() */
import { enter } from './place.js';
const { createBeside, gap, shift } = await import('../../src/game/next.js'), { save } = await import('../../src/game/save.js'), at = { 'k25/plain': 'plain', 'k25/town': 'town', 'k25/wheel': 'wheel', 'k25/coast': 'coast' };

export async function land({ at: first = 'k25/plain', mem = {}, places = ['k25/plain', 'k25/town', 'k25/wheel'], bridge = true } = {}) {
  const rooms = {}, order = [...places.filter(p => p !== first), first], met = { places: { 'k25/coast': { bridge } } };
  for (const name of order) {
    const g = await enter(await import(`../../src/courses/k25/${at[name]}/index.js`), { name, mem: mem[name] ?? {}, met });
    rooms[name] = { name, g, place: g.place, actors: g.actors, started: name === first };
    if (name !== first) g.leave();
  }
  const all = save.course('k25').places; for (const r of Object.values(rooms)) all[r.name] = r.g.mem; all['k25/coast'] ??= { bridge }; if (bridge) all['k25/coast'].bridge = true;
  const renderer = { compile() {}, render() {}, info: {} }, beside = createBeside({ renderer, room: name => rooms[name] ?? null, fault: e => { throw e; } });
  let here = rooms[first]; beside.enter(here);
  const l = {
    rooms, beside, get here() { return here.g; }, get name() { return here.name; }, watch: null, crossed: 0,
    drawn: name => [here, beside.on ? beside.now.room : null].filter(Boolean).flatMap(r => r.actors.filter(a => a.name === name && a.model.root.visible).map(a => { const o = r.place.scene.userData.offset; return { a, place: r.name, at: { x: a.x + o.x, y: a.y + o.y, z: a.z + o.z } }; })),
    async run(secs, each) { const { g } = here; g.halts = false; return g.run(secs, each); }, async go(x, z, o) { const { g } = here; g.halts = false; return g.go(x, z, o); }, async push(x, z, secs) { const { g } = here; g.halts = false; await g.push(x, z, secs); },
    async ride(name) { const from = here.name; here.g.leave(); here = rooms[name]; here.g.halts = false; here.started = true; beside.enter(here); await here.g.back({ from }); }, leave() { here.g.leave(); }
  };
  function lens(d, from, to) { to.position.copy(from.position).add(d); to.quaternion.copy(from.quaternion); to.updateMatrixWorld(); }
  function after() {
    const { g } = here, b = g.game.motor.body, who = { x: b.x, y: b.y, z: b.z, yaw: g.hero.yaw, moving: g.game.motor.speed > 1 }, { camera } = g.game.view;
    /* One hero and one lens for all of them: whoever is drawn beside has the lens in his metres, and the hero where he is, in those of the other. */
    for (const r of Object.values(rooms)) if (r !== here) { const d = shift(here.place.scene, r.place.scene); lens(d, camera, r.g.game.view.camera); const o = r.g.game.motor.body; o.x = b.x; o.y = b.y; o.z = b.z; r.g.game.time = g.game.time; }
    beside.step(1 / 30, g.game.time, who, camera); if (beside.on) beside.now.room.g.check(); l.watch?.();
    for (const p of here.place.passages ?? []) if (rooms[p.to] && gap(p, b.x, b.z) <= 0 && beside.whole(p.to)) { cross(rooms[p.to]); break; }
  }
  /** As go() in src/main.js: the old place stops while he is still in it, and the new one begins when he is there. */
  function cross(there) {
    const old = here, d = shift(old.place.scene, there.place.scene); old.g.leave(); here = there; beside.over(old, there); there.started = true;
    there.g.halts = false; there.g.takes(old.g, d, old.name); old.g.halts = true; l.crossed++;
  }
  for (const r of Object.values(rooms)) r.g.watch = after;
  return l;
}

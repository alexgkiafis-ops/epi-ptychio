/* The way from the ditch to the plank, then back by the roofs. Use the same solids, character models, spots,
   camera and visibility tests as a live room. No WebGL required. */
import { createWriting } from '../src/engine/writing.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { body, cast as trace, floorAt, move } from '../src/engine/physics.js';
import { GRAVITY, RUN, DASH, LIFT, drive, motor } from '../src/player/motor.js';
import { follow, track, LENS } from '../src/engine/camera.js';
import { detail } from '../src/engine/pace.js';
import { whole } from '../src/engine/sieve.js';
import { COTTAGES, HOUSES, ROAD, WAYSIDE, bend, byName, corners, local } from '../src/courses/k25/town/plan.js';
import { LINES, PLATE, GOALS, BIRD, ORDER, CARDS, TELESCOPE } from '../src/courses/k25/town/lines.js';

function canvas() {
  const c = { width: 1, height: 1, style: {} };
  const g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) :
    k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : k in o ? o[k] : () => g });
  c.getContext = () => g; return c;
}
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
globalThis.document ??= { createElement: canvas, addEventListener() {}, documentElement: { clientWidth: innerWidth, clientHeight: innerHeight } }; globalThis.addEventListener ??= () => {};
(await import('../src/engine/samples.js')).soft.on = true;   /* the budget is that of a computer without a graphics card, and there the town leaves out more */
globalThis.matchMedia ??= () => ({ matches: false });
const { createPlace, SIGHTS, EYE } = await import('../src/courses/k25/town/index.js'), { createActor } = await import('../src/people/actor.js');
const { HELD } = await import('../src/courses/k25/town/plate.js');
const { bridge } = await import('../src/courses/k25/town/bridge.js'), { DAY } = await import('../src/courses/k25/town/rounds.js');
const { createCountry, across, whose, heightAt, LANDMARKS, STANDS } = await import('../src/courses/k25/land/country.js');
const { CLOCK } = await import('../src/courses/k25/land/far/north.js');

const cast = new THREE.Group(), actors = [], hero = { x: 64, y: 1, z: 93, yaw: Math.PI, act() {}, freeze() {}, place(x, z, yaw, y) { Object.assign(this, { x, y, z, yaw }); }, push(...v) { this.thrown = v; } };
const said = [], heard = [], game = {
  writing({ on = cast, ...o }) { const w = createWriting(o); on.add(w.mesh); return w; }, hero, mem: {}, shared: {}, keep() {}, frame() {}, sound(k) { heard.push(k); }, board(way) { this.trip = way; },
  scene(id, fn) { return fn({ picture() {}, wait() {}, say(a, line) { said.push([a?.id, line]); } }); },
  actor(o) { const a = createActor({ ...o, scene: cast, world: { solids: [], floor: 1 } }); actors.push(a); return a; }
};
const place = await createPlace(game), { world, scene, spots, roofAt } = place;
scene.add(cast); place.dress(); place.start();
const near = (a, b, d = .015) => assert.ok(Math.abs(a - b) <= d, a + ' expected near ' + b);
const run = (x, y, z, dx, dz, length, jump = false, speed = RUN, floor = world) => {
  const b = body(x, y, z);
  if (jump) { b.vy = LIFT; b.grounded = false; }
  for (let i = 0; i < length * 60 / speed; i++) {
    b.vx = dx * speed; b.vz = dz * speed; move(floor, b, 1 / 60, GRAVITY);
    assert.ok(b.y > .99 && Number.isFinite(b.x + b.y + b.z));
  }
  return b;
};
test('one open bridge with matching boards, two metres between thresholds and room to turn back', () => {
  const plain = [], a = bridge(null, {}, plain, false, { add() {} }), b = place.passages[0];
  assert.ok(a.beside && b.beside && a.open() && b.open()); assert.equal(a.to, 'k25/town'); assert.equal(b.to, 'k25/plain');
  const q = across(a.to, b.to, { ...b, y: 1 });
  near(q.x, a.x); near(q.z - b.d / 2 - a.z - a.d / 2, 2);
  const deck = { floor: 1, solids: plain };
  for (let z = -62.9; z < -60.9; z += .2) for (let x = 49.1; x < 51; x += .24) {
    near(floorAt(deck, x, z, .29, 1), 1.08); near(floorAt(world, x + 14, z + 158, .29, 1), 1.08);
  }
  assert.ok(run(64, 1.08, 96, 0, -1, 4).z < 92.1);
  assert.ok(run(64, 1.08, 96, 1, 0, 3).x < 65.2);
});
test('from the mailboxes up both flights, along the lanes and through the arches under the stairs', () => {
  for (let i = 1; i < ROAD.length; i++) {
    const [x, z] = ROAD[i - 1], [u, v] = ROAD[i], d = Math.hypot(u - x, v - z);
    const b = run(x, world.ground(x, z) ?? world.floor, z, (u - x) / d, (v - z) / d, d);
    near(b.x, u, .15); near(b.z, v, .15);
  }
  for (const speed of [RUN, RUN * DASH]) {
    const b = run(0, 1, 40, 0, -1, 48, false, speed);
    near(b.y, 14); near(b.z, -8, .14);
    for (const x of [12.9, 24.9, 36.9, 48.9, -36.9, -48.9]) near(run(x, 3, 21 + bend(x), 0, -1, 26, false, speed).y, 14);
  }
  for (const [y, z] of [[3, 12.3], [8.5, -1.1]]) {
    const b = run(-2.44, y, z, 1, 0, 4.9); near(b.y, y); near(b.x, 2.46, .14);
  }
});
test('the three landings turn, the plank has a floor and one can drop off, climb the belt and bounce', () => {
  for (const [x, z, y, high] of [[-8.3, -19.65, 14, 24.3], [8.4, -16.9, 24.3, 30.65], [-8.3, -19.65, 30.65, 37]]) {
    const b = run(x, y, z, -Math.sign(x), 0, 17); near(b.y, high); assert.ok(b.x * x < -64);
  }
  near(run(0, 37, -17.32, 0, 1, 2.1).y, 37.19);
  near(run(0, 37.19, -15.25, 0, 1, 10.4).y, 14);
  near(run(5.68, 1, 64, 0, 1, 8).y, 4.2);
  near(run(5.68, 4.2, 72, -1, 0, 15.7).y, 10.18);
  near(run(2, 5.62, 72, 0, 0, RUN).x, 2);
  const boards = scene.getObjectByName('still').getObjectByName('plain plank').geometry.attributes.uv;
  game.shared.lit = { mills: true }; world.beforeDrive(); place.probe.room.update(.1, .1);
  assert.equal(boards.updateRanges.length, 4);
  near(run(2, 5.62, 72, 0, 0, RUN * 14).y, 10.18);
  near(run(2, 5.62, 72, 0, 1, 9).y, 1);
  delete game.shared.lit; world.beforeDrive();
  near(run(-10, 10.18, 72, 0, 1, 11).y, 1);
  const y = roofAt(7.5, 20.48); near(y, 5.86);
  hero.place(7.5, 20.48, 0, y); place.on.land(); near(hero.thrown[1] ** 2 / (2 * GRAVITY), 2);
});
test('one can jump out of every balcony, even under a low eave', () => {
  const balconies = world.solids.filter(s => s.tag === 'balcony');
  assert.ok(balconies.length);
  for (const { x0, x1, z0, z1, y1: y } of balconies) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    /* Walk up to the rail before jumping. A beam of the scaffold can rule out one side. */
    assert.ok([0, 1, -1, .5, -.5].some(turn => {
      const dx = Math.sin(turn * Math.PI / 2), dz = Math.cos(turn * Math.PI / 2);
      const b = run(x, y, z, dx, dz, 1), end = run(b.x, b.y, b.z, dx, dz, 6, true);
      return end.y < y - .15 || Math.hypot(end.x - x, end.z - z) > 2;
    }), 'balcony at ' + [x, y, z].join(', '));
  }
});

test('all houses have an approach, a continuous roof and an edge one can leave, including the last two rows', () => {
  assert.ok(HOUSES.length >= 60);
  for (const h of HOUSES) {
    const { x, y, z, k, w, d, tile, stair, id, top } = h;
    assert.ok(place.counts[id] <= 470, id);   /* a farm of two storeys with a stair is the dearest: tiles with boards and a ridge as the station has them, stone at its foot and corners, a coping on its stair, sills and shutters where one walks past */
    if (id === 'clock') { near(roofAt(11, -25), 24.3); continue; }
    for (const u of [-.25, 0, .25]) near(roofAt(x + u * w, z + u * w * k - d / 2), top, .1);
    if (tile || stair) {
      const sx = x + (stair || -1) * (w / 2 + .78);
      const b = run(sx, y, z + 2 + k * (sx - x), 0, -1, d + 1.6);
      near(b.y, h.eave, .21);
      const on = run(b.x, b.y, b.z, tile ? 1 : -stair, tile ? k : 0, tile ? 2.45 : 1.81, !!tile);
      assert.ok(on.y >= h.eave - .01 && Math.abs(on.x - x) < w / 2, id);
      if (tile) assert.ok(on.grounded && world.slide(on.x, on.z), id);
    } else if (h.row !== undefined) {
      near(run(x, top, z - d - .83, 0, 1, 4.5).y, top);
    } else if (!id.endsWith('50') && !id.endsWith('60')) {
      const prev = HOUSES.find(a => Math.abs(a.x - x + Math.sign(x) * 11.1) < .02 && Math.abs(a.z - z) < 1);
      assert.ok(prev, id);
      const b = run(prev.x + Math.sign(x) * 4.56, prev.top, z - 3.2, Math.sign(x), 0, 3.2, true);
      assert.ok(Math.abs(b.x - x) < w / 2, id); near(b.y, top);
    }
    assert.ok([0, -2, 2].some(u => {
      const start = z + k * u - 1.07, base = roofAt(x + u, start);
      if (base > top + .01) return false;
      const edge = run(x + u, base, start, 0, 1, 2.64, h.row !== undefined);
      return edge.z > z + k * u && edge.y < top;
    }), id + ' walks off');
  }
  for (const s of [1, -1]) {
    const name = s < 0 ? 'westBack' : 'eastBack', first = byName(name + '50'), last = byName(name + '60');
    near(run(s * 1.7, 15.3, -35.45, 0, -1, 17.4).y, first.top);
    near(run(s * 1.22, first.top, -52.9, 0, -1, 9.3).y, last.top);
    near(run(s * 1.22, last.top, -62.1, s, 0, 4).y, last.top);
    near(run(-s * 2.03, 8.5, 14.37, s, 0, 5.94, true, RUN * DASH).y, 8.5);
  }
});
test('a late running leap off the back or the ends of the high rows lands inside the wall', () => {
  const speed = RUN * DASH;
  for (const s of [1, -1]) {
    /* A jump still counts a tenth of a second after the feet have left an edge. */
    const last = byName((s < 0 ? 'west' : 'east') + 'Back64');
    const side = run(last.x + s * (last.w / 2 + 1), last.top, last.z - 4, s, 0, 19, true, speed);
    near(side.y, 15.3); assert.ok(side.x * s < 72.5);
    const back = run(last.x, last.top, last.z - last.d - 1, 0, -1, 19, true, speed);
    near(back.y, 15.3); assert.ok(back.z > -82);
    for (const z of [-29, -23, -22, -18, -11, -9, -5, 0, 32, 34]) {
      const b = run(s * 71.4, roofAt(s * 71.4, z), z, s * .36, .93, 7, true, speed);
      assert.ok(b.x * s < 72.25, 'going down at ' + z);
    }
  }
});
/* Quotes can themselves contain quotes. */
test('the neighbours, plate and first errand, in both directions against the script', () => {
  const doc = readFileSync(new URL('../docs/script-town.md', import.meta.url), 'utf8');
  const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
  const script = doc.split('## Ο κούκος του φούρνου')[0];
  const greek = v => typeof v === 'string' ? /[Α-ω]/.test(v) ? [v] : [] : Object.values(v ?? {}).flatMap(greek);
  for (const l of greek(CARDS)) assert.ok(doc.includes(l), l);
  const lines = [...Object.values(LINES).flat(), ...greek(PLATE), ...greek(BIRD)];
  for (const l of lines) assert.ok(doc.includes(l), l);
  for (const l of doc.split('\n').filter(l => l.startsWith('> ')).flatMap(l => quotes(l.split(' *(')[0]))) assert.ok(lines.includes(l), l);
  assert.ok(lines.includes(doc.split('| η στοίβα στον πάγκο του Μάστορα | ')[1].split(' |')[0]));
  for (const g of Object.values(ORDER)) for (const l of Object.values(g)) assert.ok(doc.includes(l), l);
  const goals = Object.values(GOALS);
  for (const g of goals) { assert.match(g.text, /^[Α-ΩΆΈΉΊΌΎΏ][^.]*$/); for (const t of [g.text, g.want, g.why]) assert.ok(script.includes(t), t); }
  const rows = script.split('| Στόχος | Θέλουμε | Γιατί |')[1].trim().split('\n').slice(1, 4);
  assert.deepEqual(rows.map(row => row.split(' | ').map(x => x.replace(/^\| | \|$/g, ''))).map(([text, want, why]) => ({ text, want: want === 'το ίδιο' ? goals[0].want : want, why: why === 'το ίδιο' ? goals[0].why : why })), goals);
});

/* docs/script-town.md, «Το κιάλι της πλατείας». What stands in the round picture was looked at, thing by thing: here is held that a line never says more than is so. */
test('the telescope of the square has a line for every thing at every point of the story, and none says what is not so', async () => {
  const { sights } = await import('../src/courses/k25/town/play.js'), { WHEEL } = await import('../src/courses/k25/land/far/mill.js');
  const table = readFileSync(new URL('../docs/script-town.md', import.meta.url), 'utf8').split('### Το κιάλι της πλατείας')[1].split('\n**')[0];
  const all = Object.values(TELESCOPE).flat(), NAMES = { wheel: /ο Τροχός/, train: /το τρένο του Κάμπου/, station: /ο σταθμός/, light: /^Ο φάρος του χωριού μας!/, tower: /ο πύργος του Παντογνώστη/i };
  assert.deepEqual(table.split('\n').filter(l => l.startsWith('| ')).slice(1).map(l => l.split(' | ').at(-1).replace(/ \|$/, '')), all, 'the table of the script, row for row');
  /* first what it is: with its name, in the first sentence */
  for (const [at, name] of Object.entries(NAMES)) for (const l of [TELESCOPE[at]].flat()) assert.match(l.split(/(?<=[.!;]) /)[0], name, l);
  const flags = ['lighthouse', 'tolls', 'train', 'mills', 'tower'], east = ({ at }) => Math.atan2(at.x - EYE.x, at.z - EYE.z);
  /* stands: where the plain says that its train stands (plain/play.js, berth): nothing yet, before the red light, at the platform */
  for (const plate of [undefined, 1, 2, 3]) for (const stands of [undefined, 0, 1]) for (let bits = -1; bits < 1 << flags.length; bits++) {
    const lit = bits < 0 ? undefined : { ...Object.fromEntries(flags.filter((f, i) => bits >> i & 1).map(f => [f, true])), ...stands === undefined ? {} : { stands } }, list = sights(plate, lit), said = Object.fromEntries(list.map(t => [t.at, t.text])), now = `plate ${plate}, ${JSON.stringify(lit)}`;
    assert.ok(list.length >= 3 && list.length <= 4 && list.at(-1).at === 'tower', now);
    for (const t of list) assert.ok(SIGHTS[t.at] && [TELESCOPE[t.at]].flat().includes(t.text), `${now}: ${t.at}`);
    for (let i = 1; i < list.length; i++) assert.ok(east(SIGHTS[list[i].at]) < east(SIGHTS[list[i - 1].at]), `${now}: it turns from the east to the west`);
    /* The train only where it is: outside the station as long as the country has it there. Once he has let it in (the plain says so, or the driver has spoken with him at the platform) the roof of the
       store hides it, and he looks at the station instead. The plate is thought of there, and of it only what is so. Once the train goes, neither */
    const inside = !!lit?.stands || !!plate;
    assert.equal('train' in said, !lit?.train && !inside, now); assert.equal('station' in said, !lit?.train && inside, now);
    if (said.train) assert.ok(!/πινακίδα|εμένα/.test(said.train), now);
    if (said.station) { assert.equal(said.station, TELESCOPE.station[plate ?? 0], now); assert.equal(/μπήκε/.test(said.station), !plate, now); assert.equal(/πινακίδα/.test(said.station), plate === 1 || plate === 2, now); assert.equal(/να τους πάω την πινακίδα/.test(said.station), plate === 2, now); assert.equal(/εμένα περιμένουν/.test(said.station), plate === 3, now); }
    assert.equal(/φαίνεται ως εδώ πάνω/.test(said.light), !!lit?.lighthouse, now); assert.equal(/Μόλις που φαίνεται/.test(said.light), !lit?.lighthouse, now); assert.equal(/δεν απαντάει/.test(said.tower), !lit?.tower, now);
  }
  /* It looks where the country has them, and no roof of the town stands in between */
  const far = p => across('k25/coast', 'k25/town', p), { train, station, light, tower, wheel } = SIGHTS;
  assert.ok(Math.abs(train.at.x - far({ x: STANDS[0], z: 0 }).x) < 6 && train.at.z === far(LANDMARKS.train).z, 'the train before the red light');
  assert.deepEqual([station.at.x, station.at.z, light.at.x, light.at.z, tower.at.x, tower.at.z, wheel.at.x, wheel.at.z], [LANDMARKS.station, LANDMARKS.lighthouse, LANDMARKS.tower, WHEEL].flatMap(p => [far(p).x, far(p).z]));
  assert.ok(station.at.y + station.span[1] > LANDMARKS.station.y + LANDMARKS.station.h && station.span[0] > 0, 'its roof is in the picture, and not the ground floor that the store hides');
  for (const [name, { at, span }] of Object.entries(SIGHTS)) for (const up of span) {
    const d = [at.x - EYE.x, at.y + up - EYE.y, at.z - EYE.z], l = Math.hypot(...d);
    assert.ok(trace(world, EYE.x, EYE.y, EYE.z, d[0] / l, d[1] / l, d[2] / l, Math.min(l, 110), .1) >= Math.min(l, 110) - .01, `something of the town stands before ${name}, ${up} m`);
  }
  /* The spot itself: the tube clicks at each, nobody says the line, and the picture is whole again afterwards */
  const { pixel } = await import('../src/engine/ink.js');   /* how thin the black lines are: the tube keeps them so, and the tests after this one count them as they were */
  const was = { scene: game.scene, make: document.createElement, find: document.getElementById, dot: pixel.value }, clicks = heard.length, seen = [], ways = [], camera = { zoom: 1, fov: 50, updateProjectionMatrix() {} };
  document.createElement = (...a) => Object.assign(was.make(...a), { remove() {} }); document.getElementById = () => ({ dataset: {}, style: {}, after() {} });
  Object.assign(game, { view: { camera, width: 1280, height: 720 }, scene: (id, play) => play({ wait(secs, each) { each?.(1); }, look(v, o) { seen.push([v, null]); ways.push(o.secs); }, say(who, line) { seen.at(-1)[1] = [who, line, camera.zoom]; } }) });
  Object.assign(game.shared, { plate: 1, lit: { lighthouse: true } }); game.time = 10;
  try {
    /* Whoever was sent for the plate before the plain said where its train stands: the town says it as he comes in, and the far train is at the platform for the naked eye too */
    place.start(); assert.deepEqual(game.shared.lit, { lighthouse: true, stands: 1 }); game.shared.plate = 2;
    const spot = spots.find(s => s.id === 'glass'); await spot.do();
    /* On its way there and back the lens would go through his head and the plate he carries: it is there at once, while the tube is shut. And the E too many does not begin it anew */
    assert.deepEqual(ways, [0, 1.5, 1.5, 1.5, 0]);
    assert.ok(!spot.when(), 'one E too many begins it anew'); game.time += 1.5; assert.ok(spot.when(), 'and a moment later he may look again');
    const want = sights(2, game.shared.lit); assert.deepEqual(want.map(t => t.at), ['wheel', 'station', 'light', 'tower']);
    assert.deepEqual(seen.map(([, line]) => line?.slice(0, 2)), [...want.map(t => [null, t.text]), undefined]);
    assert.equal(heard.slice(clicks).filter(k => k === 'telescope').length, want.length);
    for (const [i, [v, [, , zoom]]] of seen.slice(0, -1).entries()) {
      const p = SIGHTS[want[i].at].at, turn = Math.atan2(v.at.x - EYE.x, v.at.z - EYE.z) - Math.atan2(p.x - EYE.x, p.z - EYE.z);
      assert.deepEqual(v.from, EYE); assert.ok(Math.abs(turn) < .001 && zoom > 2, `${want[i].at}: turned by ${turn}, ${zoom} times nearer`);
    }
    assert.equal(seen.at(-1)[0], null); assert.equal(camera.zoom, 1);
  } finally { Object.assign(game, { scene: was.scene, view: undefined }); document.createElement = was.make; document.getElementById = was.find; pixel.value = was.dot; delete game.shared.plate; delete game.shared.lit; delete game.time; }
  const { EFFECTS, LOUD } = await import('../src/courses/k25/town/sounds.js'), coast = await import('../src/courses/k25/coast/sounds.js');
  assert.ok(EFFECTS.telescope === coast.EFFECTS.telescope && LOUD.telescope === coast.LOUD.telescope, 'the tube of the hill');
});

test('every line is in the script and in the plan, and every actor answers again, on the right floor', async () => {
  const words = path => [...readFileSync(new URL('../docs/' + path, import.meta.url), 'utf8').matchAll(/«([^»]+)»/g)].map(m => m[1]);
  const plan = words('places/town.md');

  for (const l of Object.values(LINES).flat()) assert.ok(plan.includes(l), l);
  assert.equal(actors.length, 13, 'the twelve who live here, and Γιαγιά'); const replies = new Set();
  for (const s of spots.filter(s => s.who)) {
    assert.equal(s.y, s.who.y);
    for (let j = 0; j < LINES.granny.length; j++) { said.length = 0; await s.do(); assert.ok(said.length); for (const [id, l] of said) { assert.ok(actors.some(a => a.id === id)); replies.add(l); } }
  }
  assert.deepEqual(replies, new Set(Object.values(LINES).flat().filter(l => !LINES.note.includes(l))));
  for (const s of spots.filter(s => s.id.startsWith('bell-') || s.id === 'cuckoo')) s.do();
  assert.equal(heard.filter(k => k === 'bell').length, 5); assert.ok(heard.includes('clack'));
  for (const s of spots.filter(s => s.id === 'plank' || s.id.startsWith('bench-'))) {
    game.input = { ahead: 1 }; s.do(); const at = game.trip.tick(); assert.ok(s.places.some(p => Math.hypot(p.x - at.x, p.z - at.z) < .001), 'on one of the free places');
    game.input.ahead = 0; game.trip.tick(); game.input.ahead = 1; game.trip.tick(); assert.equal(game.trip, null);
  }
  delete game.input;
  near(DAY.post(180).x, DAY.post(0).x); near(DAY.post(90).y, 14);
});

test('the whole town answers before and after each change of the sign', async () => {
  for (const [plate, answer] of [[undefined, LINES.master], [1, PLATE.first.map(pair => pair[1])], [1, [PLATE.again]], [2, [PLATE.back]], [3, LINES.master]]) {
    game.shared.plate = plate;
    for (const s of spots.filter(s => s.who)) {
      said.length = 0; await s.do();
      const id = s.who.id, line = ['gold', 'grey'].includes(id) ? 'twins' : ['donkey', 'tortoise'].includes(id) ? 'bench' : id;
      const got = said.map(([, text]) => text);
      if (id === 'granny') assert.ok(PLATE.granny[plate - 1] ? got[0] === PLATE.granny[plate - 1] : LINES.granny.includes(got[0]));
      else assert.deepEqual(got, id === 'master' ? answer : LINES[line]);
    }
  }
  delete game.shared.plate; delete game.mem.master;
});

test('the distant walls are on the same plots, and the scaffold, hands, straw and workers belong to town', () => {
  const away = createCountry('k25/mountain', { scene: new THREE.Scene(), lit: () => ({}) });
  const north = f => f.group.children.filter(o => /^far north (clock|thresher|minute hand|straw)$/.test(o.name));
  const parts = north(away), wall = parts.find(o => o.name.endsWith('clock')).geometry.attributes.position;
  assert.equal(parts.length, 4); assert.equal(north(scene.userData.country).length, 0);
  for (const o of parts) {
    if (o.userData.moves) assert.equal(o.userData.chunk.of, whose('town'));
    else assert.ok(o.geometry.userData.of.every(b => b === whose('town')));
  }
  const key = (x, y, z) => [x, y, z].map(v => Math.round(v * 1000)).join(',');
  const all = new Set(Array.from({ length: wall.count }, (_, i) => key(wall.getX(i), wall.getY(i), wall.getZ(i))));
  for (const h of HOUSES) for (const [x, z] of corners(h)) assert.ok(all.has(key(x - 48, h.eave, z - 272)), h.id);
  near(heightAt(CLOCK.x, CLOCK.z) + CLOCK.up, 46); assert.ok(all.has(key(-48, 71, -300)));
  assert.deepEqual(across('town', 'plain', { x: 64, y: 1, z: 94 }), { x: 50, y: 1, z: -64 });
});

async function station() {
  const { createRoom } = await import('../src/courses/k25/plain/room.js');
  return createRoom({ shared: {}, writing: () => ({ set() {}, show() {}, draw() {} }),
    actor: a => createActor({ ...a, world: { solids: [], floor: 1 }, scene: new THREE.Group() }) });
}
const plain = await station();

test('the two faces change at the same time and use the same eight corners on every visit', () => {
  const sheets = [];
  plain.scene.traverse(o => {
    const uv = o.geometry?.attributes.uv;
    if (uv) sheets.push([uv, uv.version, uv.array.slice()]);
  });
  plain.plate(true);
  const changed = sheets.filter(([uv, version]) => uv.version !== version);
  assert.equal(changed.length, 1);
  const [[uv, version, before]] = changed, patch = [];
  for (let i = 0; i < uv.count; i++) if (uv.getX(i) !== before[2 * i] || uv.getY(i) !== before[2 * i + 1]) patch.push([uv.getX(i), uv.getY(i)].join());
  assert.equal(patch.length, 8);
  for (const pair of new Set(patch)) assert.equal(patch.filter(p => p === pair).length, 2);
  plain.plate(true); assert.equal(uv.version, version + 1);
  plain.plate(false); assert.deepEqual(uv.array, before);
});

test('one can climb and slide off all three cottages without clearing the ditch', () => {
  const { world } = plain;
  for (const [a, b, c, d, h, top] of COTTAGES) {
    const side = a > 50 ? -1 : 1, x = side < 0 ? a - .76 : b + .76;
    const up = run(x, 1, c - 1, 0, 1, d - c + .32, false, RUN, world);
    near(up.y, 1 + h + .42);
    const on = run(x, up.y, up.z, -side, 0, 2.4, true, RUN, world);
    assert.ok(on.grounded && on.x > a && on.x < b && on.y > 1 + h);
    near(floorAt(world, (a + b) / 2, (c + d) / 2, .05, 12), 1 + top, .09);
    for (const z of [on.z, c + .66, (c + d) / 2 - .23]) {
      const m = motor(on.x, z, 0, floorAt(world, on.x, z, .3, 12));
      for (let k = 0; k < 120; k++) drive(m, world, { x: 0, z: 0 }, 1 / 60);
      assert.ok(m.events.some(e => e.type === 'slip')); near(m.body.y, 1);
      assert.ok(m.body.z > -59.8);
    }
    for (let z = up.z; z > c; z -= .2) {
      const start = floorAt(world, x, z, .3, 12);
      assert.ok(run(x, start, z, 0, -1, 13, true, RUN * DASH, world).z > -59.8);
    }
  }
});

test('from the west end of the platform at least forty houses break the skyline or show a wall', () => {
  const way = [[54.7, 7.5], [54.7, 2], [50, .6], [50, -62]];
  for (const route of [way, [...way].reverse()]) for (let i = 1; i < route.length; i++) {
    const [x, z] = route[i - 1], [u, v] = route[i], d = Math.hypot(u - x, v - z);
    const next = run(x, floorAt(plain.world, x, z, .24, 1.2), z, (u - x) / d, (v - z) / d, d, false, RUN * DASH, plain.world);
    near(next.x, u, .15); near(next.z, v, .15);
  }
  const yaw = 201 * Math.PI / 180, c = follow(yaw);
  c.pitch = Math.PI / 12;
  track(c, plain.world, { x: 26, y: 1.2, z: 6.1, yaw, moving: false }, .1, true);
  /* The far figure has the walls, tiles and tower. Send five rays to each roof past the
     actual signal, sheds and cottages of the plain. One exposed end is enough. */
  const eye = across('plain', 'town', c), buildings = { solids: world.solids.filter(s => s.house || s.y1 > 37) };
  const roofs = HOUSES.filter(h => [-.45, -.22, 0, .22, .45].some(f => {
    const u = h.w * f, delta = [h.x + u - eye.x, h.top - .36 - eye.y, h.z + h.k * u - h.tile * 2.5 - eye.z];
    const d = Math.hypot(...delta), way = delta.map(v => v / d);
    return trace(plain.world, c.x, c.y, c.z, ...way, d, .003) >= d - .2 &&
      trace(buildings, eye.x, eye.y, eye.z, ...way, d, .003) >= d - (h.tile ? 5 : .25);
  }));
  assert.ok(roofs.length >= 40, roofs.length + ' visible');
  for (const [x, z] of [[50, -62.2], [50, -61.8]]) {
    for (const a of [0, Math.PI, 3.6]) {
      const eyes = [plain.world, world].map((w, j) => {
        const lens = follow(a); lens.pitch = -.12;
        track(lens, w, { x: x + j * 14, z: z + j * 158, y: 1.08, yaw: a, moving: false }, .1, true);
        return lens;
      });
      const b = across('plain', 'town', eyes[0]);
      for (const k of ['x', 'y', 'z']) near(eyes[1][k], b[k]);
    }
  }
});

/* The card counts every triangle that survives the sieve, including the far country and the outlines.
   Include the pigeon with his bag and the plate, and grandma beside him. */
test('a look round the square, upper streets, rear roofs, balcony and plank stays within budget', async t => {
  const { D } = place.probe.bird;
  D.load(JSON.stringify({ up: ['p1', 'p2'], moves: [['p0','a','p1'],['p1','a','p2'],['p2','a','p1']], finals: ['p2'], names: { p1: CARDS.names[1], p2: CARDS.names[2] } }));
  for (const i of [0,1,2,3,4]) D.hang('a'.repeat(i), i === 2 || i === 4 ? 'yes' : 'no');
  D.lamp('p0'); D.sign(CARDS.language + '\n' + CARDS.chalk);
  const pictures = new Set();
  scene.traverse(o => { for (const m of [o.material ?? []].flat()) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map(u => u.value)].flat()) if (v?.isTexture) pictures.add(v); });
  const mb = [...pictures].reduce((n, p) => n + p.image.width * p.image.height * (p.format === THREE.RedFormat ? 1 : p.format === THREE.RGFormat ? 2 : 4) * (p.generateMipmaps || p.mipmaps.length > 1 ? 4/3 : 1), 0) / 1e6;
  t.diagnostic(mb.toFixed(3) + ' MB of pictures.'); assert.ok(mb < 8, mb);
  const { avatar } = await import('../src/player/avatar.js'), pigeon = avatar(0, { scarf: () => false });
  const { role } = await import('../src/people/cast.js'), pair = new THREE.Group(), lady = createActor({ ...role('granny'), scene: pair, world });
  scene.add(pair); pigeon.enter(pair); pigeon.bag(true); pigeon.carry(place.sign, HELD);
  const c = new THREE.PerspectiveCamera(LENS.fov, 844 / 390, LENS.near, LENS.far), frustum = new THREE.Frustum(), vp = new THREE.Matrix4();
  const saved = { ...detail }; detail.step = 'sharp'; detail.reach = 1;
  let time = 0, peak = 0, most = 0;
  try {
    for (const aspect of [844 / 390, 16 / 9]) for (const [x, y, z] of [[0, 37.19, -15.25], [0, 37, -17.5], [8, 24.3, -18], [-8.67, 30.65, -17], [-5, 14, -13], [-16, 14.19, -8], [-8, 14, -8], [4, 14, 4], [12, 14, 1], [0, 14, -6], [9, 14, 4], [19, 14, 2],
      [3, 8.5, 11], [18, 8.5, 7], [0, 3, 23], [4, 3, 21], [-2, 3, 26], [7, 3, 18], [-30, 24.6, -37], [24, 34, -62], [5, 14, -14], [-19, 14, -13], [33, 14, -7], [2, 1, 44], [50, 1, 87]]) {
      c.aspect = aspect; c.updateProjectionMatrix();
      hero.place(x, z, 0, y); pigeon.show(motor(x, z, 0, y), .1);
      lady.place(x - 1.4, z, 0, y); lady.update(.1, time, hero);
      for (let k = 0; k < 16; k++) for (const pitch of [.06, .25, .48]) {
        const yaw = k * Math.PI / 8, lens = follow(yaw); lens.pitch = pitch;
        track(lens, world, { x, y, z, yaw, moving: false }, .1, true);
        c.position.set(lens.x, lens.y, lens.z); c.rotation.set(-lens.tilt, lens.yaw + Math.PI, 0, 'YXZ'); c.updateMatrixWorld();
        place.update(.1, time += .1, hero); for (const a of actors) a.update(.1, time, hero);
        assert.ok(actors.filter(a => a.model.root.visible).length <= 7, 'the five that are nearest, and the twins');
        scene.updateMatrixWorld(); scene.onBeforeRender(null, scene, c);
        frustum.setFromProjectionMatrix(vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
        let tris = 0, calls = 0;
        scene.traverseVisible(o => {
          if (!o.geometry || !o.layers.test(c.layers) || o.frustumCulled && !frustum.intersectsObject(o)) return;
          calls++;
          const g = o.geometry;
          if (o.isMesh) tris += Math.min(g.drawRange.count, (g.index ?? g.attributes.position).count) / 3 * (o.isInstancedMesh ? o.count : 1);
        });
        peak = Math.max(peak, tris); most = Math.max(most, calls);
        assert.ok(tris <= 30000 && calls <= 300,   /* what every place may cost (LIMIT in tools/around.mjs). Seven of the people as themselves are a third of it */
          [x, y, z, yaw, pitch, tris, calls].join(' '));
      }
    }
    assert.ok(peak > 12000);
    t.diagnostic(`At reach 1, up to ${most} objects and ${peak} triangles in the town.`);
  } finally { scene.remove(pair); Object.assign(detail, saved); }
});

/* Whoever stands in a street sees a roof only from below («the roof appears invinsible from that angle cause we look from under it», the user, 26/12/2026): there it is boards, under tiles
   and under the pent of a roof that is a street. And what stands inside a shop is drawn for a lens that can look in through its mouth, and for no other. */
test('under every roof there are boards, and a shop is drawn inside only for whoever stands before its mouth', () => {
  const boards = scene.getObjectByName('still').children.find(o => o.name === 'plain plank'), p = boards.geometry.attributes.position, ix = whole(boards.geometry);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), under = new Map(HOUSES.map(h => [h, 0]));
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]);
    const mid = a.clone().add(b).add(c).divideScalar(3); b.sub(a); c.sub(a); b.cross(c).normalize(); if (b.y > -.5) continue;
    for (const h of HOUSES) { const [u, v] = local(h, mid.x, mid.z); if (Math.abs(u) < h.w / 2 + .7 && v > -h.d - .7 && v < .7 && mid.y > h.eave - 1 && mid.y < h.top + .1) under.set(h, under.get(h) + 1); }
  }
  for (const [h, n] of under) assert.ok(n >= 2, `${h.id} has no boards under its roof`);
  const lens = new THREE.PerspectiveCamera(LENS.fov, 16 / 9, LENS.near, LENS.far), from = (x, y, z) => { lens.position.set(x, y, z); lens.lookAt(x, y, z - 1); lens.updateMatrixWorld(); scene.updateMatrixWorld(); scene.onBeforeRender(null, scene, lens); };
  for (const h of HOUSES.filter(h => h.shop)) {
    const room = scene.getObjectByName('inside ' + h.id); assert.ok(room.children.some(o => o.geometry.attributes.position.count > 30), h.id + ' is empty inside');
    from(h.x, h.y + 1.9, h.z + 5); assert.ok(room.visible, h.id + ' from the street before it');
    from(h.x, h.y + 1.6, h.z - 2); assert.ok(room.visible, h.id + ' from inside');
    from(h.x, h.y + 7.2, h.z - 12); assert.ok(!room.visible, h.id + ' from the street above, over its roof');
    from(h.x + 6, h.y + 1.9, h.z - 6); assert.ok(!room.visible, h.id + ' from behind its front');
  }
});

/* Four things that only showed to whoever walked through it: the stone on a chimney had no underside and hung in the air, a ceiling of stone hid the boards of the tower's roof, the inside of the black line of a stair stood as teeth along the wall it leans on,
   and an open shutter, which stops no lens, stood as a blue wedge right before it. */
test('over the bell there are boards, a stone lies on its chimney, no black teeth along the stair of a house, and no shutter where the lens can stand', () => {
  scene.updateMatrixWorld(); const all = scene.getObjectByName('still').children.filter(o => o.isMesh), ray = new THREE.Raycaster();
  const kept = all.map(o => o.geometry.drawRange.count), first = (from, to) => { ray.set(new THREE.Vector3(...from), new THREE.Vector3(...to).normalize()); return ray.intersectObjects(all, false).find(q => q.object.material.visible)?.object; };
  const index = all.map(o => o.geometry.index); for (const o of all) { o.geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(whole(o.geometry)), 1)); o.geometry.setDrawRange(0, Infinity); o.geometry.boundingSphere = null; }
  try {
    assert.equal(first([3.2, 57, -26], [0, 1, 0]).name, 'plain plank', 'over the bell');
    for (const h of HOUSES.filter(h => h.tile && (h.i % 4 !== 2 || h.shop))) {   /* looking up past the edge of a chimney one sees the stone on it, and no sky */
      const u = (h.i % 2 ? -1 : 1) * (h.w / 2 - .98) + .32, v = -h.d * .54, x = h.x + u, z = h.z + v + h.k * (u - .32), high = h.top + 1 + .27 * (h.i % 4);
      assert.ok(first([x, high - .4, z], [0, 1, 0]), h.id + ' has a chimney whose stone hangs in the air');
    }
    let stairs = 0;
    for (const h of HOUSES.filter(h => h.tile || h.stair)) {
      const side = h.tile ? -1 : h.stair, x = h.x + side * (h.w / 2 + .5), z = h.z - 3, y = floorAt(world, x, z, .05, h.top); stairs++;
      const seen = first([x, y + .06, z], [-side, 0, 0]); assert.equal(seen?.material.side, THREE.FrontSide, h.id + ': the inside of a black line beside its stair, ' + seen?.name);
    }
    assert.ok(stairs >= 20);
    const p = all.find(o => o.name === 'plain sheet').geometry.attributes.position; let leaves = 0;
    for (let i = 0; i < p.count; i++) for (const h of HOUSES) {
      if (WAYSIDE.some(([x, z]) => Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 1)) continue;   /* the bark of a tree is on the same sheet */
      const [u, v] = local(h, p.getX(i), p.getZ(i)), up = p.getY(i) - h.y, storey = (h.eave - h.y) / Math.max(1, Math.round((h.eave - h.y) / 2.93)); if (up < 1.2 || up > storey ||   /* over that a balcony keeps the lens away */
         v < .035 || v > .35 || Math.abs(u) > h.w / 2) continue;
      leaves++; assert.ok(v < .11, `${h.id}: ${v.toFixed(2)} m out of its wall at ${u.toFixed(1)}, ${up.toFixed(1)}`);
    }
    assert.ok(leaves > 200, leaves + ' corners of shutters');
  } finally { all.forEach((o, i) => { o.geometry.setIndex(index[i]); o.geometry.setDrawRange(0, kept[i]); }); }
});

/* The light of the plain (sun.js): the sun stands low and due west, a shadow is one flat blot on what lies flat, and no picture is asked for it. */
test('there is shade in a lane beside a house and under the awning, sun on the street and on a roof, and every blot lies flat', () => {
  const at = (x, y, z) => { hero.place(x, z, 0, y); return place.lightAt(x, z); };
  assert.equal(at(12.9, 3.61, 18.3), .62, 'the lane east of the bakery'); assert.equal(at(7.65, 3, 20.5), .62, 'under its awning');
  assert.equal(at(0, 3, 22), 1, 'the street'); assert.equal(at(7.65, 8.5, 14), 1, 'the roof of the bakery'); assert.equal(at(-40, 1, 60), 1, 'the field');
  const shade = scene.getObjectByName('town shade'), p = shade.geometry.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  assert.ok(p.count / 3 > 300 && p.count / 3 < 2600, p.count / 3 + ' pieces'); assert.equal(shade.material.map, null);
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c).normalize(); assert.ok(b.y > .6, 'a blot on a wall at ' + a.toArray()); }
  for (const m of new Set(scene.getObjectByName('still').children.map(o => o.material))) assert.ok(!m.street, 'no light is asked of a picture, dot for dot');
});

test('the buried backs of terrace houses have no ink to poke through the paving', async () => {
  const { house } = await import('../src/courses/k25/town/houses.js'), { tools } = await import('../src/courses/k25/town/kit.js');
  const terraces = HOUSES.filter(h => h.row !== undefined && !h.tile); assert.ok(terraces.length > 4);
  for (const h of terraces) {
    const ink = [], t = tools({ add(s, m, o) { if (m === 'ink' && o.line) ink.push(s.pos); } }, { none: 'ink' }, []);
    house(t, h);
    const wall = ink[0], faces = z => { let n = 0; for (let i = 2; i < wall.length; i += 9) if ([i, i + 3, i + 6].every(j => Math.abs(wall[j] - z) < .001)) n++; return n; };
    assert.equal(faces(0), 2, h.id); assert.equal(faces(-h.d), 0, h.id);
  }
});

test('one walks round the big clock on its ledge, on both levels of the scaffold, and nobody has the brass rim in his head', async () => {
  const { glide } = await import('../src/people/steer.js'), { floorAt } = await import('../src/engine/physics.js'), { enter } = await import('./kit/place.js'), g = await enter(await import('../src/courses/k25/town/index.js'), { name: 'k25/town' }), { world } = g.place;
  let y = 37; const way = [[9, -19], [7.75, -20.4], [7.6, -21.35], [7.52, -28], [7.52, -34.65], [0, -34.65], [-7.52, -34.65], [-7.52, -28], [-7.5, -21.35], [0, -21.35], [7.4, -21.35], [7.75, -20.4]];
  for (let i = 1; i < way.length; i++) { y = glide(world, ...way[i - 1], ...way[i], .34, y, 1.65); assert.ok(y > 36.9 && y < 37.2, `from ${way[i - 1]} to ${way[i]} he gets to ${y}`); }
  assert.ok(46 - 7.19 - floorAt(world, 0, -21.35, .2, 37.3) > 1.73, 'the rim of the dial hangs lower than he is tall');
  for (const [x, z] of [[7.2, -28], [0, -34.8], [-7.2, -28]]) assert.ok(Math.abs(floorAt(world, x, z, .2, 24.8) - 24.47) < .01, `the lower ledge at ${x}, ${z}`);
  g.leave();
});

/* 28/12/2026, after the boy at the wheel («can walk through objects»): whoever has a round of his own by the clock has nobody but us to look where he goes. */
/* The horses of the carousel turn with the bear who pushes them. */
test('nobody walks or runs through anything solid on his round of the town', async () => {
  const { DAY } = await import('../src/courses/k25/town/rounds.js'), { overlap } = await import('../src/engine/physics.js'), hits = new Map();
  for (const [id, where] of Object.entries(DAY)) for (let t = 0; t < 180; t += 1 / 20) {
    const q = where(t); if (!['walk', 'run', 'push'].includes(q?.pose)) continue;
    for (const s of world.solids) if (!s.veil && !s.air && s.tag !== 'actor' && !s.carousel && q.y + .3 < s.y1 && q.y + 1 > s.y0 && overlap(s, q.x, q.z, .12)) hits.set(`${id} at ${q.x.toFixed(0)}, ${q.y.toFixed(0)}, ${q.z.toFixed(0)}`, 1);
  }
  assert.deepEqual([...hits.keys()], []);
});

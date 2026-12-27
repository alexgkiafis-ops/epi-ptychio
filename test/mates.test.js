/* The arrows to the others who play in the same place (src/ui/mates.js): who needs one, and where it stands. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { box } from '../src/engine/physics.js';

class Element { constructor() { this.children = []; this.dataset = {}; this.style = {}; this.className = ''; this.textContent = ''; const set = () => new Set(this.className.split(' ').filter(Boolean)); this.classList = { toggle: (c, on) => this.classList[on ? 'add' : 'remove'](c), add: c => { this.className = [...set().add(c)].join(' '); }, remove: c => { this.className = [...set()].filter(x => x !== c).join(' '); } }; } append(...k) { this.children.push(...k); for (const c of k) c.parent = this; } remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); } }
globalThis.document ??= { createElement: () => new Element() };
const { createMates, needs } = await import('../src/ui/mates.js');

test('whoever is near and in sight needs no arrow, only his name, everybody else does', () => {
  assert.equal(needs(5, true, false, false), false);
  for (const o of [[5, true, true, false], [5, true, false, true], [5, false, false, false], [30, true, false, false]]) assert.equal(needs(...o), true, o.join());
});
test('one stands behind him, one far away, one behind a wall, one before him; and they go when they are gone', () => {
  const layer = new Element(), talks = new Set(), mates = createMates(layer, { speaks: id => talks.has(id) }), camera = new PerspectiveCamera(55, 16 / 9, .1, 160), who = (id, x, z, on = true) => [id, { id, name: `ο ${id}`, style: id, s: { x, y: 0, z }, far: Math.hypot(x, z), on }];
  camera.position.set(0, 1.6, 0); camera.updateMatrixWorld(true);   /* it looks to the north, along −z */
  const all = new Map([who(1, 0, 6), who(2, 3, -40), who(3, -2, -9), who(4, 1.5, -6)]), world = { solids: [box(-3, -1, -7.2, -7, 0, 3)] };
  mates.put(all); for (let i = 0; i < 20; i++) mates.place(camera, 1280, 720, world);
  const pins = layer.children, seen = pins.filter(p => !p.className.includes('off')).map(p => p.children[1].textContent); assert.deepEqual(seen.sort(), ['ο 1', 'ο 2 · 40 μ.', 'ο 3', 'ο 4']); assert.equal(mates.count, 3, 'arrows'); const tags = () => pins.filter(p => /\btag\b/.test(p.className) && !/\boff\b/.test(p.className)).map(p => p.children[1].textContent); assert.deepEqual(tags(), ['ο 4'], 'before him, near: only the name'); assert.equal(mates.near, 1, 'one of the four stands near him and in sight: the moment the closed field of the chat waits for (chat.js)');
  { const v = all.get(4); v.walled = true; for (let i = 0; i < 20; i++) mates.place(camera, 1280, 720, world); assert.deepEqual(tags(), [], 'behind a wall of the place next door, of which this world knows nothing (src/online/others.js)'); v.walled = false; for (let i = 0; i < 20; i++) mates.place(camera, 1280, 720, world); assert.deepEqual(tags(), ['ο 4']); }
  talks.add(4); mates.place(camera, 1280, 720, world); assert.deepEqual(tags(), [], 'his words carry it'); assert.equal(mates.near, 1, 'and he is as near as before'); talks.clear(); mates.place(camera, 1280, 720, world); assert.deepEqual(tags(), ['ο 4']);
  const [x, y] = pins[0].style.transform.match(/-?\d+/g).slice(1).map(Number); assert.ok(y > 600 && x > 60 && x < 1220, `behind him: at the lower edge, ${x}, ${y}`);
  assert.match(pins[0].children[0].innerHTML, /#[0-9a-f]{6}/i); all.get(1).name = '<b>x</b>'; mates.place(camera, 1280, 720, world); assert.equal(pins[0].children[1].textContent, '<b>x</b>', 'letters, whatever he calls himself');
  { const l = new Element(), chat = [0, 560, 300, 680], m = createMates(l, { covered: (a, b, c, d) => a < chat[2] && c > chat[0] && b < chat[3] && d > chat[1] }); all.get(1).s.x = 2.6; m.put(new Map([[1, all.get(1)]])); m.place(camera, 1280, 720, world); const [x, y] = l.children[0].style.transform.match(/-?\d+/g).slice(1).map(Number); assert.ok(x > 300 || y < 560, `it steps aside for the chat: ${x}, ${y}`); }
  mates.put(null); mates.place(camera, 1280, 720, world); assert.equal(layer.children.length, 0); assert.equal(mates.near, 0, 'nobody is shown, as in a scene: nobody is near');
  const many = new Map(Array.from({ length: 12 }, (_, i) => who(i + 1, i, 20 + i))); mates.put(many); mates.place(camera, 1280, 720, world); assert.equal(mates.count, 5);
});

test('an arrow needs no look for walls when he is far away or is not drawn', () => {
  const mates = createMates(new Element()), camera = new PerspectiveCamera(55, 16 / 9, .1, 160), v = { id: 1, style: 0, on: true, far: 30, s: { x: 0, y: 0, z: -30 } };
  let asked = 0; const world = { solids: [], ground() { asked++; } }, show = () => mates.place(camera, 1280, 720, world, 1);
  mates.put(new Map([[1, v]])); show(); assert.equal(asked, 0);
  v.far = 6; v.s.z = -6; v.on = false; show(); assert.equal(asked, 0);
  v.on = true; show(); assert.ok(asked > 0);
});

test('a tag stays clear of the book, even when it is on the first frame', () => {
  const layer = new Element(), camera = new PerspectiveCamera(55, 16 / 9, .1, 160);
  camera.position.set(0, 1.6, 0); camera.updateMatrixWorld(true);
  let edge = 650;
  const mates = createMates(layer, { behind: (x, y) => x < edge && y > 200 });
  mates.put(new Map([[1, { id: 1, style: 0, on: true, far: 5, s: { x: 0, y: 0, z: -5 } }]]));
  for (const x of [650, 400, 650]) {
    edge = x; mates.place(camera, 1280, 720, { solids: [] });
    assert.equal(layer.children[0].className.includes('off'), x > 640);
  }
});

test('27/12/2026. A neighbour hidden by the page gets a named arrow at its edge, then a name over his head', () => {
  const layer = new Element(), camera = new PerspectiveCamera(55, 16 / 9, .1, 160);
  camera.position.set(0, 1.6, 0); camera.updateMatrixWorld(true);
  const area = { left: 570, top: 0, bottom: 0, right: 0 }, mates = createMates(layer, { space: () => area });
  const friend = { id: 1, style: 0, on: true, name: 'Λένα', far: 4, s: { x: -1, y: 0, z: -4 } };
  mates.put(new Map([[1, friend]]));
  const draw = () => mates.place(camera, 1280, 720, { solids: [] });
  draw();
  const pin = layer.children[0];
  pin.children[1].offsetWidth = 58; draw();
  assert.equal(pin.children[1].textContent, friend.name);
  assert.equal(mates.count, 1);
  assert.ok(parseInt(pin.style.transform.split('(')[1]) >= area.left + 58);
  friend.s.x = 1; draw(); assert.equal(mates.near, 1); assert.equal(mates.count, 0);
  friend.on = false; friend.far = 25; draw(); assert.equal(mates.count, 1);
  friend.far = 25.1; draw(); assert.equal(mates.count, 0);
  friend.next = true; friend.far = 3; draw(); assert.equal(mates.count, 0);
});

/* A sheet that two places share is whole when it goes to the graphics card, whoever began it (27/12/2026: the maker's easel was black for whoever left the yard while it was still being put together). */
import test from 'node:test';
import assert from 'node:assert/strict';
const drawn = [];
globalThis.document ??= { createElement() {
  const c = { width: 0, height: 0, id: drawn.length }, g = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'canvas' ? c : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : (...a) => { drawn.push([c.id, k, a[0]?.id]); }, set: (o, k, v) => { o[k] = v; return true; } });
  c.getContext = () => g; drawn.push([c.id, 'new']); return c;
} };
const { atlas, outfit, paint } = await import('../src/engine/paint.js');

test('somebody begins a sheet and stops in the middle: whoever sends it has it whole, and it is made only once', () => {
  let kit = null; const draws = [], make = () => (kit ??= atlas([paint(8, 8, ['#000000'], () => draws.push('a')), paint(8, 8, ['#ffffff'], () => draws.push('b'))]));
  const yard = outfit(make); yard.next();   /* the yard has made room for it and is waiting for its next frame */
  assert.deepEqual(draws, []); assert.equal(kit.map.mipmaps.length, 1);
  const floor = [...outfit(make)]; assert.equal(floor.length, 1, 'the other place has nothing left to do'); assert.deepEqual(draws, []);
  const { version } = kit.map;
  assert.equal(kit.map.userData.paint(true), true); assert.deepEqual(draws, ['a', 'b']); assert.equal(kit.map.mipmaps.length, 3, 'with its smaller sizes'); assert.ok(kit.map.version > version, 'and it is sent once more, if it has been drawn already');
  for (const _ of yard); assert.deepEqual(draws, ['a', 'b'], 'and the yard does not paint it again'); assert.equal(kit.map.mipmaps.length, 3);
});

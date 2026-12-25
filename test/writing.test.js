/* Writing on things (src/engine/writing.js) without a picture: where the pieces of a line go, which way a surface looks, how large its
   pictures are and which parts of them are there. And how sharp the game is drawn: src/engine/pace.js, whole() of view.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace } from '../src/engine/pace.js';
import { whole } from '../src/engine/view.js';
import { LONG, axes, broken, lay, patches, sizes } from '../src/engine/writing.js';
import { aside, figure } from '../src/ui/labels.js';

const half = (t, size) => t.length * size / 2, near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why ?? ''} ${a} is not ${b}`);

test('mathematics on a thing: what is below and above the line is smaller, and stands beside what it belongs to', () => {
  const { w, bits } = lay('q_0a^n', 1, half);
  assert.deepEqual(bits.map(b => b.t), ['q', '0', 'a', 'n']);
  assert.ok(bits[1].up < 0 && bits[3].up > 0 && bits[0].up === 0 && bits[1].size < 1);
  bits.reduce((x, b) => { near(b.x, x); return x + b.w; }, 0);
  near(w, bits.at(-1).x + bits.at(-1).w);
  assert.deepEqual(lay('Το μάθημα', 1, half).bits.length, 1, 'plain words stay one piece, so the browser sets them');
});

test('the drawn signs, the bar and the line of the head', () => {
  const l = lay('⟨M⟩▷⊔', 1, half);
  assert.deepEqual(l.bits.map(b => !!b.sign), [true, false, true, true, true]);
  assert.ok(l.bits.every(b => b.w > 0) && l.bits[0].sign.d.startsWith('M'));
  assert.deepEqual(lay('L̅a̲', 1, half).bits.map(b => [b.t, b.bar, b.head]), [['L', true, false], ['a', false, true]]);
});

test('lines break between words, and where they are told to', () => {
  assert.deepEqual(broken('ένα δύο τρία', 1, 4, half), ['ένα δύο', 'τρία']);
  assert.deepEqual(broken('ένα\nδύο τρία', 1, 0, half), ['ένα', 'δύο τρία']);
  assert.deepEqual(broken('μακρύτερο', 1, 1, half), ['μακρύτερο'], 'one word is never cut');
});

test('a surface looks where a character with that yaw looks, and who reads the ground looks at the top of it', () => {
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (const args of [[0], [Math.PI / 2], [2.1, 0, .4], ['up', Math.PI], ['up', .7]]) {
    const { right, top, out } = axes(...args);
    cross(right, top).forEach((v, i) => near(v, out[i], `${args}: nothing is mirrored`));
  }
  const { right, out } = axes(Math.PI / 2);
  near(out[0], 1); near(right[2], -1, 'on a wall that looks east one reads towards the north');
  const floor = axes('up');
  near(floor.top[2], -1, 'on the ground the top is in the north'); near(floor.right[0], 1);
  assert.ok(axes(0, 0, .5).out[1] > 0, 'leaning back it looks up');
});

test('no picture is larger than allowed, and each is half of the one before', () => {
  for (const [w, h, fine] of [[6, 1.5], [.5, .5], [40, 12], [.2, 3], [2, 2, 5000]]) {
    const { k, sizes: all } = sizes(w, h, fine);
    assert.ok(Math.max(...all[0]) <= LONG && Math.min(...all.at(-1)) >= 1);
    assert.ok(Math.abs(all[0][1] / h - k) < .03 * k + 1 / h, 'its pixels are square');
    for (let i = 1; i < all.length; i++) assert.deepEqual(all[i], all[i - 1].map(v => Math.max(1, v >> 1)), 'what a graphics card asks of its smaller pictures');
  }
});

test('of a writing on the ground only the parts with marks are there', () => {
  const dots = new Set(['3,3', '60,60']), list = patches((x, y) => dots.has(`${x},${y}`), 64, 64, 8, 8);
  const inside = (x, y) => list.some(([a, b, c, d]) => x / 64 >= a && (x + 1) / 64 <= c && y / 64 >= b && (y + 1) / 64 <= d);
  assert.ok(inside(3, 3) && inside(60, 60));
  assert.ok(list.reduce((s, [a, b, c, d]) => s + (c - a) * (d - b), 0) < .1, 'and next to nothing else');
  assert.deepEqual(patches(() => false, 8, 8, 2, 2), []);
  assert.deepEqual(patches(() => true, 8, 8, 2, 1), [[0, 0, 1, 1]], 'neighbours are one piece');
});

/* ---------- How sharp ---------- */

/** At the original distance, a computer that needs `ms` for a normal picture and `ratio` times that for a sharp one. */
function computer(ms, { ratio = 2, low = .6, hz = 60 } = {}) {
  const shown = [], c = { ms, now: 'normal', shown, asked: 0 }, takes = () => c.ms * { sharp: ratio, normal: 1, low }[c.now];
  c.back = 0; c.pace = createPace({ reach: 1, show: s => { c.now = s; shown.push(s); }, cost: () => { c.asked++; return takes(); }, back: () => c.back++ });
  c.run = secs => { for (let t = 0; t < secs;) { const dt = Math.ceil(takes() / (1000 / hz) - 1e-9) / hz; c.pace.tick(dt); t += dt; } return c; };
  return c;
}

test('a computer that can afford it draws sharper, before the curtain opens, and stays there', () => {
  const c = computer(2);
  c.pace.look();
  assert.equal(c.now, 'sharp');
  assert.deepEqual(c.run(60).shown, ['sharp']);
});

test('a weak computer never sees a sharp picture, and ends where it always did', () => {
  for (const [ms, end] of [[16, 'normal'], [45, 'low']]) {
    const c = computer(ms);
    c.pace.look(); c.run(30);
    assert.ok(!c.shown.includes('sharp') && c.now === end, `${ms} ms: ${c.shown}`);
    const asked = c.asked;
    c.pace.look(); c.pace.look();
    assert.equal(c.asked, asked, 'and it is not asked again at every door');
  }
});

test('one in the middle tries it once and takes it back before anybody sees it', () => {
  const c = computer(4.5, { ratio: 2.3 });
  c.pace.look();
  assert.equal(c.now, 'normal');
});

test('a place that is too much for a sharp picture gets a normal one within a few seconds', () => {
  const c = computer(2);
  c.pace.look(); c.ms = 12; c.run(4);
  assert.equal(c.now, 'normal');
  c.ms = 2; c.pace.look(); assert.equal(c.now, 'sharp', 'one more chance');
  c.ms = 12; c.run(4); c.ms = 2; c.pace.look();
  assert.equal(c.now, 'normal', 'and then it is left alone');
});

test('fewer lines that do not help are taken back, and what the player chose is left alone', () => {
  const c = computer(45, { low: .99 });
  c.run(20);
  assert.deepEqual([c.now, c.pace.settled], ['normal', true]);
  const d = computer(80);
  d.pace.reset('sharp'); d.pace.look(); d.run(20);
  assert.equal(d.now, 'sharp');
  d.pace.reset('low'); d.run(20); assert.equal(d.now, 'low');
  d.pace.reset('auto'); assert.equal(d.now, 'normal');
});

/* The game begins with «Καθαρή», and nobody has chosen it yet. */
const begun = (ms, o) => { const c = computer(ms, o); c.pace.reset('sharp', false); c.shown.length = 0; return c; };

test('the game begins with the sharp picture, also where it costs more than «Αυτόματη» would allow, and it stays', () => {
  for (const ms of [2, 5, 8]) {
    const c = begun(ms); c.pace.look(); c.run(60); c.pace.look();
    assert.deepEqual([c.now, c.shown, c.back], ['sharp', [], 0], `${ms} ms for a normal one`);
  }
});

test('from a weak computer the sharp picture is taken back before the curtain opens, and it ends where it always did', () => {
  for (const [ms, end] of [[16, 'normal'], [45, 'low']]) {
    const c = begun(ms); c.pace.look();
    assert.deepEqual([c.now, c.back], ['normal', 1], `${ms} ms`);
    c.run(30); c.pace.look(); c.run(10);
    assert.deepEqual([c.now, c.back, c.shown.includes('sharp')], [end, 1, false], `${ms} ms`);
  }
});

test('a computer that was only busy for a moment behind the curtain keeps it', () => {
  const c = begun(4), asks = [90, 8]; let i = 0;
  const pace = createPace({ show: s => c.shown.push(s), cost: () => asks[i++] ?? 8, back: () => c.back++ });
  pace.reset('sharp', false); c.shown.length = 0; pace.look();
  assert.deepEqual([pace.step, c.back, i], ['sharp', 0, 3], 'twice for the pixels, once for the distance');
});

test('where it does not run smoothly it is taken back only if fewer pixels help', () => {
  const c = begun(12); c.pace.look(); assert.equal(c.now, 'sharp');
  c.run(14); assert.deepEqual([c.now, c.back], ['normal', 1], '24 ms against 12');
  const d = begun(24, { ratio: 1.02 }); d.pace.look(); d.run(14);
  assert.deepEqual([d.now, d.back], ['sharp', 0], 'it was not the pixels');
  const shown = d.shown.length; d.run(60); assert.equal(d.shown.length, shown, 'and it does not go up and down for ever');
});

test('a minute with it says that the computer is well, and a second in which we hold it up ourselves says nothing', () => {
  const c = begun(4); let well = 0; const pace = createPace({ show() {}, cost: () => 8, back: () => c.back++, fine: () => well++ }); pace.reset('sharp', false);
  const run = (secs, dt) => { for (let t = 0; t < secs; t += dt) pace.tick(dt); };
  run(65, 1 / 60); assert.equal(well, 0); run(15, 1 / 60); assert.equal(well, 1); run(120, 1 / 60); assert.equal(well, 1, 'once');
  /* the book is made ready: five times a fifth of a second in which nothing is drawn (warm.js) */
  const slow = rests => { const p = createPace({ reach: 1, show() {}, cost: () => 8, back: () => c.back++ }), at = dt => p.tick(dt); p.reset('sharp', false); for (let t = 0; t < 2; t += 1 / 60) at(1 / 60); for (let k = 0; k < 5; k++) { if (rests) p.rest(1.5); at(.2); for (let t = 0; t < .4; t += 1 / 60) at(1 / 60); } for (let t = 0; t < 12; t += 1 / 60) at(1 / 60); return p.step; };
  assert.equal(slow(true), 'sharp'); const was = c.back; slow(false); assert.equal(c.back, was + 1, 'without it the sharp picture would have been taken back');
});

test('whoever chose the sharp picture himself keeps it, however slow it is', () => {
  const c = computer(60); c.pace.reset('sharp'); c.pace.look(); c.run(60);
  assert.deepEqual([c.now, c.back], ['sharp', 0]);
});

test('a drawn pixel is always a whole number of real ones, and «Καθαρή» is always sharper than «Κανονική»', () => {
  const lines = (w, h, n) => Math.round(h / whole(w, h, n));
  assert.deepEqual([360, 270, 540].map(n => lines(1920, 1080, n)), [360, 270, 540]);
  assert.deepEqual([360, 270].map(n => lines(1366, 768, n)), [384, 256], 'the two that were there before are what they were');
  assert.equal(whole(1170, 2532, 360), 4);
  for (const [w, h] of [[1920, 1080], [1366, 768], [1366, 650], [1536, 864], [2560, 1440], [3840, 2160], [1170, 2532], [2532, 1170]]) {
    const k = whole(w, h, 540);
    assert.ok(Number.isInteger(k) && k >= 1 && k < whole(w, h, 360), `${w}×${h}`);
  }
});

/* ---------- What lies over the world makes way for the pigeon ---------- */

test('what somebody says goes over the head of the player or beside it, by the shorter way', () => {
  const me = { l: 600, r: 680, t: 400, b: 700 }, out = {};
  assert.equal(aside({ l: 0, r: 100, t: 420, b: 460 }, me, 1280, 720, '', out), ''); assert.deepEqual(out, { x: 0, y: 0 });
  assert.equal(aside({ l: 560, r: 700, t: 380, b: 430 }, me, 1280, 720, '', out), 'up'); assert.equal(out.y, -30);
  assert.equal(aside({ l: 660, r: 800, t: 500, b: 560 }, me, 1280, 720, '', out), 'right'); assert.equal(out.x, 20);
  assert.equal(aside({ l: 570, r: 712, t: 500, b: 560 }, me, 1280, 720, 'right', out), 'right', 'it does not jump from side to side');
  assert.equal(aside({ l: 0, r: 1200, t: 5, b: 690 }, me, 1280, 720, '', out), '', 'where there is no room it stays');
});

test('where the pigeon is on the screen', () => {
  const lens = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -.2, 0], view = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], out = {};
  assert.equal(figure(view, lens, { x: 0, y: -1, z: -4 }, 1000, 1000, out), true);
  assert.ok(out.l < 500 && out.r > 500 && out.t < out.b && out.b === 625);
  assert.equal(figure(view, lens, { x: 0, y: -1, z: 4 }, 1000, 1000, out), false);
});

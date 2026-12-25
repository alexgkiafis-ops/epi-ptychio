import test from 'node:test';
import assert from 'node:assert/strict';
import { plumage, playerStyle, STYLES } from '../src/player/plumage.js';

test('every pigeon has a distinct combination, ordered feather shades and complete palettes', () => {
  const styles = new Set();
  for (let i = 0; i < STYLES; i++) {
    const look = plumage(i);
    styles.add(JSON.stringify(look));
    assert.deepEqual([look.coat.length, look.neck.length, look.accent.length], [6, 6, 7]);
    for (const colour of Object.values(look).flat()) assert.match(colour, /^#[0-9a-f]{6}$/);
    const brightness = look.coat.map(c => c.slice(1).match(/../g).reduce((s, v) => s + parseInt(v, 16), 0));
    assert.ok(brightness.every((v, k) => !k || v > brightness[k - 1]));
  }
  assert.equal(styles.size, STYLES);
  assert.deepEqual(plumage(-1), plumage(0));
  assert.deepEqual(plumage(STYLES), plumage(0));
});

test('one draw per profile, including style zero, with safe recovery from bad storage', () => {
  for (const raw of [null, '', '-1', 'NaN', '1.2', String(STYLES)]) {
    let stored = raw;
    const store = () => ({ getItem: () => stored, setItem: (_, value) => { stored = value; } });
    assert.equal(playerStyle(store, () => .99999), STYLES - 1);
    assert.equal(playerStyle(store, () => 0), STYLES - 1);
    stored = '0';
    assert.equal(playerStyle(store, () => .8), 0);
  }
  assert.equal(playerStyle(() => { throw Error('private'); }), 0);
  assert.equal(playerStyle(() => ({ getItem: () => null, setItem: () => { throw Error('full'); } })), 0);
});

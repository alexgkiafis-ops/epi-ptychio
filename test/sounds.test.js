/* Which sound is heard, when the game and a place have one of the same name. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { which } from '../src/audio/audio.js';
import { EFFECTS } from '../src/audio/effects.js';
import { EFFECTS as TOWN } from '../src/courses/k25/town/sounds.js';
import { EFFECTS as COAST } from '../src/courses/k25/coast/sounds.js';

test('his wings are wings in the town too, where a cuckoo clock has a little door of the same name (the user, 27/12/2026)', () => {
  assert.ok(TOWN.flap && TOWN.flap !== EFFECTS.flap && COAST.back !== EFFECTS.back, 'both have it');
  for (const [name, own] of [['flap', TOWN], ['back', COAST]]) { assert.equal(which(name, EFFECTS, own), EFFECTS[name]); assert.equal(which(name, EFFECTS, own, true), own[name]); }
  assert.equal(which('cuckoo', EFFECTS, TOWN), TOWN.cuckoo); assert.equal(which('jump', EFFECTS, TOWN, true), EFFECTS.jump); assert.equal(which('none', EFFECTS, undefined), undefined);
});
test('only what a place asks for is a sound of the place: his moves and the menu go another way', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /sound\(name, o\) \{ if \(!stage\.rushing\) audio\.play\(name, \{ \.\.\.o, place: true \}\); \}/); assert.match(main, /audio\.play\(e\.type, e\)/);
});

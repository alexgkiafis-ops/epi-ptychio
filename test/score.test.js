import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BAND, HAND, isDrum } from '../src/audio/band.js';
import { ROOM, createAudio } from '../src/audio/audio.js';
import { bounce, ensemble } from '../src/audio/bounce.js';
import { clashes, strays } from '../src/audio/ear.mjs';
import { EARLY, EFFECTS, LOUD, TUNED } from '../src/audio/effects.js';
import { INSTRUMENTS } from '../src/audio/instruments.js';
import { drone, latch, note, takes, thump } from '../src/audio/kit.js';
import { crest, heard, place as sits, weigh } from '../src/audio/measure.js';
import { createMusic } from '../src/audio/music.js';
import { chord, parse } from '../src/audio/notes.js';
import { MUSIC, level, piece } from '../src/audio/score.js';
import { FIRST, NAMES, makeVoice, mumbler, voice } from '../src/audio/voice.js';
import { COMMON, MOST, createWorkshop, forget, place, tidy } from '../src/audio/workshop.js';
import { BAR, LENGTH, SECTIONS, YARD, compose } from '../src/audio/yard.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), notes = compose();

/* ---------- The piece of the yard, written by hand ---------- */

test('yard: every bar is full and every note fits its instrument', () => {
  for (const s of SECTIONS) { assert.equal(s.chords.length, 8); for (const line of [s.bouzouki, s.flute]) if (line) { parse(line); assert.equal(line.split('|').length, 8, s.name); } }
  for (const n of notes) {
    assert.ok(n.t >= 0 && n.t < LENGTH && n.v > 0 && n.v <= 1, JSON.stringify(n));
    const { low, high } = BAND[n.i];
    if (low) assert.ok(n.n >= low && n.n <= high, `${n.i} at ${n.n}`);
  }
});

test('yard: the tune agrees with the chords', () => {
  /* On a strong beat: a note of the chord, or a leaning note that moves by step to one. */
  const wrong = [];
  let all = 0;
  for (const s of SECTIONS) for (const line of [s.bouzouki, s.flute]) if (line) parse(line).forEach((n, i, list) => {
    const tones = t => chord(s.chords[Math.floor(t / BAR) % 8]).tones, next = list[i + 1];
    if (n.t % 2) return;
    all++;
    if (tones(n.t).includes(n.n % 12) || (next && Math.abs(next.n - n.n) <= 2 && next.t - n.t <= 1.5 && tones(next.t).includes(next.n % 12))) return;
    wrong.push(`${s.name}, bar ${Math.floor(n.t / BAR) + 1}, beat ${n.t % BAR + 1}: ${n.n} over ${s.chords[Math.floor(n.t / BAR)]}`);
  });
  console.log(`# ${all - wrong.length} of ${all} strong beats explained by the harmony`);
  assert.deepEqual(wrong, []);
});

test('yard: no two parts grind against each other', () => {
  for (const together of [['lead', 'band'], ['lead', 'band', 'door'], ['inside']]) assert.deepEqual(clashes(YARD, together), []);
});

/* ---------- Pieces of the places ---------- */

const LINES = { 2: 'G4:2', 2.5: 'G4:2.5', 3: 'G4:3', 3.5: 'G4:3.5', 4: 'G4:4', 4.5: 'G4:4.5', 5: 'G4:5', 6: 'G4:6' };
const CHORDS = ['hold', 'broken', 'rolling', 'oompah', 'off', 'stabs', 'tremble', '1.3.5.8.'], BASS = ['slow', 'oompah', 'walk', 'drive', 'push', 'heart', '1..5..n.'], DRUMS = ['shaker', 'folk', 'kit', 'march', 'stomp', 'toms', 'tense', 'clock'];

test('piece: every ready way of playing fits every bar', () => {
  for (const bar of Object.keys(LINES).map(Number)) for (let k = 0; k < 8; k++) {
    const s = piece({ key: 'Gm', bar, parts: { A: { chords: 'Gm | Cm D7', tune: `${LINES[bar]} | ${LINES[bar]}` } }, form: 'A A', layers: { a: { tune: 'clarinet', chords: `guitar ${CHORDS[k]}`, bass: `bass ${BASS[k % 7]}`, drums: DRUMS[k] } } });
    assert.equal(s.length, bar * 4); assert.deepEqual(s.starts, [0, bar * 2]);
    for (const n of s.notes) {
      assert.ok(n.t >= 0 && n.t < s.length + .3 && n.d > 0 && n.v > 0 && n.v <= 1, `${bar} ${k} ${JSON.stringify(n)}`);
      if (!isDrum(n.i)) assert.ok(n.n >= BAND[n.i].low && n.n <= BAND[n.i].high, `${n.i} ${n.n}`);
    }
    for (const role of ['tune', 'chords', 'bass', 'drums']) assert.ok(s.notes.some(n => s.crew[n.p].role === role), `${bar}: nobody plays the ${role}`);
    /* Chords and bass only ever play what the chord allows. n leads to the next one, so it may not. */
    for (const n of s.notes) if (s.crew[n.p].role === 'chords') assert.ok(s.harmony.findLast(h => h.t <= n.t + .001).tones.includes(n.n % 12), `bar of ${bar}, ${CHORDS[k]}`);
    assert.deepEqual(structuredClone(s), s, 'plain data, so that a worker can send it');
  }
});

test('piece: whoever makes a mistake is told where', () => {
  const good = { key: 'Gm', parts: { A: { chords: 'Gm | D7', tune: 'G4:4 | F#4:4' } }, layers: { a: { tune: 'clarinet' } } }, bad = (change, says) => assert.throws(() => piece({ ...good, ...change }), says);
  piece(good);
  bad({ parts: { A: { chords: 'Gm | D7', tune: 'G4:4 | F#4:3' } } }, /Part A, tune\. Bar 2 has 3 beats and not 4/);
  bad({ parts: { A: { chords: 'Gm | D7', tune: 'G4:4' } } }, /2 bars of chords, but 1 bars of tune/);
  bad({ parts: { A: { chords: 'Gm | H7' } } }, /do not know the chord «H7»/);
  bad({ layers: { a: { tune: 'violin' } } }, /Layer a, tune: there is no instrument «violin»\. There are: bouzouki/);
  bad({ layers: { a: { tune: 'whistle' } } }, /plays from 67 to 91.*bar 2 asks for 66/);
  bad({ layers: { a: { chords: 'whistle hold' } } }, /does not play chords/);
  bad({ layers: { a: { chords: 'lute strumming' } } }, /do not know how to play «strumming»/);
  bad({ layers: { a: { drums: 'disco' } } }, /no beat «disco»/);
  bad({ layers: { a: { second: 'brass' } } }, /no part has a line called «second»/);
  bad({ form: 'A B' }, /part «B», and it has no chords/);
  bad({ bar: 7 }, /needs groups/);
});

test('piece: what rings on is stopped when it would clash, and a clash that was written is still found', () => {
  const parts = { A: { chords: 'Dm | Gm | A7 | Dm', tune: 'D4:1 F4:.5 A4:.5 D5:2 | Bb4:1 A4:.5 G4:.5 D4:2 | E4:1 G4:.5 Bb4:.5 A4:1 G4:1 | F4:1 E4:1 D4:2', second: 'A4:4 | A4:4 | A4:4 | A4:4' } }, make = layer => piece({ key: 'Dm', tempo: 130, parts, layers: { a: layer } });
  for (const i of Object.keys(BAND).filter(i => BAND[i].ring && BAND[i].hold)) {
    const up = BAND[i].low > 60 ? 12 : BAND[i].high < 74 ? -12 : 0, s = make({ tune: { play: i, up }, chords: `${i} broken` }), sung = s.notes.filter(n => n.p === 0), written = parse(parts.A.tune);
    assert.deepEqual([...strays(s), ...clashes(s)], [], i);
    sung.forEach((n, k) => assert.ok(n.d >= written[k].d - .001 && (n.fall === undefined || n.fall <= HAND), `${i}, note ${k}`));
  }
  const [d4, , a4, d5, bb4] = make({ tune: 'bells' }).notes;
  assert.ok(d4.d > 3 && !d4.fall && a4.d > 2, 'the notes of a chord ring into each other'); assert.ok(d5.d > 3); assert.deepEqual([bb4.d, bb4.fall], [1, HAND]);
  assert.match(clashes(make({ tune: 'santouri', second: 'strings' })).join(), /bar 2 beat 1: .*(Bb4.*A4|A4.*Bb4)/);
});

test('level: every layer comes out as loud as the yard', () => {
  const s = piece({ key: 'Am', tempo: 110, parts: { A: { chords: 'Am | Dm | E7 | Am', tune: 'E5:2 C5:2 | D5:1 F5:1 A5:2 | G#5:2 E5:2 | A5:4' } }, layers: { a: { tune: 'marimba', chords: 'guitar broken', bass: 'bass walk', drums: 'folk' }, b: { chords: 'organ hold' } } });
  const rate = 11025, band = ensemble(s.notes);
  level(s, band);
  for (const [name, aim] of [['a', MUSIC], ['b', MUSIC - 1]]) {
    const [L, R] = bounce(s, band, s.length * s.beat, { rate, loud: l => l === name ? s.layers[l].trim : 0 }), sum = [L, R].reduce((t, x) => t + weigh(x, rate).reduce((a, v) => a + v * v, 0), 0), loud = -.691 + 10 * Math.log10(sum / L.length);
    assert.ok(Math.abs(loud - aim) < 1.2, `${name}: ${loud.toFixed(1)} and not ${aim}`);
    assert.ok(Math.max(...L.map(Math.abs)) < 1, `${name} is distorted`);
  }
});

test('an instrument that holds a note has no click where it goes round', () => {
  for (const i of ['accordion', 'clarinet', 'brass', 'strings', 'organ', 'whistle']) {
    const [rate, make, keys] = INSTRUMENTS[i], x = make(keys[2]), a = Math.round(x.loop[0] * rate), n = Math.round(x.loop[1] * rate) - a, at = k => x[a + (k % n + n) % n], bend = k => Math.abs(at(k + 1) - 2 * at(k) + at(k - 1));
    let usual = 0; for (let k = 8; k < n - 8; k++) usual = Math.max(usual, bend(k));
    assert.ok(Math.max(...[-2, -1, 0, 1, 2].map(bend)) <= usual * 1.1, i);
  }
  assert.deepEqual(Object.keys(BAND).sort(), Object.keys(INSTRUMENTS).sort());
});

test('the notes of the kit have the pitch they say', () => {
  for (const [i, n, hz] of [['marimba', 'D4', 293.7], ['whistle', 'D5', 587.3]]) { const x = note(i, n), { centre } = sits(x); assert.ok(Math.abs(centre / hz - 1) < .06, `${i} ${n}: ${centre} Hz`); assert.ok(Math.abs(x.at(-1)) < .001); }
  const [rate, x] = drone('organ', 'D3'); assert.ok(rate < 44100 && x.length > rate / 2);
  assert.throws(() => drone('marimba', 'D3'), /cannot hold a note/); assert.throws(() => note('kazoo', 'D3'), /no instrument «kazoo»/); assert.throws(() => note('marimba', 'H3'), /not a note/);
});

/* ---------- Voices ---------- */

test('voices: enough creatures, each with its own, and any name gets one', () => {
  assert.ok(NAMES.length >= 21); assert.equal(FIRST.length, 5);
  assert.equal(new Set(NAMES.map(n => JSON.stringify([voice(n).f, voice(n).size, voice(n).speed]))).size, NAMES.length);
  assert.deepEqual(voice('Κάποιος που δεν υπάρχει'), voice('Κάποιος που δεν υπάρχει'));
  assert.ok(voice({ like: 'frog', pitch: 2 }).f > 1.9 * voice('frog').f); assert.notEqual(voice({ like: 'frog', pitch: 2 }).id, voice('frog').id);
  const vowels = makeVoice(voice('owl'), 3); assert.deepEqual(Object.keys(vowels), ['a', 'e', 'i', 'o', 'u']);
  for (const x of Object.values(vowels)) assert.ok(heard(x).loud > -40 && x.every(Number.isFinite));
  const say = mumbler(), v = voice('door'), out = [...'Καλημέρα.'].map((c, i) => say(c, v, i ? .2 : 9)).filter(Boolean);
  assert.ok(out.length >= 3 && out.every(s => s.hiss || s.rate > .4 && s.rate < 2.5));
});

/* ---------- Effects, of everybody and of the places ---------- */

test('effects: each one can be heard, starts at once and ends quietly', () => {
  assert.deepEqual(Object.keys(EFFECTS).filter(n => !(n in LOUD)), []); assert.deepEqual([...EARLY, ...TUNED].filter(n => !(n in EFFECTS)), []);
  for (const [name, make] of Object.entries(EFFECTS)) {
    if (name === 'scooter') continue;   /* it comes from far away, slowly */
    const x = make()[0], peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(Number.isFinite(peak) && peak > .05 && peak <= 1, `${name}: peak ${peak}`);
    assert.ok(x.findIndex(v => Math.abs(v) > peak * .04) < .03 * 44100, `${name} starts late`);
    assert.ok(Math.abs(x.at(-1)) < peak * .02, `${name} is cut off`);
  }
});

test('tidy: what comes in crooked goes out straight', () => {
  const x = tidy(new Float32Array(44100).map((_, i) => i < 9000 ? .3 + .5 * Math.sin(i / 20) : 0));
  assert.ok(x[0] === 0 && Math.abs(x.at(-1)) < .01);
  assert.throws(() => tidy(new Float32Array(100)), /silent/); assert.throws(() => tidy(new Float32Array(100).fill(NaN)), /not numbers/); assert.throws(() => tidy(undefined), /tape/);
});

test('the effects of a place: a knock is as loud as a hum, and no tip reaches the limiter', () => {
  const EFFECTS = { hum: () => note('organ', 'A4', .6), knock: () => takes(3, k => thump(190 + 9 * k, .1, k)), key: () => latch(1), blow: () => thump(90, .4, 2) }, out = {};
  for (const [kind, name, , , x, more] of place('t', { EFFECTS, LOUD: { key: .6, blow: 1.4 } })) if (kind === 't') (out[name] ??= []).push([x, more.loud]);
  assert.equal(Object.keys(out).length, 4);
  for (const [name, list] of Object.entries(out)) {
    const loud = list.reduce((s, [x]) => s + heard(x).loud, 0) / list.length, tip = Math.max(...list.map(([x, l]) => crest(x) * l));
    /* The slider for effects is at .8 at first, and the limiter begins at -5 dB. */
    assert.ok(Math.abs(loud - COMMON) < .5, `${name}: ${loud.toFixed(1)} LUFS`); assert.ok(tip * .8 ** 2 < 10 ** (-5 / 20), `${name}: a tip of ${tip.toFixed(2)}`);
  }
});

test('the workshop: what is asked for goes first, and one bad sound does not stop the rest', async () => {
  let over = false;
  const out = [], files = { '../courses/x/sounds.js': async () => ({ EFFECTS: { good: () => new Float32Array(4000).map((_, i) => Math.sin(i / 9)), bad: () => new Float32Array(9) } }) };
  await new Promise(done => {
    const shop = createWorkshop(item => { out.push(item); if (item[0] === 'done' || out.length > 60) { over = true; done(); } }, () => new Promise(r => { if (!over) setImmediate(r); }), files);
    shop.ask(['place', 'courses/x/sounds.js']); shop.ask(['place', 'courses/y/sounds.js']);
  });
  assert.ok(out.length < 12, `it came after ${out.length} other things`);
  assert.ok(out.some(i => i[0] === 'courses/x/sounds.js' && i[1] === 'good')); assert.ok(out.some(i => i[0] === 'fault' && /EFFECTS\.bad: it is silent/.test(i[2]))); assert.ok(out.some(i => i[0] === 'fault' && i[1] === 'courses/y/sounds.js' && i[3]));
});

test('the workshop: what nobody waits for is made with rests, and a place that asks ends the rest', async () => {
  const files = { '../courses/x/sounds.js': async () => ({ EFFECTS: { good: () => new Float32Array(4000).map((_, i) => Math.sin(i / 9)) } }) };
  let shop, asked = 0, over = false, last = 0;
  const from = performance.now();
  await new Promise(done => {
    shop = createWorkshop(item => {
      /* step-wood is the first of the late ones: everything before it was made without a pause. */
      if (item[1] === 'peck' && !asked) { asked = performance.now(); shop.ask(['place', 'courses/x/sounds.js']); }
      if (item[0] === 'done') { over = true; last = performance.now(); done(); }
    }, () => new Promise(r => { if (!over) setImmediate(r); }), files);
  });
  assert.ok(asked > from && last - asked < 400, `${Math.round(last - asked)} ms after it was asked for`);
});

test('the workshop: an award and a rescue are made only after the first place, and behind its own sounds', async () => {
  const out = [], file = async () => ({ EFFECTS: { good: () => new Float32Array(4000).map((_, i) => Math.sin(i / 9)) } }), files = { '../courses/x/sounds.js': file, '../courses/y/sounds.js': file };
  let over = false, yard = 0;
  await new Promise(done => {
    const shop = createWorkshop(item => {
      out.push(item[0] === 'effects' ? item[1] : item[0]);
      /* It has nothing left to do for the yard. Long enough to begin something else, and then a place asks. */
      if (item[0] === 'whole') setTimeout(() => { yard = out.length; shop.ask(['place', 'courses/x/sounds.js']); }, 50);
      if (item[1] === 'award') { over = true; done(); }
    }, () => new Promise(r => { if (!over) setImmediate(r); }), files, (ms, next) => { if (!over) setImmediate(next); return next; });
    /* The yard has a few sounds of its own. */
    shop.ask(['place', 'courses/y/sounds.js', true]);
  });
  assert.equal(out[yard - 1], 'whole', 'the yard does not pay for them');
  assert.ok(out.lastIndexOf('done') > yard && out.lastIndexOf('done') < out.indexOf('award'));
});

test('the workshop: two places at once share an instrument and a piece', async () => {
  const SCORE = piece({ key: 'Am', parts: { A: { chords: 'Am | Dm | E7 | Am' } }, layers: { a: { chords: 'marimba hold' } } }), out = [];
  let over = false, shop;
  await new Promise(done => {
    let n = 0;
    shop = createWorkshop(item => {
      out.push(item);
      /* The second one arrives in the middle of the instrument that both of them need. */
      if (item[0] === 'band' && item[1] === 'marimba' && !n++) shop.ask(['place', 'courses/b/sounds.js']);
      if (out.filter(i => i[0] === 'done').length === 2) { over = true; done(); }
    }, () => new Promise(r => { if (!over) setImmediate(r); }), { '../courses/a/sounds.js': async () => ({ SCORE }), '../courses/b/sounds.js': async () => ({ SCORE }) });
    shop.ask(['place', 'courses/a/sounds.js']);
  });
  const keys = out.filter(i => i[0] === 'band' && i[1] === 'marimba').map(i => i[2]), scores = out.filter(i => i[0] === 'score').map(i => i[2]);
  assert.deepEqual(keys, INSTRUMENTS.marimba[2]); assert.equal(scores.length, 2); assert.equal(scores[0].id, scores[1].id); assert.equal(scores[0].layers.a.trim, scores[1].layers.a.trim);
});

test('what two places share is made once, and goes when the last of them does', () => {
  const door = () => thump(190, .1, 1), hall = () => thump(90, .2, 2), hum = () => note('organ', 'A4', .6), SCORE = piece({ key: 'Am', parts: { A: { chords: 'Am | Dm | E7 | Am' } }, layers: { a: { chords: 'marimba hold', bass: 'bass walk' } } });
  const made = { pulses: {}, loops: new Set(), twins: new Map(), users: new Map() }, make = (file, m) => [...place(file, m, made)], kinds = list => list.map(([kind, name, k]) => kind === 'as' ? `${k.name} as ${k.of} ${k.as}` : kind === 'band' || kind === 'loops' ? kind : `${kind} ${name}`);
  const AIR = { beds: ['hum', 'fire', 'room'] }, LOOPS = { hum };
  assert.deepEqual([...new Set(kinds(make('a', { EFFECTS: { door, twin: door }, AIR, LOOPS, SCORE })))], ['place a', 'a door', 'twin as a door', 'loops', 'band', 'score a', 'done a']);
  const second = make('b', { EFFECTS: { door, soft: door, hall }, LOUD: { door: 1.3, soft: .5 }, AIR, LOOPS, SCORE });
  /* Louder is the same sound. Softer is rounded in another way. */
  assert.deepEqual(kinds(second), ['place b', 'door as a door', 'b soft', 'b hall', 'score b', 'done b']);
  assert.equal(second[1][2].loud, 1.3); assert.deepEqual(second[0][2].air.beds.map(b => b.loop), ['a hum', 'fire', 'room']);
  /* The first one leaves. Whoever comes now finds the sound where it still is. */
  assert.deepEqual(forget('a', made), ['gone', 'a', { loops: [], band: [] }]);
  assert.deepEqual(kinds(make('c', { EFFECTS: { door } })), ['place c', 'door as b door', 'done c']);
  /* The bass and the room belong to the yard. */
  assert.deepEqual(forget('b', made), ['gone', 'b', { loops: ['a hum', 'fire'], band: ['marimba'] }]); forget('c', made);
  assert.ok(!made.twins.size && !made.users.size && !made.pulses.marimba && made.pulses.bass);
  assert.deepEqual([...new Set(kinds(make('a', { EFFECTS: { door }, AIR, LOOPS, SCORE })))], ['place a', 'a door', 'loops', 'band', 'score a', 'done a']);
});

test('a place says how far its sounds carry, and that it says so of sounds it has', () => {
  const door = () => thump(190, .1, 1), made = { pulses: {}, loops: new Set(), twins: new Map(), users: new Map() }, first = [...place('a', { EFFECTS: { door, key: () => latch(1) }, FAR: { door: 18 } }, made)];
  assert.deepEqual(first.filter(i => i[0] === 'a').map(i => [i[1], i[5].far]), [['door', 18], ['key', undefined]]);
  const second = [...place('b', { EFFECTS: { gate: door }, FAR: { gate: 30, wall: 9 } }, made)]; assert.equal(second[1][2].far, 30, 'also of one that is lent'); assert.match(second[0][2].trouble.join(), /FAR has «wall», which is not in EFFECTS/);
});

test('audio: the workshop waits for the first picture, and places left long ago are let go', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = [], shops = [], was = { Worker: globalThis.Worker, AudioBuffer: globalThis.AudioBuffer };
  Object.assign(globalThis, {
    Worker: class { constructor() { shops.push(this); } postMessage(m) { sent.push(m.join(' ')); } },
    AudioBuffer: class { constructor(o) { this.length = o.length; this.numberOfChannels = o.numberOfChannels; } copyToChannel() {} }
  });
  t.after(() => Object.assign(globalThis, was));
  const audio = createAudio(), { shelves } = audio.parts, say = (...item) => shops[0].onmessage({ data: item });
  audio.place('/src/courses/x/a/sounds.js'); audio.listen(0, 0, 0);
  assert.equal(shops.length, 0, 'the first picture is not there yet');
  audio.listen(0, 0, 0); audio.listen(0, 0, 0);
  assert.equal(shops.length, 1); assert.deepEqual(sent, ['place courses/x/a/sounds.js true'], 'and what was asked for meanwhile is not lost');
  /* Each place weighs a little less than half of what may stay. */
  const file = n => `courses/x/${n}/sounds.js`, mine = { length: ROOM / 4 * .45, byteLength: 0 };
  const go = (n, lent) => { audio.place('/src/' + file(n)); say('place', file(n), { air: null, music: false, trouble: [] }); say(file(n), 'own', 0, 44100, mine, { loud: 1 }); if (lent) say('as', file(n), { name: 'bell', of: file(lent), as: 'own', loud: .5 }); say('done', file(n)); t.mock.timers.tick(60000); };
  go('a'); go('b', 'a');
  assert.equal(sent.length, 2); assert.equal(shelves[file('b')].bell[0].buffer, shelves[file('a')].own[0].buffer); assert.equal(shelves[file('b')].bell[0].loud, .5);
  go('c');
  assert.equal(sent.at(-1), 'forget ' + file('a')); assert.ok(shelves[file('a')], 'until the workshop knows');
  say('gone', file('a'), { loops: [], band: [] });
  assert.ok(!shelves[file('a')] && shelves[file('b')].bell[0].buffer);
  audio.place(null); t.mock.timers.tick(60000);
  assert.equal(sent.at(-1), 'forget ' + file('b'), 'a still has its sound inside b, and that weighs too');
  audio.place('/src/' + file('a'));
  assert.equal(sent.at(-1), `place ${file('a')} false`, 'made again for whoever comes back');
});

test('music: a change of piece leaves out what has not been made yet', t => {
  /* A context that only keeps the time. Whatever else is asked of it answers with itself. */
  const played = [], still = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : still, set: () => true, apply: () => still }), NODES = ['StereoPannerNode', 'AudioBufferSourceNode', 'GainNode'], was = NODES.map(n => globalThis[n]);
  for (const n of NODES) globalThis[n] = function (_, o) { if (o.buffer) played.push(o.buffer.name); return still; };
  t.after(() => NODES.forEach((n, i) => { globalThis[n] = was[i]; }));
  const ctx = { currentTime: 0, createGain: () => still }, param = { value: 0, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelAndHoldAtTime() {} }, mixer = { channel: () => ({ in: still, level: param, close() {} }), stepBack() {} };
  const band = {}, make = (...names) => { for (const name of names) band[name] = Object.assign([{ key: 60, buffer: { name, duration: 2 } }], { full: true }); }, music = createMusic(ctx, mixer, band), run = secs => { for (const end = ctx.currentTime + secs; ctx.currentTime < end; ctx.currentTime += .1) music.tick(); };
  const next = piece({ name: 'next', key: 'Am', parts: { A: { chords: 'Am | Dm | E7 | Am', tune: 'E5:4 | D5:4 | B4:4 | A4:4' } }, layers: { a: { tune: 'clarinet', drums: 'folk' } } });
  music.set('yard'); run(1);
  assert.equal(music.beat, null, 'nothing to play with yet');
  make('bouzouki', 'guitar', 'bass', 'doum', 'tek', 'shaker', 'flute'); run(3);
  assert.ok(music.beat.at > 0 && played.includes('bouzouki'), 'the yard does not wait for the choir behind the door');
  music.play(next); music.set('inside'); run(1);
  assert.equal(music.piece, 'yard');
  make(...new Set(next.notes.map(n => n.i))); played.length = 0; run(4);
  assert.equal(music.piece, 'next'); assert.ok(played.includes('clarinet') && !played.includes('swell'));
  make('swell', 'timpani', 'crash'); band.celesta = [{ key: 60, buffer: { name: 'celesta', duration: 2 } }]; played.length = 0;
  music.play(null); music.set('yard'); run(4);
  assert.ok(music.piece === 'yard' && played.includes('swell') && played.includes('timpani'));
  music.set('inside'); run(4);
  assert.ok(!played.includes('celesta'), 'half an instrument is none');
  /* All regions say 'silence', because they do not want the classroom's music. Their own is heard all the same, from the start and by itself */
  music.play(next); music.set('silence'); played.length = 0; run(4);
  assert.ok(music.piece === 'next' && played.includes('clarinet') && music.beat); music.layer('a', 0, .1); run(1); played.length = 0; run(3); assert.deepEqual(played, [], 'silent only when a hand turns it down');
  music.play(null); music.set('silence'); played.length = 0; run(4);
  assert.ok(!played.length && music.beat === null, 'a place without music of its own is silent');
});

/** Everything a sounds.js brings, without the instruments. */
function sound(name, m) {
  let bytes = 0;
  const trouble = [...place(name, { ...m, SCORE: null })].map(i => { bytes += i[4]?.byteLength ?? 0; return i; }).flatMap(([kind, , what]) => kind === 'fault' ? [what] : kind === 'place' ? what.trouble : []);
  assert.deepEqual(trouble, [], name);
  assert.ok(bytes < MOST * 2 ** 20, `${name} weighs ${(bytes / 2 ** 20).toFixed(1)} MB. At most ${MOST}, for the phones: fewer takes, or shorter ones`);
  if (m.SCORE) { assert.ok(m.SCORE.length * m.SCORE.beat >= 8, `${name}: the music is over before it starts`); for (const t of [...strays(m.SCORE), ...clashes(m.SCORE)]) console.log(`# ${name}: ${t}`); }
}
const courses = join(ROOT, 'src/courses');
for (const file of existsSync(courses) ? readdirSync(courses, { recursive: true }).filter(f => /(^|[\\/])sounds\.js$/.test(f)) : [])
  test(`the sounds of ${file}`, async () => sound(file, await import(pathToFileURL(join(courses, file)))));

test('the example of docs/sound.md works as it is written there', async () => {
  const code = readFileSync(join(ROOT, 'docs/sound.md'), 'utf8').match(/```js\n(\/\*[^\n]*sounds\.js[\s\S]*?)```/)[1];
  const m = await import('data:text/javascript,' + encodeURIComponent(code.replaceAll(/'(?:\.\.\/)+audio\//g, `'${pathToFileURL(join(ROOT, 'src/audio'))}/`)));
  assert.ok(m.EFFECTS && m.SCORE && m.AIR); sound('docs/sound.md', m);
  assert.deepEqual([...strays(m.SCORE), ...clashes(m.SCORE)], []);
});

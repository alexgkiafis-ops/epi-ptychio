/* The tune of the country (src/courses/k25/land/theme.js): one can sing it, it is the same in every region, and it goes home only when the sun sets. And whatever a piece of a region says
   has a sound. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EFFECTS as COMMON } from '../src/audio/effects.js';
import { fourier } from '../src/audio/measure.js';
import { chord, parse } from '../src/audio/notes.js';
import { piece } from '../src/audio/score.js';
import { NOTES, chords, theme, under } from '../src/courses/k25/land/theme.js';

const K25 = fileURLToPath(new URL('../src/courses/k25/', import.meta.url)), sounds = place => import(pathToFileURL(join(K25, place, 'sounds.js')));
const D = 2, E = 4, pc = n => n % 12, bars = text => text.split(' | ');

test('the tune: eight bars that anybody can sing, and the answer is a note that the question never touched', () => {
  const [last, ...rest] = [...NOTES].reverse(), asks = NOTES.filter(a => a.bar === 7);
  assert.deepEqual([pc(last.n), last.t, last.bar], [D, 28, 8]); assert.equal(pc(rest[0].n), E); assert.ok(asks.every(a => pc(a.n) !== D));
  assert.deepEqual(asks.map(a => [a.n, a.d]), NOTES.filter(a => a.bar === 2).map(a => [a.n, a.d]), 'it asks the same twice');
  const all = NOTES.map(a => a.n); assert.ok(Math.max(...all) - Math.min(...all) <= 12, 'no wider than an octave');
  assert.ok(all.every(n => [2, 4, 6, 7, 9, 11, 0].includes(pc(n))), 'D, with the C natural of the islands'); assert.ok(all.some(n => pc(n) === 0));
  /* Bars 1-2, 3-6 and 7-8 are sung in one breath each: no leap in them is wider than a fourth */
  const breath = a => a.bar < 3 ? 0 : a.bar < 7 ? 1 : 2; NOTES.forEach((a, i) => { const b = NOTES[i + 1]; if (b && breath(a) === breath(b)) assert.ok(Math.abs(a.n - b.n) <= 5, `bar ${a.bar}`); });
});

test('the tune as others use it: it stops before the end, each piece of it stops on the E, and it fits its chords', () => {
  for (const how of [{}, { up: -12 }, { slow: 2 }, { slow: 2, up: 12 }]) {
    const slow = how.slow ?? 1, sung = parse(theme(how)), n = 8 * slow;
    for (const text of [theme(how), under(how), chords(how)]) assert.equal(bars(text).length, n);
    assert.equal(pc(sung.at(-1).n), E); assert.ok(sung.at(-1).t + sung.at(-1).d <= 28 * slow + .001);
    assert.ok(!chord(bars(chords(how)).at(-1)).tones.includes(D)); assert.ok(parse(under(how)).filter(a => a.t >= 28 * slow).every(a => pc(a.n) !== D), 'nobody under it gives the answer away');
    /* On the first and the third beat of its bars the tune is in the chord */
    const tones = t => { const list = bars(chords(how))[Math.floor(t / 4)].split(' '); return chord(list[Math.floor(t % 4 * list.length / 4)]).tones; };
    for (const a of sung) if (a.t / slow % 2 === 0) assert.ok(tones(a.t).includes(pc(a.n)), `beat ${a.t}`);
  }
  for (const some of [[1, 2], [3, 4], [5, 6, 7]]) assert.equal(pc(parse(theme({ bars: some })).at(-1).n), E, some.join());
  assert.deepEqual([pc(parse(theme({ whole: true })).at(-1).n), bars(chords({ whole: true })).at(-1)], [D, 'D']);
  piece({ key: 'D', parts: { T: { chords: chords(), home: theme(), second: under() } }, layers: { calm: { home: 'clarinet', second: 'strings', chords: 'lute broken' } } });
});

/** Where the tune is heard in a piece: { from (beat), slow, own (its notes) }… line: what it is called there */
function heardIn(score, line) {
  const own = score.notes.filter(n => score.crew[n.p].role === line), found = [];
  for (const slow of [1, 2]) for (const from of score.starts) {
    const want = NOTES.filter(a => a.bar < 8), fits = up => want.every(a => own.some(n => Math.abs(n.t - from - a.t * slow) < .01 && n.n === a.n + up));
    const up = [0, -12, 12].find(fits); if (up !== undefined) found.push({ from, slow, up, own });
  }
  return found;
}

const REGIONS = { coast: ['home', 1], plain: ['home', 1], mountain: ['tune', 1], plateau: ['tune', 1] };
for (const [place, [line, times]] of Object.entries(REGIONS)) test(`the tune in ${place}: it is there, and nobody has its last note`, async () => {
  const { SCORE: s } = await sounds(place), there = heardIn(s, line);
  assert.equal(there.length, times);
  for (const { from, slow, own } of there) {
    const due = from + 28 * slow, near = n => n.t > due - .01 && n.t < due + 2 * slow;
    assert.ok(!own.some(near), 'it stops before the end');
    /* Whoever has a line of his own in any layer. Somebody who holds one note all the time (an ison) gives nothing away */
    s.crew.forEach((c, p) => { if (c.kind !== 'tune' && c.kind !== 'line') return; const list = s.notes.filter(n => n.p === p); if (new Set(list.map(n => n.n)).size > 1) assert.ok(!list.some(n => near(n) && pc(n.n) === D), `${c.layer}/${c.role} has the D that is missing`); });
    assert.ok(!s.harmony.findLast(h => h.t <= due + .001).tones.includes(D), 'and the chord there has none');
  }
});

test('the tune in village and plain is seldom and does not make the music more: the parts that were there are the same, and it has a quiet one to itself', async () => {
  for (const [place, layer, seldom] of [['coast', 'calm', 120], ['plain', 'train', 80]]) {
    const { SCORE: s } = await sounds(place), [{ from }] = heardIn(s, 'home'), tune = s.notes.filter(n => s.crew[n.p].layer === 'calm' && s.crew[n.p].role === 'tune'), to = s.starts.find(b => b > from) ?? s.length;
    assert.ok(s.length * s.beat > seldom, place); assert.ok(s.notes.filter(n => s.crew[n.p].role === 'home').every(n => n.l === layer && n.t >= from && n.t < to));
    /* The instrument that has the tune of the region is nearly silent then */
    const busy = (a, b) => tune.filter(n => n.t >= a && n.t < b).reduce((sum, n) => sum + n.d, 0) / (b - a), [first] = s.starts.slice(1); assert.ok(busy(from, to) < .5 * busy(0, first), `${place}: ${busy(from, to).toFixed(2)} and ${busy(0, first).toFixed(2)}`);
  }
});

test('the tower: few notes and nobody to play them with. After the sunset all of it, and three have the last note at once', async () => {
  const { SCORE: s } = await sounds('tower'), of = (...layers) => s.notes.filter(n => layers.includes(n.l)), sung = l => l.filter(n => ['tune', 'line'].includes(s.crew[n.p].kind));
  assert.ok(of('high').every(n => n.i === 'clarinet')); assert.ok(of('high').length * 2 < NOTES.length * 2 && of('high', 'lamp').length < NOTES.length * 2);
  /* What each of them says ends on the E */
  for (const layer of ['high', 'lamp']) { const list = of(layer); list.forEach((n, i) => { const next = list[i + 1]; if (!next || next.t - n.t > 6) assert.equal(pc(n.n), E, `${layer}, beat ${n.t}`); }); }
  const { starts } = s;
  for (const from of starts) { const home = sung(of('high', 'lamp', 'whole')).filter(n => Math.abs(n.t - from - 28) < .05); assert.deepEqual(home.map(n => n.i).sort(), ['clarinet', 'flute', 'santouri']); assert.ok(home.every(n => pc(n.n) === D && n.l === 'whole')); assert.ok(s.harmony.findLast(h => h.t <= from + 28.001).tones.includes(D)); }
});

test('the sunset: the question once more, and then the D', async () => {
  const { EFFECTS } = await sounds('tower'), x = EFFECTS.sunset(), N = 16384, RATE = 44100;
  const strong = (t, midi) => { const re = new Float64Array(N), im = new Float64Array(N), k = Math.round(440 * 2 ** ((midi - 69) / 12) * N / RATE); for (let i = 0; i < N; i++) re[i] = (x[Math.round(t * RATE) + i] ?? 0) * (.5 - .5 * Math.cos(2 * Math.PI * i / N)); fourier(re, im); return Math.max(...[-1, 0, 1].map(d => Math.hypot(re[k + d], im[k + d]))); };
  assert.ok(strong(1.05, 78) > 4 * strong(1.05, 74), 'F sharp'); assert.ok(strong(2.4, 76) > 4 * strong(2.4, 74), 'E, and no D yet'); assert.ok(strong(3.7, 74) > 4 * strong(3.7, 76), 'D'); assert.ok(strong(6.5, 74) > 4 * strong(6.5, 76), 'and it stays');
});

/* ---------- What the pieces of a region say ---------- */

/** Every name in heard('…') of the files of a place, also heard(yes ? 'a' : 'b'). index.js is not a piece: it only passes them on */
const saysIn = place => { const dir = join(K25, place), out = {}; for (const f of readdirSync(dir).filter(f => f.endsWith('.js') && !['sounds.js', 'index.js'].includes(f))) for (const m of readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\bheard\(([^()]*?'[^()]*?)[,)]/g)) for (const [, name] of m[1].matchAll(/'([\w-]+)'/g)) (out[name] ??= []).push(f); return out; };
/** const HEARD = { roll: 'wagon' } of its index.js: what the flow calls otherwise */
const calls = place => { const m = readFileSync(join(K25, place, 'index.js'), 'utf8').match(/const HEARD = \{([^}]*)\}/); return Object.fromEntries([...(m?.[1] ?? '').matchAll(/'?([\w-]+)'?:\s*'([\w-]+)'/g)].map(([, a, b]) => [a, b])); };

for (const place of readdirSync(K25).filter(p => existsSync(join(K25, p, 'sounds.js')) && existsSync(join(K25, p, 'index.js')))) test(`${place}: whatever its pieces say has a sound`, async () => {
  const { EFFECTS = {} } = await sounds(place), says = saysIn(place), HEARD = calls(place);
  assert.deepEqual(Object.entries(says).filter(([n]) => !((HEARD[n] ?? n) in EFFECTS) && !((HEARD[n] ?? n) in COMMON)).map(([n, f]) => `${n} (${f})`), []);
  /* The wagonette of the mountain and the lantern of a machine have the same word for two things */
  if (place === 'mountain' && says.roll?.includes('yard.js')) assert.equal(HEARD.roll, 'wagon', "mountain/index.js: HEARD = { roll: 'wagon' }, or the wagonette sounds like a lantern (sounds.js)");
});

test('the mountain: its four letters are the first four notes of the tune, the word of its bridge ends where the tune stops, and every sack is a step higher than the one it falls onto', async () => {
  const { EFFECTS } = await sounds('mountain'), N = 32768, RATE = 44100, hz = n => 440 * 2 ** ((n - 69) / 12);
  /** Which of these notes is the strongest in a sound */
  const sings = (name, notes) => { const x = [EFFECTS[name]()].flat()[0], re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < Math.min(N, x.length); i++) re[i] = x[i]; fourier(re, im); const at = n => { const k = Math.round(hz(n) * N / RATE); return Math.max(...[-2, -1, 0, 1, 2].map(d => Math.hypot(re[k + d], im[k + d]))); }; return notes.reduce((a, b) => at(b) > at(a) ? b : a); };
  const all = Array.from({ length: 30 }, (_, i) => 52 + i), letters = Object.fromEntries([...'abcd'].map(l => [l, sings(l, all)]));
  assert.deepEqual([...'abdc'].map(l => pc(letters[l])), NOTES.slice(0, 4).map(a => pc(a.n))); assert.equal(pc(letters['aaadddbbbbbcc'.at(-1)]), E);
  const steps = [50, 52, 54, 55, 57, 59, 60, 62]; assert.deepEqual(steps.map((_, i) => sings(`sack-${i + 1}`, steps)), steps);
});

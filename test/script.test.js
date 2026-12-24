/* docs/script.md is what is said from the yard to the first sheet, word for word: every line, goal, want and why of the files that say it stands there, and every line that
   stands there is in one of them. Whoever changes a word changes it in both. Not asked here: the tolls (TOLLS: it can go once all of their words are in the document, but
   not the cut at «Κανονικά διόδια», for some of those lines are put together by functions), the end of the story, which the document does not reach, and what the yard
   says of doors, van and guard, which it leaves as it was. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { GRANNY } from '../src/content/talk.js';
import { LECTURE, TEXT, WANTS } from '../src/courses/k25/class/lines.js';
import { SEATS, boardSays } from '../src/courses/k25/class/seats.js';
import * as COAST from '../src/courses/k25/coast/lines.js';
import { LIGHT, goal } from '../src/courses/k25/coast/play.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
/** One line of text, without what makes it bold, and with the same letters and circles wherever the document has one for all of them. */
const even = t => t.replace(/[*_]/g, '').replace(/\s+/g, ' ').replace(' (Esc)', '').replace(/Λέξη [ab]+: ανέβα στο βέλος [ab]/g, 'Λέξη b: ανέβα στο βέλος b').trim();
const DOC = read('docs/script.md'), SCRIPT = even(DOC.replace(/\n> /g, '\n')), stands = t => assert.ok(SCRIPT.includes(even(t)), `not in docs/script.md: ${t}`);
const all = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(all) : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];

/* What is said, asked and wanted at the tolls, by its name in coast/lines.js. */
const TOLLS = /^(ARROWS|toll|start|final|fani|free|pay)/i, rest = o => Object.fromEntries(Object.entries(o).filter(([k]) => !TOLLS.test(k)));
const LINES = { ...rest(COAST), TASK: rest(COAST.TASK), IDLE: rest(COAST.IDLE), TURN: COAST.TURN }, { end, title, verb, bag, stripes, ...YARD } = GRANNY, { pass, chair, professor, ...CLASS } = TEXT, { board, exam, ...WANTED } = WANTS;
const life = read('src/courses/k25/coast/life.js'), village = [...life.slice(life.indexOf('const SAY'), life.indexOf('export function')).matchAll(/'([^']+[.!])'/g)].map(m => m[1]);
const said = [...all([LINES, YARD, CLASS, WANTED, LECTURE, SEATS.map(s => s.line), boardSays(false).map(l => l.text)]).filter(t => /[α-ω]/i.test(t)), ...village,
  LINES.WALK.own.after('…')[0], LINES.ASTRAY.no('…'), LINES.ASTRAY.letter('a', 'b'), LINES.ASTRAY.away('Κλειδωμένο'), LINES.ASTRAY.disc('Κλειδωμένο')];

test('every line that is said stands in the script', () => {
  assert.ok(said.length > 150 && village.length === 5);
  for (const t of said) if (!['granny', 'fani'].includes(t) && !COAST.TELESCOPE.some(s => s.at === t)) stands(t);
});

test('and every line of the script is said by somebody', () => {
  /** The «…» of a line of the document, each with those inside it. */
  const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
  const [, ...parts] = DOC.split('\n---\n'), mine = parts.map(p => p.split('\n**Κανονικά διόδια**')[0]), lines = mine.join('\n').split('\n').filter(l => l.startsWith('> ')).flatMap(quotes);
  const have = new Set([...said, ...all({ ...COAST })].map(even));   /* the tolls too: grandma repeats some of theirs among her own */
  assert.ok(lines.length > 90);
  for (const l of lines) assert.ok(have.has(even(l)) || have.has(`«${even(l)}»`), `nobody says it: ${l}`);
});

test('and every goal up to the lighthouse, with what is wanted and why', () => {
  const rails = { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, G = { area: 'turnstile' }, gate = { heard: true, met: true, pier: true, hands: 4 }, W = { ...gate, rails, letters: true }, over = { ...W, walked: 6 }, L = { area: 'light', told: true };
  const reading = o => ({ ...G, floor: { reading: { ready: true, at: 'locked', ...o }, missing: [] } }), piece = o => ({ ...L, floor: { reading: null, held: null, missing: [], ...o } });
  const states = [[{}, { lying: true }], [{ hill: 'new' }], [{}, { high: true }], [{}], [{ heard: true }], [{ met: true }, { bag: false }], [{ met: true }], [{}, { area: 'tolls' }], [{ noted: true }, { area: 'tolls' }], [{ noted: true }], [{ met: true, pier: true }, G], [{ met: true, pier: true }, { ...G, lamp: 'open' }],
    [{ ...gate, hands: 3 }, { past: true }], [{ ...gate, hands: 3 }], [{ ...gate, hands: 3 }, { speaks: 'granny' }], [gate, G], [{ ...gate, rails: { 'locked b': 1 } }, { ...G, lamp: 'open' }], [{ ...gate, rails: { 'open b': 1 } }, { ...G, lamp: 'open' }], [{ ...gate, rails: { 'locked b': 1 } }, G], [{ ...gate, rails }, G],
    [W, G], [W, reading({ word: 'b', letter: 'b' })], [{ ...W, walked: 1 }, reading({ word: 'ba', letter: 'a', at: 'open' })], [{ ...W, walked: 3 }, G], [{ ...W, walked: 3 }, reading({ free: true, word: '' })], [{ ...W, walked: 3 }, reading({ free: true, word: 'b' })], [{ ...W, walked: 3, empty: true }, reading({ free: true, word: '' })],
    [over], [over, { speaks: 'argyris' }], ...[{}, L, { ...L, told: false }, { ...L, told: false, speaks: 'granny' }, { ...L, told: false, waits: true }, { ...L, acts: true }, { film: 'light' }, piece({ missing: LIGHT.miss }), piece({ held: { from: 'low', letter: 'a' } }), { ...piece({ held: { from: 'low', letter: 'a' } }), help: 'high' }, piece({})].map(now => [{ ...over, called: true }, now]),
    [{ turn: 'later', bridge: true, sheet: true }], [{ ...over, bridge: true, lamp: true }], [{ ...over, bridge: true, lamp: true, sheet: true }], [{ ...over, bridge: true, lamp: true, sheet: true }, { touch: true }]];
  for (const [mem, now] of states) { const g = goal(mem, { bag: true, lamp: 'locked', ...now }); for (const t of [g.text, g.want, g.why]) if (t) stands(t); }
});

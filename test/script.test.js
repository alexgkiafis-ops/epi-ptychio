/* docs/script.md is what is said from the yard to the first sheet, word for word: every line, goal, want and why of the files that say it stands there, and every line that
   stands there is in one of them. Whoever changes a word changes it in both. Not asked here: of the tolls the second half (from «Κανονικά διόδια» on, for some of those lines
   are put together by functions), the end of the story, which the document does not reach, what is said on the way over the bridge (docs/script-plain.md), and what the yard says of doors, van and guard, which it leaves as it was.
   Where the road ends today depends on which regions are open (src/courses/k25/sofar.js): what is said then stands in the script of the last of them, whichever that is. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { GRANNY, MAKER } from '../src/content/talk.js';
import { LECTURE, TEXT, WANTS } from '../src/courses/k25/class/lines.js';
import { SEATS, boardSays } from '../src/courses/k25/class/seats.js';
import * as COAST from '../src/courses/k25/coast/lines.js';
import { LIGHT, goal } from '../src/courses/k25/coast/play.js';
import { ENDS, SOFAR } from '../src/courses/k25/sofar.js';
import * as PAPER from '../src/trials/lines.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
/** One line of text, without what makes it bold, and with the same letters and circles wherever the document has one for all of them. */
const even = t => t.replace(/[*_]/g, '').replace(/\s+/g, ' ').replace(' (Esc)', '').replace(/Περπάτα πάνω στο βέλος [ab], για να γράψεις τη λέξη [ab]+/g, 'Περπάτα πάνω στο βέλος b, για να γράψεις τη λέξη b').trim();
const DOC = read('docs/script.md'), SCRIPT = even(DOC.replace(/\n> /g, '\n')), stands = t => assert.ok(SCRIPT.includes(even(t)), `not in docs/script.md: ${t}`);
const all = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(all) : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];

const { OVER, ...LINES } = COAST, { end, title, verb, bag, stripes, ...YARD } = GRANNY, { pass, chair, professor, ...CLASS } = TEXT, { board, exam, ...WANTED } = WANTS, { still, ...VILLAGE } = ENDS['k25/coast'];   /* still: beside what is new, and that is said in docs/script-plain.md */
const life = read('src/courses/k25/coast/life.js'), village = [...life.slice(life.indexOf('const SAY'), life.indexOf('export function')).matchAll(/'([^']+[.!])'/g)].map(m => m[1]);
const said = [...all([LINES, YARD, MAKER, PAPER, CLASS, WANTED, LECTURE, VILLAGE, SEATS.map(s => s.line), boardSays(false).map(l => l.text)]).filter(t => /[α-ω]/i.test(t)), ...village,
  LINES.IDLE.next('b', 'a'), LINES.IDLE.next('a', 'a'), LINES.WALK.own.after('…')[0], LINES.ASTRAY.no('…'), LINES.ASTRAY.no('…', true), LINES.ASTRAY.letter('a', 'b'), LINES.ASTRAY.away('Κλειδωμένο'), LINES.ASTRAY.disc('Κλειδωμένο')];

test('every line that is said stands in the script', () => {
  assert.ok(said.length > 150 && village.length === 5);
  for (const t of said) if (!['granny', 'fani'].includes(t) && !COAST.TELESCOPE.some(s => s.at === t)) stands(t);
});

test('what is said where the road ends today stands in the script of the last region that is open', () => {
  const last = Object.keys(ENDS).find(id => ENDS[id] === SOFAR), folder = last.split('/')[1], script = even(read(folder === 'coast' ? 'docs/script.md' : `docs/script-${folder}.md`).replace(/\n> /g, '\n'));
  for (const t of all(SOFAR)) assert.ok(script.includes(even(t)), `${last} is the last region, and its script does not have: ${t}`);
});

test('and every line of the script is said by somebody', () => {
  /** The «…» of a line of the document, each with those inside it. */
  const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
  const [, ...parts] = DOC.split('\n---\n'), mine = parts.map(p => p.split('\n**Κανονικά διόδια**')[0]), lines = mine.join('\n').split('\n').filter(l => l.startsWith('> ')).flatMap(quotes);
  const have = new Set(said.map(even));
  assert.ok(lines.length > 90);
  for (const l of lines) assert.ok(have.has(even(l)) || have.has(`«${even(l)}»`), `nobody says it: ${l}`);
});

test('and every goal up to the lighthouse, with what is wanted and why', () => {
  const rails = { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, G = { area: 'turnstile' }, gate = { heard: true, met: true, pier: true, hands: 4 }, W = { ...gate, rails, letters: true }, over = { ...W, walked: 6 }, L = { area: 'light', told: true }, missing = { floor: { missing: LIGHT.miss } };
  const reading = o => ({ ...G, floor: { reading: { ready: true, at: 'locked', ...o }, missing: [] } }), piece = o => ({ ...L, floor: { reading: null, held: null, missing: [], ...o } });
  const states = [[{}, { lying: true }], [{ hill: 'new' }], [{}, { high: true }], [{}], [{ heard: true }], [{ met: true }], [{}, { area: 'tolls' }], [{ noted: true }, { area: 'tolls' }], [{ noted: true }], [{ met: true, pier: true }, G], [{ met: true, pier: true }, { ...G, lamp: 'open' }],
    [{ ...gate, hands: 3 }, { past: true }], [{ ...gate, hands: 3 }], [{ ...gate, hands: 2 }, { ...G, stops: true }], [{ ...gate, hands: 3 }, { area: 'light' }], [gate, G], [{ ...gate, rails: { 'locked b': 1 } }, { ...G, lamp: 'open' }], [{ ...gate, rails: { 'open b': 1 } }, { ...G, lamp: 'open' }], [{ ...gate, rails: { 'locked b': 1 } }, G], [{ ...gate, rails }, G],
    [W, G], [W, reading({ word: 'b', letter: 'b' })], [{ ...W, walked: 1 }, reading({ word: 'ba', letter: 'a', at: 'open' })], [{ ...W, walked: 3 }, G], [{ ...W, walked: 3 }, reading({ free: true, word: '' })], [{ ...W, walked: 3 }, reading({ free: true, word: 'b' })], [{ ...W, walked: 3, empty: true }, reading({ free: true, word: '' })],
    [over], ...[{}, L, { ...L, ...missing, told: false }, { ...L, ...missing, told: false, tells: 'granny' }, { ...L, ...missing, told: false, tells: 'argyris' }, { ...L, ...missing, told: false, waits: true }, { film: 'light' }, { ended: true }, piece({ missing: LIGHT.miss }), piece({ held: { from: 'low', letter: 'a' } }), { ...piece({ held: { from: 'low', letter: 'a' } }), help: 'high' }, piece({})].map(now => [{ ...over, called: true }, now]),
    [{ turn: 'later', bridge: true, sheet: true }], [{ ...over, bridge: true, lamp: true }], [{ ...over, bridge: true, lamp: true, sheet: true }], [{ ...over, bridge: true, lamp: true, sheet: true }, { touch: true }]];
  for (const [mem, now] of states) { const g = goal(mem, { lamp: 'locked', ...now }); for (const t of [g.text, g.want, g.why]) if (t) stands(t); }
});

/* docs/script-plain.md is what is said in the Κάμπος, word for word, and src/courses/k25/plain/lines.js is where the game has it from: every line, goal, want and why of the one stands in the other.
   Whoever changes a word changes it in both. What stands on the papers is asked by test/plain-papers.test.js. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import * as COAST from '../src/courses/k25/coast/lines.js';
import { dreams } from '../src/courses/k25/class/seats.js';
import * as L from '../src/courses/k25/plain/lines.js';
import { TRAINS, lets } from '../src/courses/k25/plain/play.js';
import { ENDS } from '../src/courses/k25/sofar.js';

const DOC = readFileSync(new URL('../docs/script-plain.md', import.meta.url), 'utf8');
/** One line of text, without what makes it bold or a piece of code. */
const even = t => t.replace(/\\\*/g, '✻').replace(/`([^`]*)`/g, (_, c) => c.replace(/\*/g, '✻')).replace(/(?<=[a-z)])\*/g, '✻').replace(/\*+|_/g, '').replace(/✻/g, '*').replace(/\s+/g, ' ').trim();
const SCRIPT = even(DOC.replace(/\n> /g, '\n')).replace(/ \*/g, ' *'), all = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(all) : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];
const flat = t => t.replace(/\*/g, ''), WHOLE = flat(SCRIPT), stands = t => assert.ok(WHOLE.includes(flat(even(t))), `not in docs/script-plain.md: ${t}`);

/* Whatever is put together by a function, as the document has it. */
const { GOALS, WIRE, ENTRY, SILO, HOUR, ROUNDS, ...REST } = L, { signs, replies, other, same, more, lets: train, ...wire } = WIRE, { together, ...entry } = ENTRY, { fooled, ...silo } = SILO;
const MADE = [signs.ba('ba'), signs['a ∪ b']('a'), ['', 'aa'].map(signs['a*']), ['', 'ba'].map(signs['(ba)*']), other('b'), same('a', 'b'), more('aa', 'a*'), more('baba', '(ba)*'), train.first('bb'), train.first(''), train.second('b'), train.second(''), ['b', '', 'bba'].map(train.also), replies.extra('ab'), replies.bba('bba'), replies.cargo('a'), replies.people('b'), replies.other('bbaa'), replies.empty(''), replies.right(''), fooled(3), ROUNDS.circle(3), ROUNDS.after(3)].flat(3).flatMap(all);
const said = [...all([REST, HOUR, ROUNDS, wire, entry, silo, ENDS['k25/plain']]), ...MADE].filter(t => /[α-ωΑ-Ω]/i.test(t) && !['granny', 'lena', 'marina', 'tasos', 'driver'].includes(t));

test('every line that is said stands in the script', () => {
  assert.ok(said.length > 190, `${said.length}`);
  for (const t of said) stands(t);
  assert.equal(together('…'), 'Πάμε μαζί. Βάλ’ το στον κύκλο «…».'); stands('Πάμε μαζί. Βάλ’ το στον κύκλο …');
});

/** The «…» of a line of the document, each with those inside it. */
const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
/** The rows of the tables whose first cell of the head is `name`. */
const rows = name => DOC.split('\n\n').filter(b => b.startsWith(`| ${name} |`)).flatMap(b => b.split('\n').slice(2)).map(r => r.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim()));
/* From the village: said by the coast, the yard and the class. */
const [before, ...after] = DOC.split('\n## Από τη γέφυρα στον σταθμό\n'), VILLAGE = before.split('\n## Από το χωριό στον Κάμπο\n')[1], PLAIN = after.join('\n');

test('and every line of the script is said by somebody', () => {
  const have = new Set(said.map(t => flat(even(t)))), spoken = t => t.split('\n').filter(l => l.startsWith('> ')).map(l => l.replace(/\*\([^*]*\)\*/g, '')).map(l => l.slice(Math.max(0, l.indexOf(': «')))).flatMap(quotes), lines = spoken(PLAIN);
  assert.ok(lines.length > 150, `${lines.length}`);
  for (const l of lines) assert.ok(have.has(flat(even(l))), `nobody says it: ${l}`);
  for (const l of spoken(VILLAGE)) assert.ok([...all(COAST.OVER), ENDS['k25/plain'].opened].includes(l), `nobody says it: ${l}`);
  /* The tables: the arrows, the end of each line, the answers of the Mountain, whoever can be seen, and what one looks at. */
  stands(dreams(['k25/plain']).loop.line); stands(ENDS['k25/plain'].asleep); stands(ENDS['k25/plain'].awake(['loop', 'union', 'pump']));
  const cell = c => flat(even(c)).split(/ \/ | · (?=\()/).map(t => t.replace(/^\([^)]*\) /, '').trim()).filter(Boolean);
  /* of an arrow also who says it: *ίδιος, Λ:* */
  const NAME = { Λ: 'lena', Γ: 'granny' }, by = Object.values(L.ENTRY.arrows).flatMap(a => [...a.yes, ...Object.values(a.no)]);
  for (const [, asks, yes, no, hint] of rows('Βέλος')) { for (const t of [asks, hint]) assert.ok(have.has(flat(even(t))), `arrow: ${t}`); for (const t of [...yes.split(' / '), ...no.split(' · ')]) if (!t.includes('όπως στο πρώτο')) { const [, who, line] = /^\*.*([ΛΓ]):\* (.*)$/.exec(t); assert.ok(by.some(([w, l]) => w === NAME[who] && l === line), `arrow: ${t}`); } }
  const small = rows('Μικρό τρένο'); assert.deepEqual(small.map(([w]) => (/`([ab]+)`/.exec(w) ?? [, ''])[1]), TRAINS, 'the five small trains in their order'); small.forEach(([, how, yes, lena], i) => { assert.equal(how === 'σταματάει', i < 3); assert.equal(yes, lets(TRAINS[i]) ? 'ΝΑΙ' : 'ΟΧΙ'); assert.equal(L.ENTRY.judge.wrong[TRAINS[i]], lena); });
  for (const [, end] of rows('Ταμπέλα')) for (const t of cell(end)) assert.ok(have.has(t), `sign: ${t}`);
  for (const [, tape, lena] of rows('Τι έστειλε')) { assert.ok(have.has(flat(even(tape.replace(/\*\(.*\)\*/, '')))), `tape: ${tape}`); for (const t of cell(lena.replace(/^\*[^*]*\*/, ''))) assert.ok(have.has(t), `Lena: ${t}`); }
  for (const [, now, then] of rows('Ποιος, πού')) for (const t of [now, ...cell(then)]) assert.ok(have.has(flat(even(t))), `who can be seen: ${t}`);
  for (const [, t] of rows('Τι')) assert.ok(have.has(flat(even(t))), `looked at: ${t}`);
});

test('and every goal, with what is wanted and why', () => {
  const goals = [], walk = o => { if (typeof o === 'function') return; if (o.text) return void goals.push(o); for (const v of Object.values(o)) walk(v); }; walk(GOALS);
  for (const [letter, c] of [['b', 'clear'], ['a', 'clear'], ['a', 'cargo'], ['b', 'cargo']]) goals.push(GOALS.entry.take(letter, L.CIRCLES[c])); goals.push(...[null, 'fresh', 'clear'].map(to => GOALS.entry.lay('η ερώτηση του βέλους', to)), GOALS.silo.put(1), GOALS.silo.take(1), GOALS.entry.judge(1), ...[1, 2, 3].map(GOALS.wire.try), COAST.OVER.goal, { ...ENDS['k25/plain'], text: ENDS['k25/plain'].goal });
  assert.ok(goals.length > 45, `${goals.length}`);
  for (const g of goals) for (const t of [g.text, g.want, g.why].filter(Boolean)) if (!/^Πιάσε το βέλος (a|b, δίπλα στον κύκλο «Με)/.test(t)) stands(t);
  const have = new Set(goals.flatMap(g => [g.text, g.want, g.why]).filter(Boolean).map(t => flat(even(t))));
  for (const [text, ...rest] of rows('Στόχος')) {
    for (const t of flat(even(text)).split(' / ')) { const bare = t.replace(/ \((?!\d)[^)]*\)$/, ''); assert.ok(have.has(bare), `no such goal: ${bare}`); }
    rest.forEach(t => { if (t && t !== 'το ίδιο') assert.ok(have.has(flat(even(t))), `no such want or why: ${t}`); });
  }
});

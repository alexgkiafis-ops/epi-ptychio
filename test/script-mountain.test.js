/* docs/script-mountain.md is what is said on the Βουνό, word for word, and src/courses/k25/mountain/lines.js is where the game has it from: every line, goal, want and why of the one stands in the other.
   Whoever changes a word changes it in both. If they differ, the message has the line of the one side and the one of the other side that comes nearest to it.
   What stands on the papers and in the notebook is asked by test/mountain-papers.test.js. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import * as L from '../src/courses/k25/mountain/lines.js';

const DOC = readFileSync(new URL('../docs/script-mountain.md', import.meta.url), 'utf8');
/** One line of text, without what makes it bold or a piece of code. A star of an expression stays. */
const even = t => t.replace(/\\\*/g, '✻').replace(/`([^`]*)`/g, (_, c) => c.replace(/\*/g, '✻')).replace(/(?<=[a-z)])\*/g, '✻').replace(/\*+/g, '').replace(/✻/g, '*').replace(/\s+/g, ' ').trim();
const all = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(all) : typeof o === 'function' ? all(made(o)) : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];
/** What is put together by a function, as the document has it. */
const made = f => f.length > 1 ? [] : [f(1), f('…')].flatMap(all).filter(t => !/undefined|NaN/.test(t));
const NAMES = ['granny', 'driver', 'despo', 'stavros', 'mitsos', 'eleftheria'], greek = t => /[α-ωΑ-Ω]/i.test(t);

/* ---------- The document, piece by piece ---------- */
/** Without what is written on paper: the question, the pencil notes, the table with the holes, and the page of the notebook. */
const PART = DOC.split(/\n(?=## )/).filter(p => !/^## Στο τετράδιο/.test(p)).map(p => p.replace(/\*\*Πάνω στο χαρτί:\*\*[\s\S]*?(?=\n---|$)/, '')), SCRIPT = PART.join('\n');
/** The «…» of a line of the document, each with those inside it. */
const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
/** What is said in a line that begins with >: after the name of who says it, or after what has happened before it. What the camera shows stands in *( … )*. */
const spoken = SCRIPT.split('\n').filter(l => l.startsWith('> ')).map(l => l.replace(/\*\([^*]*\)\*/g, '')).map(l => { const at = l.search(/: «/); return at < 0 ? l : l.slice(at); }).flatMap(quotes).map(even);
/** Every table: the cells of its head, and its rows. */
const cells = r => r.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim());
const TABLES = SCRIPT.split(/\n\s*\n/).filter(b => /^\|.*\n\|[-| ]+\|/.test(b.trim())).map(b => b.trim().split('\n')).map(([head, , ...rows]) => ({ head: cells(head), rows: rows.map(cells) }));
const bare = c => even(c.replace(/\*\([^*]*\)\*/g, '').replace(/^\([^)]*\)\s*/, ''));
/** A cell with more than one line in it: «… *ή* …», «(μετά) …». */
const lines = c => c.split(/\s\*ή\*\s|\s·\s(?=\()/).map(bare).filter(Boolean);
/** Which cells of a table are said by somebody, from the first cell of its head. */
const SAID = { 'Ο πίνακας': r => r.slice(2), 'Τι έγραψε': r => r.slice(2), 'Τι κρέμεται': r => r.slice(2), 'Ποιος, πού': r => r.slice(1), 'Τι': r => r.slice(1) };
const goalsOf = TABLES.filter(t => t.head[0] === 'Στόχος').flatMap(t => t.rows), rowsOf = TABLES.filter(t => t.head[0] !== 'Στόχος').flatMap(t => { assert.ok(SAID[t.head[0]], `a table that nobody reads: | ${t.head.join(' | ')} |`); return t.rows.flatMap(SAID[t.head[0]]).flatMap(lines); });

/* ---------- The two sides against each other ---------- */
const words = t => new Set(t.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean));
/** The one that has most words in common with it. */
function nearest(t, others) { const a = words(t); let best = null, most = 0; for (const o of others) { const b = words(o), same = [...a].filter(w => b.has(w)).length / Math.max(a.size, b.size); if (same > most) { most = same; best = o; } } return most > .3 ? best : null; }
function same(mine, yours, here, there) {
  const has = new Set(yours), missing = [...new Set(mine)].filter(t => !has.has(t));
  assert.equal(missing.length, 0, missing.map(t => `\n  ${here}: ${t}\n  ${there}: ${nearest(t, yours) ?? 'nothing like it'}`).join('\n'));
}
const { GOALS, ...REST } = L, goals = []; (function walk(o) { if (typeof o === 'function') return void [1, 2, 3].forEach(n => goals.push(o(n))); if (o.text) return void goals.push(o); for (const v of Object.values(o)) walk(v); })(GOALS); goals.push({ ...L.SOFAR, text: L.SOFAR.goal });
const code = [...new Set(all(REST).filter(t => greek(t) && !NAMES.includes(t)).map(even))];

test('every line of the script is said by somebody', () => {
  assert.ok(spoken.length > 80, `${spoken.length} lines`); assert.ok(rowsOf.length > 40, `${rowsOf.length} rows`);
  same([...spoken, ...rowsOf], code, 'script', 'lines.js');
});

test('and every line that is said stands in the script', () => {
  assert.ok(code.length > 150, `${code.length}`);
  const loose = even(DOC.replace(/\n> /g, '\n')).replace(/\s+/g, ' ');   /* a word on a button, or a line of another part of the document */
  same(code.filter(t => !loose.includes(t)), [...spoken, ...rowsOf], 'lines.js', 'script');
});

test('and every goal, with what is wanted and why', () => {
  /* «Πάρε … / Βάλ’ τη … (1 από 3)»: two goals with the same want and why. «το ίδιο»: as in the row above */
  let above = []; const theirs = goalsOf.flatMap(([text, ...rest]) => { above = rest.map((c, i) => c === 'το ίδιο' ? above[i] : even(c)); return even(text).split(' / ').map(t => [t, ...above]); });
  const count = t => t.replace(/\(\d από (\d)\)/, '(… από $1)'), line = g => g.map(count).join(' | '), ours = [...new Set(goals.map(g => line([g.text, g.want, g.why])))], script = [...new Set(theirs.map(line))];
  assert.ok(ours.length > 25, `${ours.length}`);
  same(script, ours, 'script', 'lines.js'); same(ours, script, 'lines.js', 'script');
});

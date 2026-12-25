/* docs/script-mountain.md is what is said on the Βουνό, word for word, and src/courses/k25/mountain/lines.js is where the game has it from: every line, goal, want and why of the one stands in the other,
   and what has a name in the script has the same name there. Whoever changes a word changes it in both. If they differ, the message has the line of the one side and that of the other side that comes nearest to it.
   What stands on the papers and in the notebook is asked by test/mountain-papers.test.js. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import * as L from '../src/courses/k25/mountain/lines.js';

const DOC = readFileSync(new URL('../docs/script-mountain.md', import.meta.url), 'utf8'), even = t => t.replace(/\\([*|])/g, '$1').replace(/\s+/g, ' ').trim();
/** Everything that is said in a piece of lines.js. What a function puts together: with … for the word that it takes. */
const all = o => typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(all) : typeof o === 'function' ? all(o('…')) : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];
const NAMES = ['granny', 'driver', 'despo', 'stavros', 'mitsos', 'eleftheria'], greek = t => /[α-ωΑ-Ω]/i.test(t), said = o => all(o).filter(t => greek(t) && !NAMES.includes(t)).map(even);

/* ---------- The document, piece by piece ---------- */
/** Without what is written on paper (the question, the pencil notes, the table with the holes) and the page of the notebook. */
const SCRIPT = DOC.split(/\n(?=## )/).filter(p => !/^## Στο τετράδιο/.test(p)).map(p => p.replace(/\*\*Πάνω στο χαρτί:\*\*[\s\S]*?(?=\n---|$)/, '')).join('\n'), shown = t => t.replace(/\*\([^*]*\)\*/g, '');
/** The «…» of a line, each with those inside it. */
const quotes = line => { const out = []; let deep = 0, from = 0; [...line].forEach((c, i) => { if (c === '«') { if (!deep++) from = i + 1; } else if (c === '»' && !--deep) out.push([...line].slice(from, i).join('')); }); return out; };
/** What is said in the lines that begin with >: after the name of who says it, or after what has happened before it. What the camera shows stands in *( … )*. */
const spoken = SCRIPT.split('\n').filter(l => l.startsWith('> ')).map(shown).map(l => { const at = l.search(/: «/); return at < 0 ? l : l.slice(at); }).flatMap(quotes).map(even);
/** Every table: the cells of its head, and its rows. */
const cells = r => r.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim());
const TABLES = SCRIPT.split(/\n\s*\n/).filter(b => /^\|.*\n\|[-| ]+\|/.test(b.trim())).map(b => b.trim().split('\n')).map(([head, , ...rows]) => ({ head: cells(head), rows: rows.map(cells) }));
/** A cell with more than one line in it: « / » one after the other, «*ή*» one of the two, «· (then)» later. */
const lines = c => shown(c).split(/\s\*ή\*\s|\s\/\s|\s·\s(?=\()/).map(t => even(t.replace(/^\([^)]*\)\s+/, '').replace(/^[ΠΜ]: /, ''))).filter(Boolean);

/* Where the rows of a table are in lines.js: by its second column. The three boards of the crane follow each other. from: the first of the cells that are said. */
const steps = ['pairs', 'middle', 'pieces'], ELSE = ['hello', 'second', 'help', 'done'];
const WHERE = { 'Τι κάνει': () => ({ T: L.PILE.wrong, is: 'PILE.wrong', from: 3 }), 'Ο πίνακας': () => { const s = steps.shift(); return { T: Object.fromEntries(Object.entries(L.CRANE[s]).filter(([k]) => !ELSE.includes(k))), is: `CRANE.${s}`, from: 3 }; }, 'Τι κρέμεται': () => ({ T: L.ROPE.sees, is: 'ROPE.sees', from: 3 }), 'Τι έγραψε': () => ({ T: L.RULE.wrong, is: 'RULE.wrong', from: 3 }), 'Ποιος, πού': () => ({ T: Object.fromEntries(Object.entries(L.PEOPLE).filter(([k]) => k !== 'three')), is: 'PEOPLE', from: 2 }), 'Τι δοκιμάζει': () => ({ T: L.BARRIERS, is: 'BARRIERS', from: 2 }) };
const named = TABLES.filter(t => t.head[0] === 'Όνομα').map(t => { assert.ok(WHERE[t.head[1]], `a table that nobody reads: | ${t.head.join(' | ')} |`); const { T, is, from } = WHERE[t.head[1]](); return { T, is, rows: t.rows.map(r => ({ name: r[0].replace(/`/g, ''), says: r.slice(from).flatMap(lines) })) }; });
const looked = TABLES.filter(t => t.head[0] === 'Τι').flatMap(t => t.rows).flatMap(r => lines(r[1])), goalsOf = TABLES.filter(t => t.head[0] === 'Στόχος').flatMap(t => t.rows);
/** The word in «Έτσι χτίζει και την aab» is only an example. */
const example = (name, t) => name === 'other' ? t.replace(/(την) [a-d]+/i, '$1 …') : t;
const rows = named.flatMap(({ rows }) => rows.flatMap(({ name, says }) => says.map(t => example(name, t))));

/* ---------- The two sides against each other ---------- */
const words = t => new Set(t.toLowerCase().split(/[^\p{L}\d]+/u).filter(Boolean));
/** The one that has most words in common with it. */
function nearest(t, others) { const a = words(t); let best = null, most = 0; for (const o of others) { const b = words(o), same = [...a].filter(w => b.has(w)).length / Math.max(a.size, b.size); if (same > most) { most = same; best = o; } } return most > .3 ? best : null; }
function same(mine, yours, here, there) {
  const has = new Set(yours), missing = [...new Set(mine)].filter(t => !has.has(t));
  assert.equal(missing.length, 0, missing.map(t => `\n  ${here}: ${t}\n  ${there}: ${nearest(t, yours) ?? 'nothing like it'}`).join('\n'));
}
const { GOALS, ...REST } = L, code = [...new Set(said(REST))], script = [...spoken, ...rows, ...looked];

test('every table that names its lines has the same names in lines.js, and under each name the same words', () => {
  assert.equal(named.length, 8); assert.equal(steps.length, 0);
  for (const { T, is, rows } of named) {
    assert.deepEqual(rows.map(r => r.name).sort(), Object.keys(T).sort(), `the names of ${is}`);
    for (const { name, says } of rows) { assert.ok(says.length, `${is}.${name} says nothing`); same(says.map(t => example(name, t)), said(T[name]), `script, ${name}`, `${is}.${name}`); }
  }
});

test('every line of the script is said by somebody', () => {
  assert.ok(spoken.length > 100, `${spoken.length} lines`); assert.ok(rows.length > 90, `${rows.length} rows`); assert.ok(looked.length > 12);
  same(script, code, 'script', 'lines.js');
});

test('and every line that is said stands in the script', () => {
  assert.ok(code.length > 200, `${code.length}`);
  const loose = even(SCRIPT);   /* what is written on a sign or a button stands between other words */
  same(code.filter(t => !loose.includes(t)), script, 'lines.js', 'script');
});

test('and every goal, with what is wanted and why', () => {
  const goals = []; (function walk(o) { if (typeof o === 'function') return void [1, 2, 3].forEach(n => goals.push(o(n))); if (o.text) return void goals.push(o); for (const v of Object.values(o)) walk(v); })(GOALS); goals.push({ ...L.SOFAR, text: L.SOFAR.goal });
  /* «Πάρε … / Βάλ’ τη … (1 από 3)»: two goals with the same want and why. «το ίδιο»: as in the row above */
  let above = []; const theirs = goalsOf.flatMap(([text, ...rest]) => { above = rest.map((c, i) => c === 'το ίδιο' ? above[i] : even(c)); return even(text).split(' / ').map(t => [t, ...above]); });
  const line = ([text, ...rest]) => [text.replace(/\(\d από (\d)\)/, '(… από $1)'), ...rest].join(' | '), ours = [...new Set(goals.map(g => line([g.text, g.want, g.why])))], has = [...new Set(theirs.map(line))];
  assert.ok(ours.length > 35, `${ours.length}`);
  same(has, ours, 'script', 'lines.js'); same(ours, has, 'lines.js', 'script');
});

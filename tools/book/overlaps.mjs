/* In a drawn automaton no word lies on anything: no note, letter or name on an arrow, a loop, a circle, the sign of the start or another word. A rule of the checker (files.mjs), worked
   out from the strokes that the page gets, without a browser. Words are measured as in src/ui/drawing.js, a little wider than they are. An svg only gets larger or smaller as a whole,
   so what holds in its own measure holds on a phone of 390 and on a screen of 1280 alike; how small its letters get there is asked for each of the two.
     overlaps(chapter, book) → [{ line, what, fix, note }…]     every figure, question and answer, and the questions with a hole also with each arrow that the reader may draw
     touching(inside) → ['«ένα a» πάνω στο βέλος b από την A στην B', …]     of the inside of one <svg class="machine"> */
import { drawn, machinesOf } from '../../src/book/check.js';
import { drawnAnswer, specOf } from '../../src/book/answers.js';
import { walk } from '../../src/book/parse.js';
import { strokes } from '../../src/book/strokes.js';
import { wide } from '../../src/ui/drawing.js';

const NOTE = 35, LETTER = 44, NAME = 54, STROKE = 3, R = 100;
const num = (s, k) => +(new RegExp(` ${k}="(-?[\\d.]+)"`).exec(s)?.[1] ?? 0), word = (s, k) => new RegExp(` ${k}="([^"]*)"`).exec(s)?.[1] ?? '';
const bare = s => s.replace(/<[^>]*>|\u200b/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/** What the ink of a line of letters covers. An a is lower than a b, and only some have a foot. */
const ink = (text, x, y, size, most = Infinity) => { const w = Math.min(most, wide(text, size)); return { x0: x - w / 2, x1: x + w / 2, y0: y - (/^[aceimnoprsuvwxyzαγεηικμνοπρςστυχω,. :]*$/.test(text) ? .56 : .75) * size, y1: y + (/[gjpqyβγζηθμξρφχψς,;(){}Q]/.test(text) ? .2 : .02) * size }; };
const touch = (a, b, m) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m;
const gap = (b, x, y) => Math.hypot(Math.max(b.x0 - x, x - b.x1, 0), Math.max(b.y0 - y, y - b.y1, 0));
const points = d => { const p = d.replace(/^M/, '').split('L').map(s => s.trim().split(/[\s,]+/).map(Number)); return p.slice(1).flatMap((b, i) => { const a = p[i], k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) || 1; return Array.from({ length: k + 1 }, (_, j) => [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); }); };

export function touching(inside) {
  const words = [], rounds = [], lines = [], out = new Set();
  for (const [, tag, x, y, body] of inside.matchAll(/<g (class="state[^>]*)translate\((-?[\d.]+) (-?[\d.]+)\)">(.*?)<\/g>/gs)) {
    const [, how, name] = /<text class="name"([^>]*)>(.*?)<\/text>/s.exec(body) ?? [, '', ''], q = bare(name), id = word(` ${tag}`, 'data-q');
    rounds.push({ id, x: +x, y: +y, r: R, says: `στον κύκλο ${q}` }); words.push({ says: `το όνομα ${q}`, of: id, rows: [ink(q, +x, +y + 17, NAME, num(how, 'textLength') || Infinity)] });
    const [, at, text] = /<text class="note"([^>]*)>(.*?)<\/text>/s.exec(body) ?? []; if (text === undefined) continue;
    const rows = text.split(/(?=<tspan x=)/).map(t => [num(t, 'x'), num(t, 'y'), bare(t)]), all = rows[0][1] ? rows : [[num(at, 'x'), num(at, 'y'), bare(text)]];
    words.push({ says: `«${all.map(r => r[2]).join(' ')}»`, note: true, rows: all.map(([dx, dy, t]) => ink(t, +x + dx, +y + dy, NOTE)) });
  }
  for (const [, kind, tag, body] of inside.matchAll(/<g class="(arrow|hole)"([^>]*)>(.*?)<\/g>/gs)) {
    const t = /<text( x=[^>]*)>(.*?)<\/text>/s.exec(body), text = bare(t[2]), from = word(tag, 'data-from'), to = word(tag, 'data-to'), says = `βέλος ${text} ${kind === 'hole' ? `που λείπει από την ${from}` : from === to ? `της ${from} στον εαυτό της` : `από την ${from} στην ${to}`}`;
    words.push({ says: `το γράμμα ${text} (${says})`, letter: true, rows: [ink(text, num(t[1], 'x'), num(t[1], 'y'), LETTER)] });
    lines.push({ from, to, says: `στο ${says}`, at: [...body.matchAll(/ d="([^"]*)"/g)].flatMap(m => points(m[1])) });
    const c = /<circle cx[^>]*>/.exec(body)?.[0]; if (c) rounds.push({ x: num(c, 'cx'), y: num(c, 'cy'), r: num(c, 'r'), says: 'στο «?»' });
  }
  const start = /<path class="start" d="([^"]*)"/.exec(inside)?.[1]; if (start) lines.push({ says: 'στο σημάδι της αρχής', at: points(start) });
  words.forEach((w, i) => {
    for (const o of words.slice(i + 1)) if (w.rows.some(a => o.rows.some(b => touch(a, b, w.note && o.note ? 8 : 4)))) out.add(`${w.says} πάνω σε ${o.says}`);
    for (const c of rounds) if ((w.of === undefined || c.id !== w.of) && w.rows.some(a => gap(a, c.x, c.y) < c.r + STROKE)) out.add(`${w.says} πάνω ${c.says}`);
    for (const l of lines) if (l.at.some(([x, y]) => w.rows.some(a => gap(a, x, y) < STROKE))) out.add(`${w.says} πάνω ${l.says}`);
  });
  for (const l of lines) for (const c of rounds) if (l.from !== undefined && c.id !== l.from && c.id !== l.to && c.r === R && l.at.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < R + STROKE)) out.add(`${l.says.replace(/^στο/, 'το')} περνάει μέσα από ${c.says.replace(/^στ/, 'τ')}`);
  return [...out];
}

/** Every machine that a chapter draws: [{ line, called, d, free, on }…], as render.js and live/editor.js give them to strokes(). */
export function drawings(c, { named } = {}) {
  const refs = machinesOf(c), all = [];
  walk(c.nodes, b => {
    if (b.name === 'draw' && b.kind === 'automaton') { const d = drawn(b); if (!d.complaints.length && /drawing/.test(b.fields?.find(f => f.key === 'show')?.value ?? 'drawing')) all.push({ line: b.line, called: b.title || b.id || 'σχέδιο', d }); }
    if (b.name !== 'try' && b.name !== 'problem') return;
    const { spec } = specOf(b, { refs, named }), a = spec?.right?.[0], own = spec && { names: spec.names, notes: spec.notes, seats: spec.seats }, called = b.title || b.id || 'ερώτηση';
    if (spec?.ask === 'automaton' && a) all.push({ line: b.line, called: `${called}, η λύση`, d: drawnAnswer(spec) });
    if (spec?.ask !== 'missing' || !spec.given) return;
    const holes = { machine: spec.given, ...own, wait: spec.holes.arrows, missing: spec.holes };
    all.push({ line: b.line, called, d: { ...holes, wait: undefined } }); if (a) all.push({ line: b.line, called: `${called}, η λύση`, d: drawnAnswer(spec) });
    /* As the reader has it in his hands: each arrow that waits may lead to each circle. */
    let sheet = null; try { sheet = strokes(holes, { free: true }).L; } catch { return; }
    all.push({ line: b.line, called: `${called}, στα χέρια του`, d: holes, free: true, on: sheet });
    for (const q of spec.given.states) all.push({ line: b.line, called: `${called}, με τα βέλη που λείπουν στην ${q}`, free: true, on: sheet, d: { ...holes, missing: { ...spec.holes, arrows: [] }, machine: { ...spec.given, moves: [...spec.given.moves, ...spec.holes.arrows.map(([p, l]) => [p, l, q])] } } });
  });
  return all;
}
/* The column of the page, in pixels, and how large the letters of the text are there (book.css: --size, --measure, --pad). --w and 1.86em: basic.css */
const SHEETS = [[390, 390 - 2 * 17, 17], [1280, 34 * 19, 19]], LEAST = 7.5;
export function overlaps(c, book) {
  const out = [];
  for (const { line, called, d, free, on } of drawings(c, book)) {
    const s = strokes(d, { free, on });
    for (const what of touching(s.inside)) out.push({ line, what: `Στο «${called}» πέφτει ${what}.`, fix: 'Δοκίμασε άλλες θέσεις στο place:, ή πιο σύντομη σημείωση.', note: false });
    for (const [screen, column, em] of SHEETS) { const px = Math.min(1, column / (s.wide * 1.86 * em)) * 1.86 * em * NOTE / R; if (px < LEAST) out.push({ line, what: `Το «${called}» είναι τόσο φαρδύ, που σε οθόνη ${screen} οι σημειώσεις του έχουν ύψος ${px.toFixed(1)} pixel.`, fix: 'Λιγότεροι κύκλοι σε κάθε γραμμή του place:.', note: false }); }
  }
  return out;
}

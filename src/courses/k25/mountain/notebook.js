/* The page of the notebook that writes itself when the bridge stands: «Τα γεφύρια της εξέτασης», word for word as docs/script-mountain.md has it. Every way in which question 2(α)
   has asked for a grammar since 2018 is a small bridge, drawn with the pen of the crib sheet: a word whose stones come in from both banks. Under it stand its rules, and where it
   was asked. Below the bridges are the few sentences that go with them, and when both lights of the cable car are on, two more: what question 2(β) asks for. Style: notebook.css.
   Nothing here touches the page, so test/mountain-papers.test.js holds every drawing, every rule and every date against src/theory and the exams.

     BRIDGES                 { id, name, first, rows, lines }: what is written, as plain data. first: the line above all bridges
     LIGHTS                  { id, name, lines }: what comes in later, under the rest of the same page
       a line                { text, asked }: a sentence, and where it was asked, as everywhere: ['2023-09 2α']. A rule or a set in it is printed like one: typed()
       a row                 { id, name, words, rules, asked | fell, draw }, its id is for the test
         name words rules    what one sees, the words of it as an exam writes them, its rules, a line each. more: the rules of X and Y, so that no grammar stands there unfinished
         asked | fell        where it was asked, or a sentence of its own
         draw                the drawing: [arch…]. Beside each other they stand on one pier, and a text between two of them is written between two bridges
     bridge(draw) → SVG      an arch is { pairs: ['a b', …], road: 'ddd', over: ['D', 2], tie, walks }. pairs: from the banks to the middle, what ONE rule puts in at once, left and right of the
                             capital: 'aaa bb' three here and two there, ' b' nothing here. road: the flat stones on top. over: a capital, and how many pairs lie outside of what it
                             builds: its board hangs over exactly those stones. Whatever came in together is tied with a red thread, and the outermost of it is yellow, like
                             the piece of the rule that puts it there. tie: a word on the lowest thread. walks: whoever wrote the page stands on it
     word(arch) → 'aaabbb'   what is read from one bank to the other
     PAGES                   [{ id, name, area, sheet }, …]: the two parts of the page, in their order. sheet is the part as HTML, for notes() of src/ui/sheet.js, and `area` puts both under one name

   Where it hangs, a line or two in files of others:
     skills/index.js         pages() of the skill 'exam-grammar-answer' also gives [p.id, p] for each of PAGES, so that game.note() knows both. That file is loaded on every phone,
                             so nothing in here may be too new for an old one, and a page is only made when somebody opens the notebook
     src/game/progress.js    model(): the area is p.area before s.area, and `sheet: p.sheet` goes along with the entry
     src/ui/sheet.js         entry(): if (it.sheet) return it.sheet
     src/ui/book.js          the import of notebook.css
     the flow                game.note('exam-bridges') when the bridge stands, game.note('exam-lights') when both lights are on */
import { fell } from '../../../ui/sheet.js';
import { maths, safe } from '../../../ui/maths.js';

const AB = 'a b';
export const BRIDGES = {
  id: 'exam-bridges', name: 'Τα γεφύρια της εξέτασης', first: 'Το | ανάμεσα σε κανόνες θα πει «ή»: το S → aSb | ε είναι δύο κανόνες, S → aSb και S → ε.',
  rows: [
    { id: 'one', name: 'Ένα γεφύρι: όσα a, τόσα b', words: 'a^nb^n', rules: ['S → aSb | ε'], fell: 'μέσα σε 10 από τα 14 θέματα που έχουμε από το 2018', draw: [{ pairs: [AB, AB, AB], tie: 'μαζί', walks: true }] },
    { id: 'road', name: 'Με ίσιες στη μέση', words: 'a^nd^mb^n', rules: ['S → aSb | D', 'D → dD | ε'], asked: ['2025-09 2α'], draw: [{ pairs: [AB, AB, AB], road: 'ddd', over: ['D', 3] }] },
    { id: 'inside', name: 'Το ένα μέσα στο άλλο', words: 'a^mb^nd^{m+n}', rules: ['S → aSd | T', 'T → bTd | ε'], asked: ['2020-07 2α', '2019-09 2α'], draw: [{ pairs: ['a d', 'a d', 'b d', 'b d'], over: ['T', 2] }] },
    { id: 'row', name: 'Δύο στη σειρά', words: 'a^ib^{i+k}c^k', rules: ['S → XY'], more: ['X → aXb | ε', 'Y → bYc | ε'], asked: ['2026-06 2α', '2020-09 2α', '2020-07 2α', '2019-06 2α'], draw: [{ pairs: [AB, AB, AB], over: ['X', 0] }, { pairs: ['b c', 'b c'], over: ['Y', 0] }] },
    { id: 'or', name: 'Ή το ένα γεφύρι ή το άλλο', words: 'a^nb^n ή b^nc^n', rules: ['S → X | Y'], more: ['X → aXb | ε', 'Y → bYc | ε'], asked: ['2022-06 2α', '2021-09 2α'], draw: [{ pairs: [AB, AB], over: ['X', 0] }, 'ή', { pairs: ['b c', 'b c'], over: ['Y', 0] }] },
    { id: 'mirror', name: 'Το ίδιο γράμμα απέναντι', words: 'w = w^R', rules: ['S → aSa | bSb | a | b | ε'], asked: ['2024-09 2α'], draw: [{ pairs: ['a a', 'b b', 'b b'], road: 'a' }] },
    { id: 'three-two', name: 'Τρία εδώ, δύο εκεί', words: 'a^{3n}b^{2n}', rules: ['S → aaaSbb | ε'], asked: ['2020-09 2α'], draw: [{ pairs: ['aaa bb', 'aaa bb'] }] },
    { id: 'up-to-two', name: 'Ως δύο a για κάθε b', words: 'a^mb^n, m ≤ 2n', rules: ['S → aaSb | aSb | Sb | ε'], asked: ['2024-06 2α'], draw: [{ pairs: ['aa b', 'a b', ' b'] }] },
    { id: 'more', name: 'Περισσότερα a παρά b', words: 'a^mb^n, m > n', rules: ['S → aSb | P', 'P → aP | a'], asked: ['2022-06 2α', '2021-09 2α'], draw: [{ pairs: [AB, AB], road: 'aa', over: ['P', 2] }] }
  ],
  lines: [
    { text: 'Κάτω από κάθε γραμματική γράφεις ποιο μπαίνει με ποιο, και από ποια μεριά. Μετράει κι αυτό.' },
    { text: 'Τα ζευγάρια μπαίνουν δίπλα δίπλα ή το ένα μέσα στο άλλο, ποτέ σταυρωτά. Γι’ αυτό η a^nb^nc^n και η a^nb^mc^nd^m δεν έχουν τέτοια γραμματική.' },
    { text: 'Αν σου δίνουν τη γραμματική, κάνε ό,τι κάνει ο γερανός: ξεκίνα από S και γράψε τις πιο μικρές λέξεις, ώσπου να δεις τι κοινό έχουν.', asked: ['2023-09 2α', '2019-06 2β', '2018-06 2α'] }
  ]
};
export const LIGHTS = {
  id: 'exam-lights', name: BRIDGES.name,
  lines: [
    { text: 'Από μια L χωρίς συμφραζόμενα κρατάς μόνο όσες λέξεις ανήκουν και σε μια κανονική R: αυτό είναι L ∩ R, πάντα χωρίς συμφραζόμενα.', asked: ['2026-06 2β', '2023-09 2β', '2022-06 2β', '2019-09 2β'] },
    { text: 'Κάθε κανονική γλώσσα είναι και χωρίς συμφραζόμενα: το αυτόματό της είναι αυτόματο στοίβας που δεν αγγίζει τη στοίβα.', asked: ['2025-09 2β', '2021-06-1500 2α', '2021-06-1300 2α', '2020-09 2β'] }
  ]
};

/* ---------- The drawing. One unit is a pixel where a letter of the sheet is 18.7 px high; the svg is as many rem wide, so it grows with the letters ---------- */
const LONG = 30, THICK = 27, JOINT = 1.3, REM = 15, OUT = 13.5, BOARD = 24;
const split = p => { const i = p.indexOf(' '); return [[...p.slice(0, i)], [...p.slice(i + 1)]]; };
export const word = ({ pairs, road = '' }) => pairs.map(p => split(p)[0].join('')).join('') + road + pairs.map(p => split(p)[1].join('')).reverse().join('');

const n1 = v => String(Math.round(v * 10) / 10), at = ([x, y]) => `${n1(x)} ${n1(y)}`;
/** Always the same unsteady hand for the same stroke. */
const hand = seed => { let h = Math.imul(seed + 17, 2654435761); return (k = 1) => { h = Math.imul(h ^ h >>> 15, 2246822519) + 7 | 0; return ((h >>> 0) / 2 ** 32 - .5) * 2 * k; }; };

/** Whoever wrote the page, on the first bridge: tail, back, head, beak, breast, then the wing, the eye and the legs. */
const PIGEON = 'M.4-6.2Q7.5-13.6 14.6-14.6Q16.2-19.8 20.2-19.6Q23.2-19.3 23.2-16.8L26-15.4L22.9-14.8Q23.6-8.6 17.4-5.6Q11.5-3.9 6.6-6L-.6-3.6ZM7.6-9.8Q12.6-5.8 17.8-10.6M20.6-17.1v.1M12.4-4.8V0h2.4M16-5.2V0h2.4';
/** One arch with its left foot at x 0 and the feet at y 0: { w, h, up, svg }. up: how high it reaches, with its board. */
function arch({ pairs, road = '', over = null, tie = '', walks = false }, seed) {
  const layers = pairs.map(split), size = layers.map(l => Math.max(1, l[0].length, l[1].length)), n = size.reduce((a, b) => a + b, 0), shake = hand(seed);
  const mean = Math.max(n * LONG * 2 / Math.PI, THICK / 2 + 13), r = mean - THICK / 2, R = mean + THICK / 2, flat = road.length * LONG, w = 2 * R + flat, turn = Math.PI / 2 / n;
  /** a point at this distance from the middle of the arch, `t` up from its foot. side −1: left, 1: right */
  const pt = (side, d, t) => [side < 0 ? R - d * Math.cos(t) : R + flat + d * Math.cos(t), -d * Math.sin(t)], loose = ([x, y]) => [x + shake(.55), y + shake(.55)];
  const letter = ([x, y], c) => `<text x="${n1(x)}" y="${n1(y + 5.9)}">${safe(c)}</text>`;
  const stones = [], ties = [];
  const stone = (d, lit, empty) => stones.push(`<path class="stone${lit ? ' lit' : ''}${empty ? ' none' : ''}" d="${d}"/>`);
  let up = 0;
  for (const [i, two] of layers.entries()) {
    const from = up * turn, to = (up + size[i]) * turn, mid = (from + to) / 2;
    for (const [k, side] of [-1, 1].entries()) {
      const own = two[k].length ? two[k] : [''], step = (to - from) / own.length;
      for (const [j, c] of own.entries()) {
        /* What is read from left to right goes up on the left and down on the right. */
        const a = from + (k ? own.length - 1 - j : j) * step, b = a + step, m = (a + b) / 2, half = (b - a) / 2;
        const o0 = loose(pt(side, R, a + JOINT / R)), o1 = loose(pt(side, R, b - JOINT / R)), i1 = loose(pt(side, r, b - JOINT / r)), i0 = loose(pt(side, r, a + JOINT / r));
        stone(`M${at(o0)}Q${at(pt(side, R / Math.cos(half), m))} ${at(o1)}L${at(i1)}Q${at(pt(side, r / Math.cos(half), m))} ${at(i0)}Z`, i === 0, !c);
        if (c) stones.push(letter(pt(side, mean, m), c));
      }
      /* More than one that came in together are held by a bracket. */
      if (two[k].length > 1) { const p = d => t => at(pt(side, r - d, t)), c = 3 / r; ties.push(`<path class="tie" d="M${p(3)(from + c)}L${p(6)(from + c * 1.6)}Q${at(pt(side, (r - 6) / Math.cos((to - from) / 2 - c), mid))} ${p(6)(to - c * 1.6)}L${p(3)(to - c)}"/>`); }
    }
    const [x0, y] = pt(-1, r - (two[0].length > 1 ? 7 : 3.5), mid), [x1] = pt(1, r - (two[1].length > 1 ? 7 : 3.5), mid);
    ties.push(`<path class="tie" d="M${at([x0, y])}Q${at([(x0 + x1) / 2, y + 1.5 + (x1 - x0) * .035])} ${at([x1, y])}"/>`);
    up += size[i];
  }
  for (const [i, c] of [...road].entries()) {
    const x = R + i * LONG, box = [[x + JOINT, -R], [x + LONG - JOINT, -R], [x + LONG - JOINT, -r], [x + JOINT, -r]].map(loose);
    stone(`M${box.map(at).join('L')}Z`); stones.push(letter([x + LONG / 2, -mean], c));
  }
  let board = '', top = R;
  if (over) {
    const [sign, outside] = over, from = Math.max(size.slice(0, outside).reduce((a, b) => a + b, 0) * turn, .2), d = R + OUT, half = (Math.PI / 2 - from) / 2, steep = half > .01, near = steep ? R + 8 : d;   /* near: at its ends it comes closer, so that two of them have room beside each other */
    const p = (side, t, q = near) => at(pt(side, q, t)), round = side => at(pt(side, (d + near) / 2 / Math.cos(half), from + half)), mid = R + flat / 2; top = d + BOARD / 2 + 3;
    board = `<path class="over" d="M${p(-1, from, near - 5)}L${p(-1, from)}${steep ? `Q${round(-1)} ${at([R, -d])}` : ''}L${at([R + flat, -d])}${steep ? `Q${round(1)} ${p(1, from)}` : ''}L${p(1, from, near - 5)}"/><g transform="rotate(-2 ${n1(mid)} ${n1(-d)})"><rect class="board" x="${n1(mid - 12.5)}" y="${n1(-d - BOARD / 2)}" width="25" height="${BOARD}"/><text class="capital" x="${n1(mid)}" y="${n1(-d + 6.6)}">${safe(sign)}</text></g>`;
  }
  if (tie) board += `<text class="red-word" x="${n1(R + flat / 2)}" y="6">${safe(tie)}</text>`;
  if (walks) { board += `<path class="pigeon" transform="translate(${n1(R + flat / 2 - 14)} ${n1(-R - .8)})" d="${PIGEON}"/>`; top = R + 23; }
  return { w, r, R, flat, up: top, svg: `${ties.join('')}${stones.join('')}${board}` };
}

const DEEP = 26, SHORE = 15, PIER = 23, OR = 62;
export function bridge(draw) {
  const parts = draw.map((d, i) => typeof d === 'string' ? d : arch(d, i * 31 + word(d).length)), up = Math.max(...parts.map(p => p.up ?? 0)) + 2;
  const shake = hand(draw.length * 7 + parts[0].w | 0), marks = []; let x = SHORE, svg = '';
  /** Ground: the line one stands on, how it falls into the water, and three strokes under it. side −1: the bank on the left */
  const bank = (x, side) => { const s = side, foot = x - s * THICK; marks.push(`<path class="ground" d="M${at([x + s * SHORE, shake(.6)])}L${at([foot, shake(.6)])}Q${at([foot - s * 1.5, 9])} ${at([foot + s * 3, DEEP - 4])}"/>`, ...[3, 12, 21].map(d => `<path class="hatch" d="M${at([x + s * (SHORE - d) - 1, 3.5])}l-5 7"/>`)); };
  const pier = (a, b) => marks.push(`<path class="ground" d="M${at([a + 3, DEEP - 4])}Q${at([a + 1, 9])} ${at([a, 0])}L${at([b, shake(.5)])}Q${at([b - 1, 9])} ${at([b - 3, DEEP - 4])}"/>`, ...[.25, .5, .75].map(k => `<path class="hatch" d="M${at([a + (b - a) * k + 3, 4])}l-5 7"/>`));
  const water = mid => marks.push(`<path class="water" d="M${at([mid - 13, DEEP - 11.5])}q3.2-3.4 6.5 0t6.5 0t6.5 0t6.5 0M${at([mid - 5, DEEP - 5.5])}q3.2-3.4 6.5 0t6.5 0"/>`);
  for (const [i, p] of parts.entries()) {
    if (typeof p === 'string') { svg += `<text class="or" x="${n1(x + OR / 2)}" y="${n1(-22)}">${safe(p)}</text>`; x += OR; continue; }
    const alone = side => typeof (parts[i + side] ?? '') === 'string';
    if (alone(-1)) bank(x, -1);
    svg += `<g transform="translate(${n1(x)})">${p.svg}</g>`; water(x + p.w / 2);
    if (alone(1)) bank(x + p.w, 1); else pier(x + p.w - THICK, x + p.w + PIER + THICK);
    x += p.w + (alone(1) ? 0 : PIER);
  }
  const W = x + SHORE, H = up + DEEP;
  return `<svg class="bridge" viewBox="0 ${n1(-up)} ${n1(W)} ${n1(H)}" style="width:${n1(W / REM * 10) / 10}rem" role="img" aria-label="Γεφύρι: ${draw.map(d => typeof d === 'string' ? d : word(d)).join(' ')}">${marks.join('')}${svg}</svg>`;
}

/* ---------- The page ---------- */
/** A rule on one line, with the piece that brings the yellow stones under the same highlighter: aSb where the outermost pair is 'a b'. */
function rule(text, draw) {
  const outer = draw.filter(d => d.pairs).map(d => split(d.pairs[0]).map(s => s.join('')));
  return text.split(' ').map(t => { const s = maths(t); return outer.some(([l, r]) => t.length === l.length + r.length + 1 && t.startsWith(l) && t.endsWith(r) && /[A-Z]/.test(t[l.length])) ? `<i>${s}</i>` : s; }).join('\u00a0');
}
/** A sentence of the hand with its signs in print: 'S → aSb | ε', 'L ∩ R', 'a^nb^nc^n' and a single S, each on one line. */
export function typed(text) {
  const out = []; let signs = [];
  const print = (end = '') => { if (signs.length) out.push(`<b>${maths(signs.join('\u00a0'))}</b>${end}`); signs = []; };
  for (const w of text.split(' ')) { const [, t, end] = /^(.*?)([.,:]*)$/.exec(w); if (/^([A-Za-z|∩→^{}]+|ε)$/.test(t)) { signs.push(t); if (end) print(end); } else { print(); out.push(maths(w)); } }
  print(); return out.join(' ');
}
const where = ({ asked, fell: own }) => asked || own ? `<p class="asked"><b>έπεσε</b> ${own ? maths(own) : safe(fell(asked).text.replaceAll(' · ', '\u00a0·\u00a0').replace(/ (?=\d|\()/g, '\u00a0'))}</p>` : '';
const row = r => `<li><header><h3><mark>${maths(r.name)}</mark></h3><b>${maths(r.words.replace(/ /g, '\u00a0'))}</b></header>${bridge(r.draw)}<p class="rules">${[...r.rules, ...r.more ?? []].map(t => `<span>${rule(t, r.draw)}</span>`).join('')}</p>${where(r)}</li>`;
const line = l => `<li class="line"><p>${typed(l.text)}</p>${where(l)}</li>`, list = inside => `<ul class="bridges">${inside}</ul>`;
/** Made when it is first asked for. */
const page = ({ id, name }, make) => { let made = null; return { id, name, area: BRIDGES.name, get sheet() { return made ??= make(); } }; };
export const PAGES = [page(BRIDGES, () => list(`<li class="first"><p>${typed(BRIDGES.first)}</p></li>${BRIDGES.rows.map(row).join('')}${BRIDGES.lines.map(line).join('')}`)), page(LIGHTS, () => list(LIGHTS.lines.map(line).join('')))];

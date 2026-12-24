/* What a lantern asks, done with the hands: the board that stands before the lantern while he works on it. What there is to do and what is right comes with the
   exercise (doing.js), here it gets its picture, its buttons and its keys. Style: hands.css. For whoever has lanterns, inside a scene:

     import { byHand } from '../practice/hands.js';
     const done = await byHand(game, s, x, { slip: () => { game.sound('stuck', at); game.lost([x.skill], { spot }); keep(); } });
     if (!done) return;                              he pressed «Άλλη φορά»
     …the lantern burns, game.won(…, { hard: x.hard })… await s.say(null, done.why);

     byHand(game, s, x, { slip, exhibit }) → null | { why, slips }     x: what next() of index.js gave. It stays until it is right or he goes away. After something wrong it says
                                         why, shows it on the machine where there is one, and what he had made stays for him to change
          slip(why)       once for every wrong try          exhibit(show) → element: how the place itself shows x.show for a question that is still a choice
     goalOf(x)            what the goal line says meanwhile, up to 50 letters
   A question without a hand (Σωστό ή Λάθος, and what can only be argued) is asked in the talk box with its answers, and «Άλλη φορά» is always the last of them.
   Keys: W A S D or the arrows and E, 1 to 9 for the tiles, X takes the last one back, R is «Έτοιμο», Q leaves. Mouse and finger press the thing itself. */
import './hands.css';
import { accepts as makes } from '../../../theory/grammar.js';
import { createDrawing } from '../../../ui/drawing.js';
import { maths, open } from '../../../ui/marking.js';
import { row, tape, word } from '../../../ui/pieces.js';
import { STEPS, into, nextTo } from '../../../ui/ring.js';
import { NONE, read } from './doing.js';
import { ε } from './kit.js';

const LATER = 'Άλλη φορά', TICK = .05;
const GOALS = { write: 'Γράψε την απάντηση με τα πλακίδια', arrow: 'Πήγαινε το βέλος στην κατάστασή του', circles: 'Σημάδεψε τις καταστάσεις', link: 'Βάλε τα βέλη ε που λείπουν', walk: 'Διάβασε τη λέξη πάνω στο αυτόματο', sort: 'Βάλε κάθε κάρτα στη θέση της', derive: 'Βγάλε τη λέξη από το S', rules: 'Γράψε τους κανόνες της γραμματικής', cut: 'Κόψε τη λέξη', tape: 'Κάνε εσύ ό,τι κάνει η μηχανή' };
export const goalOf = x => x?.hand ? GOALS[x.hand.kind] : 'Διάλεξε την απάντηση';
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
const nice = q => q.replace(/^q(\d)$/, 'q_$1');
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export async function byHand(game, s, x, { slip = () => {}, exhibit = null } = {}) {
  if (!x.hand) return chosen(game, s, x, slip, exhibit);
  const board = createBoard(game, s, x);
  try { return await KINDS[x.hand.kind](board, x.hand, slip); } finally { board.remove(); }
}

async function chosen(game, s, x, slip, exhibit) {
  const list = (x.answers ?? [x.best]).slice(0, 3), what = x.show && (exhibit?.(x.show) ?? (x.show.text ? row(el('div', 'piece asks', `<span>${x.show.text.split('\n').map(maths).join('<br>')}</span>`)) : null));
  for (let slips = 0; ; slips++) {
    if (what) game.panel(what);
    let k; try { k = await s.ask(null, x.ask, [...list, LATER]); } finally { game.panel(null); }
    if (!(k >= 0 && k < list.length)) return null;
    const why = x.why(list[k]);
    if (x.check(list[k])) return { why, slips };
    slip(why); await s.say(null, why); if (s.skipped) return null;
  }
}

/* ---------- The board ---------- */
function createBoard(game, s, x) {
  const root = document.getElementById('ui'), h = x.hand, touch = () => root.dataset.hands === 'touch';
  const me = el('section', `lamp-board ${h.kind}`, `<p class="wish">${maths(h.ask)}</p><div class="stage"></div><div class="work"></div><p class="why" role="status" hidden></p><div class="tiles"></div><div class="foot"></div>`);
  me.setAttribute('role', 'group'); me.setAttribute('aria-label', 'Το φανάρι');
  const $ = q => me.querySelector(q), stage = $('.stage'), work = $('.work'), why = $('.why'), tiles = $('.tiles'), foot = $('.foot');
  let got, live = false, at = null, drawing = null, gone = false, picks = null;   /* picks: a circle is being chosen on the drawing */
  const things = () => [...me.querySelectorAll('[data-do]:not([disabled])')];
  const ring = e => { me.querySelector('.at')?.classList.remove('at'); at = e ?? null; at?.classList.add('at'); into(at, at?.closest('.work, .tiles, .stage')); };
  const press = id => { if (live && id) got = id; };
  for (const t of ['pointerdown', 'touchstart']) me.addEventListener(t, e => e.stopPropagation(), { passive: true });   /* the .hud stops every touch, and with it the clicks */
  me.addEventListener('click', e => { e.stopPropagation(); press(e.target.closest('[data-do]:not([disabled])')?.dataset.do); });
  const busy = () => game.ui?.saying;
  const step = (dx, dy) => { if (busy()) return false; if (!live) return; if (picks) return void (drawing.move(dx || dy) && game.sound('click')); const e = at?.isConnected ? nextTo(at, things(), dx, dy) : things()[0]; if (e) { ring(e); game.sound('click', { gain: .4 }); } };
  const direct = id => () => busy() ? false : void press($(`[data-do="${id}"]:not([disabled])`)?.dataset.do), enter = () => busy() ? false : void (live && (picks ? drawing.choose() : press(at?.isConnected ? at.dataset.do : null)));
  const keys = { KeyE: enter, Enter: enter, Space: enter, KeyQ: direct('later'), KeyX: direct('undo'), Backspace: direct('undo'), KeyR: direct('ready') };
  for (const [k, d] of Object.entries(STEPS)) keys[k] = () => step(...d);
  for (let i = 0; i < 9; i++) keys[`Digit${i + 1}`] = () => busy() ? false : press(tiles.querySelectorAll('[data-do]:not([disabled])')[i]?.dataset.do);

  const button = (id, html, { key = '', name = '', off = false, label = '' } = {}) => `<button type="button" tabindex="-1" data-do="${esc(id)}" class="${name}"${off ? ' disabled' : ''}${label ? ` aria-label="${esc(label)}"` : ''}>${key ? `<kbd>${key}</kbd>` : ''}<b>${html}</b></button>`;
  const api = {
    game, s, x, stage, work, tiles, button,
    say(text, look = '') { why.innerHTML = maths(text ?? ''); why.hidden = !text; why.dataset.look = look; if (text) why.scrollIntoView?.({ block: 'nearest' }); },
    /** list: [[id, text, off?]…] */
    keys(list, ready = null, undo = false) {
      tiles.innerHTML = list.map(([id, text, off], i) => button(id, maths(text), { key: i < 9 ? i + 1 : '', name: 'tile', off })).join('');
      foot.innerHTML = button('later', LATER, { key: 'Q', name: 'quiet' }) + (undo === false ? '' : button('undo', 'Σβήσε', { key: 'X', name: 'quiet', off: !undo })) + (h.none ? button(NONE, h.none, { name: 'none' }) : '') + (ready === null ? '' : button('ready', 'Έτοιμο', { key: 'R', name: 'main', off: !ready }));
    },
    /** Waits for the next press, and says what was pressed. On a drawing: also a circle, 'at:q0'. */
    async next({ circles = false, among, keep } = {}) {
      got = undefined; ring(things().find(e => e.dataset.do === keep) ?? things().find(e => !e.closest('.foot')) ?? things().at(-1)); if (circles) { at?.classList.remove('at'); at = null; }
      if (circles) { picks = drawing.pick({ among, first: circles === true ? undefined : circles }); picks.then(id => { if (id && got === undefined) got = `at:${id}`; }); }
      await s.wait(.12); live = true;
      for (let n = 0; got === undefined; n++) await (s.skipped ? new Promise(ok => setTimeout(ok, 50)) : s.wait(TICK));
      live = false; if (circles) { picks = null; drawing.cancel(); }
      return got;
    },
    draw(m, more = {}) {
      const text = m.moves.filter(([p, l]) => !(m.miss ?? []).some(([q, k]) => q === p && k === l));
      drawing = createDrawing({ states: m.states.map(q => ({ ...q, note: more.means?.[q.id] })), alphabet: m.alphabet, pad: .3, may: [...text.map(([p, , q]) => [p, q]), ...more.may ?? []] });
      drawing.paper(0); stage.replaceChildren(drawing.el); me.classList.add('drawn');
      const set = (o = {}) => drawing.set({ start: m.start, finals: m.finals, moves: text, ...o, ...o.more && { moves: [...text, ...o.more] } }); set();
      return Object.assign(drawing, { put: set, base: text });
    },
    /** Reads a word on the drawing as it stands, and lights what comes of it. */
    async show(m, w) {
      const d = createDrawing({ states: m.states, alphabet: m.alphabet, pad: .3, may: m.moves.map(([p, , q]) => [p, q]) }), old = [...stage.children], strip = word(w, { name: 'Λέξη' }), box = el('div', 'trial'); box.append(d.el, strip); d.paper(0); d.set({ start: m.start, finals: m.finals, moves: m.moves }); stage.replaceChildren(box);
      try {
        await s.wait(.35); let q = m.start; d.token(q); strip.at(0);
        for (const [i, l] of [...w].entries()) { game.sound('note'); q = await d.step(q, l) ?? q; strip.at(i + 1); await s.wait(.12); }
        const yes = m.finals.includes(q); strip.append(el('b', `verdict ${yes ? 'yes' : 'no'}`, yes ? 'ΝΑΙ' : 'ΟΧΙ')); strip.look(yes ? 'good' : 'bad'); game.sound(yes ? 'bell' : 'locked'); await s.wait(1);
      } finally { d.remove(); stage.replaceChildren(...old); }
    },
    /** The board as the exercise shows what it is about: a machine, two of them, a table, or lines of signs. */
    exhibit(o = x.show) {
      if (!o || h.machine && h.kind !== 'tape') return;
      const all = o.kind === 'machine' ? [o.machine] : o.kind === 'machines' ? o.machines : [];
      if (all.length && all.every(m => m?.states?.[0]?.x !== undefined)) {
        stage.replaceChildren(...all.map((m, i) => { const d = createDrawing({ states: m.states, alphabet: m.alphabet, pad: .3, may: m.moves.map(([p, , q]) => [p, q]) }), box = el('figure', '', all.length > 1 ? `<figcaption>${i ? 'Δεύτερο' : 'Πρώτο'}</figcaption>` : ''); d.paper(0); d.set({ start: m.start, finals: m.finals, moves: m.moves.filter(([p, l]) => !(m.miss ?? []).some(([q, k]) => q === p && k === l)) }); box.append(d.el); return box; }));
        me.classList.add('drawn'); return;
      }
      if (o.kind === 'table' && o.rows) stage.innerHTML = `<table>${o.rows.map(r => `<tr>${r.map(c => `<td>${maths(String(c))}</td>`).join('')}</tr>`).join('')}</table>`;
      else if (o.text) stage.innerHTML = `<p class="lines">${o.text.split('\n').map(maths).join('<br>')}</p>`;
    },
    ring,
    async right(text, slips) { game.sound('right'); await s.wait(.25); return { why: text, slips }; },
    remove() { if (gone) return; gone = true; drawing?.remove(); me.remove(); root.removeAttribute('data-exam'); game.keys(null); game.hero.freeze(false); }
  };
  game.keys(keys); game.hero.freeze('calm'); root.setAttribute('data-exam', ''); root.querySelector('.hud').append(me); game.sound('page');
  requestAnimationFrame(() => me.classList.add('on'));
  return api;
}

/** After «Έτοιμο»: right, or why not. Everything he had made stays. */
async function judged(b, h, a, slip, count) {
  if (h.check(a)) return b.right(h.why(a), count.n);
  count.n++; b.game.sound('wrong', { gain: .7 }); slip(h.why(a)); b.say('');
  const t = h.trial?.(a); if (t && t.word.length < 9 && t.machine.states?.[0]?.x !== undefined && plain(t.machine)) await b.show(t.machine, t.word);
  b.say(h.why(a), 'bad'); return null;
}
/** One arrow for every letter: a word has one way, and it can be shown. */
const plain = m => m.states.every(q => m.alphabet.every(l => m.moves.filter(x => x[0] === q.id && x[1] === l).length === 1));

/* ---------- What there is to do ---------- */
const KINDS = {
  async write(b, h, slip) {
    const count = { n: 0 }, wide = h.tiles.length > 7; let text = [], keep = null;
    if (h.machine) b.draw(h.machine); else b.exhibit();
    b.tiles.classList.toggle('many', wide);
    const shown = () => { const t = text.join(''); return h.set ? `{${t.replaceAll(',', ', ')}<u></u>}` : `${t ? maths(h.expression ? t.replaceAll('∪', ' ∪ ') : t) : ''}<u></u>`; };
    for (;;) {
      b.work.innerHTML = `<p class="text">${h.lead ? `<i>${maths(h.lead)}</i> ` : ''}${shown()}</p>`;
      b.keys(h.tiles.map(t => [t, t, text.length >= h.max]), h.set || h.lead || text.length > 0 || !h.number && !h.expression, text.length > 0);
      const a = await b.next({ keep });
      keep = a; if (a === 'later') return null;
      if (a === 'undo') { text.pop(); b.game.sound('wipe', { gain: .4 }); continue; }
      if (a !== 'ready' && a !== NONE) { text.push(a); b.say(''); b.game.sound('note', { gain: .5 }); continue; }
      const done = await judged(b, h, a === NONE ? NONE : text.join('') === 'ε' ? '' : text.join(''), slip, count); if (done) return done;
      keep = a === NONE ? null : 'undo';
    }
  },

  async arrow(b, h, slip) {
    const count = { n: 0 }, [[from, l]] = h.machine.miss, d = b.draw(h.machine, { may: h.machine.states.map(q => [from, q.id]), means: h.means }); let to = null;
    for (;;) {
      if (to) { d.stub(null); d.put({ more: [[from, l, to]] }); d.light({ arrows: [[from, l]] }, 'hot'); } else { d.put(); d.stub(from, l); d.light(null); }
      b.keys([], !!to);
      const a = await b.next({ circles: to ?? true }); if (a === 'later') return null;
      if (a !== 'ready') { to = a.slice(3); b.say(''); b.game.sound('note'); continue; }
      const done = await judged(b, h, to, slip, count); if (done) return done;
    }
  },

  async circles(b, h, slip) {
    const count = { n: 0 }, d = b.draw(h.machine); let on = h.final ? [...h.machine.finals] : [];
    if (h.start) d.light({ states: h.start }, 'hot');
    for (let last = true; ;) {
      if (h.final) d.put({ finals: on }); else d.light({ states: on }, 'good');
      b.work.innerHTML = `<p class="text small">${h.final ? 'Διπλές' : 'Σημαδεμένες'}: ${on.length ? maths([...on].sort().map(nice).join(', ')) : 'καμία'}</p>`;
      b.keys([], true);
      const a = await b.next({ circles: last }); if (a === 'later') return null;
      if (a !== 'ready') { const id = last = a.slice(3); on = on.includes(id) ? on.filter(q => q !== id) : [...on, id]; b.say(''); b.game.sound(on.includes(id) ? 'note' : 'wipe'); continue; }
      const done = await judged(b, h, on, slip, count); if (done) return done;
    }
  },

  async link(b, h, slip) {
    const count = { n: 0 }, d = b.draw(h.machine, { may: h.best }), name = q => h.machine.states.find(x => x.id === q).name; let list = [], from = null;
    for (;;) {
      d.put({ more: list.map(([p, q]) => [p, 'ε', q]) }); d.light(from ? { states: [from] } : null, 'hot');
      b.work.innerHTML = `<p class="text small">${from ? `Από την ${maths(name(from))}: πού πάει το βέλος ε;` : 'Διάλεξε από πού φεύγει ένα βέλος ε.'}</p>`;
      b.keys([], list.length > 0 && !from, list.length > 0 || !!from);
      const a = await b.next({ circles: from ?? true }); if (a === 'later') return null;
      if (a === 'undo') { if (from) from = null; else list.pop(); b.game.sound('wipe', { gain: .4 }); continue; }
      if (a !== 'ready') { const id = a.slice(3); b.say(''); b.game.sound('note'); if (!from) from = id; else { if (id !== from && !list.some(([p, q]) => p === from && q === id)) list.push([from, id]); from = null; } continue; }
      const done = await judged(b, h, list, slip, count); if (done) return done;
    }
  },

  async walk(b, h, slip) {
    const d = b.draw(h.machine), strip = word(h.word, { at: 0, name: 'Λέξη' }), letters = [...h.word], name = q => h.machine.states.find(x => x.id === q).name; let i = 0, n = 0;
    b.work.append(row(strip)); d.token(h.path[0]);
    while (i < letters.length) {
      const here = h.path[i], l = letters[i]; strip.at(i); b.keys([]);
      const a = await b.next({ circles: here }); if (a === 'later') return null;
      if (a.slice(3) === h.path[i + 1]) { b.say(''); b.game.sound('note'); await d.step(here, l); i++; continue; }
      n++; b.game.sound('wrong', { gain: .7 }); const why = `Είσαι στην ${name(here)} και διαβάζεις ${l}. Βρες το βέλος ${l} που φεύγει από την ${name(here)}.`; slip(why); d.light({ arrows: [[here, l]] }, 'hot'); b.say(why, 'bad');
    }
    strip.at(i); d.light(null); const yes = h.machine.finals.includes(h.path[i]); strip.look(yes ? 'good' : 'bad'); b.game.sound(yes ? 'bell' : 'locked'); await b.s.wait(.8);
    return b.right(h.why(n), n);
  },

  async sort(b, h, slip) {
    const count = { n: 0 }, put = h.items.map(() => null); let keep = null, bad = [];
    if (h.machine) b.draw(h.machine); else if (['machine', 'table', 'grammar'].includes(b.x.show?.kind)) b.exhibit();
    for (;;) {
      b.work.innerHTML = `<ul>${h.items.map(([t], i) => `<li class="${bad.includes(i) ? 'bad' : ''}"><span>${maths(t)}</span><div>${h.boxes.map((x, k) => b.button(`put:${i}:${k}`, maths(x), { name: put[i] === k ? 'on' : '' })).join('')}</div></li>`).join('')}</ul>`;
      const full = put.every(v => v !== null); b.keys([], full);
      const a = await b.next({ keep: full && !bad.length && keep ? 'ready' : keep }); if (a === 'later') return null;
      if (a !== 'ready') { const [, i, k] = a.split(':').map(Number); put[i] = k; bad = bad.filter(j => j !== i); if (!bad.length) b.say(''); b.game.sound('note', { gain: .5 }); const next = put.findIndex(v => v === null); keep = next < 0 ? a : `put:${next}:0`; continue; }
      const done = await judged(b, h, put, slip, count); if (done) return done;
      bad = h.wrongAt(put); keep = `put:${bad[0]}:0`;
    }
  },

  async derive(b, h, slip) {
    const g = h.grammar, forms = [[g.start]], vars = new Set(g.rules.map(r => r[0])), out = f => f.join('') || 'ε', goal = [...h.word]; let n = 0, keep = null;
    const reaches = f => makes({ start: '§', rules: [['§', f], ...g.rules] }, h.word);
    for (;;) {
      const f = forms.at(-1), at = f.findIndex(c => vars.has(c)), done = at < 0 && f.join('') === h.word;
      b.work.innerHTML = `<p class="text form">${forms.map((x, i) => `<span class="${i === forms.length - 1 ? 'now' : ''}">${i === forms.length - 1 && at >= 0 ? maths(x.slice(0, at).join('')) + `<mark>${maths(x[at])}</mark>` + maths(x.slice(at + 1).join('')) : maths(out(x))}</span>`).join(' ⇒ ')}</p><p class="small">Θέλουμε: ${maths(ε(goal.join('')))}</p>`;
      if (done) { await b.s.wait(.6); return b.right(h.why(n), n); }
      b.keys(g.rules.map(([v, side], i) => [`rule:${i}`, `${v} → ${out(side)}`, v !== f[at]]), null, forms.length > 1);
      b.tiles.classList.add('rules');
      const a = await b.next({ keep }); keep = a; if (a === 'later') return null;
      if (a === 'undo') { forms.pop(); b.say(''); b.game.sound('wipe', { gain: .4 }); continue; }
      const [v, side] = g.rules[+a.slice(5)], to = [...f.slice(0, at), ...side, ...f.slice(at + 1)];
      if (reaches(to)) { forms.push(to); b.say(''); b.game.sound('note'); continue; }
      n++; const why = `Με τον κανόνα ${v} → ${out(side)} γίνεται ${out(to)}, και από εκεί δεν βγαίνει πια η ${ε(h.word)}. Διάλεξε άλλον κανόνα.`; slip(why); b.game.sound('wrong', { gain: .7 }); b.say(why, 'bad');
    }
  },

  async rules(b, h, slip) {
    const m = open({ goal: '', tell: '', ...h.part }); let n = 0, keep = null; b.exhibit();
    for (;;) {
      const q = m.ask();
      b.work.innerHTML = m.rows().map(r => `<button type="button" tabindex="-1" class="rule${r.now ? ' now' : ''}" data-do="row:${esc(r.id)}">${r.html.replace(/<kbd>.*?<\/kbd>/, '')}</button>`).join('');
      b.keys(q.pieces.map(p => [`piece:${p.id}`, p.id]), m.ready, true); b.tiles.classList.toggle('many', q.pieces.length > 7);
      const a = await b.next({ keep }); keep = a; if (a === 'later') return null;
      if (a !== 'ready') { const cut = a.indexOf(':'); if (a === 'undo' ? m.undo() : m.press(a.slice(0, cut), a.slice(cut + 1))) { b.game.sound(a === 'undo' ? 'wipe' : 'note', { gain: .45 }); b.say(''); } continue; }
      const r = m.read(); if (!r.fail) return b.right(h.part.why(''), n);
      n++; slip(r.fail.says); b.game.sound('wrong', { gain: .7 }); b.say(r.fail.says, 'bad'); keep = 'undo';
    }
  },

  async cut(b, h, slip) {
    const count = { n: 0 }, need = h.names.length - 1, w = [...h.word]; let at = [], keep = null; if (b.x.show?.kind === 'language') b.exhibit();
    const part = i => ε(w.slice(at[i - 1] ?? 0, i < need ? at[i] ?? w.length : w.length).join(''));
    for (;;) {
      const full = at.length === need;
      b.work.innerHTML = `<div class="knife">${Array.from({ length: w.length + 1 }, (_, i) => { const n = at.filter(p => p === i).length; return `${b.button(`gap:${i}`, '✂', { name: `gap${n ? ` cut n${Math.min(n, 4)}` : ''}`, off: full, label: `Κόψε μετά από ${i} γράμματα` })}${i < w.length ? `<i>${w[i]}</i>` : ''}`; }).join('')}</div>
        <p class="parts">${h.names.map((x, i) => `<span>${maths(x)} = <b>${i <= at.length && (i < at.length || full) ? part(i) : '?'}</b></span>`).join('')}</p>`;
      b.keys([], full, at.length > 0);
      const a = await b.next({ keep: full ? 'ready' : keep }); if (a === 'later') return null;
      if (a === 'undo') { at.pop(); b.say(''); b.game.sound('wipe', { gain: .4 }); continue; }
      if (a !== 'ready') { const p = +a.slice(4); at = [...at, p].sort((x, y) => x - y); keep = a; b.say(''); b.game.sound('stamp', { gain: .6 }); continue; }
      const done = await judged(b, h, at, slip, count); if (done) return done;
    }
  },

  async tape(b, h, slip) {
    const cells = [...h.tape], strip = tape(h.tape, { head: h.head, state: h.state ? nice(h.state) : '', name: 'Ταινία' }), top = h.states ? 'Κάνει' : ''; let head = h.head, i = 0, n = 0, act = null, state = null, keep = null;
    if (h.pieces) b.stage.innerHTML = '<p class="lines pieces-row"></p>'; else b.exhibit({ kind: 'text', text: b.x.show.text.split('\n').filter(l => !l.startsWith('λέξη')).join('\n').replace(/, δ/g, '\nδ') });
    b.work.append(row(strip), el('p', 'small count')); const says = b.work.querySelector('.count');
    for (;;) {
      const goal = h.script[i];
      if (!goal && !h.loops) { await b.s.wait(.5); return b.right(h.why(n), n); }
      if (!goal) { n++; const why = 'Κοίτα τα βήματα που έκανες: ξανακάνει τα ίδια. Πάτα «Τρέχει για πάντα».'; b.say(why, 'bad'); }
      if (h.pieces) b.stage.firstChild.innerHTML = h.pieces.map((p, k) => `<span class="${k === goal?.piece ? 'now' : k < (goal?.piece ?? 99) ? 'past' : ''}">${maths(p)}</span>`).join(' ');
      says.innerHTML = goal ? h.pieces ? `Σειρά έχει το ${maths(h.pieces[goal.piece])}.` : `Βήμα ${i + 1}${h.loops || h.none ? '' : ` από ${h.script.length}`}. Διάλεξε τι κάνει η κεφαλή, και μετά την κατάσταση.` : '';
      b.keys(goal ? [...h.acts.map(t => [`act:${t}`, t]), ...(h.states ?? []).map(q => [`to:${q}`, nice(q)])] : []); b.tiles.classList.add('acts');
      for (const e of b.tiles.children) { e.classList.toggle('on', e.dataset.do === `act:${act}` || e.dataset.do === `to:${state}`); if (e.dataset.do.startsWith('to:')) e.classList.add('state'); }
      const a = await b.next({ keep }); keep = a; if (a === 'later') return null;
      if (a === NONE) { if (h.check(NONE)) return b.right(h.why(NONE), n); n++; const why = 'Δεν έχει σταματήσει ακόμα, αλλά κάθε βήμα είναι καινούργιο. Συνέχισε, και θα δεις.'; slip(why); b.game.sound('wrong', { gain: .7 }); b.say(why, 'bad'); continue; }
      if (a.startsWith('act:')) act = a.slice(4); else state = a.slice(3);
      b.game.sound('click'); if (act === null || h.states && state === null) continue;
      if (act === goal.act && (!h.states || state === goal.state)) {
        b.say(''); if (act === '→' || act === '←') head += act === '→' ? 1 : -1; else { cells[head] = act; strip.write(head, act); }
        strip.head(head, h.states ? nice(state) : undefined); b.game.sound(act.length && '→←'.includes(act) ? 'tock' : 'note'); i++;
      } else { n++; slip(goal.why); b.game.sound('wrong', { gain: .7 }); b.say(goal.why, 'bad'); }
      act = state = null; keep = null;
    }
  }
};

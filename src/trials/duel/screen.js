/* The strip repeats the floor at reading size. The same small drawings also illustrate the optional exam pages.
   All the buttons use the very same moves as the keys. A finger acts on the way down, so holding S can wipe the row. */
import { RIGHT } from './rules.js';
import { maths } from '../../ui/maths.js';
import { BANNER, BOARD, DOTS, IN, KEYS, NOPE, OUT, UNSAID, YES, often, plate } from './words.js';
import './duel.css';

const el = (tag, look, on) => { const e = document.createElement(tag); e.className = look; on?.append(e); return e; };
const WAYS = { up: 'W', left: 'A', right: 'D', down: 'S' };
/** No line ends inside a sum or a comparison, nor between a number and its letter: «n + 1 a» stays together. */
export const tie = text => text.replace(/ ([≥≤=≠∈∉+−]) /g, '\u00a0$1\u00a0').replace(/(^|\s)(n|\d+n?) ([ab])(?![\p{L}^_])/gu, '$1$2\u00a0$3');

const colors = { a: '#f08a2e', b: '#52a6fa', yes: '#60d98d', no: '#ff795f' };
/* One SVG unit is one pixel at the intended size. Opposite directions take opposite sides of the line. */
function dots(m, diagram = false) {
  const { n, real, arrows, at, loop } = m;
  if (!n) return '';
  const r = n > 7 ? 7 : real ? 14 : 11, step = Math.min(real ? 52 : 56, 254 / n), width = step * n, x = i => (i - .5) * step;
  let paths = '', nodes = '', light = '', names = '';
  for (const a of arrows) {
    const u = x(a.from), v = x(a.to), d = Math.sign(v - u), color = colors[a.c];
    const below = (u === v || n === 2) ? a.c === 'b' : d < 0, f = below ? 1 : -1;
    const h = Math.abs(v - u) > step + 1 ? 30 : 17;
    const end = v - d * (r + 1), z = 22 + f * 4;
    const path = d ? `M${u} ${z} Q${(u + end) / 2} ${z + f * h} ${end} ${z}` :
      `M${u - 3} ${22 + f * (r - 3)} c-15 ${f * 13} 21 ${f * 13} 6 0`;
    const head = d ? `M${end} ${z} l${-d * 6} ${-f} l${d * 3} ${f * 6}Z` : `M${u + 3} ${22 + f * r} l6 ${f} -4 ${f * 4}Z`;
    if (a.edge) paths += `<path d="${path}" stroke="white" stroke-width="5"/>`;
    paths += `<path d="${path}" stroke="${color}" stroke-width="2.6" pathLength="1"/><path d="${head}" fill="${color}"/>`;
  }
  m.circles.forEach(({ lamp, says }, j) => {
    const u = x(j + 1), live = j + 1 === at, fill = lamp ? colors[says] : '#242939';
    const text = lamp ? says === 'yes' ? YES : NOPE : real ? DOTS[j] : '';
    if (loop?.circle === j + 1) nodes += `<circle cx="${u}" cy="22" r="${r + 3}" stroke="white" stroke-width="2"/>`;
    nodes += `<circle cx="${u}" cy="22" r="${r}" fill="${fill}" stroke="${says ? colors[says] : '#f4efe0'}" stroke-width="2"/>`;
    if (live && !lamp) light = `<circle class="traveller" cx="${u}" cy="22" r="${r - 1}" fill="#ffe14d"/>`;
    if (text) names += `<text x="${u}" y="22" fill="${live ? '#161923' : '#fff'}" font-size="${lamp ? Math.min(12, r * .93) : 13}" dy=".35em" text-anchor="middle">${text}</text>`;
  });
  if (diagram) paths += `<path d="M${x(3)} -4v11m-4 -5 4 5 4 -5" stroke="white" stroke-width="2"/>`;
  return `<svg width="${width}" height="44" viewBox="0 0 ${width} 44" fill="none">${paths}${nodes}${light}${names}</svg>`;
}
const five = { n: 5, real: true, circles: DOTS.map((_, j) => ({ says: j > 0 && j < 4 ? 'yes' : 'no' })) };
function row(s) {
  const word = s.cells.map((t, i) => {
    const read = s.read && !t.empty && s.cells.slice(0, i + 1).filter(t => !t.empty).length === s.read;
    return `<b class="${t.c}${t.pow ? ' pow' : ''}${t.ghost || t.empty ? ' ghost' : ''}${read ? ' read' : ''}${s.line === i + 1 ? ' limit' : ''}">${t.empty ? '' : maths(t.c + (t.pow ? '^n' : ''))}</b>`;
  }).join('');
  const n = s.cells.length, bar = s.bar, a = bar && bar.from * 100 / n, w = bar && (bar.to - bar.from) * 100 / n;
  return `<div class="duel-word">${word}${bar ? `<i style="left:${a}%;width:${w}%"></i><strong style="left:clamp(30px,${a + w / 2}%,100% - 30px)">${often(s.times)}</strong>` : ''}</div>`;
}
function picture({ level, picture: p }, kind) {
  switch (kind) {
    case 'five': return dots({ ...five, arrows: RIGHT.arrows }, true) +
      `<div><b style="color:${colors.a}">a</b>　<b style="color:${colors.b}">b</b>　<b style="color:${colors.yes}">${YES}</b>　<b style="color:${colors.no}">${NOPE}</b></div>`;
    case 'board': return BOARD[level].join('<br>');
    case 'plate': return plate(p.n);
    case 'lamps': return [0, 1, 2].map(k => `<div>${often(k)}　<em>${YES}</em></div>`).join('');
    case 'banner': return BANNER.lost.split(' · ')[0];
    case 'rings': return dots({ ...p.original.machine, arrows: [], loop: null });
    case 'word': return row({ ...p.original, bar: null });
    case 'bracket': return row(p.original);
    case 'return': return dots({ ...p.original.machine, at: p.first[p.n], arrows: p.original.machine.arrows.filter(a => a.edge || a.from < p.loop.p) }) + row(p.original);
    case 'lost': return dots(p.final.machine) + row(p.final) + `<div class="bad">✗ ${OUT}</div>`;
  }
}

export function createScreen(on) {
  const strip = el('div', 'duel'), plain = el('div', 'duel-plain', strip), graph = el('div', 'duel-machine', strip), label = el('div', 'duel-label', strip), word = el('div', 'duel-cells', strip), tally = el('div', 'duel-tally', strip), banner = el('div', 'duel-banner', strip);
  const hands = el('div', 'duel-hands'), cross = el('div', 'duel-cross', hands), middle = el('b', 'duel-mid', cross), right = el('div', 'duel-right', hands), small = el('div', 'duel-small', right);
  /* A finger answers when it comes down, and may stay: «Σβήσε ένα» held wipes all of it. */
  const button = (look, key, box, down, up) => { const b = el('button', `duel-key ${look}`, box), t = el('span', '', b), k = el('kbd', '', b); k.textContent = key; b.tabIndex = -1; b.dataset.key = `Key${key}`;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('held'); down(); }); for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => { if (b.classList.contains('held')) { b.classList.remove('held'); up?.(); } });
    b.click = () => { down(); up?.(); };
    let was = null; b.say = (text, off = false) => { if (was !== (was = `${text}${off}`)) { t.innerHTML = maths(text); b.classList.toggle('none', !text); b.classList.toggle('off', off); b.classList.toggle('long', [...text].length > 2); b.setAttribute('aria-label', text); } }; return b; };
  const ways = Object.fromEntries(Object.entries(WAYS).map(([way, key]) => [way, button(way, key, cross, () => on.press(way), () => on.lift(way))]));
  const swap = button('swap', 'C', small, on.swap), rise = button('rise', 'Q', small, on.rise), big = button('big', 'E', right, on.go); rise.say(KEYS.up);
  const root = document.getElementById('ui'), hud = root.querySelector('.hud') ?? root;

  const bubble = el('div', 'duel-bubble', hands);
  const paper = el('article', 'duel-paper', hands);
  /* The HUD cancels touches to protect the buttons beneath it. Let the paper keep its own scrolling. */
  paper.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  let touch = null;
  paper.addEventListener('pointerdown', e => { e.stopPropagation(); touch = [e.clientX, e.clientY]; });
  paper.addEventListener('pointercancel', () => { touch = null; });
  paper.addEventListener('pointerup', e => {
    e.stopPropagation();
    if (touch && Math.hypot(e.clientX - touch[0], e.clientY - touch[1]) < 9) on.go();
    touch = null;
  });
  let shown = '', written = '', told = '', n, spacing, light, tip;
  return {
    strip, hands, call(text) { bubble.innerHTML = maths(text); },
    up(yes) { if (yes) hud.append(hands); else hands.remove(); },
    blink(on = false) { const b = on ? big : rise; b.classList.remove('blink'); void b.offsetWidth; b.classList.add('blink'); },
    move(a, t) {
      if (!light) return;
      const d = (a.from - a.to) * spacing, u = t * t * (3 - 2 * t);
      if (a.fresh && tip) {
        tip.previousElementSibling.setAttribute('stroke-dasharray', u + ' 1');
        tip.setAttribute('opacity', Math.max(0, 5 * u - 4));
      }
      const side = !d || n === 2 ? a.c === 'b' ? 1 : -1 : Math.sign(d);
      light.setAttribute('transform', `translate(${d ? d * (1 - u) : -6 * Math.sin(u * 2 * Math.PI)} ${side * Math.sin(Math.PI * u) * (d ? 10 : 17)})`);
    },
    show(s, move, { busy, line, book, page = 0 }) {
      const c = book || busy && !line ? null : move.cross;
      for (const way in ways) ways[way].say(c?.[way] ?? '', way === 'up' && c?.up === 'ⁿ');
      cross.classList.toggle('none', !c); cross.classList.toggle('waits', line); middle.textContent = c ? move.middle : '';
      big.say(book ? KEYS.next : line ? KEYS.go : busy ? KEYS.faster : move.big, !busy && !book && move.off);
      big.classList.toggle('hurry', busy && !line && !book); swap.say(book || busy ? '' : move.swap); rise.say(book ? '✕ ' + KEYS.close : KEYS.up);
      hands.classList.toggle('reading', !!book);
      if (book) {
        const { picture: kind, line, notes, whole } = book.pages[page];
        paper.innerHTML = `<small>${page + 1} / ${book.pages.length}</small><div class="duel-picture ${kind}">${picture(book, kind)}</div><section><p>${maths(tie(line))}</p>${notes.map(t => '<div>' + maths(tie(t)) + '</div>').join('')}</section>${whole ? '<p class="duel-proof">' + maths(tie(whole)) + '</p>' : ''}`;
        paper.scrollTop = 0;
      }
      const m = s.machine, now = JSON.stringify(m);
      if (now !== shown) {
        shown = now;
        graph.innerHTML = `<span>${s.n ? 'n = ' + s.n : UNSAID}</span>${dots(m)}`;
        n = m.n; spacing = Math.min(m.real ? 52 : 56, 254 / n); light = graph.querySelector('.traveller'); tip = graph.querySelector('path:last-of-type');
        const lit = m.circles[m.at - 1];
        label.textContent = lit?.label ? lit.label + ' · ' + (lit.says === 'yes' ? YES : NOPE) : '';
        banner.textContent = m.banner?.text ?? ''; banner.dataset.tone = m.banner?.tone ?? '';
      }
      const cells = JSON.stringify([s.level, s.cells, s.line, s.read, s.times]);
      if (written !== cells) { written = cells; plain.textContent = BOARD[s.level][0]; word.innerHTML = s.cells.length ? row(s) : ''; }
      const t = s.tally + s.frame;
      if (told !== t) {
        told = t; tally.dataset.frame = s.frame;
        const sign = s.frame === 'in' ? '✓ ' + IN : s.frame === 'out' ? '✗ ' + OUT : '';
        tally.innerHTML = (sign ? '<small>' + sign + '</small> ' : '') + maths(s.tally);
      }
    }
  };
}

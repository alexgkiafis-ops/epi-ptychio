/* The strip repeats the floor at reading size. The same small drawings also illustrate the optional exam pages.
   All the buttons use the very same moves as the keys. A finger acts on the way down, so holding S can wipe the row. */
import { column, depth, path } from './paths.js';
import { EVEN, RIGHT } from './rules.js';
import { maths } from '../../ui/maths.js';
import { BIG, BOARD, DOTS, IN, KEYS, NOPE, OUT, YES, LOOP, MIDDLE, ROUND, PARITY, START, STARTING, often, plate, flag } from './words.js';
import './duel.css';

const el = (tag, look, on) => { const e = document.createElement(tag); e.className = look; on?.append(e); return e; };
const WAYS = { up: 'W', left: 'A', right: 'D', down: 'S' };
/** No line ends inside a sum or a comparison, nor between a number and its letter: «n + 1 a» stays together. */
export const tie = text => text.replace(/ ([≥≤=≠∈∉+−]) /g, '\u00a0$1\u00a0').replace(/(^|\s)(n|\d+n?) ([ab])(?![\p{L}^_])/gu, '$1$2\u00a0$3');

const outcomes = () => PARITY.map((name, i) => `<div style="color:${i ? colors.no : colors.yes}">${name} · ${i ? NOPE : YES}</div>`).join('');
const colors = { a: '#f08a2e', b: '#52a6fa', yes: '#60d98d', no: '#ff795f' };
/* One SVG unit is one pixel at the intended size. Opposite directions take opposite sides of the line. */
function fixedDots(m) {
  const { n, at, loop } = m, w = n * 28 + 12, r = n === 8 ? 10 : 12;
  const x = i => w / 2 + 56 * column(n, i), y = i => 49 + 56 * depth(n, i);
  let strokes = '', rings = '', labels = '';
  for (const a of m.arrows) {
    const points = Array.from({ length: 17 }, (_, i) => {
      const [u, v] = path(n, a, i / 16);
      return [w / 2 + 56 * u, 49 + 56 * v];
    });
    const self = a.from === a.to && a.from > n / 2;
    const line = !self ? points : a.c === 'a' ? points.slice(0, 9) : points.slice(8);
    const [u, v] = line.at(-1), [l, h] = line.at(-2);
    strokes += `<polyline points="${line.join(' ')}" stroke="${colors[a.c]}" stroke-width="2.5"/><path transform="translate(${u} ${v}) rotate(${Math.atan2(v-h,u-l)*180/Math.PI})" d="M1 0L-5 -3V3Z" fill="${colors[a.c]}"/>`;
  }
  m.circles.forEach(({ lamp, says }, j) => {
    const i = j + 1, cx = x(i), cy = y(i), tint = colors[says] ?? '#fff2ce';
    if (loop?.circle === i) {
      rings += `<circle cx="${cx}" cy="${cy}" r="${r+3}" stroke="white" stroke-width="2"/>`;
      labels += `<text x="${cx}" y="${cy < 49 ? 12 : 96}">${LOOP}</text>`;
    }
    rings += `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${tint}" stroke-width="3" fill="${lamp ? tint : '#191925'}"/>`;
    if (lamp) labels += `<text x="${cx}" y="${cy+4}" font-size="12" stroke="${tint}" stroke-width="3" paint-order="stroke" fill="#161923">${says === 'yes' ? YES : NOPE}</text>`;
    else if (i === at) rings += `<circle class="traveller" cx="${cx}" cy="${cy}" r="${r-2}" fill="#ffe14d"/>`;
    /* The little triangle beside the start is only a few pixels high on the floor of a phone. */
    if (i === 1 && at === 1) labels += `<path class="duel-origin" d="M${cx-r-4} ${cy} l-11 -7 v14 Z"/>`;
    if (i === 1 && at !== 1) labels += `<text x="${cx}" y="12">${START}</text>`;
  });
  return `<svg width="${w}" height="99" viewBox="0 0 ${w} 99" fill="none">${strokes}${rings}<g text-anchor="middle" fill="white" font-size="14">${labels}</g></svg>`;
}
function dots(m, diagram = false) {
  if (m.fixed) return fixedDots(m);
  const { n, real, arrows, at, loop } = m;
  if (!n) return '';
  const r = n > 7 ? 7 : real || n === 2 ? 17 : 12, step = Math.min(real ? 52 : 56, 254 / n), width = step * n, x = i => (i - .5) * step;
  let paths = '', nodes = '', light = '', names = '';
  for (const a of arrows) {
    const u = x(a.from), v = x(a.to), d = Math.sign(v - u), color = colors[a.c];
    const below = (u === v || n === 2 && !arrows.some(b => b.to === a.from && b.from === a.to)) ? a.c === 'b' : d < 0, f = below ? 1 : -1;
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
    const text = lamp && n < 8 ? says === 'yes' ? YES : NOPE : real ? DOTS[j] : !j && n === 2 ? START : '';
    if (loop?.circle === j + 1) nodes += `<circle class="return" cx="${u}" cy="22" r="${r + 3}" stroke="white" stroke-width="2"/>`;
    nodes += `<circle cx="${u}" cy="22" r="${r}" fill="${fill}" stroke="${says ? colors[says] : '#f4efe0'}" stroke-width="2"/>`;
    if (live && (!lamp || m.tracing)) light = `<circle class="traveller" cx="${u}" cy="22" r="${r - 1}" fill="#ffe14d"/>`;
    if (text && !(live && m.tracing)) names += `<text x="${u}" y="22" fill="${live ? '#161923' : '#fff'}" font-size="${lamp ? Math.min(12, r * .93) : 13}" dy=".35em" text-anchor="middle">${text}</text>`;
  });
  if (diagram) paths += `<path d="M${x(real ? 3 : 1)} -7v11m-4 -5 4 5 4 -5" stroke="white" stroke-width="2"/>`;
  if (loop) names += `<text x="${Math.max(20, Math.min(width - 20, x(loop.circle)))}" y="-8" font-size="15" text-anchor="middle" fill="white">${LOOP}</text>`;
  return `<svg style="margin-top:${loop ? 18 : 6}px" width="${width}" height="44" viewBox="0 0 ${width} 44" fill="none">${paths}${nodes}${light}${names}</svg>`;
}
const five = { n: 5, real: true, circles: DOTS.map((_, j) => ({ says: j > 0 && j < 4 ? 'yes' : 'no' })) };
function row(s, split = false) {
  let n = 0, inside = false;
  const word = s.cells.map((t, i) => {
    if (t.pow && s.line > n && s.line < n + 2) inside = true;
    n += t.pow ? 2 : 1;
    const read = s.read && !t.empty && s.cells.slice(0, i + 1).filter(t => !t.empty).length === s.read;
    return `<b class="${t.c}${t.at === 'y' ? ' rim' : ''}${t.pow ? ' pow' : ''}${t.ghost || t.empty ? ' ghost' : ''}${read ? ' read' : ''}">${t.empty ? '' : maths(t.c + (t.pow ? '^n' : ''))}</b>`;
  }).join('');
  const bar = s.bar, a = bar && bar.from * 100 / n, w = bar && (bar.to - bar.from) * 100 / n;
  const names = split ? [[0, a], [a, w], [a + w, 100 - a - w]].map(([left, width], i) =>
    width ? `<span class="duel-part" style="left:${left}%;width:${width}%">${'xyz'[i]}</span>` : '').join('') : '';
  const mid = s.middle, mark = mid ? `<span class="duel-centre" style="left:${mid.from * 100 / n}%;width:${(mid.to - mid.from) * 100 / n}%">${MIDDLE}</span>` : '';
  const tick = s.line ? `<span class="duel-limit${inside ? ' inside' : ''}" style="left:${s.line * 100 / n}%"></span><span class="duel-caption" style="--at:${s.line * 100 / n}%">${flag(s)}</span>` : '';
  return `<div class="duel-word">${names}${word}${tick}${mark}${bar ? `<i style="left:${a}%;width:${w}%"><u>−</u><u>+</u></i><strong style="left:clamp(30px,${a + w / 2}%,100% - 30px)">${often(s.times)}</strong>` : ''}</div>`;
}
function samples(rows) {
  return rows.map(({ word, good }, i) => `<div><span>${'<i></i>'.repeat(i + 1)}</span><div>${[...word].map(c => `<b class="${c}">${c}</b>`).join('')}</div><strong class="${good ? '' : 'bad'}">${good ? '✓' : '✗'}</strong></div>`).join('');
}
function picture({ picture: p }, kind) {
  if (kind === 'five' || kind === 'even') {
    const even = kind === 'even', m = even ? { ...EVEN, circles: [{ says: 'yes' }, { says: 'no' }] } : { ...five, arrows: RIGHT.arrows };
    return dots(m, true) + `<div><b style="color:${colors.a}">a</b>　<b style="color:${colors.b}">b</b>　<b style="color:${colors.yes}">${YES}</b>　<b style="color:${colors.no}">${NOPE}</b></div>` + (even ? outcomes() : '');
  }
  const lost = kind === 'lost' || kind === 'copies', s = lost ? p.final : p.original, split = kind === 'split';
  return `<div>${ROUND(p.n)}</div>` + dots(s.machine) + row(split ? { ...s, line: null } : s, split) + (lost ? `<div class="bad">✗ ${OUT}</div>` : `<em>✓ ${IN}</em>`);
}

export function createScreen(on) {
  const strip = el('div', 'duel'), plain = el('div', 'duel-plain', strip), graph = el('div', 'duel-machine', strip), label = el('div', 'duel-label', strip), word = el('div', 'duel-cells', strip), tally = el('div', 'duel-tally', strip), examples = el('div', 'duel-examples', strip), banner = el('div', 'duel-banner', strip);
  const hands = el('div', 'duel-hands'), cross = el('div', 'duel-cross', hands), middle = el('b', 'duel-mid', cross), right = el('div', 'duel-right', hands), small = el('div', 'duel-small', right);
  /* A finger answers when it comes down, and may stay: «Σβήσε ένα» held wipes all of it. */
  const button = (look, key, box, down, up) => { const b = el('button', `duel-key ${look}`, box), t = el('span', '', b), k = el('kbd', '', b); b.cap = k; k.textContent = key; b.tabIndex = -1; b.dataset.key = `Key${key}`;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('held'); down(); }); for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => { if (b.classList.contains('held')) { b.classList.remove('held'); up?.(); } });
    b.click = () => { down(); up?.(); };
    let was = null; b.say = (text, off = false) => { if (was !== (was = `${text}${off}`)) { t.innerHTML = maths(text); b.classList.toggle('none', !text); b.classList.toggle('off', off); b.classList.toggle('long', [...text].length > 2); b.setAttribute('aria-label', text); } }; return b; };
  const ways = Object.fromEntries(Object.entries(WAYS).map(([way, key]) => [way, button(way, key, cross, () => on.press(way), () => on.lift(way))]));
  const swap = button('swap', 'C', small, on.swap), rise = button('rise', 'Q', small, on.rise), big = button('big', 'E', right, on.go); rise.say(KEYS.up);
  const root = document.getElementById('ui'), hud = root.querySelector('.hud') ?? root;

  const bubble = el('div', 'duel-bubble', hands), beside = el('div', 'duel-beside');
  const tag = el('div', 'duel-flag', hands);
  const pins = [];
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
  let fixed = false, shown = '', written = '', told = '', n, spacing, light, tip;
  return {
    strip, hands,
    highlight(topic, strength) {
      for (const e of [strip, hands]) {
        if (e.dataset.topic !== topic) e.dataset.topic = topic;
        if (topic) e.style.setProperty('--glow', 'rgb(255 225 77 / ' + strength.toFixed(2) + ')');
      }
    },
    call(text, standing, wrong) {
      /* The player facing a slab may have the maker behind the camera. */
      if (text && standing) { beside.textContent = text; hud.append(beside); }
      else beside.remove();
      bubble.innerHTML = standing ? '' : maths(text);
      bubble.classList.toggle('wrong', wrong);
    },
    pulse(skipped = false) {
      /* At zero the two ends of the bracket meet without crossing any of its letters. */
      if (skipped) for (const tile of word.querySelectorAll?.('.ghost') ?? [])
        tile.animate?.([{ outline: '3px solid #ffe14d' }, { outline: '0 solid transparent' }], 530);
      const ring = graph.querySelector('.return');
      ring?.animate?.([{ strokeWidth: 2 }, { strokeWidth: 6 }, { strokeWidth: 2 }], 260);
    },
    place(floor) {
      const point = floor.project(), marks = floor.labels();
      for (let i = 0; i < Math.max(marks.length, pins.length); i++) {
        const pin = pins[i] ??= el('span', 'duel-pin', hands), mark = marks[i];
        if (!mark) { if (!pin.hidden) pin.hidden = true; continue; }
        if (pin.hidden) pin.hidden = false;
        if (pin.textContent !== mark.text) pin.textContent = mark.text;
        pin.classList.toggle('hot', !!mark.hot);
        pin.classList.toggle('run', !!mark.width);
        if (pin.mark !== mark) {
          pin.mark = mark;
          pin.classList.toggle('sign', !!mark.sign);
          pin.classList.toggle('count', !!mark.count);
          pin.classList.toggle('pulse', !!mark.sign && (mark.sign === floor.now.cue || floor.now.cue === 'both'));
        }
        /* Keep the count on its own side of the player's head on an upright phone. */
        pin.classList.toggle('near', !!mark.count && mark.u <= 0 && mark.u > -.24);
        pin.classList.toggle('far', !!mark.count && mark.u > 0 && mark.u < .24);
        pin.style.width = mark.width ? mark.width * innerWidth / 2 + 'px' : '';
        const pos = `translate(${Math.round((1 + mark.u) * innerWidth / 2)}px,${Math.round((1 - mark.v) * innerHeight / 2)}px) translate(-50%,${mark.width ? '-100%' : '-50%'})`;
        if (pin.style.transform !== pos) pin.style.transform = pos;
      }
      if (!point) { if (tag.style?.display) tag.style.display = ''; return; }
      const shift = tag.dataset.seams === 'true' ? 'calc(-100% - 1px)' : tag.dataset.run === 'true' ? 'calc(-100% - 15px)' : '0%';
      const pos = `translate(${Math.floor((1 + point.x) * innerWidth / 2)}px,${Math.round((1 - point.y) * innerHeight / 2)}px) translate(-100%,${shift})`;
      if (tag.style.transform !== pos || !tag.style.display) { tag.style.transform = pos; tag.style.display = 'block'; }
    },
    hint(text) {
      const p = root.querySelector('.goal .now p');
      if (p && p.dataset.duel !== text) p.dataset.duel = text;
    },
    miss(way) {
      for (const e of [way === 'big' ? big : ways[way], root.querySelector('.goal')]) if (e) { e.classList.remove('blink'); void e.offsetWidth; e.classList.add('blink'); }
    },
    up(yes) {
      const fold = root.querySelector('.goal .fold');
      if (fold) { if (yes) fold.dataset.duel = STARTING.details; else delete fold.dataset.duel; }
      if (yes) hud.append(hands);
      else {
        /* Q removes the button before the finger comes up. */
        for (const b of [...Object.values(ways), swap, rise, big]) b.classList.remove('held');
        hands.remove();
      }
    },
    blink(on = false) { const b = on && !big.classList.contains('none') ? big : strip; b.classList.remove('blink'); void b.offsetWidth; b.classList.add('blink'); },
    move(a, t) {
      if (!light) return;
      if (a.spring) return light.setAttribute('transform', `translate(${22 * Math.sin(Math.PI * t)} 0)`);
      if (fixed) {
        const [u, v] = path(n, a, t * t * (3 - 2 * t), true);
        light.setAttribute('transform', `translate(${56 * (u - column(n, fixed))} ${56 * (v - depth(n, fixed))})`);
        return;
      }
      const d = (a.from - a.to) * spacing, u = t * t * (3 - 2 * t);
      if (a.fresh && tip) {
        tip.previousElementSibling.setAttribute('stroke-dasharray', u + ' 1');
        tip.setAttribute('opacity', Math.max(0, 5 * u - 4));
      }
      const side = !d || n === 2 ? a.c === 'b' ? 1 : -1 : Math.sign(d);
      light.setAttribute('transform', `translate(${d ? d * (1 - u) : -6 * Math.sin(u * 2 * Math.PI)} ${side * Math.sin(Math.PI * u) * (d ? 10 : 17)})`);
    },
    show(s, move, { busy, line, beat, walking, book, page = 0 }) {
      const opening = s.opening, acting = opening && !['grey', 'turn', 'gold'].includes(opening);
      hands.classList.toggle('introducing', !!s.intro);
      hands.classList.toggle('speaking', !!s.intro || !!line);
      hands.classList.toggle('scored', opening === 'gold');
      strip.classList.toggle('opening', !!opening);
      bubble.classList.toggle('far', s.side === 'south');
      const auto = beat?.do === 'press' || beat?.do === 'send', hurry = walking && !line;
      const c = opening ? move.cross : auto ? { left: KEYS.less, right: KEYS.more } : book || s.demo || busy && !line ? null : move.cross;
      for (const way in ways) {
        const key = ways[way], peak = way === 'up';
        if (way === 'right') key.cap.textContent = c?.right === KEYS.b ? 'B' : 'D';
        key.say(peak && !s.power ? '' : c?.[way] ?? '', !auto && move.intro && !move.middle);
        key.classList.toggle('pulse', !!c && (opening ? s.pulse && ['left', 'right'].includes(way) : !busy && (s.cue === way || s.cue === 'both' && ['left', 'right'].includes(way))));
        key.classList.toggle('playing', opening !== 'check' && s.key === way || auto && beat.do === 'press' && way === (beat.d > 0 ? 'right' : 'left'));
      }
      cross.classList.toggle('none', !c); cross.classList.toggle('waits', !!acting || !!line); middle.textContent = auto ? often(beat.k) : c ? move.middle : '';
      const last = book && page + 1 === book.pages.length;
      big.say(opening ? move.big : book ? last ? KEYS.close : KEYS.next : line ? KEYS.go : beat?.do === 'send' ? BIG.give : hurry ? KEYS.faster : busy ? beat && beat.do !== 'walk' ? KEYS.go : '' : move.big, !busy && !book && move.off);
      big.classList.toggle('pulse', !busy && !book && s.cue === 'big');
      big.classList.toggle('playing', opening !== 'check' && s.key === 'big' || beat?.do === 'send');
      big.classList.toggle('hurry', !!hurry && !line && !book && !auto); swap.say(book || busy ? '' : move.swap); rise.say(book ? last ? '' : '✕ ' + KEYS.close : KEYS.up);
      hands.classList.toggle('reading', !!book);
      if (book) {
        const { picture: kind, line, notes, whole } = book.pages[page];
        paper.innerHTML = `<small>${page + 1} / ${book.pages.length}</small><div class="duel-picture ${kind}">${picture(book, kind)}</div><section><p>${maths(tie(line))}</p>${notes.map(t => '<div>' + maths(tie(t)) + '</div>').join('')}</section>${whole ? '<p class="duel-proof">' + maths(tie(whole)) + '</p>' : ''}`;
        paper.classList.toggle('notes', !whole && (kind === 'round' || book.level === 1));
        paper.scrollTop = 0;
      }
      const m = s.machine, now = JSON.stringify([m, s.power, s.caption, s.compare, opening === 'gold', s.marks.you]);
      if (now !== shown) {
        shown = now;
        const score = opening && opening !== 'gold' && s.marks.you ? '<small>' + STARTING.score(s.marks.you) + '</small>' : '';
        graph.innerHTML = `<span>${plate(s.n, s.power)}${score}</span>${dots(m)}`;
        fixed = m.fixed && m.at; n = m.n; spacing = Math.min(m.real ? 52 : 56, 254 / n); light = graph.querySelector('.traveller'); tip = graph.querySelector('path:last-of-type');
        const lit = m.circles[m.at - 1];
        label.style.color = s.caption && m.fixed ? colors[s.yes ? 'yes' : 'no'] : '';
        label.innerHTML = s.caption || (m.parity ? outcomes() : lit?.label ? lit.label + ' · ' + (lit.says === 'yes' ? YES : NOPE) : '');
        banner.innerHTML = s.compare ? s.compare.map((w, j) => `<div>${j ? '✗' : '✓'} ${w} → ${YES}</div>`).join('') : (m.banner?.text ?? '').replace(' · ', '<br>'); banner.dataset.tone = m.banner?.tone ?? '';
      }
      strip.classList.toggle('locked', s.locked);
      const cells = JSON.stringify([s.level, s.cells, s.line, s.middle, s.read, s.bar, s.times, s.locked, s.samples, opening]);
      if (written !== cells) { written = cells; plain.innerHTML = (BOARD[s.level][0] + '<div>' + BOARD[s.level][1] + '</div>').replace(/[ab]/g, c => `<span style="color:${colors[c]}">${c}</span>`); tag.dataset.seams = s.level === 4; tag.dataset.run = !!s.middle && s.line > s.middle.from; tag.textContent = s.line ? flag(s) : '';
        word.innerHTML = s.cells.length ? row(s) : '';
        examples.innerHTML = s.samples ? samples(s.samples) : '';
        examples.classList.toggle('pop', !!beat?.pop);
      }
      strip.dataset.cue = busy ? '' : s.cue ?? '';
      const t = s.tally + s.frame;
      if (told !== t) {
        told = t; tally.dataset.frame = s.frame;
        const sign = s.frame === 'in' ? '✓ ' + IN : s.frame === 'out' ? '✗ ' + OUT : '';
        tally.innerHTML = (sign ? '<small>' + sign + '</small> · ' : '') + maths(s.tally.replace(/^✓ |^✗ /, ''));
      }
    }
  };
}

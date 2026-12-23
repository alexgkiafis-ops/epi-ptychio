/* The sheet of an exam question that the player has already answered without knowing it (docs/places/opening.md, 8), and writes now.
   Only the paper: what it says comes in, what happens on it is told by src/courses/k25/class/reveal.js. Style: exam.css.
   The drawing is an SVG in the measures of plan() (x 0 to 360), so that the same circles hold from a phone to a wide screen.

     createExam(text, plan, { sound }) → {
       element          for the .hud. It takes the left of a wide screen and the bottom of a tall one
       open()  close()  unfolds, and folds itself into the corner
       mark(on)         the line of the language lights up        plaque(on)   the notice of the door slides over it, letter on letter
       ask()            the rest of the question is written       note(id)     one more pencil note, and its piece of the formula is underlined
       draw()           the machine, faint, without what the player has to put in
       pick(caption)    → which circle         letter(caption, i) → which letter, for the i-th arrow that has none      press(caption) → when it is pressed
                        Each says beside its question how it is answered: the keys, or for a finger that the circles are touched
       start(id, first)   key(id, first)   put(i, letter, first)   what goes where. first: where the player had put it, if that was elsewhere: it slides
       tag(name)        'start', 'final', 'empty', 'move', 'state', 'whole': the word of the lesson, stuck beside the thing
       finish()         ticks, two arrows into one, q0 q1 q2       answer()   the sentence over the drawing
       move(d)   take(letter)   what the keys do. false: nothing is being asked, so the key means what it always does
     } */
import './exam.css';
import { maths } from './maths.js';

const Y = 88, R = 29, SVG = 'http://www.w3.org/2000/svg';
/* How a circle is chosen. A and D (or the arrows) move the yellow one, E takes it; a finger, or a mouse, presses the circle itself.
   exam.css shows the half that fits the player's hands. */
const HOW = '<span class="keys"><i class="to"></i><kbd>A</kbd><kbd>D</kbd><i class="to right"></i><span>άλλος κύκλος</span><kbd>E</kbd><span>αυτός</span></span><span class="touch">Άγγιξε έναν κύκλο</span>';
const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; };
const head = (x, y, a) => { const p = d => `${(x + Math.cos(a + d) * 8).toFixed(1)} ${(y + Math.sin(a + d) * 8).toFixed(1)}`; return `M${p(2.7)}L${x} ${y}L${p(-2.7)}`; };

/** The line of an arrow, and where its letter stands: { d, x, y }. spread: its two loops still stand side by side. */
export function route(e, spread) {
  if (e.from === e.to) {
    const lean = spread ? e.side * 13 : 0, x = e.x0 + lean, y = Y - R + (lean ? 3 : 1), w = lean ? 8 : 11;
    return { d: `M${x - w} ${y}C${x - w * 1.9} ${y - 36} ${x + w * 1.9} ${y - 36} ${x + w} ${y}${head(x + w, y, 1.85)}`, x: x + (lean ? lean * .55 : 0), y: y - 35 };
  }
  const s = Math.sign(e.x1 - e.x0), up = e.bend * 11, x0 = e.x0 + s * Math.sqrt(R * R - up * up), x1 = e.x1 - s * (Math.sqrt(R * R - up * up) + 3), mid = (x0 + x1) / 2, y = Y + up;
  return { d: `M${x0} ${y}Q${mid} ${y + e.bend * 13} ${x1} ${y}${head(x1, y, (s > 0 ? 0 : Math.PI) - s * e.bend * .32)}`, x: mid, y: y + (e.bend > 0 ? 19 : e.bend < 0 ? -13 : -8) };
}

export function createExam(text, plan, { sound = () => {} } = {}) {
  const pieces = text.formula.map(([id, t]) => { const h = maths(t).replace(/^ | $/g, '&nbsp;'); return id ? `<span class="p" data-id="${id}">${h}</span>${id === 'bar' ? '<wbr>' : ''}` : t.trim() ? `<span class="j">${h}</span>` : ' '; }).join('');
  const element = el('section', 'exam-sheet', `<i class="crease"></i><i class="cup"></i>
    <div class="words"><header><b>${maths(text.head)}</b><span class="stamp">${text.stamp}</span></header>
      <p class="given">${text.given}</p><div class="line"><p class="formula">${pieces}</p><p class="formula plaque" aria-hidden="true">${pieces}</p></div>
      <p class="asks" hidden>${text.asks[0]}<u>${text.asks[1]}</u>${text.asks[2]} <small>${text.other}</small></p><ul class="notes"></ul></div>
    <div class="space"><p class="corner">${text.corner}</p><p class="yes" hidden>${text.answer[0]}<u>${text.answer[1]}<small>${text.opens}</small></u>${text.answer[2]}</p>
      <div class="plan"></div><p class="regular" hidden>${text.regular}</p><div class="do" hidden><b></b><span></span></div></div>`);
  const $ = q => element.querySelector(q), box = $('.do'), row = box.querySelector('span'), svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 360 200');
  const { nodes, all } = plan, blank = [all.find(e => e.bend === 0 && e.from !== e.to), all.find(e => e.from === e.to && e.side === 0)], cut = nodes.map(n => n.id).sort((a, b) => node(a).x - node(b).x);
  function node(id) { return nodes.find(n => n.id === id); }
  const word = (x, y, t, name = '') => `<text x="${x}" y="${y}" class="${name}">${t}</text>`;
  svg.innerHTML = all.map((e, i) => { const twin = all.some(o => o !== e && o.from === e.from && o.to === e.to), r = route(e, twin), b = blank.indexOf(e);
    return `<g class="edge${twin ? ' twin' : ''}" data-i="${i}" ${b >= 0 ? `data-blank="${b}"` : ''}><path d="${r.d}"/>${word(r.x, r.y, b >= 0 ? '?' : e.letter)}</g>`; }).join('')
    + plan.edges.filter(e => e.both).map(e => { const r = route(e); return `<g class="edge one"><path d="${r.d}"/>${word(r.x, r.y - 1, 'a, b')}</g>`; }).join('')
    + `<g class="arrow"><path d="M0 22L0 ${Y - R - 4}${head(0, Y - R - 3, Math.PI / 2)}"/><path class="lamp" d="M-5 8h10l2 9h-14zM0 8v-5"/></g>`
    + nodes.map(n => `<g class="node" data-id="${n.id}" role="button" aria-label="${n.name}" transform="translate(${n.x} ${Y})"><circle class="hit" r="38"/><circle r="${R}"/><circle class="twice" r="${R - 5}"/>
      ${word(0, 6, n.q.replace(/(\d)/, '<tspan dy="4" class="low">$1</tspan>'), 'q')}${word(0, 45, n.name, 'name')}${word(0, 58, 'a ✓ b ✓', 'ticks')}</g>`).join('');
  $('.plan').append(svg);

  let ask = null, at = 1;
  const G = id => svg.querySelector(`[data-id=${id}]`), show = () => { for (const n of nodes) G(n.id).classList.toggle('at', !!ask?.nodes && cut[at] === n.id); };
  const done = v => { const { ok } = ask; ask = null; box.hidden = true; row.replaceChildren(); element.removeAttribute('data-ask'); for (const g of svg.querySelectorAll('.wants')) g.classList.remove('wants'); show(); sound('pencil'); ok(v); };
  const button = (label, key, value) => { const b = el('button', '', `<b>${label}</b><kbd>${key}</kbd>`); b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); if (ask) done(value); }; return b; };
  const wait = (caption, how, buttons) => new Promise(ok => { ask = { ok, ...how }; box.hidden = false; box.firstElementChild.textContent = caption; row.replaceChildren(...buttons); element.dataset.ask = how.kind; show(); });
  for (const g of svg.querySelectorAll('.node')) g.addEventListener('pointerdown', e => { if (ask?.nodes) { e.preventDefault(); at = cut.indexOf(g.dataset.id); done(g.dataset.id); } });
  /** Something slides from where the player had put it to where it is in the door. */
  const slide = (put, first, right) => { put(first ?? right); if (first && first !== right) setTimeout(() => { put(right); sound('page', { gain: .5 }); }, 520); };
  const strip = (name, x, y, lines, turn = -2) => { const g = document.createElementNS(SVG, 'g'), n = Math.max(...lines.map(l => l.length)) * 5.9 + 10, h = lines.length * 11 + 5;
    g.setAttribute('class', `tag ${name}`); g.setAttribute('transform', `translate(${x} ${y}) rotate(${turn})`);
    g.innerHTML = `<rect x="${-n / 2}" y="-10" width="${n}" height="${h}"/>${lines.map((l, i) => word(0, 1 + i * 11, l)).join('')}`; svg.append(g); };

  return {
    element,
    open() { sound('page'); requestAnimationFrame(() => element.classList.add('on')); },
    close() { element.classList.add('away'); sound('page'); setTimeout(() => element.remove(), 700); },
    mark(on) { $('.line').classList.toggle('lit', on); },
    plaque(on) { $('.line').classList.toggle('same', on); if (on) sound('stamp', { delay: .75 }); },
    ask() { $('.asks').hidden = false; sound('pencil'); },
    note(id) { const [sign, words] = text.notes[id]; $('.notes').append(el('li', '', `<b>${maths(sign)}</b> ${words}`)); for (const p of element.querySelectorAll(`.formula:not(.plaque) [data-id=${id}]`)) p.classList.add('known'); },
    draw() { element.classList.add('drawn'); },
    pick: caption => wait(caption, { nodes: true, kind: 'node' }, [el('span', 'how', HOW)]),
    letter(caption, i) { svg.querySelector(`[data-blank="${i}"]`).classList.add('wants'); return wait(caption, { letters: true, kind: 'letter' }, ['a', 'b'].map(l => button(l, l.toUpperCase(), l))); },
    press: caption => wait('', { kind: 'press' }, [button(caption, 'E')]),
    start(id, first) { const a = svg.querySelector('.arrow'); slide(q => { a.style.transform = `translateX(${node(q).x}px)`; }, first, id); a.classList.toggle('lost', !!first && first !== id); a.classList.add('on'); },
    key(id, first) { slide(q => { for (const n of nodes) if (!G(n.id).classList.contains('held')) G(n.id).classList.toggle('final', n.id === q); if (q === id) G(id).classList.add('held'); }, first, id); },
    put(i, letter, first) { const t = svg.querySelector(`[data-blank="${i}"] text`), g = t.parentNode; slide(l => { t.textContent = l; g.classList.toggle('bad', l !== letter); g.classList.add('set'); }, first, letter); },
    tag(name) {
      const quiet = nodes.find(n => n.start).x, last = nodes.filter(n => n.final).map(n => n.x).at(-1), off = nodes.find(n => !n.final).x;
      if (name === 'start') strip(name, quiet + 34, 33, [text.start]);
      if (name === 'final') strip(name, last, 160, [text.final], 2);
      if (name === 'empty') strip('pencil', quiet, 160, text.empty, 0);
      if (name === 'move') strip(name, (quiet + off) / 2, 112, [text.move]);
      if (name === 'state') strip(name, off, 160, [text.state], 2);
      if (name === 'whole') strip(name, quiet, 193, [text.whole], 0);
      if (name === 'remembers') strip('pencil', off, 178, [`↑ ${text.remembers}`], 0);
    },
    finish() { element.classList.add('ready'); },
    answer() { $('.corner').hidden = true; $('.yes').hidden = $('.regular').hidden = false; element.classList.add('said'); sound('pencil'); },
    move(d) { if (!ask?.nodes) return !!ask; at = (at + d + cut.length) % cut.length; show(); sound('tick'); },
    take(letter) { if (!ask) return false; if (ask.nodes) { if (!letter) done(cut[at]); } else if (ask.letters) { if (letter) done(letter); } else if (!letter) done(true); },
    get asking() { return ask?.kind ?? null; }
  };
}

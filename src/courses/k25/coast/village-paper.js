/* The sheet of an exam question that is answered from nothing: every circle that comes up on the floor (land/discs.js) stands on it at once, with its name, its arrows
   and the shortest word that gets there. src/ui/exam.js is for a machine that is there already and only wants its marks; the paper is the same, exam.css. Style of
   what is new: village.css.

     const paper = createPaper(game, SEP19_1A, places, { alphabet, face, r });
     await paper.read(s)            it comes in and is read piece by piece with E, inside a scene. paper.open(): it is there at once, for whoever read it before
     paper.set(machine, name, examples)   what stands on it from now on. name(id): the words in the circle. examples: { id: word }
     await paper.play(s, words, { bad })  the examiner: a dot reads each word on the sheet and what comes out stands beside it. bad: { states, arrows } in red meanwhile
     paper.clean()                  the red and the word are gone
     await paper.said(s, means)     all of it in ink, with what each circle remembers: [[name, words]…]. E folds it
     paper.phase                    'read' 'draw' 'said' or null     paper.remove() */
import '../../../ui/exam.css';
import './village.css';
import { createDrawing } from '../../../ui/drawing.js';
import { maths } from '../../../ui/maths.js';
import { createPlan } from '../land/plan.js';

const el = (tag, name, html = '') => { const e = document.createElement(tag); if (name) e.className = name; e.innerHTML = html; return e; }, SVG = 'http://www.w3.org/2000/svg';

export function createPaper(game, sheet, { places, alphabet, face, r }) {
  const root = document.getElementById('ui'), span = ([id, t]) => `<span${id ? ` data-id="${id}"` : ''}>${maths(t).replace(/^ | $/g, '&nbsp;')}</span>${id === 'bar' ? '<wbr>' : ''}`;
  const element = el('section', 'exam-sheet walks', `<i class="crease"></i><header><span>${sheet.head}</span><b>${sheet.title}</b><span>${sheet.points}</span><i class="stamp">${sheet.stamp}</i></header>
    <div class="words"><p class="given">${sheet.given}</p><p class="formula">${sheet.formula.map(span).join('')}</p><p class="asks" hidden>${sheet.asks.map(([id, t]) => id ? `<u>${t}</u>` : t).join('')}</p><ul class="notes"></ul></div>
    <p class="yes" hidden>${sheet.answer}</p><div class="plan"><p class="run" hidden></p></div><ul class="means"></ul><div class="do"><p class="why"></p><div class="now live"><b></b><span></span></div></div>`);
  element.setAttribute('role', 'group'); element.setAttribute('aria-label', `${sheet.title}, ${sheet.head}`);
  const $ = q => element.querySelector(q), notes = $('.notes'), run = $('.run');
  /* The places as the floor has them, turned to the reader, so that a circle stands on paper where it stands on the ground. */
  const plan = createPlan({ face, r, alphabet, states: places.map(p => ({ ...p, name: ' ' })), moves: [], miss: [] }, { post: null }), drawing = createDrawing({ ...plan.drawing, pad: .2 });
  drawing.el.setAttribute('aria-label', 'Το αυτόματο που γράφεις'); $('.plan').prepend(drawing.el);
  const nodes = new Map([...drawing.el.querySelectorAll('.dw-state')].map((g, i) => [places[i].id, g]));
  for (const g of nodes.values()) { g.classList.add('vp-off'); g.querySelector('.dw-name').remove(); const t = document.createElementNS(SVG, 'g'); t.setAttribute('class', 'vp-words'); g.append(t); }
  let phase = null, gone = false, now = { start: null, finals: [], moves: [], states: [] }, letGo = null;
  const mode = p => { phase = p; element.dataset.phase = p === 'said' ? 'said' : p === 'read' ? 'read' : 'draw'; root.dataset.paper = p; root.toggleAttribute('data-exam', p !== 'draw'); };
  const enter = () => { if (game.ui?.saying) return false; letGo?.(); };
  const next = async (s, label) => {
    const b = el('button', '', `<kbd>E</kbd><b>${label}</b>`), row = $('.do .now'); let ok = false;
    b.tabIndex = -1; row.lastElementChild.replaceChildren(b); row.style.opacity = .45; await s.wait(.35); row.style.opacity = 1;
    letGo = () => { ok = true; }; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); letGo?.(); };
    while (!ok && !gone) await s.wait(.03);
    letGo = null; row.lastElementChild.replaceChildren();
  };
  const come = () => { root.querySelector('.hud').append(element); requestAnimationFrame(() => requestAnimationFrame(() => element.classList.add('on'))); };
  const hold = () => { game.quiet(true); game.keys({ KeyE: enter, Enter: enter, Space: enter }, { free: true }); }, free = () => { game.keys(null); game.quiet(false); };

  function words(g, name, word) {
    const [, q, n] = /^(\w)_(\d+)$/.exec(name) ?? [, name, ''], t = (html, y, size) => { const e = document.createElementNS(SVG, 'text'); e.setAttribute('class', 'dw-name'); e.setAttribute('y', y); e.style.fontSize = `${size}px`; e.innerHTML = html; return e; };
    const kids = [t(`${q}<tspan dy="12" font-size="34" font-style="normal">${n}</tspan>`, word === undefined ? 17 : -2, 54)];
    if (word !== undefined) { const e = t(`<tspan font-style="normal">π.χ. ${word || 'ε'}</tspan>`, 44, Math.min(32, 210 / (word.length + 4))); e.style.fontWeight = 500; kids.push(e); }
    g.querySelector('.vp-words').replaceChildren(...kids);
  }
  const me = {
    element, get phase() { return phase; },
    async read(s) {
      const note = ([sign, text]) => { for (const li of notes.children) li.className = ''; notes.append(el('li', 'new', `<b>${maths(sign)}</b><span>${maths(text)}</span>`)); $('.words').scrollTop = 1e4; game.sound('note', { gain: .5 }); };
      mode('read'); hold(); come(); game.sound('page');
      try {
        await s.wait(.7);
        for (const step of sheet.steps) {
          for (const p of element.querySelectorAll('.formula [data-id]')) { const lit = step.show.includes(p.dataset.id); p.classList.toggle('lit', lit); if (lit) p.classList.add('on'); }
          note(step.note); await next(s, 'Συνέχεια');
        }
        for (const p of element.querySelectorAll('.formula .lit')) p.classList.remove('lit');
        notes.replaceChildren(); $('.asks').hidden = false;
        for (const n of sheet.asked) { note(n); await next(s, 'Συνέχεια'); }
      } finally { free(); }
      if (!gone) mode('draw');
    },
    open() { for (const p of element.querySelectorAll('.formula [data-id]')) p.classList.add('on'); mode('draw'); come(); return me; },
    set(m, name, examples) {
      now = m;
      for (const [id, g] of nodes) { const there = m.states.includes(id); g.classList.toggle('vp-off', !there); if (there) { const key = `${name(id)} ${examples[id]}`; if (g.dataset.key !== key) { g.dataset.key = key; words(g, name(id), examples[id]); } } else delete g.dataset.key; }
      drawing.set({ start: m.start, finals: m.finals, moves: m.moves });
      return me;
    },
    async play(s, list, { bad = null, then } = {}) {
      element.classList.add('reads'); root.dataset.reads = '';
      const go = (p, l) => now.moves.find(m => m[0] === p && m[1] === l)?.[2];
      for (const [i, w] of list.entries()) {
        const cells = k => { run.innerHTML = `${w ? [...w].map((l, n) => `<b class="${n === k ? 'at' : n < k ? 'read' : ''}">${l}</b>`).join('') : '<b class="read">ε</b>'}<i></i>`; };
        run.hidden = false; run.className = 'run'; cells(0); drawing.light(null); drawing.token(now.start); await s.wait(.5);
        let at = now.start;
        for (const [k, l] of [...w].entries()) { cells(k); game.sound(l); then?.(l, i); await drawing.step(at, l); at = go(at, l); await s.wait(.1); }
        const yes = now.finals.includes(at); cells(w.length); run.lastElementChild.textContent = yes ? 'ΝΑΙ' : 'ΟΧΙ'; run.classList.add(yes ? 'yes' : 'no'); await s.wait(.6);
      }
      if (bad) drawing.light(bad, 'bad');
    },
    clean() { drawing.light(null); drawing.token(null); run.hidden = true; element.classList.remove('reads'); delete root.dataset.reads; return me; },
    async said(s, means) {
      me.clean(); $('.means').innerHTML = means.map(([q, t]) => `<li><b>${maths(q)}:</b><span>${maths(t)}</span></li>`).join(''); $('.yes').hidden = false;
      mode('said'); hold(); game.sound('stamp', { delay: .3 });
      try { await s.wait(1); await next(s, 'Δίπλωσέ το'); } finally { free(); }
      element.classList.add('away'); game.sound('page'); await s.wait(.5); me.remove();
    },
    remove() { if (gone) return; gone = true; letGo = null; phase = null; drawing.remove(); element.remove(); root.removeAttribute('data-exam'); delete root.dataset.paper; delete root.dataset.reads; game.keys(null); game.quiet(false); }
  };
  return me;
}

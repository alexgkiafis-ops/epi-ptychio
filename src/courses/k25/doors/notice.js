/* The notice of a door, as it is read on the screen (docs/places/opening.md, 5): what it opens to in its own words, the same as the exam
   writes it, and the words that have passed so far. Every bell of any door lights the next piece of the formula, with a pencil note under it.

   createNotice(door, { seen, bells }) → { element     for game.panel()
     open(back)        the player has stepped onto the mat. back: the notice still has its face to the wall, so nothing is written
     ring(e)           a bell has been answered: the word goes into the braces, or stays outside for a moment. Turns the notice round
     update(dt) }
   seen: words that have passed in earlier visits.  bells: { n, add() } counts them for all the doors together */
import { maths } from '../../../ui/maths.js';
import { NOTES } from './lines.js';

const NOTE = 2.5, OUT = .6, LAST = 3;
const el = (tag, name, html = '') => { const e = document.createElement(tag); e.className = name; e.innerHTML = html; return e; };

export function createNotice(door, { seen = [], bells = { n: 0, add() { this.n++; } } } = {}) {
  const element = el('div', 'notice'), said = element.appendChild(el('p', 'said', maths(door.rule.plain))), rule = element.appendChild(el('p', 'rule')), note = element.appendChild(el('p', 'note')), passed = element.appendChild(el('p', 'passed'));
  /* {w ∈ {a,b}* | κάθε a …} in the pieces that the notes speak of. The braces are one piece in two places. */
  const [, left, , set, bar, rest, right] = door.rule.formal.match(/^(\{)(w) (∈ \{a,b\}\*) (\|) (.+)(\})$/).map(maths);
  rule.innerHTML = `<i data-n="3">${left}</i><i data-n="0">w</i> <i data-n="1">${set}</i> <i data-n="2">${bar}</i> <b>${rest}</b><i data-n="3">${right}</i>`;
  const words = [...seen];
  let still = 0, out = 0, back = false;
  const list = extra => {
    const some = words.slice(-LAST).map(w => maths(w || 'ε'));
    passed.innerHTML = `${maths('{')} ${some.length ? some.map((w, i) => `<b${i === some.length - 1 && !extra ? ' class="new"' : ''}>${w}</b>`).join(', ') + ', …' : '…'} ${maths('}')}${extra === undefined ? '' : ` <s>${maths(extra || 'ε')}</s>`}`;
  };
  const ink = n => { for (const i of rule.querySelectorAll('i')) i.classList.toggle('ink', +i.dataset.n < n); };
  const turn = yes => { back = yes; element.classList.toggle('back', yes); };
  list();
  return {
    element, get words() { return words; },
    open(yes) { turn(!!yes); ink(bells.n); },
    ring({ word, opens }) {
      const n = bells.n % NOTES.length;
      bells.add(); turn(false); ink(bells.n);
      for (const i of rule.querySelectorAll('i')) i.classList.toggle('now', +i.dataset.n === n);
      note.innerHTML = maths(NOTES[n][1]); element.classList.add('noting'); still = NOTE;
      if (opens) { const i = words.indexOf(word); if (i >= 0) words.splice(i, 1); words.push(word); list(); } else { list(word); out = OUT; }
    },
    update(dt) {
      if (out > 0 && (out -= dt) <= 0) list();
      if (still > 0 && (still -= dt) <= 0) { element.classList.remove('noting'); for (const i of rule.querySelectorAll('i.now')) i.classList.remove('now'); }
    }
  };
}

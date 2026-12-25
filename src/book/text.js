/* Sentences of the book as HTML. Everything goes through maths.js, so a^nb^n and q_0 look as in the exam, here and in what the page writes later. No page needed.

     html(text, { to }) → a sentence with its marks: **strong**, `signs`, [[term]], [words](target)      to(target) → { href, label } | null: where a link goes and what it is called
     signs(text) → signs only. A few of them stay on one line. Longer ones break where one would break them by hand: in front of ⇒ or ⊢ or ∪, never inside (q, a) or {0, 1}
     formula(text) → a line of its own, which breaks in the same places
     state(name) → q_0 for q0, as HTML */
import { inline } from './parse.js';
import { maths, safe } from '../ui/maths.js';
import { signOf } from './names.js';

/* An equation, a relation and a short word before its sign stay together. */
const tie = t => t.replace(/ (?=[=≥≤≠∈∉⊆⊂] )|(?<=[=≥≤≠∈∉⊆⊂⇒⊢]) /g, '\u00a0').replace(/(?<=(?:^|[\s(«])(?:[ηοΗΟ]|το|τη|την|στη|στην|στο|με|Το|Τη|Την|Στη|Στην|Στο|Με)) (?=[A-Za-zε|{⟨(]{1,3}(?:[.,;:)»_^]|\s|$))/g, '\u00a0');
const kept = t => t.replace(/\([^()]{1,30}\)|\{[^{}]{1,30}\}/g, s => s.replace(/ /g, '\u00a0')).replace(/(?<=[⊢⇒⇔→=≠≤≥∈∉⊆⊂∪∩|·+−]) /g, '\u00a0');
export const signs = t => { const s = String(t), long = [...s].length > 30; return `<span class="signs${long ? ' long' : ''}">${maths(long ? kept(s) : s.replace(/ /g, '\u00a0'))}</span>`; };
export const formula = t => maths(kept(String(t)));
export const state = q => maths(signOf(q));

export function html(text, { to = () => null } = {}) {
  const one = p => {
    if (p.t === 'text') return maths(tie(p.s));
    if (p.t === 'signs') return signs(p.s);
    if (p.t === 'strong') return `<strong>${p.kids.map(one).join('')}</strong>`;
    if (p.t === 'term') { const go = to('?' + p.lemma); return go ? `<a class="term" href="${safe(go.href)}">${maths(p.shown)}</a>` : `<span class="term">${maths(p.shown)}</span>`; }
    const go = to(p.to), inside = p.kids.length ? p.kids.map(one).join('') : maths(go?.label ?? p.to);
    return go ? `<a href="${safe(go.href)}">${inside}</a>` : inside;
  };
  return inline(text).map(one).join('');
}

/* What he writes at the telegraph, without a picture (wire.js makes it happen, test/wire.test.js reads it in Node): the signs there are, what lies there as rails while he is still in the
   middle of writing, and what the machine of the Mountain answers to it.

     SIGNS             the six signs, as they stand on the tiles       MOST   so many of them are the most he can write
     may(text, sign)   does this sign make sense behind that text? Only a bracket that closes nothing does not: everything else may be wrong, and he is told what is
     half(text)        the tree of src/theory/regex.js for the rails, also of half a text. null: a piece that is still missing
     reply(text)       → { kind, word }     'right' · 'unread', word: which fault: 'open' 'star' 'or' · or one word on which his own and the rule of the station differ. First what he makes and nobody
                       lets in, the shortest: 'extra'. Then what is let in and he does not make: 'bba', the train that has just come in, or the shortest one: 'cargo' 'people' only one kind of
                       wagon, 'other'. The one without wagons, 'empty', only when nothing else is missing: it is the strangest of all, and 85 of 100 wrong texts lack it
     examples(text)    short trains for the desk after the reply, shortest first. Empty if it cannot be read
     hint(text, n)     what grandma adds when he is wrong for the n-th time: null, or which of L.WIRE.hints: 0 the star of the passengers, unless he has it already, 1 the goods, 2 all of it
     next(text)        the sign that comes next in b*a*, 'back' if the last one has to go first, null when it stands there       tidy(text)   as the exam prints it */
import { accepts, product, shortest, words } from '../../../theory/automata.js';
import { parse, print, toNFA } from '../../../theory/regex.js';

const AB = ['a', 'b'];
/** Passengers in front, goods behind: what the drawing of the signal lets in. */
export const RULE = { alphabet: AB, states: ['clear', 'cargo', 'mess'], start: 'clear', finals: ['clear', 'cargo'], moves: [['clear', 'a', 'cargo'], ['clear', 'b', 'clear'], ['cargo', 'a', 'cargo'], ['cargo', 'b', 'mess'], ['mess', 'a', 'mess'], ['mess', 'b', 'mess']] };
export const SIGNS = ['a', 'b', '∪', '*', '(', ')'], MOST = 16, SHORT = 'b*a*';
const signs = text => [...text].filter(c => c.trim());

export function may(text, sign) {
  const list = signs(text), open = list.filter(c => c === '(').length - list.filter(c => c === ')').length;
  return list.length < MOST && (sign !== ')' || open > 0 && !['(', '∪'].includes(list.at(-1)));
}

export function half(text) {
  const list = signs(text); let i = 0;
  const either = () => { const all = [row()]; while (list[i] === '∪') { i++; all.push(row()); } return all.length > 1 ? ['or', ...all] : all[0]; };
  function row() {
    const out = [];
    for (; i < list.length && list[i] !== '∪' && list[i] !== ')';) {
      const c = list[i++];
      if (c === '*') { if (out.at(-1)?.[0] !== 'star') out.push(['star', out.pop() ?? null]); }
      else if (c === '(') { out.push(either()); if (list[i] === ')') i++; }
      else out.push(['sym', c]);
    }
    return out.length > 1 ? ['cat', ...out] : out[0] ?? null;
  }
  return either();
}

export function examples(text) {
  try { return words(toNFA(parse(text, AB), AB), 8); } catch { return []; }
}

const FAULTS = { open: 'open', star: 'star', side: 'or' };
export function reply(text) {
  let tree;
  try { tree = parse(text, AB); } catch (e) { return { kind: 'unread', word: FAULTS[e.kind] ?? 'open' }; }
  const his = toNFA(tree, AB), extra = shortest(product(his, RULE, 'minus'));
  if (extra !== null) return { kind: 'extra', word: extra };
  if (!accepts(his, 'bba')) return { kind: 'bba', word: 'bba' };
  const left = words(product(RULE, his, 'minus'), 2), word = left.find(w => w) ?? left[0];
  return word === undefined ? { kind: 'right', word: null } : { kind: !word ? 'empty' : /^a+$/.test(word) ? 'cargo' : /^b+$/.test(word) ? 'people' : 'other', word };
}
export const hint = (text, n) => n < 2 ? null : Math.min(2, Math.max(n - 2, signs(text).join('').startsWith('b*') ? 1 : 0));

export function next(text) { const t = signs(text).join(''); return t === SHORT ? null : SHORT.startsWith(t) ? SHORT[t.length] : 'back'; }
export const tidy = text => { try { return print(parse(text, AB)); } catch { return SHORT; } };

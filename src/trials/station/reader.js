/* The trains the maker has tried, in order. A repair can undo an earlier answer. Check those first, then the rest of the box in increasing length. */
import { BOX, admits, known } from './line.js';
import { ROUNDS } from './judge.js';
import { CALL } from './words.js';

export const SCENE = ['', 'κ', 'κκ', 'κκπ', 'πκκ', 'κππ','κπκπ'], FOUR = ROUNDS;
export const destination = (m,q,c) => m.moves.find(([p,l]) => q === p && l === c)?.[2];
export function read(m,w) {
  let q = m.start;
  for (const c of w) { q = destination(m,q,c); if (!q) return null; }
  return m.finals.includes(q);
}
export const broken = (m,list = BOX) => list.find(w => read(m,w) !== admits(w));
export function next(m,seen) {
  const again = broken(m,seen);
  if (again !== undefined) return { word:again,line:CALL.before };
  const scene = SCENE.find(w => !seen.includes(w));
  if (scene !== undefined) return { word:scene };
  const word = broken(m);
  return word === undefined ? { line:CALL.four } : { word,line:CALL.another };
}
export function lost(m) {
  const here = new Set([m.start]);
  for (const q of here) for (const c of m.alphabet) {
    const p = destination(m,q,c);
    if (p) here.add(p);
  }
  return m.states.filter(q => !here.has(q));
}

/* Give each circle the meaning of its shortest train. At the first disagreement the arrow, not the last ring, needs lifting. */
const mind = w => known(w) < Infinity ? 2 : w.includes('π') ? 1 : 0;
export function astray(m,word) {
  const stands = new Map();
  for (const w of BOX) {
    let q = m.start;
    for (const c of w) q = destination(m,q,c);
    if (q && !stands.has(q)) stands.set(q,mind(w));
  }
  let q = m.start;
  for (let i = 0; i < word.length; i++) {
    const arrow = [q,word[i]];
    q = destination(m,...arrow);
    if (stands.get(q) !== mind(word.slice(0,i + 1))) return { arrow,i:i + 1 };
  }
}

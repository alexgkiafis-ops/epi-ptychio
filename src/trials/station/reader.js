/* The trains the maker has tried, in order. A repair can undo an earlier answer. Check those first, then the rest of the box in increasing length. */
import { BOX, admits, known } from './line.js';
import { ROUNDS } from './judge.js';
import { CALL } from './words.js';

export const SCENE = ['', 'κ', 'κκ', 'κκπ', 'πκκ', 'κππ','κπκπ'];
/* For the last run the maker lends a third stone wagon. Never lend a third coach:
   even in front of the stones it wouldn't fit alongside this platform. */
export function parade(seen) {
  const fresh = [...BOX,'πππ','κπππ','πκππ','ππκπ','πππκ'].filter(w => !seen.includes(w) && !ROUNDS.includes(w));
  /* The pigeon usually finishes drawing on the circle for a trapped passenger.
     The last prediction needs a different answer even with three loads of stone. */
  return [...fresh.slice(0,3),'κκπππ'];
}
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

/* A sign belongs to its first arrival. A shortcut drawn later cannot rename the circle. */
export const mind = w => known(w) < Infinity ? 2 : w.includes('π') ? 1 : 0;
export function astray(m,word,stands) {
  let q = m.start;
  for (let i = 0; i < word.length; i++) {
    const arrow = [q,word[i]];
    q = destination(m,...arrow);
    if (stands.has(q) && stands.get(q) !== mind(word.slice(0,i + 1))) return { arrow,i:i + 1 };
  }
}

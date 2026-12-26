/* The seven errands, their exams, their machines and the mistakes we expect. The bakery uses the first, test/errands.test.js checks them all. */
import { parse, toNFA } from '../../../theory/regex.js';

const AB = ['a', 'b'], A = ['a'];
/** rows: { state: [where a leads, where b leads] }, the first one is where it begins. */
const dfa = (alphabet, rows, finals) => ({ alphabet, states: Object.keys(rows), start: Object.keys(rows)[0], finals, moves: Object.entries(rows).flatMap(([q, to]) => alphabet.map((l, i) => [q, l, to[i]])) });
export const ring = (n, letter, alphabet = AB) => dfa(alphabet, Object.fromEntries(Array.from({ length: n }, (_, i) => [`${letter}${i}`, alphabet.map(l => `${letter}${l === letter ? (i + 1) % n : i}`)])), [`${letter}0`]);
/* p12: the outer ring has gone on one place, the inner one two. (A name of digits only would be sorted by JS, and the first one would not be p00.) */
const grid = finals => dfa(AB, Object.fromEntries([0, 1, 2].flatMap(i => [0, 1, 2].map(j => [`p${i}${j}`, [`p${(i + 1) % 3}${j}`, `p${i}${(j + 1) % 3}`]]))), finals);
const expr = (text, alphabet = AB) => toNFA(parse(text, alphabet), alphabet);

const FOUNTAIN = { A0: ['A1', 'B1'], A1: ['A0', 'B0'], B0: ['X', 'B1'], B1: ['X', 'B0'], X: ['X', 'X'] };
const WEATHER = { s: ['A', 'B'], A: ['A', 'AB'], B: ['BA', 'B'], AB: ['ABA', 'AB'], BA: ['BA', 'BAB'], ABA: ['ABA', 'X'], BAB: ['X', 'BAB'], X: ['X', 'X'] };

/* says: what the wrong one answers on that word. The right answer is the other one. */
export const ERRANDS = [
  { n: 1, id: 'cuckoo', place: 'town', lang: 'oddPlusOdd', exam: '6/2015 1α', circles: 3, right: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q1'] }, ['q2']),
    wrong: [{ word: '', says: true, m: dfa(A, { q0: ['q1'], q1: ['q0'] }, ['q0']) }, { word: 'a', says: true, m: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q1'] }, ['q1']) }, { word: 'aaa', says: true, m: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q2'] }, ['q2']) },
      { word: 'aaaa', says: false, m: dfa(A, { q0: ['q1'], q1: ['q2'], q2: ['q0'] }, ['q2']) }] },
  { n: 2, id: 'fountain', place: 'town', lang: 'evenTotal', exam: '9/2016 1α', circles: 5, right: dfa(AB, FOUNTAIN, ['A0', 'B0']),
    wrong: [{ word: 'ab', says: false, m: dfa(AB, { ...FOUNTAIN, A1: ['A0', 'B1'] }, ['A0', 'B0']) }] },
  { n: 3, id: 'musicbox', place: 'town', lang: 'twoBAfterA', exam: '6/2019 1α', circles: 4, written: '(b ∪ abb)*', right: expr('(b ∪ abb)*'), also: ['b*(abbb*)*'],
    wrong: [{ word: 'b', says: false, m: expr('(abb)*') }, { word: 'ab', says: true, m: expr('(b ∪ ab)*') }, { word: 'a', says: true, m: expr('(a ∪ b)*') }] },
  { n: 4, id: 'weather', place: 'town', lang: 'abAndBaOnce', exam: '9/2024 1α', circles: 8, right: dfa(AB, WEATHER, ['ABA', 'BAB']),
    wrong: [{ word: 'ab', says: true, m: dfa(AB, WEATHER, ['AB', 'ABA', 'BAB']) }, { word: 'ababa', says: true, m: dfa(AB, { ...WEATHER, ABA: ['ABA', 'AB'] }, ['ABA', 'BAB']) }] },
  { n: 5, id: 'carousel', place: 'town', lang: 'productBy3', exam: '6/2017 1β', circles: 9, right: grid(['p00', 'p01', 'p02', 'p10', 'p20']),
    wrong: [{ word: 'a', says: false, m: grid(['p00']) }, { word: '', says: false, m: grid(['p01', 'p02', 'p10', 'p20']) }] },
  { n: 6, id: 'gears', place: 'town', lang: 'equalAb', exam: '9/2006 1α', teeth: [3, 5, 8] },
  { n: 7, id: 'buckets', place: 'wheel', lang: 'by3And5', exam: '9/2008 1α', circles: 15, right: ring(15, 'a', A), wrong: [{ word: 'aaa', says: true, m: ring(3, 'a', A) }, { word: 'aaaaa', says: true, m: ring(5, 'a', A) }] }
];

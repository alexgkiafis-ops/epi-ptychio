/* What the player does with his hands instead of choosing among answers: `hand` of an exercise (index.js). Pure data and checks, no page: hands.js puts it on
   the screen. Every one of them has

     kind  ask  check(a) → boolean  why(a) → a sentence about exactly this a      best   an a that is right      trial?(a) → { machine, word } | null   a word that shows on the drawing
                what came of it
   and beside that
     write     tiles ['a', 'b'…]  max  none? 'Δεν υπάρχει καμία'  set? true  lead?  machine?          he builds a text from tiles. a: the text, '' for ε, NONE for the button `none`
     arrow     machine (a picture() with miss)  letter                                                he takes the missing arrow to its circle. a: the id
     circles   machine  final                                                                       he marks circles: double ones, or a set. a: [ids]
     link      machine  from  to                                                                     he draws arrows of ε. a: [[from, to]…]
     walk      machine  word  path [ids]                                                             he is the lantern: circle after circle. a: how often he went wrong
     sort      items [[text, box, why]…]  boxes [text…]  machine?                                     he puts each card where it belongs. a: [the box of each card]
     derive    grammar  word                                                                         he makes the word out of S, rule after rule. a: as in walk
     rules     part, as answer.js has them for ask: 'grammar'                                          he writes a whole grammar. a: rows
     cut       word  names ['x', 'y', 'z']                                                            he puts the knife into the word. a: [places]
     tape      tape  head  state  script [{ act, state, why }…]  acts  states  none?  loops            he is the machine: writes, moves, changes state. a: as in walk, or NONE

     exact(right, wrong, o)   a write with one right text: right [text, why], wrong [[text, why]…], what choice() of kit.js gets
     sorted(r, { ask, boxes, items, n, right })   a sort of n cards from many, never all for the same box, unless `alike` says that this may be
     asked(text)              a question of the kind «Ποια λέξη …;» as something to do: «Φτιάξε μια λέξη που …»             same(a, b)   the same members */
import { show as ε } from '../../../theory/words.js';

export const NONE = '∄';
export const read = a => a === 'ε' ? '' : String(a ?? '').replace(/\s+/g, '');
export const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));

/** The tiles that these texts are made of, letters before signs. */
const tilesOf = texts => [...new Set(texts.flatMap(t => [...read(t)]))].filter(c => c !== 'ε').sort();
export const DIGITS = [...'0123456789'];
export function exact([right, because], wrong, { ask, digits = false, tiles, max, ...more } = {}) {
  const good = read(right), said = new Map(wrong.map(([t, why]) => [read(t), why]));
  return {
    kind: 'write', ask, tiles: digits ? DIGITS : tiles ?? tilesOf([right, ...wrong.map(w => w[0])]), max: max ?? (digits ? 5 : Math.max(8, good.length + 4)), number: digits, best: good, ...more,
    check: a => read(a) === good, why: a => read(a) === good ? because : said.get(read(a)) ?? `${digits ? `Εσύ έγραψες ${read(a) || 'τίποτα'}` : `Εσύ έγραψες ${ε(read(a))}`}. ${because}`
  };
}

const members = a => read(a).replace(/[{}]/g, '').split(',').filter(Boolean).map(w => w === 'ε' ? '' : w);
/** A finite language, written word by word. */
export function setOf(good, because, o = {}) {
  const all = [...new Set(good)], sure = a => { const l = [...new Set(members(a))]; return same(l, all); };
  return {
    kind: 'write', set: true, tiles: ['a', 'b', 'ε', ','], max: 60, best: all.map(ε).join(','), ...o, check: sure,
    why: a => { if (sure(a)) return because; const l = members(a), more = l.find(w => !all.includes(w)), less = all.find(w => !l.includes(w)); return `${more !== undefined ? `Η ${ε(more)} περισσεύει.` : `Λείπει η ${ε(less)}.`} ${because}`; }
  };
}

export function sorted(r, { ask, boxes, items, n = 4, right, alike = false, ...more }) {
  const by = boxes.map((_, b) => r.mix(items.filter(i => i[1] === b))), used = by.map((l, b) => b).filter(b => by[b].length); if (used.length < 2 && !alike) return null;
  const hand = r.mix(used).slice(0, Math.min(n, boxes.length)).map(b => by[b].pop()), rest = r.mix(by.flat()); while (hand.length < n && rest.length) hand.push(rest.pop());
  const cards = r.mix(hand), bad = a => cards.findIndex((c, i) => a?.[i] !== c[1]);
  return { kind: 'sort', ask, boxes, items: cards, best: cards.map(c => c[1]), check: a => bad(a) < 0, why: a => { const i = bad(a); return i < 0 ? right : `${cards[i][0]}: ${cards[i][2]}`; }, wrongAt: a => cards.map((c, i) => a?.[i] !== c[1] ? i : -1).filter(i => i >= 0), ...more };
}

const TURN = [
  [/^Ποια κανονική έκφραση δίνει ακριβώς (τις λέξεις .*);\s*$/, 'Θέλουμε $1. Γράψε μια κανονική έκφραση που δίνει ακριβώς αυτές.'],
  [/^Ποια λέξη (δεν )?ανήκει στην L\*, δηλαδή .*;\s*$/, (_, no) => `Η L* έχει ό,τι βγαίνει όταν κολλάς λέξεις της L στη σειρά. Φτιάξε μια λέξη που ${no ?? ''}ανήκει στην L*.`],
  [/Ποια (?:από αυτές τις λέξεις|από αυτές|λέξη) (.*);\s*$/, 'Φτιάξε μια λέξη που $1.'], [/Ποια κανονική έκφραση δίνει (.*);\s*$/, 'Γράψε μια κανονική έκφραση που δίνει $1.'], [/Ποια γραμματική βγάζει (.*);\s*$/, 'Γράψε μια γραμματική που βγάζει $1.']
];
export function asked(text) { for (const [from, to] of TURN) if (from.test(text)) return text.replace(from, to); return text; }

/** Whatever is done step after step and cannot be left half: right as soon as it is done, and `slips` says how often he went wrong on the way. */
export const steady = because => ({ best: 0, check: a => a !== NONE && Number.isInteger(a) && a >= 0, why: () => because });

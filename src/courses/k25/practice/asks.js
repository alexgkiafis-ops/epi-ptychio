/* The questions about a language and its machine that more than one region asks. L is a language of langs.js everywhere.

     arrow(r, L, { means, which })   one arrow is missing: where does it lead?      finals(r, L)   which states are final?
     which(r, L, family)             which language does this machine accept? family: languages to mix in
     apart(r, A, B)                  he writes a word that A accepts and B does not
     oneWord(r, { inside, say, ask, show, max, min, from })   one word among words that are not like it. ask(yes), say(word)
     member(r, L, max)  taken(r, L, max)   the same for a language in signs, and for a machine
     rule(r, tree | text, L, how)    which expression gives exactly the words of L? The wrong ones are this one with something changed
     off(text, L)                    the word on which an expression fails L, as a sentence. null: it is right
     written(L, ask, none)           hand (doing.js): he writes the expression himself. none: { label, right, why } a button for «there is none»
     making({ ask, inside, say, min })   hand: he builds a word for which inside(word) holds */
import { accepts, differ, run, words as accepted } from '../../../theory/automata.js';
import { parse, print, toNFA } from '../../../theory/regex.js';
import { reverse, upTo } from '../../../theory/words.js';
import { choice, num, open, ε } from './kit.js';
import { NONE, asked, read, same, sorted } from './doing.js';
import * as L from './langs.js';

const { ends, has, hasnt, starts, name, seen, tell, wrong, verdict } = L;
export const making = ({ ask, inside, say, min = 0, tiles = ['a', 'b'], max = 10, best, ...more }) => {
  const long = a => read(a).length >= min;
  return { kind: 'write', ask: `${ask}${min > 1 ? ` Θέλουμε τουλάχιστον ${num(min)} γράμματα.` : ''}`, tiles, max, best, check: a => long(a) && inside(read(a)), why: a => !long(a) ? `Η ${ε(read(a))} έχει ${read(a).length === 1 ? 'ένα γράμμα' : `${num(read(a).length)} γράμματα`}. Θέλουμε τουλάχιστον ${num(min)}.` : say(read(a)), ...more };
};
export const written = (lang, ask, none = null) => {
  const good = a => { try { return a !== NONE && !!read(a) && !off(read(a), lang); } catch { return false; } };
  return { kind: 'write', ask, tiles: [...lang.alphabet, '∪', '*', '(', ')', 'ε'], max: 44, expression: true, ...none && { none: none.label }, best: none?.right ? NONE : read(lang.regex), check: a => none?.right ? a === NONE : good(a),
    why: a => {
      if (a === NONE) return none.why;
      if (!read(a)) return 'Δεν έγραψες ακόμα τίποτα.';
      try { return off(read(a), lang) ?? (none?.why && none.right ? none.why : `Κάθε λέξη που βγάζει η έκφραση ${lang.is}, και καμία τέτοια λέξη δεν λείπει.`); } catch (e) { return e.message; }
    } };
};
export const ALL6 = upTo(['a', 'b'], 6);

/* ---------- One arrow is missing ---------- */
/** lang → an exercise. which: only these arrows may be asked for. means: the first level says what every state stands for. */
export const arrow = (r, lang, { means = false, which = () => true } = {}) => {
  const m = lang.machine, [from, l, goal] = r.of(m.moves.filter(which)), other = q => ({ ...m, moves: m.moves.map(x => x[0] === from && x[1] === l ? [from, l, q] : x) });
  const good = `Στην ${name(from)} ξέρεις ότι η λέξη ${/ως εδώ/.test(lang.means[from]) ? '' : 'ως εδώ '}${lang.means[from]}. Αν έρθει ${l}, η λέξη ${lang.means[goal]}. Αυτό σημαίνει η ${name(goal)}.`;
  const bad = m.states.filter(q => q !== goal).map(q => [name(q), wrong(lang, other(q)), q]);
  if (bad.some(([, why]) => !why)) return null;   /* two states do the same job: two right answers */
  return choice(r, {
    wants: 'arrow', show: seen(m, { miss: [[from, l]], ...means ? { means: lang.means } : {} }),
    ask: `Το αυτόματο πρέπει να δέχεται ${lang.of ?? 'τις λέξεις που'} ${lang.all}. Από την ${name(from)} λείπει το βέλος ${l}. Σε ποια κατάσταση πρέπει να πάει;`,
    right: [name(goal), good, goal], wrong: bad,
    hand: { kind: 'arrow', machine: seen(m, { miss: [[from, l]] }).machine, letter: l, ...means && { means: lang.means }, best: goal, check: q => q === goal, why: q => q === goal ? good : wrong(lang, other(q)), trial: q => { const d = q !== goal && differ(other(q), m); return d ? { machine: L.picture(other(q)), word: d.word } : null; },
      ask: `Το αυτόματο πρέπει να δέχεται ${lang.of ?? 'τις λέξεις που'} ${lang.all}. Από την ${name(from)} λείπει το βέλος ${l}. Πήγαινέ το στην κατάσταση όπου πρέπει να φτάνει.` }
  });
};
/** Which states are final? Sets of states as answers. */
export const finals = (r, lang) => {
  const m = lang.machine, right = m.finals, say = f => f.length ? f.map(name).join(', ') : 'καμία', all = m.states.reduce((sets, q) => sets.flatMap(s => [s, [...s, q]]), [[]]);
  const near = all.filter(s => s.join() !== right.join() && s.length && m.states.filter(q => s.includes(q) !== right.includes(q)).length < 3);
  return choice(r, {
    ask: `Τα βέλη είναι σωστά, αλλά λείπουν οι διπλοί κύκλοι. Το αυτόματο πρέπει να δέχεται τις λέξεις που ${lang.all}. Ποιες καταστάσεις είναι τελικές;`,
    show: seen({ ...m, finals: [] }), right: [say(right), `Τελικές είναι όσες καταστάσεις σημαίνουν ότι η λέξη ${lang.is}. Εδώ: ${say(right)}.`],
    wrong: near.map(f => [say(f), wrong(lang, { ...m, finals: f })]),
    hand: { kind: 'circles', final: true, machine: seen({ ...m, finals: [] }).machine, best: right, check: f => same(f ?? [], right), why: f => same(f, right) ? `Τελικές είναι όσες καταστάσεις σημαίνουν ότι η λέξη ${lang.is}.` : wrong(lang, { ...m, finals: f }), trial: f => { const d = differ({ ...m, finals: f }, m); return d ? { machine: L.picture({ ...m, finals: f }), word: d.word } : null; },
      ask: `Το αυτόματο πρέπει να δέχεται τις λέξεις που ${lang.all}. Λείπουν οι διπλοί κύκλοι. Βάλε τους όπου πρέπει.` }
  });
};
/** Which language does it accept? The others come from the same family, so the look of the machine does not tell. */
export const which = (r, lang, family) => {
  const others = family.filter(o => differ(o.machine, lang.machine));
  if (others.length < 2) return null;
  const words = ALL6.filter(w => w && w.length < 5), hand = sorted(r, { ask: 'Διάβασε κάθε λέξη πάνω στο αυτόματο, και βάλ’ την στην απάντηση που παίρνει.', boxes: ['ΝΑΙ', 'ΟΧΙ'], machine: seen(lang.machine).machine, items: words.map(w => [w, lang.has(w) ? 0 : 1, `περνάει από τις ${path(lang.machine, w)}. Η τελευταία ${lang.has(w) ? 'είναι τελική, άρα ΝΑΙ' : 'δεν είναι τελική, άρα ΟΧΙ'}.`]), right: `Αυτό το αυτόματο δέχεται ακριβώς όσες λέξεις ${lang.all}.` });
  return choice(r, {
    hand, ask: 'Ποιες λέξεις δέχεται αυτό το αυτόματο;', show: seen(lang.machine), right: [`Όσες ${lang.all}`, `Μια λέξη τελειώνει σε τελική κατάσταση ακριβώς όταν ${lang.is}.`],
    wrong: others.map(o => { const d = differ(o.machine, lang.machine); return [`Όσες ${o.all}`, `Η λέξη ${ε(d.word)} ${tell(o, d.word)}, αλλά αυτό το αυτόματο της δίνει ${d.b ? 'ΝΑΙ' : 'ΟΧΙ'}.`]; })
  });
};
export const AB = ['a', 'b'], pairs = ['aa', 'ab', 'ba', 'bb'];
export const patterns = p => [ends(p), has(p), hasnt(p), starts(p), ends(reverse(p)), has(reverse(p)), starts(reverse(p))];
/** Two machines, one word that they do not agree on. He writes it himself. */
export const apart = (r, A, B) => {
  const d = differ(A.machine, B.machine);
  if (!d || d.word.length < 2) return null;
  const read = a => a === 'ε' ? '' : String(a ?? '').trim(), fits = w => /^[ab]*$/.test(w), good = w => fits(w) && accepts(A.machine, w) && !accepts(B.machine, w);
  const best = accepted(A.machine, 60).find(good);
  if (best === undefined) return null;
  return open({
    wants: 'word', best: ε(best), show: { kind: 'machines', machines: [seen(A.machine, { id: 'one' }).machine, seen(B.machine, { id: 'other' }).machine], text: `Πρώτο\n${L.table(A.machine)}\nΔεύτερο\n${L.table(B.machine)}` },
    ask: 'Γράψε μια λέξη που παίρνει ΝΑΙ από το πρώτο αυτόματο και ΟΧΙ από το δεύτερο.', check: a => good(read(a)),
    why: a => { const w = read(a); return !fits(w) ? 'Η λέξη πρέπει να έχει μόνο τα γράμματα a και b.' : `Η λέξη ${ε(w)} παίρνει ${verdict(A.machine, w)} από το πρώτο αυτόματο και ${verdict(B.machine, w)} από το δεύτερο.${good(w) ? '' : ' Θέλουμε ΝΑΙ και μετά ΟΧΙ.'}`; }
  });
};

/* ---------- Running ---------- */
export const path = (m, w) => run(m, w).map(s => name(s.at[0])).join(', ');
/** Exactly one of these words is in, or exactly one is out. */
const fits = w => /^[ab]*$/.test(w);
/** trial(a): what the hand can show on the drawing (doing.js). */
export const oneWord = (r, { inside, say, ask, show, max = 5, min = 1, trial = null }) => {
  const pool = r.mix(ALL6.filter(w => w.length <= max && w.length >= min)), yes = pool.filter(inside), no = pool.filter(w => !inside(w)), odd = r.yes(.7);
  const [one, rest] = odd ? [yes[0], no] : [no[0], yes];
  if (one === undefined || rest.length < 3) return null;
  /* Near misses first: about as long as the right one. */
  const close = rest.slice(0, 12).sort((a, b) => Math.abs(a.length - one.length) - Math.abs(b.length - one.length)).slice(0, 3);
  return choice(r, { ask: ask(odd), show, right: [ε(one), say(one)], wrong: close.map(w => [ε(w), say(w)]), hand: making({ ask: asked(ask(odd)), inside: w => fits(w) && inside(w) === odd, say, min: Math.min(3, one.length), best: one, ...trial && { trial } }) });
};
export const taken = (r, lang, max) => oneWord(r, {
  inside: lang.has, max, show: seen(lang.machine), trial: a => ({ machine: L.picture(lang.machine), word: read(a) }), ask: yes => yes ? 'Ποια από αυτές τις λέξεις δέχεται το αυτόματο;' : 'Ποια από αυτές τις λέξεις δεν δέχεται το αυτόματο;',
  say: w => `Με τη λέξη ${ε(w)} περνάει από τις ${path(lang.machine, w)}. Η τελευταία ${lang.has(w) ? 'είναι τελική, άρα ΝΑΙ' : 'δεν είναι τελική, άρα ΟΧΙ'}.`
});
export const member = (r, lang, max) => oneWord(r, {
  inside: lang.has, max, min: 0, show: { kind: 'language', language: `{w ∈ {a, b}* | η w ${lang.is}}`, text: `L = {w ∈ {a, b}* | η w ${lang.is}}` }, ask: yes => yes ? 'Ποια από αυτές τις λέξεις ανήκει στη γλώσσα L;' : 'Ποια από αυτές τις λέξεις δεν ανήκει στη γλώσσα L;',
  say: w => `Η λέξη ${ε(w)} ${tell(lang, w)}, άρα ${lang.has(w) ? 'ανήκει' : 'δεν ανήκει'} στην L.`
});

/* ---------- Expressions ---------- */
/** One small change somewhere in the tree. */
export function change(r, tree, alphabet = AB) {
  const [kind, ...kids] = tree, turn = c => ({ a: 'b', b: 'a', 0: '1', 1: '0' }[c] ?? c);
  if (kind === 'sym') return r.yes(.6) || !alphabet.includes(turn(kids[0])) ? ['star', tree] : ['sym', turn(kids[0])];
  if (kind === 'star') return r.yes(.4) ? kids[0] : ['star', change(r, kids[0], alphabet)];
  if (kind !== 'or' && kind !== 'cat') return tree;
  const i = r.int(kids.length), how = r();
  if (how < .3 && kids.length > 2) return [kind, ...kids.filter((_, j) => j !== i)];
  if (how < .45 && i) return [kind, ...kids.map((k, j) => j === i ? kids[i - 1] : j === i - 1 ? kids[i] : k)];
  if (how < .55) return [kind === 'or' ? 'cat' : 'or', ...kids];
  return [kind, ...kids.map((k, j) => j === i ? change(r, k, alphabet) : k)];
}
export const off = (text, lang) => {
  const d = differ(toNFA(parse(text, lang.alphabet), lang.alphabet), lang.machine);
  return d && (d.a ? `Η έκφραση βγάζει και τη λέξη ${ε(d.word)}. Όμως η ${ε(d.word)} ${tell(lang, d.word)}.` : `Από την έκφραση δεν βγαίνει η λέξη ${ε(d.word)}. Όμως η ${ε(d.word)} ${tell(lang, d.word)}, άρα πρέπει να βγαίνει.`);
};
export const rule = (r, lang, { regex = lang.regex, more = [], ask } = {}) => {
  if (!regex) return null;
  const tree = parse(regex, lang.alphabet), bad = new Map(more.filter(t => off(t, lang)).map(t => [t, off(t, lang)]));
  for (let i = 0; i < 14 && bad.size < 6; i++) { const t = print(r.yes(.3) ? change(r, change(r, tree, lang.alphabet), lang.alphabet) : change(r, tree, lang.alphabet), lang.alphabet); if (t !== regex && t.length > 2 && !bad.has(t)) { const why = off(t, lang); if (why) bad.set(t, why); } }
  const wish = ask ?? `Ποια κανονική έκφραση δίνει ακριβώς τις λέξεις από a και b που ${lang.all};`;
  return bad.size < 3 ? null : choice(r, { hand: written({ ...lang, regex }, asked(wish)), ask: wish, right: [regex, `Κάθε λέξη που βγάζει η έκφραση ${lang.is}, και καμία τέτοια λέξη δεν λείπει.`], wrong: [...bad] });
};

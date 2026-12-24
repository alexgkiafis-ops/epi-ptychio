/* What every region of practice is made with. Pure, no DOM. A region file (coast.js, plain.js …) is { 'skill-id': [make, make, make] }: one
   maker for each level, easiest first, the last one like the exam. A maker gets the dice r and gives an exercise, or null when this throw
   gave nothing good (two right answers, a trivial question): then index.js throws again.

     dice(text) → r()   0 to 1, always the same for the same text.   r.int(n)  r.of(list)  r.mix(list)  r.some(list, k)  r.yes(p)
     choice(r, { ask, show, right: [text, why, id?], wrong: [[text, why, id?]…], most = 3, order, hand })   one right answer among up to `most`: with a fourth there is no room for «Άλλη φορά». Wrong ones that
              read the same as another are left out. id: another name that check() takes too, 'q1' for 'q_1'. order: true keeps the numbers in order instead of mixing them
              hand: how it is done instead of chosen (doing.js): the thing itself, or 'word' | 'number' where the right answer is a text he can write. Numbers in order are
              written without being told
     claim(bank, note)  maker for «Σωστό ή λάθος, και γιατί»: bank: [{ s: 'the claim', ok: [answer, why], no: [[answer, why]…] }…]. The exam asks so too, so it stays a choice.
                        note: a sentence before it, for a name that nobody has explained yet
     open({ ask, show, wants, best, check, why, hand })   an answer the player writes himself. wants: 'word' | 'word-set' …, best: one that is right
     mixed(make, make…)   one of these makers each time
     ε(w)               the word as it is written, ε for ''        num(n, 'n' | 'f' | 'm')   ένα δύο τρία, as words up to twelve */
import { show as ε } from '../../../theory/words.js';
import { exact } from './doing.js';
export { ε };

export function dice(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  const r = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n);
  r.of = list => list[r.int(list.length)];
  r.yes = (p = .5) => r() < p;
  r.mix = list => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = r.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  r.some = (list, k) => r.mix(list).slice(0, k);
  return r;
}

const alike = text => String(text).replace(/\s+/g, ' ').trim();

export function choice(r, { ask, show = null, right, wrong, most = 3, order = false, wants = 'pick', hand }) {
  if (hand === undefined && order && /^\d+$/.test(right[0])) hand = 'number';
  if (typeof hand === 'string') hand = exact(right, wrong, { ask, digits: hand === 'number' });
  const taken = new Set([alike(right[0])]), rest = r.mix(wrong).filter(([t]) => !taken.has(alike(t)) && taken.add(alike(t)));
  if (!rest.length) return null;
  /* The longest answer must not give itself away: of a few hands, prefer one where something is about as long. */
  let few = rest.slice(0, most - 1);
  const size = alike(right[0]).length;
  for (let i = 0; i < 4 && rest.length > most - 1 && few.every(([t]) => alike(t).length < size); i++) few = r.some(rest, most - 1);
  let all = r.mix([right, ...few]);
  if (order) all = all.sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]) || (alike(a[0]) < alike(b[0]) ? -1 : 1));
  const answers = all.map(([t]) => alike(t)), ids = all.map(([, , id]) => id ?? null), at = all.indexOf(right);
  const place = a => Number.isInteger(a) ? a : answers.includes(alike(a)) ? answers.indexOf(alike(a)) : ids.indexOf(a ?? '');
  return {
    wants, ask, show, answers, ...right[2] ? { ids } : {}, best: answers[at],
    check: a => place(a) === at,
    why: a => all[place(a)]?.[1] ?? 'Διάλεξε μία από τις απαντήσεις.', ...hand && { hand }
  };
}

export const open = ({ ask, show = null, wants, best, check, why, hand = { tiles: ['a', 'b'], max: 14 } }) => ({ wants, ask, show, answers: null, best, check, why, hand: { kind: 'write', ask, best: best === 'ε' ? '' : best, check, why, ...hand } });

export const claim = (bank, note = '') => r => {
  const { s, ok, no, show } = r.of(bank), named = [s, ...ok, ...no.flat()].some(t => /(^|[\s«(])H̅?([\s,.»;]|$)/.test(t));
  return choice(r, { ask: `${note && named ? `${note} ` : ''}Σωστό ή λάθος, και γιατί; «${s.replace(/«/g, '“').replace(/»/g, '”')}»`, show: show ?? null, right: ok, wrong: no });
};
export const mixed = (...makers) => r => r.of(makers)(r);
/** Questions that are not a claim: { q, ok, no, show }. */
export const quiz = bank => r => { const { q, ok, no, show } = r.of(bank); return choice(r, { ask: q, show: show ?? null, right: ok, wrong: no }); };

const N = ['μηδέν', 'ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε', 'έξι', 'επτά', 'οκτώ', 'εννέα', 'δέκα', 'έντεκα', 'δώδεκα'], F = { 1: 'μία', 3: 'τρεις', 4: 'τέσσερις' };
export const num = (n, g = 'n') => g === 'f' && F[n] || N[n] || String(n);
/** The numbers near n that somebody would write by mistake, never n itself nor one below `low`. */
export const near = (n, more = [], low = 0) => [...new Set([...more, n + 1, n - 1, n + 2, n - 2, n * 2])].filter(k => k !== n && k >= low && Number.isInteger(k));

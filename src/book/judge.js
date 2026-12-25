/* Whether an answer holds, and what is said about it. The checker of the chapters (check.js) and the page (live/ask.js) ask here, so what the text promises about an answer is
   what the reader sees. No page.

     judge(spec, answer, { named }) → { ok, says, word?, there?, why?, at? }      spec and answer: answers.js. says: a sentence. word: where a language fails, there: is it in the language
                  why: the author's own words about exactly this mistake          at: which hole, card or line is meant          unread: it cannot even be read          shape: no word was tried yet
     langOf(packed, named) → the language of a spec again: { alphabet, has(word), … }          wanted(spec, language) → every word that has to be written down */
import { accepts as runs, problems } from '../theory/automata.js';
import { accepts as makes, differ as differG, step, variables } from '../theory/grammar.js';
import { check as checkOrder } from '../theory/proofs.js';
import { accepts as takes, differ as differP } from '../theory/pushdown.js';
import { contextFree, regular } from '../theory/pumping.js';
import { parse as regexOf, toNFA } from '../theory/regex.js';
import { differ, grammarOf, language, once } from './lang.js';
import { signOf, tell, unword } from './names.js';

const known = new WeakMap();
export function langOf(p, named) {
  if (!p || p.has) return p ?? null;
  if (!known.has(p)) known.set(p, p.machine ? { ...p, has: once(w => runs(p.machine, w)) } : p.pushdown ? { ...p, has: once(w => takes(p.pushdown, w)) } : p.grammar ? { ...p, has: once(w => makes(p.grammar, w) === true) } : language(p.source, { alphabet: p.alphabet, named }));
  return known.get(p);
}

const SAYS = { regex: ['η έκφρασή σου τη βγάζει', 'η έκφρασή σου δεν τη βγάζει'], automaton: ['το αυτόματό σου τη δέχεται', 'το αυτόματό σου δεν τη δέχεται'], missing: ['το αυτόματο έτσι τη δέχεται', 'το αυτόματο έτσι δεν τη δέχεται'], grammar: ['η γραμματική σου τη βγάζει', 'η γραμματική σου δεν τη βγάζει'], pushdown: ['το αυτόματό σου τη δέχεται', 'το αυτόματό σου δεν τη δέχεται'] };
const called = w => w === '' ? 'Η κενή λέξη ε' : `Η λέξη ${w}`;

/** What an answer of these kinds stands for: something with words of its own. Throws a sentence when it cannot be read. */
function theirs(ask, a, alphabet) {
  if (ask === 'regex') { if (!String(a ?? '').trim()) throw new Error('Δεν έγραψες τίποτα ακόμα.'); return { alphabet, machine: toNFA(regexOf(a, alphabet), alphabet) }; }
  if (ask === 'grammar') { const g = typeof a === 'string' ? grammarOf(a, alphabet) : a; return { alphabet, grammar: g }; }
  if (ask === 'pushdown') return { alphabet, pushdown: a, has: w => takes(a, w) };
  return { alphabet, machine: { ...a, alphabet } };
}
const same = (ask, a, b, alphabet) => { try { const x = theirs(ask, a, alphabet), y = theirs(ask, b, alphabet); return ask === 'grammar' ? !differG(x.grammar, y.grammar, 6, { alphabet }) : ask === 'pushdown' ? !differP(a, b, 5) : !differ(x, y); } catch { return false; } };

export function judge(spec, a, { named } = {}) {
  const no = (says, more = {}) => ({ ok: false, says, ...more }), yes = { ok: true, says: 'Σωστό.' }, L = spec.language && langOf(spec.language, named);
  const told = (match, r) => { const w = spec.wrong?.find(w => { try { return match(w.answer); } catch { return false; } }); return w?.why ? { ...r, why: w.why } : r; };
  switch (spec.ask) {
    case 'word': {
      const w = unword(a), bad = [...w].find(c => !spec.alphabet.includes(c)), mine = r => told(v => v === w, r);
      if (!L) return spec.right.includes(w) ? yes : mine(no(`Η ${tell(w)} δεν είναι αυτή που ζητάμε.`));
      if (bad) return mine(no(`Το ${bad} δεν είναι στο αλφάβητο {${spec.alphabet.join(', ')}}.`));
      if (!L.has(w)) return mine(no(`${called(w)} δεν ανήκει στη γλώσσα.`, { word: w }));
      if (spec.length !== undefined && [...w].length !== spec.length) return mine(no(`${called(w)} ανήκει στη γλώσσα, αλλά έχει μήκος ${[...w].length}. Θέλουμε μήκος ${spec.length}.`));
      return yes;
    }
    case 'words': {
      const mine = [...new Set((a ?? []).map(unword))], all = wanted(spec, L), more = mine.find(w => !all.includes(w)), less = all.find(w => !mine.includes(w)), t = r => told(v => v.length === mine.length && v.every(w => mine.includes(w)), r);
      if (more !== undefined) return t(no(`Η ${tell(more)} δεν πρέπει να είναι μέσα.`, { word: more }));
      if (less !== undefined) return t(no(mine.length ? 'Όσες έγραψες είναι σωστές, αλλά λείπει τουλάχιστον μία.' : 'Λείπουν όλες.', { word: less }));
      return yes;
    }
    case 'yesno': case 'truth': {
      const good = spec.right[0];
      if (a?.says !== good.says) return told(v => v.says === a?.says, no(spec.ask === 'yesno' ? `Η απάντηση δεν είναι ${a?.says ? 'ναι' : 'όχι'}.` : `Η πρόταση δεν είναι ${a?.says ? 'σωστή' : 'λάθος'}.`, { at: 'says' }));
      if (!spec.reasons || spec.reasons[a.why]?.ok) return yes;
      return no(a.why === null || a.why === undefined ? 'Σωστά ως εδώ. Τώρα διάλεξε γιατί.' : 'Η απάντηση είναι σωστή, αλλά ο λόγος όχι.', { at: 'why', ...spec.reasons[a.why]?.why && { why: spec.reasons[a.why].why } });
    }
    case 'choice': {
      const picked = [a].flat().filter(i => i !== undefined && i !== null), bad = picked.find(i => !spec.options[i]?.ok), many = spec.right[0].length > 1;
      if (!picked.length) return no('Διάλεξε πρώτα κάτι.');
      if (bad !== undefined) return no(many ? `Το «${spec.options[bad].text}» δεν ισχύει.` : 'Δεν είναι αυτή.', { at: bad, why: spec.options[bad].why });
      return picked.length < spec.right[0].length ? no('Ό,τι διάλεξες ισχύει, αλλά δεν είναι το μόνο. Διάλεξε όλα όσα ισχύουν.') : yes;
    }
    /* 17,5 and 17.5 are one number, and so are 8 and 8,0. */
    case 'number': { const v = String(a ?? '').replace(/\s/g, '').replace('−', '-').replace(',', '.'), same = x => x === v || v !== '' && Number(x) === Number(v); return spec.right.some(same) ? yes : told(same, no(v ? `Δεν είναι ${v.replace('.', ',')}.` : 'Γράψε έναν αριθμό.')); }
    case 'regex': case 'grammar': case 'automaton': case 'missing': case 'pushdown': return tested(spec, a, L, told, yes, no);
    case 'derivation': return derived(spec, a, yes, no);
    case 'path': {
      const good = spec.right[0], mine = (a ?? []).map(q => String(q).replace(/_/g, '')), at = good.findIndex((q, i) => mine[i] !== q), read = at > 0 ? spec.word[at - 1] : '';
      if (at < 0 && mine.length === good.length) return yes;
      if (at < 0) return no(`Η λέξη τελείωσε στην ${signOf(good.at(-1))}. Μετά δεν υπάρχει άλλη κατάσταση.`);
      return no(!at ? `Ξεκινάει πάντα από την αρχική, την ${signOf(good[0])}.` : mine[at] === undefined ? `Δεν τελείωσε: έχει ακόμα να διαβάσει ${spec.word.slice(at - 1)}.` : `Από την ${signOf(good[at - 1])} με ${read} δεν πάει στην ${signOf(mine[at])}. Βρες το βέλος ${read} που φεύγει από την ${signOf(good[at - 1])}.`, { at });
    }
    case 'pump': return pumped(spec, a, L, told, yes, no);
    case 'order': {
      const r = checkOrder({ steps: spec.steps, wrong: spec.cards }, a), text = id => [...spec.steps, ...spec.cards].find(s => s.id === id)?.text ?? '';
      if (r.ok) return yes;
      if (r.kind === 'wrong') return no(`Το «${text(a[r.at])}» δεν ανήκει στην απόδειξη.`, { at: r.at, why: r.why });
      if (r.kind === 'missing') return no('Ως εδώ είναι σωστή, αλλά δεν τελείωσε.', { at: r.at });
      return no(`Το «${text(a[r.at])}» μπήκε νωρίς. Πριν από αυτό χρειάζεται το «${text(r.needs?.[0])}».`, { at: r.at });
    }
    case 'blanks': { const at = spec.holes.findIndex((h, i) => !h[a?.[i]]?.ok); if (at < 0) return yes; const c = spec.holes[at][a?.[at]]; return no(c ? `Στο κενό ${at + 1} δεν πάει «${c.text}».` : 'Έχει ακόμα κενά.', { at, ...c?.why && { why: c.why } }); }
    case 'sort': { const at = spec.items.findIndex((x, i) => a?.[i] !== x.box); if (at < 0) return yes; const x = spec.items[at]; return no(a?.[at] === undefined || a[at] === null ? 'Κάτι δεν έχει μπει ακόμα στη θέση του.' : `Το «${x.text}» δεν ανήκει στο «${spec.boxes[a[at]]}».`, { at, ...a?.[at] !== undefined && a[at] !== null && { why: x.why } }); }
    default: return yes;
  }
}
/** Every word that the reader has to write down. */
export function wanted(spec, L) {
  if (!L) return spec.right[0] ?? [];
  const out = [], most = spec.upto ?? spec.length ?? 6; let row = [''];
  for (let n = 0; n <= most && out.length < 200; n++) { for (const w of row) if (L.has(w) && (spec.length === undefined || n === spec.length)) out.push(w); if (row.length * L.alphabet.length > 20000) break; row = row.flatMap(w => L.alphabet.map(c => w + c)); }
  return out;
}

function tested(spec, a, L, told, yes, no) {
  const { ask, alphabet } = spec;
  let x; try { x = theirs(ask, a, alphabet); } catch (e) { return no(e.message, { unread: true }); }
  if (ask === 'automaton' && (spec.kind !== 'any') || ask === 'missing') {
    const p = problems(x.machine).find(p => ['no-start', 'epsilon', 'long', 'double', 'missing'].includes(p.kind));
    if (p?.kind === 'no-start') return no('Λείπει η αρχική κατάσταση.');
    if (p?.kind === 'epsilon' || p?.kind === 'long') return no(`Από την ${signOf(p.state)} φεύγει βέλος με ${tell(p.symbol)}. Σε ντετερμινιστικό αυτόματο κάθε βέλος διαβάζει ένα γράμμα.`, { shape: true });
    if (p?.kind === 'double') return no(`Από την ${signOf(p.state)} φεύγουν δύο βέλη με ${p.symbol}. Σε ντετερμινιστικό αυτόματο φεύγει ένα.`, { shape: true });
    if (p) return no(`Από την ${signOf(p.state)} λείπει το βέλος με ${p.symbol}. Σε ντετερμινιστικό αυτόματο φεύγει από κάθε κατάσταση ένα βέλος για κάθε γράμμα.`, { shape: true });
  }
  const upTo = spec.upto, d = ask === 'pushdown' ? differ(L, x, Math.min(upTo ?? 8, 8)) : differ(L, x, upTo);
  /* A right automaton is right with as many circles as it likes. Whoever drew more than are needed hears it. */
  if (d === null && ask === 'automaton' && x.machine.states.length > spec.states) return { ok: true, says: `Σωστό. Γίνεται και με ${spec.states} ${spec.states === 1 ? 'κατάσταση' : 'καταστάσεις'}.` };
  if (!d) return d === null ? yes : no('Δεν τα κατάφερα να το ελέγξω ως το τέλος. Γράψ’ το πιο απλά.');
  const r = no(`${called(d.word)} ${d.there ? 'ανήκει' : 'δεν ανήκει'} στη γλώσσα, αλλά ${SAYS[ask][d.there ? 1 : 0]}.`, { word: d.word, there: d.there });
  return told(v => same(ask, v, a, alphabet), r);
}

function derived({ grammar: g, word }, a, yes, no) {
  const forms = (a ?? []).map(f => String(f).trim()).map(f => f === 'ε' ? '' : f), vars = new Set(variables(g)), cut = f => { const out = []; for (let i = 0; i < f.length;) { const v = [...vars].filter(v => f.startsWith(v, i)).sort((x, y) => y.length - x.length)[0] ?? f[i]; out.push(v); i += v.length; } return out; };
  if (forms[0] !== g.start) return no(`Ξεκινάς πάντα από το ${g.start}.`, { at: 0 });
  for (let i = 1; i < forms.length; i++) {
    const from = cut(forms[i - 1]), can = from.some((s, at) => vars.has(s) && g.rules.some((r, k) => step(g, from, at, k)?.join('') === forms[i]));
    if (!can) return no(`Από το ${tell(forms[i - 1])} δεν πας σε ${tell(forms[i])} με έναν κανόνα.`, { at: i });
  }
  const last = forms.at(-1);
  return last === word ? yes : no(cut(last).some(s => vars.has(s)) ? `Το ${last} έχει ακόμα μη τερματικό. Συνέχισε.` : `Βγήκε η ${tell(last)}. Θέλουμε την ${tell(word)}.`, { at: forms.length });
}

function pumped(spec, a, L, told, yes, no) {
  const duel = spec.lemma === 'contextFree' ? contextFree : regular, cf = spec.lemma === 'contextFree', names = cf ? ['u', 'v', 'x', 'y', 'z'] : ['x', 'y', 'z'], split = cut => Object.fromEntries(names.map((n, i) => [n, cut[i] ?? '']));
  const shown = s => names.map(n => `${n} = ${tell(s[n])}`).join(', '), long = w => [...w].length;
  if (spec.job === 'word') {
    const w = unword(a?.word), t = r => told(v => v.word === w, r);
    if (!L.has(w)) return t(no(`${called(w)} δεν ανήκει στη γλώσσα. Η λέξη που διαλέγεις πρέπει να είναι μέσα.`, { word: w }));
    if (cf ? long(w) <= spec.n : long(w) < spec.n) return t(no(`${called(w)} έχει ${long(w)} γράμματα. Θέλει ${cf ? 'περισσότερα από' : 'τουλάχιστον'} ${spec.n}.`));
    const beats = duel.beats(L.has, w, spec.n);
    if (beats) return yes;
    const s = duel.opponent(L.has, w, spec.n);
    return t(no(beats === null ? 'Η λέξη είναι πολύ μεγάλη για να δοκιμάσω όλα τα κοψίματα. Βρες μια πιο μικρή.' : `Ο αντίπαλος κόβει ${shown(s)}. Όποιο i κι αν διαλέξεις, η λέξη μένει μέσα στη γλώσσα.`, { cut: s }));
  }
  if (spec.job === 'i') {
    const i = +a?.i, w = Number.isInteger(i) && i >= 0 ? duel.pump(split(spec.cut), i) : null, t = r => told(v => v.i === i, r);
    if (w === null) return no('Το i είναι 0, 1, 2, 3 και πάει λέγοντας.');
    return L.has(w) ? t(no(`Με i = ${i} βγαίνει η ${tell(w)}, που ανήκει στη γλώσσα.`, { word: w })) : { ...yes, says: `Με i = ${i} βγαίνει η ${tell(w)}, που δεν ανήκει στη γλώσσα.`, word: w };
  }
  const cut = (a?.cut ?? []).map(unword), s = split(cut), t = r => told(v => v.cut.join('|') === cut.join('|'), r);
  if (cut.length !== names.length || cut.join('') !== spec.word) return no(`Τα κομμάτια πρέπει να είναι ${names.length} και μαζί να κάνουν τη λέξη ${spec.word}.`);
  if (cf ? !s.v && !s.y : !s.y) return t(no(cf ? 'Το v και το y δεν γίνεται να είναι και τα δύο κενά.' : 'Το y δεν γίνεται να είναι κενό.'));
  if (!cf && long(s.x + s.y) > spec.n) return t(no(`Το xy έχει ${long(s.x + s.y)} γράμματα. Επιτρέπονται το πολύ ${spec.n}.`));
  const out = duel.escape(L.has, s);
  return out === null ? yes : t(no(`Με i = ${out} βγαίνει η ${tell(duel.pump(s, out))}, που δεν ανήκει στη γλώσσα. Κόψε την αλλιώς.`, { word: duel.pump(s, out) }));
}

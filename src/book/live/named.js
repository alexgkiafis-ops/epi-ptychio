/* The few languages that travel to the page only by their name, because neither an automaton nor a grammar of theirs came along: {a^p | p prime} and what a chapter keeps in code
   (NN-id.langs.js). They are fetched only for a question that needs one.
     langNamed(packed, id) → Promise of a function name → entry, as language() of lang.js wants it      id: of the chapter */
const own = import.meta.glob('../../courses/k25/book/*.langs.js', { import: 'default' }), common = import.meta.glob('../../courses/k25/book/langs.js', { import: 'LANGS' });
export async function langNamed(packed, id) {
  if (!packed?.source || packed.source.startsWith('{')) return () => undefined;
  const mine = Object.keys(own).find(f => f.replace(/^.*\/\d+-|\.langs\.js$/g, '') === id), [a, b, c] = await Promise.all([mine ? own[mine]() : {}, ...Object.values(common).map(f => f()), import('../../theory/languages.js').then(m => m.LANGUAGES)]);
  const all = [a, ...(c ? [b, c] : [b])];
  return name => all.map(x => x && Object.hasOwn(x, name) ? x[name] : undefined).find(Boolean);
}

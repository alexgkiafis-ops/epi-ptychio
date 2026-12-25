/* What lies round a chapter: the head that stays, the contents, the glossary, next and back. As HTML text, because the same is written into the files of the site while it is built
   (then one can read before any script has come) and by the page later. The names of the classes are those of book.css. No page needed.

     Addresses are relative to where they stand: up is '' on the first page of the book and '../' in a chapter. 'dfa-design/#memory' is a section, 'lexiko/' the glossary.
     PARTS      [name, what it is about, points]
     sheet({ mode, up, part, chapter, section, main, thumb })     the whole sheet          running(…)  thumb(back, next, up)  turn(back, next, up)
     contents(CHAPTERS, { read, solved, lived, here, up, plan })        read: id → 'all' | 'some' | 'none', solved: id → how many, lived: id → boolean, here: { id, at }
                                                                  plan: [{ number, id, part, title }…], chapters that are not written yet: grey, and nothing to press
     lexicon({ terms, signs }, chapters, up)      chapterOf(chapter, back, next, up)      nameOf(chapter) → '5 · Πώς βρίσκω τις καταστάσεις'
     heading(title) → the title of a section as HTML: x^R or (a ∪ b)* in it is one piece, which goes to the next line whole and gives way to «…» whole */
import { maths, safe } from '../ui/maths.js';

export const PARTS = [['Πριν αρχίσεις', 'Όσα χρειάζονται, και τίποτα παραπάνω', ''], ['Θέμα 1', 'Κανονικές γλώσσες', '25 μονάδες'], ['Θέμα 2', 'Γλώσσες χωρίς συμφραζόμενα', '25 μονάδες'],
  ['Θέμα 3', 'Μηχανές Turing, και όσα δεν λύνονται', '25 μονάδες'], ['Θέμα 4', 'Τα δέκα Σωστό ή Λάθος', '25 μονάδες'], ['Στο τέλος', 'Ολόκληρα διαγωνίσματα, κάθε παλιό θέμα και λεξικό', '']];
const PIECE = /(?:[^\s(){}α-ωά-ώϊϋΐΰ]|[({](?:(?![α-ωά-ώ]{2})[^(){}])*[)}])+/u, FORMULA = new RegExp(`${PIECE.source}(?: [=≠≤≥∈∉⊆⊂∪∩⊢⇒→·+−] ${PIECE.source})*`, 'gu');
export const heading = title => { let out = '', from = 0; for (const { 0: f, index } of String(title ?? '').matchAll(FORMULA)) if (/[\s^_]/.test(f)) { out += `${maths(title.slice(from, index))}<span class="piece">${maths(f)}</span>`; from = index + f.length; } return out + maths(String(title ?? '').slice(from)); };
export const nameOf = c => `${c.number} · ${c.short}`;
const name = c => maths(nameOf(c)), link = (id, up) => `${up}${id}/`;

export const running = ({ mode = 'page', up = '', part = '', chapter = '', section = '' }) => `<header class="running"><a class="home" href="${up || './'}" data-go="" aria-label="Τα περιεχόμενα του βιβλίου"><i class="seal"></i><span>Κ25</span></a>
<p class="where">${part ? `<span class="in-part">${maths(part)}</span>` : ''}<span class="in-chapter">${chapter ? maths(chapter) : 'Το βιβλίο'}</span><span class="in-section"${section ? '' : ' hidden'}>${heading(section)}</span></p>
<button class="find" type="button" aria-label="Ψάξε μια λέξη στο βιβλίο"><i></i></button>${mode === 'game' ? '<button class="to-game" type="button"><kbd>Esc</kbd><span class="long">Πίσω στο παιχνίδι</span><span class="short">Κλείσε</span></button>' : ''}<button class="theme" type="button" aria-label="Σκούρο ή ανοιχτό χαρτί"><i></i></button><i class="read-line" aria-hidden="true"></i></header>`;

export const turn = (back, next, up = '../') => `<nav class="turn" aria-label="Το προηγούμενο και το επόμενο κεφάλαιο">${back ? `<a class="key back" href="${link(back.id, up)}"><small>Πίσω</small><span>${name(back)}</span></a>` : ''}${next ? `<a class="key next" href="${link(next.id, up)}"><small>Επόμενο</small><span>${name(next)}</span></a>` : ''}</nav>`;
export const thumb = (back, next, up = '../') => `<nav class="thumb" aria-label="Γύρισμα">${back ? `<a class="key back" href="${link(back.id, up)}" aria-label="Πίσω: ${safe(nameOf(back))}"><i class="i-back"></i><span><small>Πίσω · </small>${back.number}</span></a>` : '<span></span>'}<a class="key all" href="${up || './'}" data-go=""><i class="i-all"></i><span>Περιεχόμενα</span></a>${next ? `<a class="key next" href="${link(next.id, up)}" aria-label="Επόμενο: ${safe(nameOf(next))}"><span><small>Επόμενο · </small>${next.number}</span><i class="i-next"></i></a>` : '<span></span>'}</nav>`;

/** A chapter with its way on. What is printed at the end stays at the end. */
export const chapterOf = (c, back, next, up = '../') => { const nav = turn(back, next, up), at = c.html.lastIndexOf('<section class="solutions">'); return at < 0 ? c.html.replace(/<\/article>$/, `${nav}</article>`) : c.html.slice(0, at) + nav + c.html.slice(at); };

const READ = { all: 'διαβάστηκε', some: 'στη μέση', none: 'αδιάβαστο' };
export function contents(chapters, { read = () => 'none', solved = () => 0, lived = () => false, here = null, up = '', plan = [] } = {}) {
  const hard = c => c.problems.filter(p => p.kind === 'problem').length, sum = f => chapters.reduce((n, c) => n + f(c), 0), all = sum(hard), at = here && chapters.find(c => c.id === here.id), section = at?.sections.find(s => s.id === here.at);
  const row = c => {
    if (!c.problems) return `<li class="later" id="${c.id}"><p><span class="no">${c.number}</span><span class="title">${maths(c.title)}</span></p><p class="marks"><b>Γράφεται</b></p></li>`;
    const n = hard(c), ok = Math.min(n, solved(c.id)), r = read(c.id), l = lived(c.id);
    return `<li data-read="${r}"${l ? ' data-lived' : ''}${at === c ? ' class="here"' : ''}><a href="${link(c.id, up)}"><span class="no">${c.number}</span><span class="title">${maths(c.title)}${at === c ? '<b class="here-word">εδώ είσαι</b>' : ''}</span>${c.about ? `<small>${maths(c.about)}</small>` : ''}</a><p class="marks"><span><i class="m-read"></i><span class="word">${READ[r]}</span></span><span>${n ? `<span class="m-solved" aria-hidden="true">${Array.from({ length: Math.min(n, 14) }, (_, i) => `<i${i < ok * Math.min(n, 14) / n ? ' class="on"' : ''}></i>`).join('')}</span><b>${ok}/${n}</b><span class="word">λυμένα</span>` : ''}</span><span>${c.lived ? `<i class="m-lived"></i><span class="word">${l ? 'το έζησες στο παιχνίδι' : 'όχι ακόμα στο παιχνίδι'}</span>` : ''}</span></p></li>`;
  };
  const parts = PARTS.map(([p, about, points]) => { const own = [...chapters, ...plan].filter(c => c.part === p).sort((a, b) => a.number - b.number), last = p === 'Στο τέλος'; return own.length || last ? `<section class="part"><h2><span class="no">${p}</span>${about}${points ? `<small>${points}</small>` : ''}</h2><ol class="chapters">${own.map(row).join('')}${last ? `<li data-read="none"><a href="${up}lexiko/"><span class="no">Α</span><span class="title">Λεξικό</span><small>Κάθε όρος και κάθε σημάδι, στα ελληνικά και στα αγγλικά</small></a></li>` : ''}</ol></section>` : ''; }).join('');
  const done = sum(c => read(c.id) === 'all' ? 1 : 0), ok = sum(c => Math.min(hard(c), solved(c.id))), been = sum(c => lived(c.id) ? 1 : 0);
  return `<main class="contents"><header class="cover"><p class="course">Κ25 · Το βιβλίο του μαθήματος</p><h1>Θεωρία Υπολογισμού</h1><p class="lead">Όλο το μάθημα, από το μηδέν ως την εξέταση. Διαβάζεις όποια σελίδα θέλεις, με όποια σειρά. Τίποτα δεν είναι κλειδωμένο.</p></header>
<p class="resume">${at ? `<a class="key go" href="${link(at.id, up)}${section ? `#${section.id}` : ''}">Συνέχισε</a><span>${name(at)}${section ? `<br><small>Ενότητα ${section.no}, «${heading(section.title)}»</small>` : ''}</span>` : chapters.length ? `<a class="key go" href="${link(chapters[0].id, up)}">Άρχισε</a><span>${name(chapters[0])}</span>` : ''}</p>
<ul class="legend" aria-label="Τι σημαίνουν τα τρία σημάδια"><li data-read="all"><i class="m-read"></i><span>διαβάστηκε: <b>${done}</b> από ${chapters.length}</span></li><li><span class="m-solved" aria-hidden="true"><i class="on"></i><i class="on"></i><i></i></span><span>λυμένα προβλήματα: <b>${ok}</b> από ${all}</span></li><li data-lived><i class="m-lived"></i><span>το έζησες στο παιχνίδι: <b>${been}</b> ${been === 1 ? 'κεφάλαιο' : 'κεφάλαια'}</span></li></ul>
${parts}<p class="whole"><a href="${up}ola/">Όλο το βιβλίο σε μία σελίδα, για εκτύπωση</a></p></main>`;
}

export function lexicon({ terms, signs }, chapters, up = '../') {
  const by = new Map(chapters.map(c => [c.id, c])), to = m => { const c = by.get(m.chapter); return c ? `<a href="${up}${c.id}/${m.id ? `#${m.id}` : ''}">κεφάλαιο ${c.number}</a>` : ''; }, first = t => t.slug[0]?.toUpperCase() ?? '';
  const groups = []; for (const t of terms) { if (groups.at(-1)?.letter !== first(t)) groups.push({ letter: first(t), all: [] }); groups.at(-1).all.push(t); }
  return `<main class="contents lexicon"><header class="head"><h1>Λεξικό</h1><p class="lead">Κάθε όρος με τη φράση που τον εξηγεί, και πού μέσα στο βιβλίο.</p></header>${groups.map(g => `<section><h2>${g.letter}</h2><dl class="glossary">${g.all.map(t => `<div id="${safe(t.slug)}"><dt>${maths(t.lemma)}${t.en ? ` <small lang="en">${safe(t.en)}</small>` : ''}</dt><dd>${t.html} <span class="at">${[to(t.at), ...t.more.map(to)].filter(Boolean).join(', ')}</span></dd></div>`).join('')}</dl></section>`).join('')}${signs.length ? `<section id="simadia"><h2>Τα σημάδια</h2><dl class="signs-of">${signs.map(s => `<div><dt>${maths(s.sign.replace(/`/g, ''))}</dt><dd>${s.html} <span class="at">${to(s)}</span></dd></div>`).join('')}</dl></section>` : ''}</main>`;
}

export const sheet = ({ main, thumb: under = '', ...where }) => `${running(where)}${main}${under}`;

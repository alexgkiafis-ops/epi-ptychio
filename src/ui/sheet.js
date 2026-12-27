/* The papers of the notebook as HTML, made from the model the game hands over (its shape is in ui.js).
   Nothing here touches the page, so it is tested without a browser. Style: book.css.

     notes(model, area) → HTML    «Το σκονάκι»: the crib sheet, showing the area with that index
     progress(model) → HTML       «Πρόοδος»: the grade today, who is back in class, awards, past exams. The card of a sheet that is written opens it (data-paper)
     books(shelf, volume) → HTML     «Βιβλία»: the book of the course, large (volume: mine() of src/book/ingame.js, null as long as he has none), and under it the covers of what
                                  has been found (shelf() of books.js). A quiet line when there is nothing at all
     tally(model) → { notes, fresh, grade, bar }   for the two buttons of the pause menu
     first(model) → the index of the first area with something new in it, or −1
     asked('2024-06 1α') → 'Ιούν 2024 · 1α'      asked('2021-06-1500 1β') → 'Ιούν 2021 (15:00) · 1β', one of two sittings that month
     fell(['2026-06 3', '2026-06 4δ', '2025-09 2β', …]) → { n, text, rest }   where a skill was asked, newest first and one entry for
                                  each sitting: 'Ιούν 2026 · 3 4δ, Σεπ 2025 · 2β'. Past LATEST sittings the others go to rest,
                                  and rest.n says how many sittings that is
     mark(6.5) → '6,5'      day(date) → '23/12/2026'      many(2, 'νέα', 'νέες') → '2 νέες' */
import { SHEETS } from '../courses/k25/sheets/list.js';
import { maths, safe } from './maths.js';

const MONTHS = ['', 'Ιαν', 'Φεβ', 'Μάρ', 'Απρ', 'Μάι', 'Ιούν', 'Ιούλ', 'Αύγ', 'Σεπ', 'Οκτ', 'Νοέ', 'Δεκ'];
const LATEST = 3;   /* sittings named on the sheet when a skill was asked in more than LATEST + 1. The rest are one press away */
const RECENT = 6;   /* past exams listed on the progress page before «και άλλα …» */
/* '2024-06 1α': year, month, and what was asked. '2021-06-1500 1β': that month had two sittings, at 13:00 and at 15:00. */
const SITTING = /^(\d{4})-(\d{1,2})(?:-(\d{2})(\d{2}))?(?:\s+(.+))?$/;
const sitting = m => `${MONTHS[+m[2]]} ${m[1]}${m[3] ? ` (${+m[3]}:${m[4]})` : ''}`;
export const asked = code => {
  const m = SITTING.exec(String(code).trim());
  return m && MONTHS[+m[2]] ? sitting(m) + (m[5] ? ' · ' + m[5] : '') : String(code);
};
export function fell(list) {
  const groups = new Map();
  for (const code of list ?? []) {
    const m = SITTING.exec(String(code).trim()), ok = m && MONTHS[+m[2]], key = ok ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3] ?? ''}${m[4] ?? ''}` : String(code);
    if (!groups.has(key)) groups.set(key, { key, name: ok ? sitting(m) : String(code), what: [] });
    if (ok && m[5]) groups.get(key).what.push(m[5]);
  }
  const all = [...groups.values()].sort((a, b) => a.key < b.key ? 1 : a.key > b.key ? -1 : 0).map(g => g.name + (g.what.length ? ' · ' + g.what.join(' ') : ''));
  const cut = all.length > LATEST + 1 ? LATEST : all.length;
  return { n: (list ?? []).length, text: all.slice(0, cut).join(', '), rest: { n: all.length - cut, text: all.slice(cut).join(', ') } };
}
const unit = v => Math.max(0, Math.min(1, +v || 0));
export const mark = g => String(Math.round(Math.max(0, Math.min(10, +g || 0)) * 10) / 10).replace('.', ',');
export const day = date => { const d = new Date(date); return isNaN(d) ? String(date ?? '') : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export const percent = v => Math.round(unit(v) * 100) + '%';

export function tally(model) {
  const items = (model?.notes ?? []).flatMap(a => a.items ?? []);
  return { notes: items.length, fresh: items.filter(i => i.fresh).length, grade: model?.grade ?? null, bar: unit(model?.bar) };
}
export const first = model => (model?.notes ?? []).findIndex(a => (a.items ?? []).some(i => i.fresh));

/* ---------- Τα βιβλία ---------- */
/* It lies open: its cover, and beside that a page that says where he was and what he has done with it. All of it is one button, for the click see data-vivlio in ui.js.
   data-read is only for A and D, which go from book to book (book.js). Nothing on it says that something is locked, because nothing is. */
const own = o => `<button type="button" class="volume" data-read="k25" data-vivlio>
    <span class="front"><i class="seal" aria-hidden="true"></i><b>Θεωρία Υπολογισμού</b><small>Το βιβλίο της Κ25</small></span>
    <span class="inside"><span class="go-on">${o.at ? `<b>Συνέχισε${o.at.chapter ? ' από:' : ''}</b>${o.at.chapter ? `<span>${maths(o.at.chapter)}</span>` : ''}${o.at.section ? `<small>${maths(o.at.section)}</small>` : ''}` : '<b>Άρχισε</b><span>Όλη η ύλη, από την αρχή ως την εξέταση</span>'}</span>
      ${o.waits ? '' : `<span class="done"><span>Κεφάλαια που διάβασες</span><span><b>${o.read}</b> από ${o.chapters}</span><span>Προβλήματα που έλυσες</span><span><b>${o.solved}</b> από ${o.problems}</span><span>Κεφάλαια που συνάντησες στο παιχνίδι</span><span><b>${o.lived}</b></span></span>`}<kbd aria-hidden="true">B</kbd></span>
  </button>`;
export const books = (shelf, volume = null) => (volume ? own(volume) : '') + (shelf.length ? `<ul class="shelf${volume ? ' small' : ''}">${shelf.map(b => `<li><button type="button" data-read="${safe(b.id)}"><b>${safe(b.title)}</b><i class="seal" aria-hidden="true"></i><small>${safe(b.about)}</small>${b.fresh ? '<em>νέο</em>' : ''}</button></li>`).join('')}</ul>`
  : volume ? '' : '<p class="nothing">Άδειο ράφι. Ό,τι βιβλίο μαζέψεις μπαίνει εδώ.</p>');

/* ---------- Το σκονάκι ---------- */
/* Pen strokes, so that a tick looks the same on every machine and never like a form's. */
const stroke = (d, w = 14) => `<svg viewBox="0 0 ${w} 14" aria-hidden="true"><path d="${d}"/></svg>`;
const TICK = stroke('M1.5 8.2c1.6 1 2.7 2.3 3.6 4C7 7.6 9.4 4.2 12.6 1.6'), CROSS = stroke('M2 2.2c3 2.6 6.4 6.2 9.6 10M11.8 1.8C8.4 5 5.4 8.4 2.2 12.4');
const KNOWN = ['μόλις το είδες', 'θέλει ξανά', 'το ξέρεις', 'το ξέρεις γερά'];
const dots = s => { const n = s >= .8 ? 3 : s >= .45 ? 2 : s > .1 ? 1 : 0; return `<span class="dots" role="img" aria-label="${KNOWN[n]}" title="${KNOWN[n]}">${[0, 1, 2].map(i => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`; };

/* «έπεσε»: a line a student can use. Once: where. More often: how often, and the latest sittings. The others open with one press. */
function where(list) {
  const { n, text, rest } = fell(list);
  if (!n) return '';
  return `<p class="asked"><b>έπεσε</b> ${n === 1 ? '' : rest.n ? `${n} φορές, τελευταία: ` : `${n} φορές: `}${safe(text)}</p>${
    rest.n ? `<details class="more"><summary>και σε άλλες ${rest.n} εξεταστικές</summary><p>${safe(rest.text)}</p></details>` : ''}`;
}

/* An entry has two halves: what you understood, in your own hand, and what the exam makes of it. With many notes they follow
   each other down a column. With one or two, each half takes its side of the fold (book.css, .folds.few). */
function entry(it) {
  const signs = (it.symbols ?? []).filter(s => s?.[0]);
  const theirs = `${it.formal ? `<div class="exam"><small>στην εξέταση το γράφουν</small><p>${maths(it.formal)}</p></div>` : ''}
      ${signs.length ? `<dl class="signs">${signs.map(([sign, words]) => `<div><dt>${maths(sign)}</dt><dd>${maths(words)}</dd></div>`).join('')}</dl>` : ''}
      ${where(it.asked)}`.trim();
  return `<section class="entry${it.fresh ? ' fresh' : ''}">
    <div class="mine"><h3><mark>${maths(it.name)}</mark>${dots(unit(it.strength))}${it.fresh ? '<em class="new">νέο!</em>' : ''}</h3>
      ${it.simple ? `<p class="simple">${maths(it.simple)}</p>` : ''}
      ${it.yes || it.no ? `<div class="cases">${it.yes ? `<p class="yes">${TICK}<span class="sr">Ισχύει: </span><span>${maths(it.yes)}</span></p>` : ''}${it.no ? `<p class="no">${CROSS}<span class="sr">Δεν ισχύει: </span><span>${maths(it.no)}</span></p>` : ''}</div>` : ''}
    </div>${theirs ? `<div class="theirs">${theirs}</div>` : ''}
  </section>`;
}

export function notes(model, area = 0) {
  const areas = model?.notes ?? [], course = model?.course, all = tally(model);
  const at = Math.max(0, Math.min(areas.length - 1, area | 0)), now = areas[at];
  const head = `<header><h2>${course ? `<b>${safe(course.code)}</b> ${safe(course.name)}` : 'Το σκονάκι'}</h2>
    <p class="aside">${all.notes ? `${many(all.notes, 'σημείωση', 'σημειώσεις')}. Αν ρωτήσει κανείς, είναι λίστα για τα ψώνια.` : 'Αν ρωτήσει κανείς, είναι λίστα για τα ψώνια.'}</p></header>`;
  if (!all.notes) return `<article class="crib blank"><i class="tape"></i>${head}
    <p class="nothing">Λευκή κόλλα.<br>Ό,τι καταλαβαίνεις παίζοντας γράφεται εδώ μόνο του, με δικά σου λόγια πρώτα και με τα λόγια της εξέτασης μετά.</p></article>`;
  return `<article class="crib"><i class="tape"></i>${head}
    <nav class="areas" aria-label="Ενότητες">${areas.map((a, i) => { const n = (a.items ?? []).length, fresh = (a.items ?? []).some(x => x.fresh);
      return `<button data-area="${i}" aria-pressed="${i === at}"${fresh ? ' class="fresh"' : ''}>${safe(a.area)}<small>${n}</small>${fresh ? '<span class="sr"> έχει κάτι νέο</span>' : ''}</button>`; }).join('')}</nav>
    <h2 class="area">${safe(now.area)}</h2>
    <div class="folds${(now.items ?? []).length < 3 ? ' few' : ''}">${(now.items ?? []).map(entry).join('') || '<p class="nothing">Τίποτα ακόμα εδώ.</p>'}</div>
  </article>`;
}

/* ---------- Πρόοδος ---------- */
const meter = (v, pass) => `<i class="meter${pass === undefined ? '' : ' line'}"><i style="--k:${unit(v).toFixed(3)}"></i></i>`;

/** Of the same sheet both numbers, and in the same units: what he has written, and what he would get with what he can do by now. Never less, so where it is not more it is not said. */
const hundred = v => Math.round(unit(v ?? 0) * 100);
export function progress(model) {
  if (!model?.course) return `<article class="report blank"><header><p class="office">Γραμματεία · ανεπίσημο αντίγραφο</p><h2>Κατάσταση προόδου</h2></header>
    <p class="nothing">Δεν έχεις μπει ακόμα σε μάθημα. Η καρτέλα σου είναι άδεια, και αυτό είναι το μόνο επίσημο πάνω της.</p></article>`;
  const { course, grade = 0, bar = 0, saved = [], seats = saved.length, awards = [], exams = [], paper: sheet = null } = model;
  const passes = exams.filter(e => e.share >= .5).length, got = awards.filter(a => a.got).length, pass = grade >= 5;
  const room = Array.from({ length: Math.max(seats, saved.length) }, (_, i) => saved[i]);
  /* The newest exams first, and only a few of them: thirty rows of «0%» would stand between a new player and everything else. */
  const papers = [...exams].sort((a, b) => String(a.id) < String(b.id) ? 1 : String(a.id) > String(b.id) ? -1 : 0);
  const paper = e => `<li class="${e.share >= .5 ? 'pass' : ''}"><span>${safe(e.name)}</span>${meter(e.share, true)}<b>${percent(e.share)}</b><span class="sr">${e.share >= .5 ? ', περνάς' : ', όχι ακόμα'}</span></li>`;
  const cut = papers.length > RECENT + 2 ? RECENT : papers.length;
  return `<article class="report">
    <header><p class="office">Γραμματεία · ανεπίσημο αντίγραφο</p><h2><b>${safe(course.code)}</b> ${safe(course.name)}</h2>
      <p class="fine">Δεν ισχύει ως πιστοποιητικό, ούτε ως δικαιολογία.</p></header>
    <section class="grade ${pass ? 'pass' : 'wait'}">
      ${sheet ? `<h3>${safe(sheet.name || 'Το φύλλο της εξέτασης')}</h3>
      <p class="num" role="img" aria-label="${Math.round(unit(sheet.points) * 100)} από 100 μονάδες"><b>${Math.round(unit(sheet.points) * 100)}</b><span>από 100</span></p>
      <p class="verdict">${sheet.points > 0 ? 'Μονάδες που έχεις ήδη γράψει.' : 'Δεν έχεις γράψει κανένα θέμα του ακόμα.'}</p>` : `<h3>Αν έγραφες σήμερα</h3>
      <p class="num" role="img" aria-label="${mark(grade)} στα 10"><b>${mark(grade)}</b><span>στα 10</span></p>
      <p class="verdict">${pass ? 'Περνάς.' : 'Όχι ακόμα.'}</p>`}
      <i class="stamp" aria-hidden="true">${pass ? 'Περνάει' : 'Εκκρεμεί'}</i>
      ${sheet && hundred(sheet.today) > hundred(sheet.points) ? `<p class="whole today"><span>Αν το έγραφες σήμερα</span>${meter(sheet.today, true)}<b>${hundred(sheet.today)}</b></p>` : ''}
      <p class="whole"><span>Το μάθημα</span>${meter(bar)}<b>${percent(bar)}</b></p>
    </section>
    <section class="seats">
      <h3>Ξύπνησαν<span>${saved.length} από ${room.length}</span></h3>
      ${room.length ? `<ol class="room">${room.map(s => s ? `<li class="in"><b>${safe(s.name)}</b>${s.line ? `<q>${maths(s.line)}</q>` : ''}</li>` : '<li><span class="sr">κοιμάται ακόμα</span></li>').join('')}</ol>` : ''}
      ${saved.length ? '' : '<p class="fine">Κοιμούνται όλοι ακόμα. Όποιον βοηθάς στο χωριό ξυπνάει στην τάξη.</p>'}
    </section>
    <section class="awards">
      <h3>Διακρίσεις${awards.length ? `<span>${got} από ${awards.length}</span>` : ''}</h3>
      ${awards.length ? `<ul>${awards.map(a => `<li class="${a.got ? 'got' : ''}"><i aria-hidden="true"></i><b>${maths(a.name)}</b><span>${maths(a.text)}</span>${a.got ? `<time>${safe(day(a.got))}</time>` : '<span class="sr">, δεν την έχεις ακόμα</span>'}${a.got && Object.hasOwn(SHEETS, a.id) ? `<button type="button" data-paper="${safe(a.id)}">Δες ξανά το φύλλο</button>` : ''}</li>`).join('')}</ul>` : '<p class="nothing">Καμία ακόμα.</p>'}
    </section>
    <section class="exams">
      <h3>Παλιά θέματα${exams.length ? `<span>θα περνούσες ${passes} από ${exams.length}</span>` : ''}</h3>
      ${exams.length ? `<ul>${papers.slice(0, cut).map(paper).join('')}</ul>
      ${cut < papers.length ? `<details class="more"><summary>και άλλα ${papers.length - cut}</summary><ul>${papers.slice(cut).map(paper).join('')}</ul></details>` : ''}
      <p class="fine">Η γραμμή είναι το 5. Μετράει τι έχεις δείξει ότι ξέρεις, όχι τι έχεις διαβάσει.</p>` : '<p class="nothing">Δεν έχουν φτάσει ακόμα παλιά θέματα.</p>'}
    </section>
  </article>`;
}

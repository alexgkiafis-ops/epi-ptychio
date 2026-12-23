/* The two papers of the notebook as HTML, made from the model the game hands over (its shape is in ui.js).
   Nothing here touches the page, so it is tested without a browser. Style: book.css.

     notes(model, area) → HTML    «Το σκονάκι»: the crib sheet, showing the area with that index
     progress(model) → HTML       «Πρόοδος»: the grade today, past exams, who is back in class, awards
     tally(model) → { notes, fresh, grade, bar }   for the two buttons of the pause menu
     first(model) → the index of the first area with something new in it, or −1
     asked('2024-06 1α') → 'Ιούν 2024 · 1α'      mark(6.5) → '6,5'      day(date) → '23/12/2026'      many(2, 'νέα', 'νέες') → '2 νέες' */
import { maths, safe } from './maths.js';

const MONTHS = ['', 'Ιαν', 'Φεβ', 'Μάρ', 'Απρ', 'Μάι', 'Ιούν', 'Ιούλ', 'Αύγ', 'Σεπ', 'Οκτ', 'Νοέ', 'Δεκ'];
export const asked = code => {
  const m = /^(\d{4})-(\d{1,2})(?:\s+(.+))?$/.exec(String(code).trim());
  return m && MONTHS[+m[2]] ? `${MONTHS[+m[2]]} ${m[1]}${m[3] ? ' · ' + m[3] : ''}` : String(code);
};
const unit = v => Math.max(0, Math.min(1, +v || 0));
export const mark = g => String(Math.round(Math.max(0, Math.min(10, +g || 0)) * 10) / 10).replace('.', ',');
export const day = date => { const d = new Date(date); return isNaN(d) ? String(date ?? '') : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };
export const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
const percent = v => Math.round(unit(v) * 100) + '%';

export function tally(model) {
  const items = (model?.notes ?? []).flatMap(a => a.items ?? []);
  return { notes: items.length, fresh: items.filter(i => i.fresh).length, grade: model?.grade ?? null, bar: unit(model?.bar) };
}
export const first = model => (model?.notes ?? []).findIndex(a => (a.items ?? []).some(i => i.fresh));

/* ---------- Το σκονάκι ---------- */
/* Pen strokes, so that a tick looks the same on every machine and never like a form's. */
const stroke = (d, w = 14) => `<svg viewBox="0 0 ${w} 14" aria-hidden="true"><path d="${d}"/></svg>`;
const TICK = stroke('M1.5 8.2c1.6 1 2.7 2.3 3.6 4C7 7.6 9.4 4.2 12.6 1.6'), CROSS = stroke('M2 2.2c3 2.6 6.4 6.2 9.6 10M11.8 1.8C8.4 5 5.4 8.4 2.2 12.4');
const KNOWN = ['μόλις το είδες', 'θέλει ξανά', 'το ξέρεις', 'το ξέρεις γερά'];
const dots = s => { const n = s >= .8 ? 3 : s >= .45 ? 2 : s > .1 ? 1 : 0; return `<span class="dots" role="img" aria-label="${KNOWN[n]}" title="${KNOWN[n]}">${[0, 1, 2].map(i => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`; };

function entry(it) {
  const signs = (it.symbols ?? []).filter(s => s?.[0]);
  return `<section class="entry${it.fresh ? ' fresh' : ''}">
    <h3><mark>${maths(it.name)}</mark>${dots(unit(it.strength))}${it.fresh ? '<em class="new">νέο!</em>' : ''}</h3>
    ${it.simple ? `<p class="simple">${maths(it.simple)}</p>` : ''}
    ${it.yes || it.no ? `<div class="cases">${it.yes ? `<p class="yes">${TICK}<span class="sr">Ισχύει: </span><span>${maths(it.yes)}</span></p>` : ''}${it.no ? `<p class="no">${CROSS}<span class="sr">Δεν ισχύει: </span><span>${maths(it.no)}</span></p>` : ''}</div>` : ''}
    ${it.formal ? `<div class="exam"><small>στην εξέταση το γράφουν</small><p>${maths(it.formal)}</p></div>` : ''}
    ${signs.length ? `<dl class="signs">${signs.map(([sign, words]) => `<div><dt>${maths(sign)}</dt><dd>${maths(words)}</dd></div>`).join('')}</dl>` : ''}
    ${it.asked?.length ? `<p class="asked"><b>έπεσε</b> ${it.asked.map(a => safe(asked(a))).join(', ')}</p>` : ''}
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
    <div class="folds">${(now.items ?? []).map(entry).join('') || '<p class="nothing">Τίποτα ακόμα εδώ.</p>'}</div>
  </article>`;
}

/* ---------- Πρόοδος ---------- */
const meter = (v, pass) => `<i class="meter${pass === undefined ? '' : ' line'}"><i style="--k:${unit(v).toFixed(3)}"></i></i>`;

export function progress(model) {
  if (!model?.course) return `<article class="report blank"><header><p class="office">Γραμματεία · ανεπίσημο αντίγραφο</p><h2>Κατάσταση προόδου</h2></header>
    <p class="nothing">Δεν έχεις μπει ακόμα σε μάθημα. Η καρτέλα σου είναι άδεια, και αυτό είναι το μόνο επίσημο πάνω της.</p></article>`;
  const { course, grade = 0, bar = 0, saved = [], seats = saved.length, awards = [], exams = [] } = model;
  const passes = exams.filter(e => e.share >= .5).length, got = awards.filter(a => a.got).length, pass = grade >= 5;
  const room = Array.from({ length: Math.max(seats, saved.length) }, (_, i) => saved[i]);
  return `<article class="report">
    <header><p class="office">Γραμματεία · ανεπίσημο αντίγραφο</p><h2><b>${safe(course.code)}</b> ${safe(course.name)}</h2>
      <p class="fine">Δεν ισχύει ως πιστοποιητικό, ούτε ως δικαιολογία.</p></header>
    <section class="grade ${pass ? 'pass' : 'wait'}">
      <h3>Αν έγραφες σήμερα</h3>
      <p class="num" role="img" aria-label="${mark(grade)} στα 10"><b>${mark(grade)}</b><span>στα 10</span></p>
      <p class="verdict">${pass ? 'Περνάς.' : 'Όχι ακόμα.'}</p>
      <i class="stamp" aria-hidden="true">${pass ? 'Περνάει' : 'Εκκρεμεί'}</i>
      <p class="whole"><span>Το μάθημα</span>${meter(bar)}<b>${percent(bar)}</b></p>
    </section>
    <section class="exams">
      <h3>Παλιά θέματα${exams.length ? `<span>θα περνούσες ${passes} από ${exams.length}</span>` : ''}</h3>
      ${exams.length ? `<ul>${exams.map(e => `<li class="${e.share >= .5 ? 'pass' : ''}"><span>${safe(e.name)}</span>${meter(e.share, true)}<b>${percent(e.share)}</b><span class="sr">${e.share >= .5 ? ', περνάς' : ', όχι ακόμα'}</span></li>`).join('')}</ul>
      <p class="fine">Η γραμμή είναι το 5. Μετράει τι έχεις δείξει ότι ξέρεις, όχι τι έχεις διαβάσει.</p>` : '<p class="nothing">Δεν έχουν φτάσει ακόμα παλιά θέματα.</p>'}
    </section>
    <section class="seats">
      <h3>Παρόντα θρανία<span>${saved.length} από ${room.length}</span></h3>
      ${room.length ? `<ol class="room">${room.map(s => s ? `<li class="in"><b>${safe(s.name)}</b>${s.line ? `<q>${maths(s.line)}</q>` : ''}</li>` : '<li><span class="sr">άδειο θρανίο</span></li>').join('')}</ol>` : ''}
      ${saved.length ? '' : '<p class="fine">Η αίθουσα είναι άδεια. Όποιον ελευθερώνεις φέρνει πίσω το θρανίο του.</p>'}
    </section>
    <section class="awards">
      <h3>Διακρίσεις${awards.length ? `<span>${got} από ${awards.length}</span>` : ''}</h3>
      ${awards.length ? `<ul>${awards.map(a => `<li class="${a.got ? 'got' : ''}"><i aria-hidden="true"></i><b>${maths(a.name)}</b><span>${maths(a.text)}</span>${a.got ? `<time>${safe(day(a.got))}</time>` : '<span class="sr">, δεν την έχεις ακόμα</span>'}</li>`).join('')}</ul>` : '<p class="nothing">Καμία ακόμα.</p>'}
    </section>
  </article>`;
}

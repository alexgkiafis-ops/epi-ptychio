/* What players wrote, and what of it is still open. It blocks a release (tools/release.mjs).
     node tools/review.mjs              every review: how many points, how many open. Ends with an error while one is open or missing
     node tools/review.mjs duel         only the reviews whose name begins so, with every open point in the player's own words
     node tools/review.mjs --page=x.html      the same as a page for the user: every point, the words of the player under it, and the whole review as it was written

   Page 42 of the user's notebook (27/12/2026), after the main chat had left the worst finding of a review out of its summary: whoever builds and the user get the original with numbered points, «αν λείπει κάποια ή μένει
   ανοιχτή, ένα script μπλοκάρει το ΟΚ». So nobody hands on a summary here. In docs/reviews, for each review:
     <name>.md      the player's words, untouched
     <name>.json    { of, at, version, knew, points: [{ n, quote, says }], rest }   numbered by somebody who neither built nor summed it up. Every line of the .md stands in a quote or in rest, or the script says that it is missing
   and for all of them
     state.json     { "<name>": { "<n>": { changed: 'what is there now' } | { still: 'where one sees that it is still so' } | { note: 'why it is no fault of the game' } | { closed: 'the words', by: 'user' | 'beginner', at } } }
                    the first three by somebody who did not build it, and all three leave the point open
   A point is open until somebody closes it, and «changed» does not close it: only the user can, or a beginner, somebody who does not know the theory and explains it before they play. Never an agent, a test or the main chat. */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FOLDER = resolve(import.meta.dirname, '../docs/reviews'), CLOSERS = ['user', 'beginner'];
const flat = s => s.replace(/\s+/g, ' ').trim();

/** What is wrong with the numbering of one review: quotes that the player never wrote, lines that nobody has numbered, numbers that jump. */
export function missing(text, { points, rest }) {
  const all = flat(text), out = [];
  points.forEach((p, i) => { if (p.n !== i + 1) out.push(`number ${p.n} stands where ${i + 1} should`); if (!flat(p.quote ?? '')) out.push(`#${p.n} quotes nothing`); });
  for (const q of [...points.map(p => p.quote), ...rest]) if (!all.includes(flat(q))) out.push(`never written by the player: ${q}`);
  /* A line is covered by the parts of it that are quoted, or by a longer quote around it. */
  const taken = [...points.map(p => flat(p.quote)), ...rest.map(flat)];
  for (const line of text.split('\n').map(flat).filter(Boolean)) if (!taken.some(q => q.includes(line))) out.push(`nobody has numbered: ${line}`);
  return out;
}

export function reviews(folder = FOLDER) {
  const state = JSON.parse(readFileSync(join(folder, 'state.json'), 'utf8')), names = readdirSync(folder).filter(f => f.endsWith('.md') && f !== 'README.md').map(f => f.slice(0, -3)).sort();
  const list = names.map(name => {
    let r = null; try { r = JSON.parse(readFileSync(join(folder, name + '.json'), 'utf8')); } catch { /* not numbered yet */ }
    const faults = r ? missing(readFileSync(join(folder, name + '.md'), 'utf8'), r) : ['nobody has numbered it'], its = state[name] ?? {};
    for (const [n, s] of Object.entries(its)) {
      if (!r?.points.some(p => p.n === +n)) faults.push(`state.json speaks of #${n}, which is not there`);
      if (s.closed !== undefined && !(s.closed.trim() && CLOSERS.includes(s.by))) faults.push(`#${n} is closed without the words of the user or of a beginner`);
    }
    const points = (r?.points ?? []).map(p => ({ ...p, ...its[p.n], open: !(its[p.n]?.closed && CLOSERS.includes(its[p.n].by)) }));
    return { name, of: r?.of ?? name, at: r?.at ?? '', knew: r?.knew ?? '', points, faults, open: points.filter(p => p.open) };
  });
  const when = r => r.at.replace(/^(\d+)\/(\d+)\/(\d+)/, '$3$2$1'); list.sort((a, b) => when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0);   /* as they were written */
  for (const name of Object.keys(state)) if (!names.includes(name)) list.push({ name, of: name, at: '', knew: '', points: [], open: [], faults: ['state.json speaks of a review that is gone'] });
  return list;
}

/** Who has played and is missing here. A review that the main chat never put into the folder would not be missed by anybody, so this looks for itself, in the raw records of the sessions on this computer: whoever was
    given the controller (tools/pad.mjs) and has handed in his words, and those words stand in no review, letter for letter. → [{ at, file, says }] */
const RECORDS = join(homedir(), '.claude/projects', resolve(import.meta.dirname, '..').split('/.claude/worktrees/')[0].replace(/[^A-Za-z0-9]/g, '-')), SINCE = Date.parse('2026-12-27T17:00:00Z');
/** Whoever held the controller and is no player, such as the builder on his own work: [{ file, why }] in aside.json. Every one of them is printed each time, so that nobody can be put aside in silence. */
export const aside = (folder = FOLDER) => existsSync(join(folder, 'aside.json')) ? JSON.parse(readFileSync(join(folder, 'aside.json'), 'utf8')) : [];
export function unfiled(folder = FOLDER, records = RECORDS, since = SINCE) {
  if (!existsSync(records)) return [];
  const all = readdirSync(folder).filter(f => f.endsWith('.md')).map(f => flat(readFileSync(join(folder, f), 'utf8'))).join('\n'), out = Object.assign([], { not: aside(folder) });
  for (const f of readdirSync(records, { recursive: true })) {
    if (!/subagents\/.*agent-[^/]*\.jsonl$/.test(f)) continue;
    const file = join(records, f), at = statSync(file).mtimeMs; if (at < since) continue;
    let played = false, words = '';
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!played && /127\.0\.0\.1:\d+[^\n]{0,40}--data/.test(line) && line.includes('"role":"user"')) played = true;
      if (!line.includes('"SubagentHandback"') && !line.includes('"StructuredOutput"')) continue;
      try { for (const c of JSON.parse(line).message?.content ?? []) if (c.type === 'tool_use' && ['SubagentHandback', 'StructuredOutput'].includes(c.name)) words = typeof c.input.message === 'string' ? c.input.message : JSON.stringify(c.input, null, 1); } catch { /* half a line: he is still writing */ }
    }
    if (played && words && !all.includes(flat(words)) && !out.not.some(a => f.endsWith(a.file) && a.why)) out.push({ at, file, says: flat(words).slice(0, 160) });
  }
  delete out.not; return out.sort((a, b) => a.at - b.at);
}

/** For the release: '' or why not. */
export function blocks(list = reviews(), lost = unfiled()) {
  const open = list.reduce((n, r) => n + r.open.length, 0), faults = list.reduce((n, r) => n + r.faults.length, 0);
  return !open && !faults && !lost.length ? '' : [open && `${open} points of players are open`, faults && `${faults} faults in docs/reviews`, lost.length && `${lost.length} players have written something that is not in docs/reviews`].filter(Boolean).join(', ') + '. See: node tools/review.mjs';
}

const safe = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** For the user, in Greek. Nothing is left out: the closed ones stand there too, and the review itself is at the end of each. */
export function page(list, first = JSON.parse(readFileSync(join(FOLDER, 'first.json'), 'utf8')), words = name => readFileSync(join(FOLDER, name + '.md'), 'utf8')) {
  const sum = list.reduce((n, r) => n + r.open.length, 0), all = list.reduce((n, r) => n + r.points.length, 0);
  const point = p => `<li class="${p.open ? p.changed ? 'changed' : p.note ? 'note' : 'open' : 'closed'}"><b>#${p.n}</b><div><p>${safe(p.says)}</p><blockquote>${safe(flat(p.quote))}</blockquote>${p.changed ? `<p class="did">Τώρα: ${safe(p.changed)}</p>` : p.still ? `<p class="did">Ισχύει ακόμα: ${safe(p.still)}</p>` : p.note ? `<p class="did">${safe(p.note)}</p>` : ''}${p.open ? '' : `<p class="did">Το έκλεισε ${p.by === 'user' ? 'ο χρήστης' : 'ένας αρχάριος'}: «${safe(p.closed)}»</p>`}</div></li>`;
  /* The few that stop somebody from playing or understanding stand first, and everything else is folded: «we cannot fixate on those kind of stuff» (the user, 27/12/2026). */
  const top = first.points.map(([name, n]) => { const r = list.find(r => r.name === name), p = r?.points.find(p => p.n === n); return p ? point(p).replace('<b>#' + n + '</b>', `<b>${safe(r.of.split(',')[0])}</b>`) : ''; }).join('');
  return `<!doctype html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Τι βρήκαν οι παίκτες</title><style>
body{margin:0 auto;max-width:46rem;padding:2rem 1.2rem 5rem;background:#fbf7ec;color:#292430;font:1.05rem/1.55 system-ui,sans-serif}h1{font-size:1.9rem;margin:0 0 .4rem}h2{margin:3rem 0 .2rem;font-size:1.35rem}
ol.top li b{flex:0 0 6.4rem}details.one{border-top:1px solid #e2d8c2;padding:.7rem 0}details.one>summary{cursor:pointer;font-size:1.1rem}.at{margin:0;color:#6b6272}.knew{border-left:4px solid #e0503c;padding-left:.8rem}ol{list-style:none;padding:0}li{display:flex;gap:.9rem;padding:.75rem 0;border-top:1px solid #e2d8c2}li p{margin:0}
li b{flex:0 0 2.6rem;color:#e0503c}li.changed b{color:#b07600}li.note b{color:#8d8496}li.open .did{color:#b23a2c}li.note .did{color:#8d8496}li.closed b{color:#2c8a50}blockquote{margin:.25rem 0 0;color:#5d5566;overflow-wrap:anywhere}.did{margin-top:.3rem;color:#8a5a00}li.closed .did{color:#2c8a50}details{margin-top:.8rem}pre{white-space:pre-wrap;font:.95rem/1.5 system-ui,sans-serif;background:#fff;padding:1rem;border:1px solid #e2d8c2}
</style><h1>Τι βρήκαν οι παίκτες</h1><p>Αυτά εμποδίζουν περισσότερο κάποιον να παίξει ή να καταλάβει. Τα διάλεξε το ChatGPT, όχι ο Claude.</p><ol class="top">${top}</ol>
<h2>Όλα τα υπόλοιπα</h2><p>${list.length} κείμενα παικτών, ${all} σημεία, με τα δικά τους λόγια. Δεν χρειάζεται να τα διαβάσεις ένα ένα. Κόκκινο: ισχύει ακόμα. Κίτρινο: έχει αλλάξει. Γκρίζο: ο παίκτης λέει μόνο τι δεν δοκίμασε. Πράσινο: το έκλεισες εσύ ή ένας αρχάριος.</p>
${list.map(r => `<details class="one"><summary><b>${safe(r.of)}</b> · ${r.points.length}</summary><p class="at">${safe(r.at)}</p>${r.knew ? `<p class="knew">Ήξερε από πριν: «${safe(flat(r.knew))}»</p>` : ''}${r.faults.map(f => `<p class="knew">${safe(f)}</p>`).join('')}<ol>${r.points.map(point).join('')}</ol><details><summary>Όλο το κείμενο, όπως το έγραψε</summary><pre>${safe(words(r.name))}</pre></details></details>`).join('\n')}</html>`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const to = process.argv.find(a => a.startsWith('--page='))?.slice(7), only = process.argv.slice(2).find(a => !a.startsWith('--')) ?? '', list = reviews().filter(r => r.name.startsWith(only));
  if (to) { writeFileSync(to, page(list)); console.log(`${to}: ${list.length} reviews`); process.exit(0); }
  for (const r of list) {
    const changed = r.open.filter(p => p.changed).length;
    console.log(`\n${r.of}${r.at ? ` · ${r.at}` : ''}  (${r.name})\n  ${r.points.length} points: ${r.open.length} open (${r.open.filter(p => p.still).length} still so, ${changed} changed and waiting for the user or a beginner), ${r.points.length - r.open.length} closed`);
    if (r.knew) console.log(`  the player knew the subject: «${flat(r.knew)}»`);
    for (const f of r.faults) console.log(`  ✖ ${f}`);
    if (only) for (const p of r.points) console.log(`  ${p.open ? p.changed ? '◐' : '○' : '●'} #${p.n} ${p.says}\n       «${flat(p.quote)}»${p.changed ? `\n       now: ${p.changed}` : p.still ? `\n       still so: ${p.still}` : p.note ? `\n       ${p.note}` : ''}${p.open ? '' : `\n       closed by the ${p.by}: «${p.closed}»`}`);
  }
  const lost = unfiled(); for (const l of lost) console.log(`\n  ✖ played, and is not here: ${l.file}\n       «${l.says}…»`);
  for (const a of aside()) console.log(`\n  held the controller and is not counted as a player: ${a.file}, ${a.why}`);
  const why = blocks(list, lost); console.log(why ? `\nBLOCKED: ${why}` : '\nnothing is open'); process.exit(why ? 1 : 0);
}

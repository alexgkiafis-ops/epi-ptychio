// How many circles do the 1(α) languages of the exams need? (decides how many places a workshop floor has)
import { LANGUAGES } from '/home/alexturing/study_project/src/theory/languages.js';
import { minimize, determinize, complete } from '/home/alexturing/study_project/src/theory/automata.js';
import { parse, toNFA } from '/home/alexturing/study_project/src/theory/regex.js';
const rows = [];
for (const [id, L] of Object.entries(LANGUAGES)) {
  if (L.kind !== 'regular' && L.kind !== 'finite') continue;
  const asked = (L.asked ?? []).filter(a => /1α|1β|2α|2β/.test(a));
  if (!asked.length) continue;
  let m = null;
  try { m = L.machine ?? toNFA(parse(L.regex, L.alphabet), L.alphabet); } catch (e) { rows.push([id, 'ERR ' + e.message]); continue; }
  let n = '?';
  try { const d = minimize(m); n = d ? d.states.length : 'gave up'; } catch (e) { n = 'ERR ' + e.message; }
  rows.push([id, n, L.alphabet.join(''), asked.join(' '), L.regex ?? '', L.text]);
}
rows.sort((a, b) => String(a[3]).localeCompare(String(b[3])));
for (const r of rows) console.log(r.join(' | '));

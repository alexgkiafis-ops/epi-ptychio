import { LANGUAGES } from '/home/alexturing/study_project/src/theory/languages.js';
const all = Array.isArray(LANGUAGES) ? LANGUAGES : Object.values(LANGUAGES);
console.log(all.length, Object.keys(all[0]));
for (const l of all) console.log([l.id, l.kind ?? l.class, l.text ?? l.name, (l.exams ?? l.asked ?? []).join?.(' ')].join(' | ').slice(0, 230));

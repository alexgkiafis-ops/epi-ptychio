// Of the generated exercises that exist: how many are done with the hands, and how, by region? (which of them can be a small order on the floor)
import { next, skills, levels, REGIONS } from '/home/alexturing/study_project/src/courses/k25/practice/index.js';
for (const region of Object.keys(REGIONS)) {
  const kinds = {}; let all = 0, picks = 0; const noHand = [];
  for (const skill of skills(region)) {
    let any = false;
    for (let level = 1; level <= levels(skill); level++) for (let seed = 0; seed < 6; seed++) {
      const x = next({ region, skill, level, seed }); if (!x) continue; all++;
      if (x.hand) { kinds[x.hand.kind] = (kinds[x.hand.kind] ?? 0) + 1; any = true; } else picks++;
    }
    if (!any) noHand.push(skill);
  }
  console.log(`${region}: ${skills(region).length} skills, ${all} drawn, by hand ${all - picks} ${JSON.stringify(kinds)}, only picked ${picks}`);
  console.log(`   never by hand (${noHand.length}): ${noHand.join(' ')}`);
}

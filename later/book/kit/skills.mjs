import fs from 'node:fs';
const { SKILLS, AREAS } = await import('/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/courses/k25/skills/index.js');
fs.writeFileSync('/home/alexturing/.claude/jobs/bdb68482/tmp/book/kit/skills.json', JSON.stringify(Object.fromEntries(SKILLS.map(s => [s.id, s])), null, 1)); console.log(SKILLS.length);

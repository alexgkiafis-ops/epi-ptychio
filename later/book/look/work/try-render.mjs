import { readFile } from 'node:fs/promises';
const B = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/book/';
const { parse } = await import(B + 'parse.js'), { render } = await import(B + 'render.js'), check = await import(B + 'check.js');
const here = new URL('.', import.meta.url).pathname, c = parse(await readFile(here + '10-not-regular.md', 'utf8'), '10-not-regular.md');
console.log('complaints of the parser', c.complaints);
console.log('check exports', Object.keys(check));
try { const all = check.check?.(c) ?? check.checkChapter?.(c); console.log(JSON.stringify(all, null, 1)?.slice(0, 4000)); } catch (e) { console.log('check failed', e.message); }
const r = render(c, { solutions: true });
console.log(r.html.length, Object.keys(r.pieces), r.sections, r.problems);
(await import('node:fs')).writeFileSync(here + 'rendered.html', r.html);

/* look-book.mjs <dist> <out folder> [chapter…]: the built book as a player gets it, on a computer and a phone: contents, chapters from the top and further down, one page as PDF. */
import { launch, sleep } from 'HOME/study_project/.claude/worktrees/desk/tools/browser.mjs';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [dist, out, ...chapters] = process.argv.slice(2), port = 8300 + process.pid % 500, url = `http://127.0.0.1:${port}/vivlio/`; mkdirSync(out, { recursive: true });
const server = spawn('python3', ['-I', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dist], { stdio: 'ignore' }); await sleep(700);
try {
  for (const [name, width, height, phone] of [['pc', 1280, 800, false], ['ph', 390, 844, true]]) {
    const chrome = await launch({ width, height, phone });
    const page = await chrome.page(url); await sleep(1800); await page.shot(`${out}/${name}-contents.png`);
    console.log(name, await page.run(() => [...document.querySelectorAll('a')].length + ' links, wide: ' + (document.documentElement.scrollWidth > innerWidth)));
    for (const c of chapters) {
      await page.run(u => { location.href = u; }, `${url}${c}/`); await sleep(1700); await page.shot(`${out}/${name}-${c}-1.png`);
      const info = await page.run(() => { const h = document.documentElement.scrollHeight, bad = [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed' && !e.closest('.scroll, [class*=scroll], table, svg, pre'); }).length; return { high: Math.round(h / innerHeight), wide: document.documentElement.scrollWidth > innerWidth, bad, title: document.title }; });
      console.log(name, c, JSON.stringify(info)); await page.run(() => scrollTo(0, document.documentElement.scrollHeight * .35)); await sleep(500); await page.shot(`${out}/${name}-${c}-2.png`);
    }
    console.log(page.logs.slice(0, 5)); await chrome.close();
  }
} finally { server.kill(); }
process.exit(0);

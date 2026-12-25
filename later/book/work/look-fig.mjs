/* look-fig.mjs <dist> <out> <chapter#figure>…: one figure close up, on 1280 and 390 */
import { launch, sleep } from 'HOME/study_project/.claude/worktrees/desk/tools/browser.mjs';
import { spawn } from 'node:child_process';
const [dist, out, ...figs] = process.argv.slice(2), port = 8300 + process.pid % 500, url = `http://127.0.0.1:${port}/vivlio/`;
const server = spawn('python3', ['-I', '-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dist], { stdio: 'ignore' }); await sleep(700);
try { for (const [name, width, height, phone] of [['pc', 1280, 640, false], ['ph', 390, 640, true]]) { const chrome = await launch({ width, height, phone });
  for (const f of figs) { const [c, id] = f.split('#'), page = await chrome.page(`${url}${c}/`); await sleep(1500); await page.run(i => { document.getElementById(i)?.scrollIntoView({ block: 'center', behavior: 'instant' }); }, id); await sleep(600); await page.shot(`${out}/fig-${name}-${c}-${id}.png`); }
  await chrome.close(); } } finally { server.kill(); }
process.exit(0);

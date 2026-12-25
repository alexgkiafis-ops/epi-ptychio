/* Pictures of the sample, in one run of one browser:
     tools/turn.sh node look/work/shots.mjs <folder> [set …]      sets: phone side wide game dark print contents (all if none is named)
   Each picture is one screenful at a place of the page. */
import { mkdir, writeFile } from 'node:fs/promises';
import { launch, sleep } from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/tools/browser.mjs';

const look = new URL('..', import.meta.url).pathname, [folder, ...want] = process.argv.slice(2);
await mkdir(folder, { recursive: true });
const page = (name, q = '') => `file://${look}${name}.html${q}`;
/* [name, selector to bring to the top (or null), state to show first] */
const TOUR = [['01-head', null], ['02-pair', '#mnimi'], ['03-run', '#fig-10-1', 'ran'], ['04-table-try', '#fig-10-2', 'try-wrong'], ['05-cycle', '#kyklos'], ['06-def', '#fig-10-4'], ['07-game', '#def-antlisi'],
  ['08-who', '#poios'], ['09-cut', '#try-10-2', 'cut'], ['10-recipe', '#syntagi-antlisi'], ['11-solved', '#lymeno-anisa'], ['12-paper', '#sto-charti'], ['13-mistakes', '#lathi'],
  ['14-p1', '#provlimata', 'word-wrong'], ['15-p2', '#p-10-2', 'p2-wrong'], ['16-p3', '#p-10-3', 'order-wrong'], ['17-p4', '#p-10-4', 'solution'], ['18-corrector', '#p-10-4 .corrector'], ['19-figs', '#schimata'], ['20-tree', '#schimata .derivation'], ['21-tape', '#schimata h3:nth-of-type(3)'], ['22-end', '.turn']];
const SETS = {
  phone: { size: [390, 844], phone: true, tour: TOUR },
  side: { size: [844, 390], phone: true, tour: TOUR.filter((_, i) => [0, 1, 2, 4, 8, 10, 13, 16, 18].includes(i)) },
  wide: { size: [1280, 800], tour: TOUR },
  huge: { size: [1600, 900], tour: TOUR.filter((_, i) => [0, 2, 5, 10].includes(i)) },
  tiny: { size: [320, 568], phone: true, tour: TOUR.filter((_, i) => [0, 1, 2, 3, 8, 13, 18].includes(i)) },
  dark: { size: [1280, 800], q: '?dark', tour: TOUR.filter((_, i) => [0, 2, 3, 5, 6, 9, 11, 13, 16, 18, 20].includes(i)) },
  'dark-phone': { size: [390, 844], phone: true, q: '?dark', tour: TOUR.filter((_, i) => [0, 2, 3, 8, 11, 16].includes(i)) },
  game: { size: [1280, 720], q: '?game', tour: TOUR.filter((_, i) => [0, 2, 5, 9, 16].includes(i)) },
  'game-small': { size: [640, 360], q: '?game', tour: TOUR.filter((_, i) => [0, 1, 2, 8, 16].includes(i)) },
  'game-big': { size: [1920, 1080], q: '?game', tour: TOUR.filter((_, i) => [0, 2].includes(i)) },
  'game-phone': { size: [390, 844], phone: true, q: '?game', tour: TOUR.filter((_, i) => [0, 2, 8].includes(i)) },
  'game-side': { size: [844, 390], phone: true, q: '?game', tour: TOUR.filter((_, i) => [0, 2, 8].includes(i)) }
};
const sets = want.length ? want : [...Object.keys(SETS), 'print', 'contents'];

for (const name of sets) {
  if (name === 'print' || name === 'contents') continue;
  const s = SETS[name], chrome = await launch({ width: s.size[0], height: s.size[1], phone: !!s.phone, lines: null });
  try {
    const p = await chrome.page(page('index', s.q ?? ''));
    await p.until('document.fonts.ready.then(() => !!window.demo)');
    await sleep(900);
    for (const [shot, at, show] of s.tour) {
      if (show) await p.run(`demo.show(${JSON.stringify(show)})`);
      await p.run(at => { const e = at && document.querySelector(at); if (!e) { (document.querySelector('.vivlio-desk') ?? window).scrollTo(0, 0); return; } e.scrollIntoView({ block: 'start', behavior: 'instant' }); }, at);
      await sleep(350);
      await p.shot(`${folder}/${name}-${shot}.png`);
    }
    if (p.logs.length) console.log(name, 'LOGS', p.logs.join('\n'));
    const wide = await p.run(() => { const r = document.querySelector('.vivlio'); return [r.scrollWidth, r.clientWidth, document.documentElement.scrollWidth, innerWidth]; });
    const line = await p.run(() => { const e = [...document.querySelectorAll('.chapter > section > p')].find(e => e.textContent.length > 300); if (!e) return null; const r = document.createRange(), t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); const tops = new Map(); let n; while ((n = t.nextNode())) for (let i = 0; i < n.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getClientRects()[0]; if (b) tops.set(Math.round(b.top), (tops.get(Math.round(b.top)) ?? 0) + 1); } return [...tops.values()]; });
    console.log(name, 'widths', wide.join(' '), 'letters in the lines of a paragraph', line?.join(' '), 'font', await p.run(() => getComputedStyle(document.querySelector('.vivlio')).fontSize));
    await p.close();
  } finally { await chrome.close(); }
}
if (sets.includes('contents')) {
  for (const [name, w, h, phone, q] of [['contents-phone', 390, 844, true, ''], ['contents-wide', 1280, 800, false, ''], ['contents-dark', 1280, 800, false, '?dark'], ['contents-side', 844, 390, true, '']]) {
    const chrome = await launch({ width: w, height: h, phone, lines: null });
    try { const p = await chrome.page(page('contents', q)); await p.until('document.fonts.ready.then(() => true)'); await sleep(700); await p.shot(`${folder}/${name}-1.png`); await p.run(() => scrollTo(0, innerHeight * .9)); await sleep(300); await p.shot(`${folder}/${name}-2.png`); if (p.logs.length) console.log(name, 'LOGS', p.logs.join('\n')); await p.close(); } finally { await chrome.close(); }
  }
}
if (sets.includes('print')) {
  const chrome = await launch({ width: 1000, height: 1200, lines: null });
  try {
    for (const name of ['index', 'contents']) {
      const p = await chrome.page(page(name));
      await p.until('document.fonts.ready.then(() => true)'); await sleep(900);
      const { data } = await p.send('Page.printToPDF', { preferCSSPageSize: true, printBackground: false });
      await writeFile(`${folder}/print-${name}.pdf`, Buffer.from(data, 'base64'));
      await p.close();
    }
  } finally { await chrome.close(); }
}
console.log('done');

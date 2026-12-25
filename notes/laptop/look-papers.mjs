/* Opens the two papers of the mountain in the place itself and fills them in like a player: every hole wrong first where asked, pictures on the way.
   --which=A|B|AB  --wrong  --pics=names to take (all when not told) */
const BASE = new URL('../../src/courses/k25/mountain/papers.js', import.meta.url).href;
const PAPERS = await import(BASE);
export default async p => {
  const get = code => p.run(code), which = p.options.which ?? 'AB', wrong = 'wrong' in p.options, only = p.options.pics?.split(',');
  const tag = p.phone ? (p.options.size ? 'up' : 'ph') : 'pc';
  const shot = async name => { if (!only || only.some(o => name.includes(o))) await p.shot(`${tag}-${name}`); };
  await p.travel('k25/mountain'); await p.wait(.5);
  for (let i = 0; i < 12 && await get(`game.mode === 'scene'`); i++) { await p.key?.('KeyE').catch(() => {}); await p.wait(.6); }
  await p.wait(1);
  /** Is every button on the screen and big enough, and is nothing wider than its box? */
  const cut = async label => {
    const r = await get(`(() => { const e = document.querySelector('.exam-sheet'); if (!e) return 'no sheet'; const W = innerWidth, H = innerHeight, out = [], box = e.getBoundingClientRect();
      if (box.left < -1 || box.right > W + 1 || box.top < -1 || box.bottom > H + 1) out.push('sheet ' + [box.left, box.top, box.right, box.bottom].map(Math.round));
      for (const b of e.querySelectorAll('button:not([hidden])')) { const r = b.getBoundingClientRect(); if (!r.width) continue; const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), inBits = b.closest('.bits'), vis = inBits ? r.top < inBits.getBoundingClientRect().bottom - 4 : true;
        if (vis && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) out.push('off the screen: ' + b.innerText); if (vis && !(top && b.contains(top) || top === b)) out.push('covered: ' + b.innerText + ' by ' + (top?.className ?? top)); if (vis && r.height < ${p.phone ? 40 : 24}) out.push('low ' + Math.round(r.height) + ': ' + b.innerText); }
      for (const q of ['.lines', '.bits', '.words', '.do']) { const x = e.querySelector(q); if (x && x.scrollWidth > x.clientWidth + 2) out.push(q + ' is wider than its box'); }
      const l = e.querySelector('.lines'), b = e.querySelector('.bits');
      return JSON.stringify({ out, sheet: [box.left, box.top, box.right, box.bottom].map(Math.round), lines: l && [l.clientHeight, l.scrollHeight], bits: b && [b.clientHeight, b.scrollHeight], root: getComputedStyle(document.documentElement).fontSize, W, H }); })()`);
    console.log(`           ${label}: ${r}`);
  };
  for (const [key, sheet] of [['A', PAPERS.JUN26_2A], ['B', PAPERS.JUN26_2B]]) {
    if (!which.includes(key)) continue;
    await get(`Promise.all([import('/src/ui/answer.js'), import('/src/courses/k25/mountain/papers.js')]).then(([{ createAnswer }, P]) => { window.got = null; void game.scene('sheet', async s => { const paper = window.paper = createAnswer(game, P['${sheet === PAPERS.JUN26_2A ? 'JUN26_2A' : 'JUN26_2B'}'], { reader: 'Η γιαγιά', beside: true }); try { window.got = await paper.write(s, null); } finally { paper.remove(); window.paper = null; } }, { free: true }); return true; })`);
    await p.until(`!!document.querySelector('.exam-sheet')`, 10); await p.wait(1.2);
    const gaps = sheet.parts.flatMap(x => Object.entries(x.gaps)), bad = {}; let n = 0, pic = 0, reads = 0, whole = 0;
    for (; n < 160; n++) {
      const [ask, q, ids, phase, late, more] = await get(`(e => e ? [e.dataset.ask ?? null, e.querySelector('.asked').textContent, [...e.querySelectorAll('[data-do^="piece:"]:not([disabled])')].map(b => b.dataset.do.slice(6)), e.dataset.phase, e.querySelectorAll('.notes li').length, e.querySelector('[data-do=next] b')?.textContent ?? ''] : [])(document.querySelector('.exam-sheet'))`);
      if (phase === undefined) break;
      if (phase === 'read') { if (late === sheet.steps.length) { await shot(`${key}1-read`); await cut('read'); } else if (late === 1 && !reads++) { await shot(`${key}0-first`); await cut('first note'); } }
      if (phase === 'said') { await p.wait(.4); await shot(`${key}9-said${whole++ || ''}`); await cut('said'); }
      if (phase === 'write' && !ask?.match(/gap/) && !ids.length) { await shot(`${key}2-told`); await cut('told'); }
      if (ask === 'gap' && ids.length) {
        const flat = t => t.replace(/\s/g, ''), [id, g] = gaps.find(([, x]) => flat(q) === flat(x.ask));
        const tried = bad[g.ask] ??= { n: 0 }; pic++;
        const wrongs = g.choices.map((c, i) => c.ok ? -1 : i).filter(i => i >= 0 && ids.includes(`${i}`)), take = wrong && wrongs.length ? wrongs[0] : g.choices.findIndex(c => c.ok);
        await shot(`${key}3-${id}-${++tried.n}`); await cut(`${id} ${tried.n}`);
        await p.click(`.exam-sheet [data-do="piece:${take}"]`); await p.wait(.4);
      } else if (p.phone) { const tap = await get(`['.lines li.bad[data-do]', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`); if (tap) await p.click(`.exam-sheet ${tap}`); await p.wait(.5); }
      else { await p.key('KeyE'); await p.wait(.5); }
    }
    console.log(key, 'rounds', n, JSON.stringify(await get('window.got')));
    await p.wait(.6);
  }
};

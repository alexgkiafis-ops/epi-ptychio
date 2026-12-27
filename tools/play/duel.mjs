/* The complete worked game of docs/script-duel.md. Keys or fingers only, including a refusal and a loss on each board.
   The probe lets the clock stop on a particular step. It never gives a move. --pages photographs every page as well.
     tools/turn.sh node tools/play.mjs tools/play/duel.mjs /tmp/duel --phone --size=390x844 */
import { readFileSync } from 'node:fs';
import { BANNER, BIG, NO, PAPERS, TASK } from '../../src/trials/duel/words.js';

const lines = readFileSync(new URL('../../docs/script-duel.md', import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('> Δ: ')).map(l => l.slice(6, -1));
const keys = { a: 'left', b: 'right', w: 'up', s: 'down', c: 'swap', e: 'big', q: 'rise' };
export default async p => {
  const key = c => p.phone ? p.click('.duel-key.' + keys[c]) : p.key('Key' + (c === 'b' ? 'D' : c.toUpperCase()));
  const go = () => key('e'), run = code => p.page.run(code);
  const until = async (test, t = 9) => {
    const ok = await run(`(async()=>{const ready=()=>${test};if(!ready())await play.pass(${t},ready);return ready()})()`);
    if (!ok) throw Error(test + ' at ' + JSON.stringify(await run('[du.beat,du.match.level,du.match.phase,du.match.word,du.bubble]')));
  };
  const beat = name => until("du.beat==='" + name + "'"), ready = async () => { await until('!du.busy', 16); await p.wait(.26); };
  let i = 0;
  async function shot(name, expected) {
    const label = String(++i).padStart(3, '0') + '-' + name;
    const s = await run(`(() => {
      const strip = document.querySelector('.duel'), buttons = [...document.querySelectorAll('.duel-key')].filter(b => getComputedStyle(b).visibility !== 'hidden' && b.offsetWidth);
      const box = b => b.getBoundingClientRect(), shown = du.floor.now;
      const bubble = document.querySelector('.duel-bubble'), talk = document.querySelector('.talk.on');
      const bad = buttons.filter(b => box(b).height < 55.9 || box(b).width < 55.9 || box(b).top < box(strip).bottom || box(b).left < 0 || box(b).right > innerWidth + 1);
      const word = document.querySelector('.duel-cells'), v = document.querySelector('.duel-banner');
      return { bad:bad.map(b => b.className), width:strip && (strip.scrollWidth - strip.clientWidth), cover:bubble && box(bubble).height && box(bubble).top < box(strip).bottom,
        line:talk?.querySelector('.text')?.textContent, say:du.bubble, task:document.querySelector('.goal .now p')?.textContent, phase:du.match.phase,
        level:shown.level,n:shown.n, at:shown.machine.at, tally:shown.tally, banner:v?.textContent, frame:shown.frame, times:shown.times, page:du.page,
        word:shown.cells.filter(t=>!t.empty).map(t=>t.c).join(''), big:document.querySelector('.duel-key.big')?.getAttribute('aria-label') };
    })()`);
    if (p.phone) p.ok(label + ' fits', !s.bad.length && s.width < 2 && !s.cover, JSON.stringify(s.bad) + ' overflow=' + s.width);
    for (const [k, v] of Object.entries(expected ?? {})) p.ok(label + ' ' + k, s[k] === v, String(s[k]));
    if (!('quick' in p.options)) await p.shot(label + '.jpg');
  }
  async function line(i, name) {
    await beat('line'); await p.wait(.14);
    if (await run('game.ui.typing')) await go();
    await p.wait(.22);
    await shot(name);
    p.ok('line ' + i, (await run('window.spoken.at(-1)')) === lines[i], lines[i]);
    await go();
  }
  async function write(r) {
    for (const c of r) { await key(c.toLowerCase()); if (/[AB]/.test(c)) await key('w'); }
    await p.wait(.32);
  }
  async function answer(name, n, at, text, tally) {
    await beat('judge'); await p.wait(.18);
    await shot(name, { n, at, banner: BANNER[text], tally, frame: ['lost', 'no'].includes(text) ? 'out' : 'in' });
  }
  async function made(name, n, at, tally) {
    await ready(); await shot(name, { n, at, times: 1, banner: BANNER.first, tally });
  }
  async function count(name, k, tally) {
    await key(k ? 'b' : 'a'); await p.wait(.35);
    await shot(name, { times: k, frame: 'idle', tally, big: BIG.say(k) }); await go();
  }
  async function power(name, r, tally, n) {
    await write(r); await shot(name + '-word', { tally }); await go(); await beat('unfold'); await p.wait(.3); await shot(name + '-opens', { n });
  }
  async function paper(l) {
    await key('c'); await p.wait(.2); await shot('paper-' + l + '-1', { page: 1 });
    if ('pages' in p.options) for (let j = 2; j <= (l === 4 ? 3 : 9); j++) {
      if (p.phone && j === 2) await p.click('.duel-paper section'); else await go();
      await shot('paper-' + l + '-' + j, { page: j });
      if (p.phone && await run('document.querySelector(".duel-paper").scrollHeight > document.querySelector(".duel-paper").clientHeight + 1')) {
        await p.drag([195, 632], [195, 324]); await p.wait(.4);
        const rest = await run('((b)=>b.scrollHeight - b.clientHeight - b.scrollTop)(document.querySelector(".duel-paper"))');
        p.ok('the paper scrolls to the end', rest < 2, String(rest)); await shot('paper-' + l + '-' + j + '-end', { page: j });
      }
    }
    await key('q');
  }
  async function others(l, values) {
    await beat('call'); await shot('level-' + l + '-numbers', { say: lines[20] }); await beat('tries');
    for (const [j, n] of [2, 4, 5].entries()) {
      await until(`du.floor.now.n===${n} && du.floor.now.frame==='out'`); await p.wait(.1);
      await shot('level-' + l + '-try-' + n, { n, times: 0, banner: BANNER.lost, tally: values[j] });
    }
    await ready(); await shot('won-' + l, { say: lines[21], big: BIG.level(l + 1) }); await paper(l); await go();
  }

  if (p.phone && 'pixel' in p.options) await p.page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, mobile: true, deviceScaleFactor: 1 });
  await p.begin(); await p.travel('trials'); await p.read();
  await p.go(7, -8.45, { near: .25 }); await p.wait(1);
  await run(`(() => {
    window.du = game.place.probe.all[0].trial.probe; window.spoken = [];
    for (const k of ['say','wrote']) {const f=game.ui[k];game.ui[k]=function(o,...args){if(o.text)spoken.push(o.text);return f.call(this,o,...args)}}
  })()`);
  await shot('footprints', { task: TASK.stand });
  await p.go(7, -9.65, { near: .22 }); await line(0, 'claim'); await line(1, 'rule'); await ready();
  await go(); await shot('empty', { say: NO.empty }); await write('aab'); await go(); await shot('wrong', { frame: 'out' });
  await write('b'); await shot('aabb', { tally: 'a: 2 · b: 2', big: BIG.give }); await go();
  await beat('step'); await p.wait(.23); await shot('first-step'); await p.wait(.28); await shot('last-new');
  await line(2, 'return'); await made('bracket', 3, 2, 'a: 2 · b: 2');
  await go(); await shot('one', { say: NO.one });
  await count('out-ab', 0, 'a: 1 · b: 1'); await answer('still-valid', 3, 2, 'kept', 'a: 1 · b: 1'); await ready();
  await shot('same', { task: TASK.again, times: 1 });
  await count('twice', 2, 'ένα a μετά από b'); await answer('first-lost', 3, 2, 'lost', 'ένα a μετά από b');
  await line(4, 'remembers'); await line(5, 'more'); await ready(); await shot('unsaid', { n: null });
  await write('aaabbb'); await go(); await beat('step'); await shot('seven', { n: 7 });
  await answer('no-loop', 7, 7, 'kept', 'a: 3 · b: 3');
  await line(9, 'one-more'); await line(10, 'gift'); await ready();
  await key('w'); await shot('power-alone', { say: NO.alone });
  await write('aaaaaabbbbbb'); await go(); await beat('step'); await p.wait(1.38); await shot('thirteen', { n: 13 }); await ready();
  await power('level-1', 'AB', '✓ για κάθε n · a: n · b: n', 4); await made('four', 4, 3, 'a: 4 · b: 4');
  await count('out-aa', 0, 'a: 2 · b: 4'); await answer('four-lost', 4, 3, 'lost', 'a: 2 · b: 4');
  await beat('tries'); await p.wait(.63); await shot('five'); await line(13, 'any-number');
  await beat('call'); await shot('won-1'); await ready(); await shot('sheet-hung', { say: lines[15] }); await paper(1); await go();

  await ready(); await shot('level-2'); await write('AB'); await go(); await shot('equal', { tally: '✗ a: n · b: n' }); await key('s'); await key('s');
  await power('level-2', 'AaB', '✓ για κάθε n · a: n + 1 · b: n', 3); await made('extra-a', 3, 3, 'a: 4 · b: 3');
  await count('six', 2, 'a: 6 · b: 3'); await answer('too-many', 3, 3, 'kept', 'a: 6 · b: 3'); await ready(); await shot('retry', { task: TASK.again });
  await count('two', 0, 'a: 2 · b: 3'); await answer('fewer', 3, 3, 'lost', 'a: 2 · b: 3'); await line(19, 'why-fewer');
  await others(2, ['a: 1 · b: 2', 'a: 3 · b: 4', 'a: 4 · b: 5']);

  await ready(); await shot('level-3'); await write('AB'); await go(); await shot('reverse', { tally: '✗ ανάποδα: bⁿaⁿ' }); await key('s'); await key('s');
  await power('middle', 'aBa', '✓ για κάθε n · ανάποδα το ίδιο', 2); await made('middle-b', 2, 2, 'ανάποδα: abba');
  await count('remove-b', 0, 'ανάποδα: aba'); await answer('still-mirror', 2, 2, 'kept', 'ανάποδα: aba');
  await line(24, 'in-middle'); await line(25, 'yellow'); await ready(); await shot('another');
  await power('before', 'AbA', '✓ για κάθε n · ανάποδα το ίδιο', 3); await made('before-b', 3, 3, 'ανάποδα: aaabaaa');
  await count('short-left', 0, 'ανάποδα: aaaba'); await answer('uneven', 3, 3, 'lost', 'ανάποδα: aaaba'); await line(28, 'why-middle');
  await others(3, ['ανάποδα: aab', 'ανάποδα: aaaabaa', 'ανάποδα: aaaaabaaa']);

  await line(31, 'level-4'); await ready(); await write('ab'); await go(); await shot('wrong-side', { frame: 'out' });
  await write('ba'); await shot('seams', { tally: 'ab: 1 · ba: 1' }); await go(); await made('two-circles', 2, 2, 'ab: 1 · ba: 1');
  await count('more-b', 2, 'ab: 1 · ba: 1'); await answer('unchanged', 2, 2, 'kept', 'ab: 1 · ba: 1');
  await line(33, 'prove'); await line(34, 'offer'); await ready(); await shot('choose'); await key('c'); await p.wait(2.1); await shot('walk'); await ready();
  await shot('north', { task: TASK.wrong }); await write('ab'); await shot('wrong-allowed'); await go();
  await answer('caught', 2, 2, 'lost', 'ab: 1 · ba: 0'); await line(35, 'unmask'); await line(36, 'south');
  await beat('real'); await p.wait(.6); await shot('paint'); await ready(); await shot('five-circles', { n: 5 });
  await write('ab'); await go(); await answer('no', 5, 1, 'no', 'ab: 1 · ba: 0'); await ready();
  await write('abba'); await go(); await answer('yes', 5, 2, 'kept', 'ab: 1 · ba: 1'); await ready(); await shot('five-bracket');
  await count('five-twice', 2, 'ab: 1 · ba: 1'); await answer('five-still', 5, 2, 'kept', 'ab: 1 · ba: 1');
  await line(41, 'alternating'); await line(42, 'language');
  for (const j of [43, 44, 45]) { await until('du.bubble===' + JSON.stringify(lines[j])); await p.wait(.25); await shot('end-' + j); }
  await ready(); await paper(4); await shot('finished', { big: BIG.again });
  const heard = await run('spoken'); let j = 0;
  for (const text of lines) { const i = heard.indexOf(text, j); p.ok('heard ' + text, i >= 0); if (i >= 0) j = i + 1; }
  await p.key('Escape'); await p.wait(.2);
  const papers = await run(`[...document.querySelectorAll('.pause .paper-row .name')].map(e=>e.textContent)`);
  p.ok('four papers in the menu', papers.length === 4 && papers.every(name => name === PAPERS));
  if (!('quick' in p.options)) await p.shot('menu.jpg');
  if (p.phone) await p.click('.pause .paper-row');
  else {
    for (let k = 0; k < 5 && !await run("document.activeElement.matches('.paper-row')"); k++) await p.key('ArrowDown');
    await p.key('Enter');
  }
  await until('du.page===1'); await shot('from-menu', { page: 1 }); await key('q');
  await shot('closed', { big: BIG.again }); await go(); await until('du.match.level===1 && du.beat==="line"', 14); await p.wait(.5); await shot('restart', { n: 4 });
  for (let k = 0; k < 2; k++) { await beat('line'); if (await run('game.ui.typing')) await go(); await go(); } await ready();
  await write('aabb'); await go(); await beat('step'); await go(); await beat('line'); await p.wait(2.4);
  if (await run('game.ui.typing')) await go();
  await go(); await ready(); await key('a'); await p.wait(.32);
  const before = await run('JSON.stringify(du.floor.now)');
  await key('q'); await p.wait(.55); await shot('standing', { task: TASK.back });
  await p.go(7, -8.45, { near: .2 }); await p.go(7, -9.65, { near: .22 });
  await until('du.seated'); await ready(); await shot('resumed', { times: 0 });
  p.ok('the whole round came back', before === await run('JSON.stringify(du.floor.now)'));
};

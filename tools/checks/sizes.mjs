/* On every size of phone, both ways up: nothing leaves the screen, nothing covers anything else,
   everything is big enough for a finger, and the whole menu can be reached. */
import { sleep } from '../browser.mjs';
import { inspect } from '../report.mjs';

/* Small, usual and large phones, and a tablet. 734×343 and 393×659 are an iPhone with Safari's own bars showing.
   notch: what the camera and the round corners take from the left and right, and the line at the bottom of the screen. */
const SIZES = [
  { w: 568, h: 320 }, { w: 667, h: 375 }, { w: 734, h: 343, notch: [59, 21] }, { w: 844, h: 390, notch: [47, 21] }, { w: 915, h: 412 }, { w: 1180, h: 820 },
  { w: 320, h: 568 }, { w: 360, h: 740 }, { w: 393, h: 659 }, { w: 390, h: 844, notch: [0, 34] }, { w: 412, h: 915 }, { w: 820, h: 1180 }
];
const TABS = 4;

/* Runs in the page. Puts the longest texts of the game on the screen and measures. */
const playing = async ([side, bottom]) => {
  game.ui.prompt({ key: 'E', verb: 'Άνοιξε', code: 'Κ29', title: 'Σχεδίαση και Χρήση Βάσεων Δεδομένων' });
  game.ui.say({ who: 'Κ29 · Σχεδίαση και Χρήση Βάσεων Δεδομένων', voice: 'door', text: 'Το πρωτεύον κλειδί χάθηκε. Έχουμε ένα ξένο κλειδί, αλλά ανοίγει το Φυσικό. Έψαξα όλα τα κλειδιά.' }); game.ui.finish();
  await new Promise(r => setTimeout(r, 350));
  const out = [], small = [], list = ['.stick', 'button.jump', 'button.halt', '.mute', '.prompt', '.talk', '.talk .who'].map(s => {
    const e = document.querySelector(s), r = e?.getBoundingClientRect();
    if (!r?.width) { out.push(`no ${s}`); return null; }
    if (s === '.mute' && getComputedStyle(e).visibility === 'hidden') return null;   /* upright it makes way for what is said */
    if (r.left < side - .5 || r.top < -.5 || r.right > innerWidth - side + .5 || r.bottom > innerHeight - (s === '.stick' || s === 'button.jump' ? bottom : 0) + .5) out.push(`${s} leaves the screen or is under the notch`);
    if (/button|prompt|mute/.test(s) && Math.min(r.width, r.height) < 43.5) small.push(`${s} ${Math.round(r.width)}×${Math.round(r.height)}`);
    return { s, l: r.left, t: r.top, r: r.right, b: r.bottom, area: r.width * r.height };
  }).filter(Boolean);
  /* The name sits on the edge of the talk box, and so may the prompt: both answer a finger in the same way. */
  const mayMeet = (p, q) => p.s === '.talk' && q.s === '.talk .who' || p.s === '.prompt' && q.s.startsWith('.talk');
  list.forEach((p, i) => list.slice(i + 1).forEach(q => { if (!mayMeet(p, q) && p.l < q.r - 1 && q.l < p.r - 1 && p.t < q.b - 1 && q.t < p.b - 1) out.push(`${p.s} over ${q.s}`); }));
  /* The pigeon's face has to stay in sight while somebody talks. */
  const m = game.motor.body, V = game.view.camera.position.constructor, head = new V(m.x, m.y + 1.5, m.z).project(game.view.camera), x = (head.x + 1) / 2 * innerWidth, y = (1 - head.y) / 2 * innerHeight;
  for (const e of list) if (x > e.l && x < e.r && y > e.t && y < e.b) out.push(`${e.s} hides the pigeon`);
  return { out, small };
};
const menu = async () => {
  const box = document.querySelector('.pause'), rows = [...box.querySelectorAll('.row')].filter(e => e.getClientRects().length), out = [], at = e => e.getBoundingClientRect();
  const reach = async (el, name) => {
    el.scrollIntoView({ block: 'nearest' }); for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);   /* the strip at the foot of the menu makes way when it has moved */
    const r = at(el);
    for (const y of [r.top + 3, r.bottom - 3]) if (!el.contains(document.elementFromPoint(r.right - 8, y))) return out.push(`cannot reach ${name}`);
  };
  for (const r of rows) await reach(r, r.textContent.slice(0, 20));
  await reach(box.querySelector('.go'), 'the button');
  rows.slice(1).forEach((r, i) => { /* Side by side stand the neck and the tie, on a phone held upright. */ if (at(rows[i]).right > at(r).left + 1 && Math.max(...[...rows[i].querySelectorAll('span, output, input')].map(e => at(e).bottom)) > at(r).top + 1) out.push(`${rows[i].textContent.slice(0, 12)} runs into ${r.textContent.slice(0, 12)}`); });
  if (box.scrollWidth > box.clientWidth + 1) out.push('wider than the screen');
  return out;
};
const title = () => {
  const out = [], at = s => document.querySelector(s).getBoundingClientRect(), go = at('.title .go'), bar = at('.bar.bottom');
  for (const s of ['.logo', '.tagline', '.title .go', '.sound > button', '.keys']) { const r = at(s); if (r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${s} leaves the screen`); }
  if (go.bottom > bar.top + 1) out.push('the start button is under the bar');
  if (at('.logo').bottom > at('.tagline').top + 6 || at('.tagline').bottom > go.top + 6) out.push('the title runs into itself');
  return out;
};

await inspect(async (first, ok, server, chrome) => {
  const faults = { title: [], play: [], small: [], menu: [] }, note = (kind, s, list) => { if (list.length) faults[kind].push(`${s.w}×${s.h}: ${list.join(', ')}`); };
  const tabs = [first, ...await Promise.all(Array.from({ length: TABS - 1 }, () => chrome.page(server.url)))];
  await Promise.all(tabs.map(async (page, n) => {
    const mine = SIZES.filter((_, i) => i % TABS === n);
    const turn = async s => {
      const [side, bottom] = s.notch ?? [0, 0];
      await page.size(s.w, s.h);
      await page.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: side, right: side, bottom, top: 0 } });
      await sleep(250);
    };
    await page.until('!!window.game'); await sleep(600);
    for (const s of mine) { await turn(s); note('title', s, await page.run(title)); }
    await page.run(() => { game.begin(); game.choose('mute', true); }); /* mute, so that its sign is there too */
    for (const s of mine) {
      await turn(s);
      await page.run(() => game.warp(12, -10.7, Math.PI, .16)); await sleep(200);
      const { out, small } = await page.run(playing, s.notch ?? [0, 0]);
      note('play', s, out); note('small', s, small);
      await page.run(() => { game.ui.hush(); game.pause(); game.ui.settle(); }); await sleep(100);
      note('menu', s, await page.run(menu));
      await page.run(() => game.resume());
    }
  }));
  const report = (label, list) => ok(label, !list.length, list.length ? '\n      ' + list.join('\n      ') : `${SIZES.length} sizes`);
  report('the start screen fits', faults.title);
  report('while playing nothing leaves the screen or covers anything else', faults.play);
  report('everything is big enough for a finger', faults.small);
  report('the whole menu can be reached', faults.menu);
  const logs = tabs.slice(1).flatMap(t => t.logs).filter(l => !/AudioContext was not allowed|GPU stall|GL Driver/.test(l));
  ok('nothing complained in the other tabs', !logs.length, logs.slice(0, 3).join(' | '));
}, { begin: false, phone: true, width: 844, height: 390 });

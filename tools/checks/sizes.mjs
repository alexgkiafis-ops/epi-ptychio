/* On every size of phone, both ways up: nothing leaves the screen, nothing covers anything else, the pigeon's face stays in sight while somebody talks,
   everything is big enough for a finger, every letter can be read, and the whole menu can be reached.
   What is said is the longest thing the game says today in a place that is open (src/game/places.js): the doors of the yard were given other words, and the old ones stood here for days. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { OPEN } from '../../src/game/places.js';
import { ROOT, sleep } from '../browser.mjs';
import { inspect } from '../report.mjs';

/* Small, usual and large phones, and a tablet. 734×343 and 393×659 are an iPhone with Safari's own bars showing.
   notch: what the camera and the round corners take from the left and right, and the line at the bottom of the screen. */
const SIZES = [
  { w: 568, h: 320 }, { w: 667, h: 375 }, { w: 734, h: 343, notch: [59, 21] }, { w: 844, h: 390, notch: [47, 21] }, { w: 915, h: 412 }, { w: 1180, h: 820 },
  { w: 320, h: 568 }, { w: 360, h: 740 }, { w: 393, h: 659 }, { w: 390, h: 844, notch: [0, 34] }, { w: 412, h: 915 }, { w: 820, h: 1180 }
];
const TABS = 4;
/* FINGER: pixels, as wide as a thumb needs it. LETTER: the smallest letters that can be read on a phone held in the hand. */
const FINGER = 43.5, LETTER = 11.9;
const SAID = ['src/content/talk.js', ...OPEN.map(name => `src/courses/${name === 'k25' ? 'k25/class' : name}/lines.js`)].filter(file => existsSync(join(ROOT, file)));

/* ---------- In the page ---------- */
/** Every line of those files, as window.said: [{ who, text }], what E can do as window.does, and what can be answered as window.answers. */
const gather = async files => {
  const said = new Map(), greek = /[α-ω]/i, answers = [], NOT = ['who', 'verb', 'title', 'goals', 'goal', 'wants', 'want', 'why', 'options'];
  const walk = (o, who) => {
    if (typeof o === 'string') { if (greek.test(o)) said.set(`${who} ${o}`, { who, text: o }); }
    else if (Array.isArray(o)) o.forEach(x => walk(x, who));
    else if (o && typeof o === 'object') { if (o.options) answers.push(...o.options); const w = o.who ?? who; for (const [k, v] of Object.entries(o)) if (!NOT.includes(k)) walk(v, w); }
  };
  const [talk, ...rest] = await Promise.all(files.map(f => import('/' + f))), { COURSES, BARRIERS, THINGS, GRANNY } = talk, called = c => [c.code, c.name].filter(Boolean).join(' · ');
  const names = Object.values(BARRIERS).flat().map(l => l.who).filter(Boolean).sort((a, b) => b.length - a.length);   /* a line that does not say whose it is gets the longest name of anybody who talks */
  for (const c of Object.values(COURSES)) walk(c.says ?? [], called(c));
  walk([BARRIERS, THINGS], null); walk([GRANNY, ...rest.map(m => Object.values(m))], names[0]);
  window.said = [...said.values()]; window.answers = answers.sort((a, b) => b.length - a.length);
  window.does = Object.values(COURSES).map(c => ({ key: 'E', verb: 'Διάβασε', code: c.code, title: c.name })).sort((a, b) => b.title.length - a.title.length)[0];
  return { lines: said.size, answers: answers.length };
};
/** Puts the longest line of the game on the screen, beside it what E would do, or the answers of a question, and measures. */
const playing = async ([side, bottom], FINGER, LETTER) => {
  const $ = s => document.querySelector(s), box = $('.talk'), tag = $('.talk .who'), out = new Set(), small = new Set(), tiny = new Set();
  /* Until whatever comes in has come in, however long that takes a busy computer. What moves for ever is not waited for. */
  const still = async () => { for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime < 1e5).map(a => a.finished.catch(() => {}))); await new Promise(requestAnimationFrame); };
  const at = e => { const r = e?.getBoundingClientRect(); return r?.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; }, meet = (p, q) => p.l < q.r - 1 && q.l < p.r - 1 && p.t < q.b - 1 && q.t < p.b - 1;
  /* Each line as if it were the first of a conversation. The one that takes the most height, its name included. */
  const fresh = () => { game.ui.hush(); game.ui.forget(); box.style.minHeight = ''; }, high = () => { const a = at(box), b = at(tag) ?? a; return Math.max(a.b, b.b) - Math.min(a.t, b.t); };
  let worst = null, most = 0;
  for (const l of said) { fresh(); game.ui.say({ voice: 'door', ...l }); if (high() > most) { most = high(); worst = l; } }
  fresh();

  /** What lies on the picture now: does it stay on it, is it large enough, and does anything lie on anything else? */
  const WAITS = ['.mute', '.goal .now'];   /* on some screens these make way for what is said, and come back after it */
  const judge = (when, names, may = () => false) => {
    const list = names.flatMap(s => [...document.querySelectorAll(s)].map(e => ({ s, e, ...at(e) }))).filter(r => r.w && !(WAITS.includes(r.s) && getComputedStyle(r.e).visibility === 'hidden'));
    for (const s of names) if (!WAITS.includes(s) && !list.some(r => r.s === s)) out.add(`no ${s} ${when}`);
    for (const p of list) {
      if (p.l < side - .5 || p.t < -.5 || p.r > innerWidth - side + .5 || p.b > innerHeight - (['.stick', 'button.jump'].includes(p.s) ? bottom : 0) + .5) out.add(`${p.s} leaves the screen or is under the notch ${when}`);
      if (/button|prompt|mute|log|tomekey/.test(p.s) && Math.min(p.w, p.h) < FINGER) small.add(`${p.s} ${Math.round(p.w)}×${Math.round(p.h)}`);
    }
    list.forEach((p, i) => list.slice(i + 1).forEach(q => { if (meet(p, q) && !p.e.contains(q.e) && !q.e.contains(p.e) && !may(p, q)) out.add(`${p.s} over ${q.s} ${when}`); }));
    /* The letters, of whatever is seen now. Handjet, for anything big, is narrow: it is only used from 14 pixels on. */
    for (const e of document.querySelectorAll('#ui .hud *')) { const own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (own && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && at(e)) { const px = parseFloat(getComputedStyle(e).fontSize); if (px < LETTER) tiny.add(`${e.className || e.tagName} ${px.toFixed(1)} px`); } }
    return list;
  };
  const HUD = ['.stick', 'button.jump', 'button.halt', '.log', '.tomekey', '.mute', '.goal .now'], TALK = ['.talk', '.talk .who'];

  /* ---------- A line, and beside it what E does: once it has been read, that is there again ---------- */
  game.ui.say({ who: worst.who, voice: 'door', text: 'Ναι.' }); game.ui.finish(); game.ui.say({ voice: 'door', ...worst }); game.ui.finish(); game.ui.prompt(does); await still();
  /* The name sits on the edge of the talk box, and so may the prompt: both answer a finger in the same way. */
  const list = judge('while somebody talks', [...HUD, ...TALK.slice(0, worst.who ? 2 : 1), '.prompt'], (p, q) => p.s.startsWith('.talk') && q.s === '.prompt');
  /* The ‹ in the box answers beyond its own edge: is there a finger's breadth of it? */
  const back = at($('.talk .prev')), hits = (dx, dy) => $('.talk .prev').contains(document.elementFromPoint((back.l + back.r) / 2 + dx, (back.t + back.b) / 2 + dy)), half = FINGER / 2 - 2;
  if (!back || ![[-half, 0], [half, 0], [0, -half], [0, half]].every(d => hits(...d))) small.add(`‹ in the talk box ${back && `${Math.round(back.w)}×${Math.round(back.h)}`}`);
  /* The pigeon's face has to stay in sight meanwhile: from the chin to the top of its head, as wide as it is. */
  const m = game.motor.body, V = game.view.camera.position.constructor, dot = y => { const p = new V(m.x, m.y + y, m.z).project(game.view.camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; }, [x, top] = dot(1.68), [, chin] = dot(1.32), wide = (chin - top) * .45, face = { l: x - wide, r: x + wide, t: top, b: chin };
  for (const p of list) if (meet(p, face)) out.add(`${p.s} hides the pigeon's face`);
  game.ui.prompt(null);

  /* ---------- A question, with two answers and with as many as there can be ---------- */
  for (const n of [2, 4]) {
    fresh(); game.ui.ask({ voice: 'door', ...worst }, Array.from({ length: n }, (_, i) => answers[i % answers.length])); game.ui.finish(); await still();
    judge(`with ${n} answers`, [...HUD.slice(2), ...TALK.slice(0, worst.who ? 2 : 1), '.ask button:not([hidden])']);
  }
  fresh();
  return { worst: `${worst.who ?? 'a thought'}: ${worst.text}`, out: [...out], small: [...small], tiny: [...tiny] };
};
const menu = async LETTER => {
  const box = document.querySelector('.pause'), rows = [...box.querySelectorAll('.row')].filter(e => e.getClientRects().length), out = [], tiny = new Set(), at = e => e.getBoundingClientRect();
  /* As a player goes through it: from the top, and on with «κι άλλα» until there is no more. At one of these stops every row has to lie free, with its upper edge and its lower one. A paper lies
     askew, so it is asked in the middle. */
  const wanted = new Map([...rows, ...box.querySelectorAll('.doc, .tome'), box.querySelector('.go')].filter(e => e.getClientRects().length).map(e => [e, e.textContent.trim().slice(0, 20)]));
  const free = e => { const r = at(e), paper = e.matches('.doc'), x = paper ? (r.left + r.right) / 2 : r.right - 8, d = paper ? 8 : 3; return [r.top + d, r.bottom - d].every(y => e.contains(document.elementFromPoint(x, y))); };
  const rest = async () => { for (let same = 0, was = NaN; same < 6; was = box.scrollTop) { await new Promise(requestAnimationFrame); same = box.scrollTop === was ? same + 1 : 0; } };   /* it glides there */
  for (let stops = 0; stops < 20; stops++) {
    await rest(); for (const e of wanted.keys()) if (free(e)) wanted.delete(e);
    const more = box.querySelector('.deep.on p'); if (!more) break;
    more.click();
  }
  for (const name of wanted.values()) out.push(`cannot reach ${name}`);
  rows.slice(1).forEach((r, i) => { /* Side by side stand the neck and the tie, on a phone held upright. */ if (at(rows[i]).right > at(r).left + 1 && Math.max(...[...rows[i].querySelectorAll('span, output, input')].map(at).filter(q => q.width).map(q => q.bottom)) > at(r).top + 1) out.push(`${rows[i].textContent.slice(0, 12)} runs into ${r.textContent.slice(0, 12)}`); });
  if (box.scrollWidth > box.clientWidth + 1) out.push('wider than the screen');
  for (const e of box.querySelectorAll('*')) if ([...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && at(e).width) { const px = parseFloat(getComputedStyle(e).fontSize); if (px < LETTER) tiny.add(`${e.className || e.tagName} «${e.textContent.slice(0, 16)}» ${px.toFixed(1)} px`); }
  return { out, tiny: [...tiny] };
};
const title = () => {
  const out = [], names = ['.logo', '.tagline', '.title .go', '.title .read', '.sound > button', '.keys', '.bar.bottom'], at = Object.fromEntries(names.map(s => [s, document.querySelector(s).getBoundingClientRect()]));
  for (const s of names) { const r = at[s]; if (r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(`${s} leaves the screen`); }
  /* What can be pressed lies on nothing else that can be. The letters of the title may touch what is under them. */
  const press = ['.title .go', '.title .read', '.sound > button', '.bar.bottom'];
  press.forEach((s, i) => press.slice(i + 1).forEach(q => { const a = at[s], b = at[q]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(`${s} over ${q}`); }));
  if (at['.logo'].bottom > at['.tagline'].top + 6 || at['.tagline'].bottom > at['.title .go'].top + 6) out.push('the title runs into itself');
  /* The hints at the foot, which the menu has as well: each has room for its picture and its words, inside the screen. */
  for (const e of document.querySelectorAll('.keys li')) if (e.offsetWidth && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().left + e.scrollWidth > innerWidth)) out.push(`«${e.textContent.trim().slice(0, 14)}» has no room at the foot`);
  return out;
};

await inspect(async (first, ok, server, chrome) => {
  const faults = { title: [], play: [], small: [], tiny: [], menu: [] }, worst = new Set(), note = (kind, s, list) => { if (list.length) faults[kind].push(`${s.w}×${s.h}: ${list.join(', ')}`); };
  const tabs = [first, ...await Promise.all(Array.from({ length: TABS - 1 }, () => chrome.page(server.url)))];
  let found = null;
  await Promise.all(tabs.map(async (page, n) => {
    const mine = SIZES.filter((_, i) => i % TABS === n);
    const turn = async s => {
      const [side, bottom] = s.notch ?? [0, 0];
      await page.size(s.w, s.h);
      await page.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: side, right: side, bottom, top: 0 } });
      await sleep(250);
    };
    await page.until('!!window.game', 60000); await sleep(600);
    for (const s of mine) { await turn(s); note('title', s, await page.run(title)); }
    found = await page.run(gather, SAID);
    /* As full as it gets: with the bag comes the button of the book, and muted there is the sign for that. */
    await page.run(async () => { game.begin(); (await import('/src/content/bag.js')).takeBag(game); game.choose('mute', true); });
    for (const s of mine) {
      await turn(s);
      await page.run(() => game.warp(-7, 3.5, Math.PI, .16)); await sleep(200);   /* where E does nothing, so that only what we ask for is on the picture */
      const r = await page.run(playing, s.notch ?? [0, 0], FINGER, LETTER);
      worst.add(r.worst); note('play', s, r.out); note('small', s, r.small);
      await page.run(() => { game.pause(); game.ui.settle(); }); await sleep(100);
      const m = await page.run(menu, LETTER); note('menu', s, m.out); note('tiny', s, [...r.tiny, ...m.tiny]);
      await page.run(() => game.resume());
    }
  }));
  const report = (label, list) => ok(label, !list.length, list.length ? '\n      ' + list.join('\n      ') : `${SIZES.length} sizes`);
  ok('it knows what the game says', found.lines > 200 && found.answers > 1, `${found.lines} lines and ${found.answers} answers of ${SAID.length} files. The longest: ${[...worst].map(w => `«${w}»`).join(', ')}`);
  report('the start screen fits', faults.title);
  report('while playing nothing leaves the screen or covers anything else', faults.play);
  report('everything is big enough for a finger', faults.small);
  report('every letter can be read', faults.tiny);
  report('the whole menu can be reached', faults.menu);
  const logs = tabs.slice(1).flatMap(t => t.logs).filter(l => !/AudioContext was not allowed|GPU stall|GL Driver/.test(l));
  ok('nothing complained in the other tabs', !logs.length, logs.slice(0, 3).join(' | '));
}, { begin: false, phone: true, width: 844, height: 390 });

/* The game in the hands of somebody who has never seen it: keys go in, and pictures and the words on the screen come out. Nothing else does, no code, no state and no explanation.
   For the role «Παίκτης» of docs/standards.md, «Ποιος λέει ΟΚ». It stays open between two commands, so whoever plays can look, think and go on.

     tools/turn.sh node tools/pad.mjs <folder for the pictures> [--port=4390] [--url=http://127.0.0.1:4182/tracks.html] [--minutes=25] [--phone] [--size=1280x720]
         without --url: the source of this folder. [--storage=file.json]  what the browser remembers, { key: text }      [--at=k25/plain,21.5,-17.5,150]  where he stands, yaw in degrees, and a fifth number for the height,
                         where one floor lies over another (the square of the town: 14)
         [--slow]  the world stands still between two commands, for a game in which the moment counts: whoever plays needs longer to answer than a person does
         [--ears]  says what is heard as well: HEARD below, by the names a player would give
     curl -s 'http://127.0.0.1:4390/' --data 'hold d 800; tap e; wait 500'
         → the path of a picture taken after it, and every word that stands on the screen

   Commands, one after the other, divided by ; or lines:
     tap <key>             a short press          hold <key> <ms>       held so long          down <key>   up <key>     for two keys at once
     wait <ms>             look                   a picture and no more
     film <n> <ms>         n pictures, one every so many ms, while whatever is down stays down
     click <x> <y>         on a phone a finger    drag <x> <y> <x> <y> <ms>
   Keys: w a s d e q x t r b g n l m, space enter esc, left right up down (they turn the camera), 1 to 9.      POST /end closes it */
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { launch, serve, sleep } from './browser.mjs';

const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const folder = resolve(args.find(a => !a.startsWith('--')) ?? 'pad'), phone = !!opt.phone, [width, height] = (opt.size ?? (phone ? '844x390' : '1280x720')).split('x').map(Number);
const NAMES = { space: 'Space', enter: 'Enter', esc: 'Escape', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
const code = k => { const n = String(k ?? '').toLowerCase(), c = NAMES[n] ?? (/^[a-z]$/.test(n) ? `Key${n.toUpperCase()}` : /^\d$/.test(n) ? `Digit${n}` : null); if (!c) throw new Error(`there is no key «${k}»`); return c; };
await mkdir(folder, { recursive: true });

const site = opt.url ? null : await serve(), minutes = Number(opt.minutes ?? 25), chrome = await launch({ width, height, phone, lines: 'sharp', life: 60 * minutes + 90 });
let p = await chrome.page(opt.url ?? site.url);
if (opt.storage) {
  const kept = JSON.parse(await readFile(opt.storage, 'utf8'));
  await p.run(all => { for (const k in all) localStorage.setItem(k, all[k]); }, kept); await p.close(); p = await chrome.page(opt.url ?? site.url);
}
await p.until("document.querySelector('.title .go') && getComputedStyle(document.querySelector('.title .go')).visibility !== 'hidden'", 40000);
if (opt.at) {
  const [place, x, z, yaw = 0, y] = opt.at.split(',');
  await sleep(700); await p.run("document.querySelector('.title .go').click()"); await p.until("window.game?.mode === 'play'", 60000);
  if (await p.run(place => game.name !== place, place)) await p.run(async place => { await game.travel(place); }, place);
  await p.until(`game.name === '${place}' && ['play', 'scene'].includes(game.mode)`, 60000);
  await p.run((x, z, yaw, y) => y === null ? game.warp(x, z, yaw * Math.PI / 180, .1) : game.warp(x, z, yaw * Math.PI / 180, .1, y), +x, +z, +yaw, y === undefined ? null : +y); await sleep(900);
}

/* What a sound is called by somebody who hears it. One without a name here is not told. */
const HEARD = { clack: 'κλακ', tick: 'τικ', coo: 'το περιστέρι σου φωνάζει', cuckoo: 'κού-κου, από το ρολόι', knock: 'χτύπημα στο ξύλο', tray: 'ταψί που σέρνεται', wind: 'κρρρ, κουρδίζεται', stuck: 'τρίξιμο', flap: 'ένα πορτάκι', open: 'μια πόρτα', yes: 'δύο χαρούμενες νότες', no: 'μια χαμηλή νότα' };
if (opt.ears) await p.run(names => { window.ears = []; const { play } = game.audio; game.audio.play = (name, o) => { play(name, o); if (names[name]) ears.push([names[name], game.time]); }; window.earFrom = game.time; }, HEARD);
const slow = on => opt.slow ? p.run(on => { game.held = on; }, on) : null;
/** The sounds since the last command, each with the seconds after its beginning. */
const heard = () => opt.ears ? p.run(() => { const from = window.earFrom, all = ears.splice(0).map(([s, t]) => `${s} (${Math.max(0, t - from).toFixed(1)} s)`); window.earFrom = game.time; return `ακούγεται: ${all.join(', ') || 'τίποτα'}\n`; }) : '';
await slow(true);

let n = 0;
const shot = async () => { const file = join(folder, `${String(++n).padStart(3, '0')}.png`); await p.shot(file); return file; };
/** Every word on the screen, as it stands there: what cannot be seen is left out. */
const words = () => p.run(() => {
  const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) {
    const s = t.textContent.trim(), e = t.parentElement; if (!s || !e || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(e.tagName)) continue;
    const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect();
    if (b.width < 1 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    out.push({ s, y: Math.round(b.top / 12), x: b.left });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x).reduce((rows, o) => { const r = rows.at(-1); if (r && r.y === o.y) r.s += '  ' + o.s; else rows.push({ ...o }); return rows; }, []).map(r => r.s).join('\n');
});
async function play(text) {
  const films = []; await slow(false);
  for (const line of text.split(/[;\n]/).map(s => s.trim()).filter(Boolean)) {
    const [what, ...a] = line.split(/\s+/), ms = v => Math.max(0, Math.min(8000, Number(v) || 0));
    if (what === 'tap') await p.press(code(a[0]), 90);
    else if (what === 'hold') await p.press(code(a[0]), ms(a[1]));
    else if (what === 'down') await p.down(code(a[0]));
    else if (what === 'up') await p.up(code(a[0]));
    else if (what === 'wait') await sleep(ms(a[0]));
    else if (what === 'film') for (let i = 0; i < Math.min(12, Number(a[0]) || 4); i++) { films.push(await shot()); await sleep(ms(a[1] ?? 250)); }
    else if (what === 'click') { if (phone) await p.tap(+a[0], +a[1]); else { await p.mouse('mousePressed', +a[0], +a[1]); await sleep(60); await p.mouse('mouseReleased', +a[0], +a[1]); } }
    else if (what === 'drag') {
      const [x0, y0, x1, y1] = a.map(Number), long = ms(a[4] ?? 500), steps = Math.max(2, Math.round(long / 30));
      await p.finger.put(1, x0, y0); for (let i = 1; i <= steps; i++) { const k = Math.min(1, i / Math.min(steps, 5)); await p.finger.move(1, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); await sleep(30); } await p.finger.lift(1);
    } else if (what !== 'look') throw new Error(`«${what}» is no command: tap hold down up wait film click drag look`);
  }
  await sleep(120); await slow(true);
  return `${[...films, await shot()].map(f => `picture ${f}`).join('\n')}\n${await heard()}\n${await words()}\n`;
}

const end = async why => { console.log(why); await chrome.close().catch(() => {}); await site?.close?.(); process.exit(0); };
let last = Promise.resolve();
createServer((q, a) => {
  let body = ''; q.on('data', d => { body += d; }).on('end', () => {
    if (q.url === '/end') { a.end('closed\n'); return void end('closed by whoever played'); }
    last = last.then(() => play(decodeURIComponent(new URL(q.url, 'http://x').searchParams.get('do') ?? '') || body)).then(t => a.end(t), e => a.end(`not done: ${e.message}\n`));
  });
}).listen(Number(opt.port ?? 4390), '127.0.0.1', () => console.log(`ready on http://127.0.0.1:${opt.port ?? 4390}`));
setTimeout(() => end('its time is over'), 60000 * minutes);

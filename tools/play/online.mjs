/* Two who play at the same time, each in a browser of his own (Chrome slows down a tab that is not in front), with a real room between them on this computer: she looks on from the start screen, he runs,
   jumps, writes, pushes her, knocks her over, reads, changes his name and his colours, and goes into the class.
     tools/turn.sh node tools/play/online.mjs <folder for the pictures> [address of the room] [address of the game, instead of the source]
   The room: npx wrangler dev --config online/wrangler.jsonc --port 8787. Not with the true one: whoever plays there at that moment would see these two. */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, serve, sleep } from '../browser.mjs';

const [folder = '/tmp/online', room = 'ws://127.0.0.1:8787/v1', game = null] = process.argv.slice(2);
let bad = 0; const ok = (what, yes, more = '') => { console.log(`${yes ? 'ok ' : 'NOT OK'}  ${what}${more !== '' ? `  (${more})` : ''}`); if (!yes) bad++; };
await mkdir(folder, { recursive: true });
const site = game ? { url: game, close() {} } : await serve(), chromes = await Promise.all([1, 2].map(() => launch({})));
try {
  const [he, she] = await Promise.all([40, 8].map(async (style, i) => {
    const p = await chromes[i].page(`${site.url}?online=${encodeURIComponent(room)}`, { before: `localStorage['study-project/pigeon'] ??= '${style}'; window.WebSocket = class extends WebSocket { constructor(...a) { super(...a); if (String(a[0]).includes('/v1')) window.wire = this; } send(t) { (window.sent ??= []).push(t); super.send(t); } };` });
    await p.until('!!window.game && !!window.game.place', 60000); return p;
  }));
  const other = p => p.run(() => { const v = [...game.online.all.values()][0]; return v?.s ? { x: v.s.x, z: v.s.z, act: v.m.act, doing: v.m.doing?.name ?? null, name: v.name, style: v.style, seen: !!v.a?.root.visible, reads: v.reader?.on, hips: v.a?.model.joints.hips.position.y } : null; }), at = p => p.run(() => ({ x: game.hero.x, z: game.hero.z }));
  const warp = (p, ...a) => p.run((...a) => { game.stage.cut(); game.warp(...a); game.glide = 1; }, ...a), states = p => p.run(() => sent.filter(m => /^\[\d/.test(m)).length), shot = (p, n) => p.shot(join(folder, n + '.png')), words = p => p.run(() => [...document.querySelectorAll('.chat li')].map(l => l.textContent)), type = (p, t) => p.send('Input.insertText', { text: t });

  await he.run(() => { game.begin(); }); await she.until('game.online.all.size === 1', 10000); await warp(he, -2.6, .2, 2.4); await sleep(800);
  ok('from the start screen she sees him', (await other(she))?.seen && await she.run('game.mode') === 'title'); ok('and he does not see her, and is alone', await he.run('game.online.all.size') === 0 && await he.run(() => document.querySelector('.online b').textContent) === '1'); await shot(she, '1-start-screen');
  await she.run(() => { game.begin(); }); await he.until('game.online.all.size === 1', 8000); await he.run(() => { game.mem.pack = true; });

  const X = 1.2, Z = -4; await warp(he, X, Z, 0); await warp(she, X + 1.7, Z + 3.4, Math.PI, .12); await sleep(700);
  /* He writes. The keys are letters meanwhile. */
  await he.press('Slash'); ok('/ opens the chat, and is no letter of it', await he.run(() => game.ui.chat.writing && document.querySelector('.chat input').value === '')); const was = await at(he); await type(he, 'έλα στην Κ25; <b>wasd</b>'); await he.down('KeyW'); await sleep(200); await he.up('KeyW'); await he.press('Enter'); await sleep(500);
  ok('she reads what he has written, letter for letter', (await words(she)).at(-1)?.includes('έλα στην Κ25; <b>wasd</b>'), (await words(she)).at(-1)); ok('and over his head', await she.run(() => [...document.querySelectorAll('.label.wrote')].some(l => !l.classList.contains('off') && l.textContent.includes('έλα στην')))); ok('he has not walked meanwhile', Math.abs((await at(he)).z - was.z) < .01); ok('two play', await she.run(() => document.querySelector('.online b').textContent) === '2'); await shot(she, '2-he-writes');
  /* His name and his colours, from the menu. */
  await he.press('Escape'); await sleep(300); await he.run(() => { document.querySelector('.me').click(); }); await type(he, 'Αλέκος'); await he.press('Enter'); await he.run(() => { document.querySelector('[data-wear=coat][value="1"]').click(); }); await sleep(400); await shot(he, '3-menu'); let v = await other(she); ok('another name and other feathers, and she sees them', v.name === 'Αλέκος' && v.style % 6 === 1, `${v.name}, ${v.style}`); ok('his browser keeps them', await he.run(() => JSON.parse(localStorage['study-project/settings']).name) === 'Αλέκος' && await he.run(() => +localStorage['study-project/pigeon'] % 6) === 1); ok('in the menu he stands', v.act === 'idle');
  await he.press('Escape'); await sleep(200);
  /* Arrows: she turns away, and then he is far. */
  const arrows = p => p.run(() => [...document.querySelectorAll('.mate:not(.off):not(.tag) b')].map(b => b.textContent)); ok('whom one sees near has no arrow', (await arrows(she)).length === 0); await she.until("!document.querySelector('.label.wrote:not(.off)')", 9000).catch(() => {}); await sleep(200); ok('but his name over his head', await she.run(() => document.querySelector('.mate.tag:not(.off) b')?.textContent) === 'Αλέκος'); await shot(she, '3b-name'); await warp(he, X + 2, -8.5, 0); await warp(she, X, 1, 0); await sleep(700); ok('behind her he has one, with his name', (await arrows(she))[0] === 'Αλέκος', await arrows(she)); await shot(she, '4-arrow-behind'); await warp(he, 14, 1, 0); await warp(she, -12, 1, Math.PI / 2, .1); await sleep(700); ok('and far away, with the metres', /Αλέκος · \d+ μ\./.test((await arrows(she))[0]), await arrows(she)); await shot(she, '5-arrow-far');
  /* He pushes her, and knocks her over. */
  await warp(she, X, -2, 0); await warp(he, X, .4, Math.PI); await sleep(700); await he.down('KeyW'); await sleep(1100); await he.up('KeyW'); await sleep(1300); let a = await other(he), b = await at(she); ok('he has pushed her', b.z < -3.2, `${(-2 - b.z).toFixed(1)} m`); ok('and she stands where he sees her', Math.hypot(a.x - b.x, a.z - b.z) < .05);
  await warp(she, X, -2, 0); await warp(he, X, 2.4, Math.PI); await sleep(700); await he.down('KeyW'); await sleep(50); await he.up('KeyW'); await sleep(50); await he.down('KeyW'); let fell = false; for (let i = 0; i < 14 && !fell; i++) { await sleep(60); fell = await she.run('game.hero.doing') === 'hurt'; } await he.up('KeyW'); ok('running, he knocks her over', fell); await sleep(1900);
  /* He reads, and she walks through him. */
  await warp(he, X, -2, .5); await sleep(300); await he.press('KeyB'); await warp(she, X + 1.6, -.4, Math.PI + .7, .1); await sleep(4300); v = await other(she); ok('he sits there and reads', v.reads && v.hips < .35); await shot(she, '6-he-reads'); await warp(she, X, .5, Math.PI); await sleep(300); await she.down('KeyW'); let gone = 0; for (let i = 0; i < 16; i++) { await sleep(60); if (!(await other(she)).seen) gone++; } await she.up('KeyW'); ok('she walks through him, and he is there all the time', (await at(she)).z < -3 && !gone); await he.press('Escape'); await sleep(200); await he.press('Escape'); await he.until('game.mode === "play"', 8000);
  /* Into the class, and out again. */
  await he.run(() => game.travel('k25')); await sleep(400); ok('in another place she does not see him', await she.run('game.online.all.size') === 0); const n = await states(she); await she.down('KeyD'); await sleep(500); await she.up('KeyD'); ok('and says nothing while she is alone there', await states(she) === n); await he.run(() => game.travel('yard')); await sleep(500); ok('he comes out, and there he is', await she.run('game.online.all.size') === 1);
  for (const [name, p] of [['him', he], ['her', she]]) { const logs = p.logs.filter(l => !/AudioContext was not allowed|GPU stall|GL Driver/.test(l)); ok(`nothing complained at ${name}`, !logs.length, logs.slice(0, 3).join(' | ')); }
} catch (e) { console.error(e); bad++; } finally { await Promise.all(chromes.map(c => c.close())); await site.close(); }
process.exit(bad ? 1 : 0);

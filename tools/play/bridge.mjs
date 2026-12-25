/* Two friends before the bridge of the village, each in a browser of his own, with a real room between them on this computer. He writes, walks over the line into the plain, and she looks after him; every picture of hers is asked
   where he is in it. Then he turns round and looks at her, she comes after him, and in the end he goes into the class (src/online/others.js, «next door»; without a picture: test/nextdoor.test.js).
     tools/turn.sh node tools/play/bridge.mjs <folder for the pictures> [address of the room] [address of the game, instead of the source]
   The room: npx wrangler dev --config online/wrangler.jsonc --port 8787. Not with the true one: whoever plays there at that moment would see these two. */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, serve, sleep } from '../browser.mjs';

const [folder = '/tmp/bridge', room = 'ws://127.0.0.1:8787/v1', game = null] = process.argv.slice(2), N = Math.PI, LINE = -51.6;   /* where the plain begins, in the metres of the village (coast/room.js, passages) */
let bad = 0; const ok = (what, yes, more = '') => { console.log(`${yes ? 'ok ' : 'NOT OK'}  ${what}${more !== '' ? `  (${more})` : ''}`); if (!yes) bad++; };
await mkdir(folder, { recursive: true });
const site = game ? { url: game, close() {} } : await serve(), chromes = await Promise.all([1, 2].map(() => launch({ lines: 'sharp' })));
/** In the page: in every picture where the other is, in the metres of the country, how many pigeons of others there are in both scenes, and what hangs over him. */
const LOOK = () => {
  const log = window.pictures = []; let last = performance.now();
  const look = () => {
    requestAnimationFrame(look); const v = [...game.online.all.values()][0], o = game.place.scene.userData.offset ?? { x: 0, y: 0, z: 0 }, now = performance.now(), dt = now - last; last = now;
    const p = v?.a?.root.visible && v.on ? v.a.root.position : null, tag = [...document.querySelectorAll('.mate:not(.off)')].map(b => (b.classList.contains('tag') ? '' : 'arrow ') + b.textContent), words = !!document.querySelector('.label.wrote:not(.off)');
    log.push({ dt, in: game.name, at: p && [p.x + o.x, p.y + o.y, p.z + o.z], hers: game.hero.z + o.z, next: !!v?.next, here: v?.a?.root.parent === game.place.scene, act: v?.m.act, n: game.online.all.size, tag: tag[0] ?? '', words });
  };
  look();
};
try {
  const [he, she] = await Promise.all([40, 8].map(async (style, i) => {
    const p = await chromes[i].page(`${site.url}?fast&online=${encodeURIComponent(room)}`, { before: `localStorage['study-project/pigeon'] ??= '${style}'; window.WebSocket = class extends WebSocket { send(t) { (window.sent ??= []).push(t); super.send(t); } };` });
    await p.until('!!window.game && !!window.game.place', 60000); await p.run('game.begin(), 1'); await sleep(300); await p.run(() => { game.mem.pack = true; return game.travel('k25/plain'); }); await sleep(400); await p.run(() => { game.stage.cut(); game.mem.met = true; return game.travel('k25/coast'); });   /* he has been there: else its first scene takes the lens away from him */
    await p.run(() => { Object.assign(game.mem, { seen: true, hill: 'told', heard: true, met: true, pier: true, letters: true, walked: 6, hands: 4, lamp: true, called: true, wish: true, told: true, bridge: true, sheet: true, rails: { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 } }); return game.travel('k25').then(() => game.travel('k25/coast')); });
    await sleep(1200); return p;
  }));
  const warp = (p, ...a) => p.run((...a) => { game.stage.cut(); game.warp(...a); game.glide = 1; return 1; }, ...a), shot = (p, n) => p.shot(join(folder, n + '.png')), z = p => p.run(() => game.hero.z + game.place.scene.userData.offset.z), name = p => p.run('game.name');
  const pictures = p => p.run(() => window.pictures.splice(0));
  /** Nothing of him changes in all these pictures. */
  const same = (what, list) => {
    let far = 0, fast = 0; const way = (a, b) => Math.hypot(...a.at.map((v, k) => v - b.at[k])); for (let i = 4; i < list.length; i++) if (list.slice(i - 4, i + 1).every(l => l.at)) { far = Math.max(far, way(list[i], list[i - 1])); fast = Math.max(fast, way(list[i], list[i - 4]) / list.slice(i - 3, i + 1).reduce((n, l) => n + l.dt, 0) * 1000); }   /* four at a time: the browser does not hand them out evenly */
    const gone = list.filter(l => !l.at || !l.here || l.n !== 1).length; ok(`${what}: in every one of ${list.length} pictures he is there, once`, list.length > 30 && !gone, gone ? `${gone} without` : ''); ok('  and never hops', far < .5 && fast < 6.5, `${(far * 100).toFixed(0)} cm at most in one picture, ${fast.toFixed(1)} m/s`);
    const tags = [...new Set(list.map(l => l.words ? 'his words' : l.tag.replace(/ · .*/, '')))]; ok('  with his name or his words over him', tags.every(t => t && !t.startsWith('arrow')), tags.join(' | '));
  };
  await warp(he, 5.4, LINE + 9, N, .1); await warp(she, 6.8, LINE + 12, N, .1); await Promise.all([he, she].map(p => p.until('game.beside.now?.k === 1', 40000).catch(() => {}))); await sleep(1500);
  await warp(he, 5.4, LINE + 3, N, .1); await sleep(900); await warp(she, 6.8, LINE + 5.7, N, .1); await sleep(2200);
  ok('both stand before the bridge, and all of the plain is drawn there', await he.run('game.beside.now?.k') === 1 && await she.run('game.beside.now?.k') === 1); ok('she sees him', await she.run('game.online.all.size') === 1); await shot(she, '1-before');
  await he.press('Slash'); await he.send('Input.insertText', { text: 'πάμε στον Κάμπο' }); await he.press('Enter'); await sleep(500); await he.run(() => { sent.length = 0; return 1; }); await she.run(LOOK); await he.run(LOOK);
  await he.down('KeyW'); await he.until(`game.hero.z + game.place.scene.userData.offset.z < ${LINE + .5}`, 8000); await shot(she, '2-on-the-line'); await he.until(`game.name === "k25/plain"`, 8000); await sleep(350); await shot(she, '3-behind-the-line'); await sleep(500); await he.up('KeyW'); await sleep(900); await shot(she, '4-over-there');
  ok('he is in the plain, and she in the village', await name(he) === 'k25/plain' && await name(she) === 'k25/coast', `${(await z(he)).toFixed(1)}, ${(await z(she)).toFixed(1)}`); const hers = await pictures(she); same('she looks after him', hers); same('he has her behind him', (await pictures(he)).map(l => ({ ...l, tag: 'behind him' })));
  ok('he runs all the way, also over the line', (() => { const i = hers.findIndex(l => l.next); return i > 5 && hers.slice(i - 5, i + 20).every(l => l.act === 'run'); })()); ok('and is next door to her now', hers.at(-1).next); { const told = await he.run(() => sent.filter(t => t.startsWith('["at"') || t.startsWith('["sees"')).join(' ')); ok('the step over is one word', told === '["at","k25/plain",40,"k25/coast"]', told); }
  { const a = await she.run(() => { const { s } = [...game.online.all.values()][0], o = game.place.scene.userData.offset; return [s.x + o.x, s.y + o.y, s.z + o.z]; }), b = await he.run(() => { const o = game.place.scene.userData.offset; return [game.hero.x + o.x, game.hero.y + o.y, game.hero.z + o.z]; }); ok('she sees him where he truly is', Math.hypot(...a.map((v, i) => v - b[i])) < .05, `${a.map(v => v.toFixed(2))} and ${b.map(v => v.toFixed(2))}`); }
  /* From further off, where only a part of the plain is drawn yet: he stands there all the same, with his shadow. */
  await warp(she, 5.6, LINE + 16, N + .16, .1); await sleep(2500); const k = await she.run('game.beside.now?.k'); ok('she sees him from further off too, where the plain is only coming', k > 0 && k < 1 && await she.run('game.online.all.size') === 1, k?.toFixed(2)); await shot(she, '4b-from-further'); await warp(she, 6.8, LINE + 5.7, N, .1); await sleep(2200);
  /* He turns round, and she comes. */
  await he.run(() => { game.camera.yaw = 0; game.camera.pitch = .1; return 1; }); await sleep(900); await shot(he, '5-he-looks-back'); await pictures(he); await she.down('KeyW'); await she.until('game.name === "k25/plain"', 8000); await shot(he, '6-she-comes'); await sleep(300); await she.up('KeyW'); await sleep(700); same('she comes after him', await pictures(he)); ok('both are in the plain', await name(she) === 'k25/plain' && !(await he.run(() => [...game.online.all.values()][0].next))); await shot(he, '7-both-over');
  await he.run(() => game.travel('k25')); await sleep(500); ok('he goes into the class, and is gone', await she.run('game.online.all.size') === 0);
  for (const [who, p] of [['him', he], ['her', she]]) { const logs = p.logs.filter(l => !/AudioContext was not allowed|GPU stall|GL Driver/.test(l)); ok(`nothing complained at ${who}`, !logs.length, logs.slice(0, 3).join(' | ')); }
} catch (e) { console.error(e); bad++; } finally { await Promise.all(chromes.map(c => c.close())); await site.close(); }
process.exit(bad ? 1 : 0);

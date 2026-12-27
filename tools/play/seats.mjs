/* Try each place on every bench, the plank and the two jetties in the built game. Repeat with another player
   on the next place. Run once for each of town, plain, wheel, against a local wrangler dev (docs/tech.md).
     tools/turn.sh node tools/play/seats.mjs town 4173 8787
   27/12/2026. A second search on what online.free returned froze main.js before it could offer «Κάθισε». */
import assert from 'node:assert/strict';
import { launch } from '../browser.mjs';
import { before } from '../../src/courses/k25/plain/play.js';

const [, , land, site = '4173', port = '8787'] = process.argv, place = 'k25/' + land;
const totals = { town: 37, plain: 17, wheel: 3 };
assert.ok(Object.hasOwn(totals, land) && /^\d+$/.test(site) && /^\d+$/.test(port));
const progress = JSON.stringify({ game: 'epi-ptychio', version: 2, when: Date.now(), wiped: 0, courses: {
  campus: { places: { yard: { pack: true } } },
  k25: { at: place, doing: { place, text: '' }, places: { 'k25/land': { plate: 3 }, 'k25/town': { old: true, master: 1 }, 'k25/plain': before('entry') } }
} });
const browsers = [];
async function join() {
  const b = await launch({ width: 720, height: 405, memory: '4G' }); browsers.push(b);
  const p = await b.page(`http://127.0.0.1:${site}/?fast&online=ws://127.0.0.1:${port}/v1`, { before: 'localStorage.setItem("study-project/progress",' + JSON.stringify(progress) + ')' });
  await p.until('window.game && document.querySelector(".title .go")', 28000);
  /* Advance the motor ourselves, even on a machine that draws only a few pictures a second. */
  await p.run('game.held=true; document.querySelector(".title .go").click()');
  await p.until(`game.name==='${place}' && game.mode==='play'`, 25000);
  await p.run('game.step(.05,28)');
  for (let i = 0; i < 10 && await p.run('game.ui.saying'); i++) { await p.press('Enter'); await p.run('game.step(.05,25)'); }
  await p.run('game.step(.05,32)');
  return p;
}
async function sit(p, at) {
  const state = await p.run(({ x, y, z, yaw, ground, jetty }) => {
    const d = jetty ? -.41 : .56;
    game.warp(x + d * Math.sin(yaw), z + d * Math.cos(yaw), yaw + (jetty ? 0 : Math.PI), .24, ground ?? y);
    game.step(.05, 2);
    return [game.spot?.id, game.spot?.verb, game.mode, game.hero.x, game.hero.z, game.ui.saying, game.ui.asking];
  }, at);
  assert.equal(state[1], 'Κάθισε', JSON.stringify([at, state]));
  await p.press('KeyE', 15);
  const [doing, x, y, z] = await p.run('game.step(.05,10);[game.hero.doing,game.hero.x,game.hero.y,game.hero.z]');
  assert.ok(doing === 'seat' && Math.hypot(x - at.x, y - at.y, z - at.z) < .02, JSON.stringify([at, state, doing, x, y, z]));
}
async function rise(p) {
  await p.press('KeyE', 15);
  const check = await p.run('game.step(.05,10);[game.hero.doing,game.spot?.id,game.hero.x,game.hero.z, game.ui.saying,game.mode]');
  assert.notEqual(check[0], 'seat', JSON.stringify(check));
}
try {
  const me = await join();
  const seats = await me.run(() => {
    const seen = new Set(), seats = [];
    for (const s of game.spots) if (s.places && !seen.has(s.places)) {
      seen.add(s.places);
      const places = s.places.map(p => ({ ...p, id: s.id, jetty: s.id.startsWith('shore') || s.id === 'plank' }));
      for (const at of places) seats.push([at, places.filter(p => p !== at).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0]]);
    }
    return seats;
  });
  assert.equal(seats.length, totals[land]);
  assert.equal(await me.run('game.online.all.size'), 0);
  for (const [at] of seats) { await sit(me, at); await rise(me); }
  console.log(land, seats.length, 'alone');
  const next = await join();
  await me.until('game.online.all.size === 1', 8000);
  const occupied = (p, at) => p.until(`(() => {const s=[...game.online.all.values()][0]?.trail?.at(-1); return s?.doing==='seat' && Math.hypot(s.x-(${at.x}),s.z-(${at.z}))<.04})()`, 5000);
  for (const [at, by] of seats) {
    await sit(next, by); await occupied(me, by);
    await sit(me, at); await occupied(next, at);
    await rise(me); await rise(next);
    await next.until("[...game.online.all.values()][0]?.trail?.at(-1)?.doing!=='seat'", 3000);
  }
  console.log(land, seats.length, 'with a neighbour');
  if (land === 'wheel') {
    /* B from in front of the occupied middle place. Reserve one end, then both, as for permanent
       residents. This exercises the full bench without needing four browsers. */
    const [middle] = seats[0];
    await sit(next, middle); await occupied(me, middle);
    for (const full of [false, true]) {
      await me.run(full => {
        const s = game.spots.find(s => s.id === 'bench');
        s.places[1].taken = true; s.places[2].taken = full;
        game.warp(s.x - 1.15, s.z, Math.PI / 2, .24, s.y); game.step(.05, 4);
      }, full);
      await me.press('KeyB', 15);
      const state = await me.run('game.step(.05,18); [game.lap.on,game.hero.doing,game.hero.z]');
      assert.equal(state[0], true, JSON.stringify(state));
      assert.equal(state[1] === 'seat', !full, JSON.stringify(state));
      if (full) break;
      assert.ok(Math.abs(state[2] - seats[2][0].z) < .02);
      await me.run('game.lap.skip()');
      await me.until('game.step(.05),game.lap.shown', 10000);
      await me.press('Escape', 15);
      await me.until('game.lap.going', 5000);
      await me.run('game.lap.skip();game.step(.05)');
      await me.until("game.mode==='play'", 5000);
      await rise(me);
    }
    console.log('B took the last place, then the ground');
  }
} finally { await Promise.all(browsers.map(b => b.close())); }

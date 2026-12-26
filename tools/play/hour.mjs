/* Off the main road of play/plain.mjs. Real keys from a saved station.
     tools/turn.sh node tools/play.mjs tools/play/hour.mjs errand/pictures-a/roofs [--trip=roofs|early|waves|street|plain|town|old]
   On the roofs he has left grandma behind. On the other walks she comes with him.
   plain and town start afresh with each memory. old is a save from before the trip to town was built. */
import { before } from '../../src/courses/k25/plain/play.js';
import { HOUR, GOALS, LOOKS } from '../../src/courses/k25/plain/lines.js';
import { PLATE, GOALS as TOWN, LINES } from '../../src/courses/k25/town/lines.js';
import { sights } from '../../src/courses/k25/town/play.js';

export default async p => {
  const { trip = 'roofs' } = p.options, P = 'game.place.probe', people = P + '.pop.all';
  const go = (x, z) => p.go(x, z, { near: .32 });
  const path = async points => { for (const [x, z] of points) await go(x, z); };
  const yes = async (label, expr) => p.ok(label, await p.run(expr));
  const wears = async name => {
    await yes(name, "game.shared.plate === 2 && game.hero.carrying?.name === '7:12'");
    await p.shot(name);
  };
  const talk = async (id, lines, shot) => {
    await p.wait(1.1); const n = p.heard.length; await p.use(id); await p.wait(2.4); if (shot) await p.shot(shot);
    await p.read(); await p.wait(.4);
    const got = p.heard.slice(n).map(o => o.text);
    p.ok(id, JSON.stringify(got) === JSON.stringify([lines].flat()), got.join(' / '));
  };
  const setup = async (plate, old = false) => {
    const plain = before(plate === 3 ? 'exit' : 'hour');
    if (old) plain.red = true;
    const k = { 'k25/plain': plain, 'k25/land': { plate }, 'k25/coast': { bridge: trip !== 'roofs' }, 'k25/town': {} };
    await p.run(`import('/src/game/save.js').then(({save})=>{Object.assign(save.course('k25').places, ${JSON.stringify(k)}); save.keep()})`);
  };
  await p.begin();
  if (['plain', 'town', 'old'].includes(trip)) {
    for (const plate of trip === 'old' ? [undefined] : [undefined, 1, 2, 3]) {
      await setup(plate, trip === 'old'); await p.reload(); await p.begin(); const first = p.heard.length;
      await p.travel(trip === 'town' ? 'k25/town' : 'k25/plain'); await p.wait(2.6);
      const n = trip === 'old' ? 3 : plate, label = trip + '-' + (n ?? 0);
      await yes(label, `game.shared.plate === ${n} && !!game.hero.carrying === ${n === 2}`);
      if (trip === 'town') {
        const goal = (await p.state()).goal?.text;
        p.ok('goal on the bridge', goal === [null, TOWN.ask.text, TOWN.back.text][n], goal);
      } else {
        await yes('station', `${P}.station === '${n === 3 ? 'exit' : 'hour'}'`);
        if (!n) p.ok('Lena begins', p.heard.at(-1)?.text === HOUR.first[0][1]);
        else if (n < 3) p.ok('on the platform', (await p.state()).goal?.text === (n === 1 ? GOALS.hour.go : GOALS.hour.hang).text);
        else p.ok('no second trip', !p.heard.slice(first).some(o => o.text === HOUR.first[0][1]));
      }
      await p.shot(label); await p.read();
      if (trip === 'old') { await p.warp(51.5, 10.6, 180); await talk('departure', LOOKS.board[1], 'already-hung'); }
      else await p.travel('yard');
    }
    return;
  }
  await setup(trip === 'early' ? undefined : 1);
  /* The plain is still drawn across the ditch. On a direct visit before the village bridge is down, neither bank brings her. */
  if (trip === 'roofs') await p.travel('k25/plain');
  await p.travel('k25/town');
  if (trip === 'roofs') { await p.wait(1.2); await p.shot('alone'); }
  /* Catch the post before he leaves his boxes, then the washing, the keeper between turns and the gear maker. */
  if (trip === 'street') {
    const wave = async (id, x, z, yaw, secs = 8) => {
      const q = `${people}.find(q=>q.id==='${id}')`;
      await p.look(yaw, 12); p.still = true; await go(x, z);
      await p.until(q + '.greeted', secs);
      /* Look over his shoulder. The turn round the fountain leaves his head in front of hers. */
      if (id === 'wash') await p.look(176, 21); else await p.wait(.36);
      p.still = false;
      await yes(id + ' has raised a hand', q + '.p.pose === "wave"'); await p.shot(id);
      await p.wait(2); await yes(id + ' has finished', q + '.wave === 0');
    };
    await wave('post', 40.1, 83.3, 243);
    await path([[26, 78], [14, 62], [4, 44], [0, 34], [0, 21], [0, 8], [-12.9, 8.3]]);
    await wave('wash', -14.1, 2.5, 182);
    if ('short' in p.options) return;
    await path([[-12.9, 8.4], [0, 8], [0, -4.5]]);
    await wave('bear', -9.65, -4.55, 215, 285);
    await path([[-16, -5.6], [-20, -8], [-20, -17.5]]);
    await wave('gear', -23.2, -18.6, 200);
    return;
  }
  await p.warp(0, 22, 180);
  if (trip === 'waves') {
    for (const [id, x, z] of [['baker', 5.2, 22.8], ['boxes', 5.55, 9.7], ['master', 8.4, -10.2]]) {
      if (id !== 'baker') await path([[0, id === 'boxes' ? 21 : 8], [0, id === 'boxes' ? 9 : -6]]);
      await p.look(id === 'master' ? 119 : 136, 13); p.still = true;
      await go(x, z); p.still = false;
      const q = `${people}.find(q=>q.id==='${id}')`;
      await p.until(q + '.greeted', 10); await p.wait(.12);
      await yes(id + ' has raised a hand', q + '.p.pose === "wave"'); await p.shot(id);
      await p.wait(2); await yes(id + ' has finished', q + '.wave === 0');
    }
    await path([[2, -7], [9, -11]]); await p.wait(.3); await p.shot('second-pass');
    await yes('each just once', people + '.every(q => !q.wave)'); return;
  }
  if (trip === 'early') {
    await path([[0, 9], [0, -6], [11.1, -11.2]]);
    await talk('master', LINES.master, 'early'); await go(12.54, -11.42); await talk('pile', PLATE.look, 'look');
    await yes('the pile stays put', '!game.shared.plate && !game.hero.carrying && !game.mem.master');
    await p.travel('k25/plain'); await p.wait(1); await p.read(); await p.wait(1);
    await yes('the driver has sent him', 'game.shared.plate === 1');
    await p.travel('k25/town'); await p.warp(0, 22, 180); await path([[0, 9], [0, -6], [11.1, -11.2]]);
  } else {
    await yes('alone', '!' + P + '.granny.here');
    await path([[12.9, 22], [12.9, 9], [12.9, -5], [11.1, -11.2]]);
  }
  await talk('master', PLATE.first.map(pair => pair[1]), 'master');
  await go(12.54, -11.42); await p.use('pile'); await p.wait(1); await p.read(); await p.wait(1);
  await wears('taken');
  if (trip === 'early') return;
  await yes('no talk with an absent friend', '!game.mem.old');
  if (!('short' in p.options)) {
    await go(17.6, -6); await p.use('bench-1'); await p.wait(.9); await wears('bench'); await p.act();
    /* The telescope turns to four things, and he thinks one line at each: E goes on. The plate is still his when the picture is whole again. */
    await go(18.8, 2.45); const first = p.heard.length; await p.use('glass'); await p.wait(2.6); await wears('telescope'); await p.read(); await p.wait(1.2);
    const seen = p.heard.slice(first).map(o => o.text), lit = await p.run('game.shared.lit ?? null');
    p.ok('four things through the telescope', JSON.stringify(seen) === JSON.stringify(sights(2, lit).map(t => t.text)), seen.join(' / ')); await wears('after-telescope');
    await path([[12.9, -5], [0, -7], [-8.7, -9.5]]); await p.use('horse'); await p.wait(2); await wears('carousel'); await p.act(); await p.wait(1);
    await go(-8.5, -15.1);
    await path([[-8.5, -19.65], [8.52, -19.65], [8.52, -16.9], [-8.5, -16.9], [-8.5, -19.65], [8.5, -19.65], [8.5, -17.32], [0, -17.32]]);
    await yes('up three flights', 'game.hero.y >= 36.9'); await go(0, -15.3); await p.look(0, 20); await wears('plank');
    await p.walk(0, 1, 1.65); await p.wait(1); await yes('back on the square', 'game.hero.y < 15'); await wears('down');
  }
  await path([[12.9, -5.2], [12.9, 9.4], [7.6, 9.4], [7.6, 15.7]]); await p.jump();
  await yes('on the roof of the bakery', 'game.hero.y > 8'); await p.look(0, 24); await wears('roof');
  await go(7.6, 18.7); await p.look(0, 30); await p.down('KeyW'); await p.key('Space'); await p.wait(.37); await p.up('KeyW');
  await p.until('game.hero.y < 8 && game.motor.body.vy > 0', 2); await p.wait(.22); await yes('the awning throws him up', 'game.hero.y > 6.1'); await wears('bounce');
  await p.wait(2); await wears('street');
};

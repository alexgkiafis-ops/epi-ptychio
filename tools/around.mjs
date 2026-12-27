/* Shared by the parts that look at a whole place (edges.mjs, land.mjs): stands wherever one can get to, looks everywhere, and judges what is seen and what it costs. The pictures
   something was judged by stay behind, the warning colours beside what the player sees. What is asked of the pictures themselves is in look.js. */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COMING, complaints } from './report.mjs';

/** What one picture, and one place, may have at most (docs/rules.md, docs/tech.md). */
const LIMIT = { calls: 300, triangles: 30000, memory: 8 };
const turn = n => Array.from({ length: n }, (_, i) => i / n * 2 * Math.PI), deg = a => Math.round(a * 180 / Math.PI), place = w => [w.x.toFixed(2), w.y.toFixed(2), w.z.toFixed(2), deg(w.yaw), deg(w.pitch)].join();
const MANY = 12;   /* points for one question to the page */

/** Looks around several places, two at once, each in a tab of its own. What is wrong in a place that is not open yet is only said.
    places: [{ name, what, how, done, …what around() asks for }]. how: for game.travel. done: what the place remembers, as if he had been there */
export async function tour(places, { ok, server, chrome }, side = 2) {
  const waiting = [...places];
  await Promise.all(Array.from({ length: side }, async () => {
    for (let next; next = waiting.shift();) {
      const { name, what = name, how, done, ...o } = next, say = ok.apart(COMING.includes(name)), page = await chrome.page(server.url);
      try {
        await page.until('!!window.game', 60000);
        await page.run(async (name, how, done) => {
          if (done) { const { save } = await import('/src/game/save.js'); Object.assign(save.course('k25').places[name] ??= {}, done); save.keep(); }
          game.begin(); game.glide = 1;
          if (game.name !== name && !await game.travel(name, how)) throw new Error(`nobody gets to ${name}`);
          await new Promise(r => setTimeout(r, 300)); game.stage.cut(); game.held = true;
        }, name, how, done);
        await around(page, say, { what, ...o });
        const logs = complaints(page); if (logs.length) say(`${what}: nothing complained in the console`, false, logs.slice(0, 3).join(' | ').slice(0, 600));
      } catch (e) { say(what, false, e.message.split('\n').slice(0, 2).join(' ')); }
      say.flush(); await page.close();
    }
  }));
}

/** page: in the place already, and nothing moves (game.held). ok: of report.mjs, or an ok.apart() of it.
    what     how the place is called in the report
    inside   where one may be. { x: [from, to], y, z } for a room; { rooms: [[x0, x1, z0, z1]…], dry, wade } for a piece of country (play/escape.mjs), or the name of a function of
             src/world/layout.js that says who is outside       doors   the ways out, for the report
    taken    ways out that the place looks after itself, { x, z, w, d } each: its `exit` and its `passages` are known
    fine     'room', 'land' or 'rough' (reach.mjs)      from   [x, z] of more points to begin from
    gap      metres between two standpoints    yaws, pitches   where he looks from each
    closed   a room: any sky is a hole         lens   the boxes in which the lens has to stay, [x0, x1, y0, y1, z0, z1] each        walls   false: nobody can tell its walls from its things (look.js)
    corners  so many triangles may be in one picture, if not LIMIT: only where its time has been measured and is good      memory   so many MB of pictures, likewise      rim   [[x, y, z]…] where he can stand on the outermost rim of a wall, and it is known */
async function around(page, ok, { what, inside = null, doors = null, taken = [], fine = 'room', from = [], gap, yaws = 12, pitches = [-.42, .1, .6], closed = false, lens = null, walls = true, corners = LIMIT.triangles, memory = LIMIT.memory, rim = [] }) {
  const began = Date.now(), show = list => { const worst = list.sort((a, b) => b.n - a.n).slice(0, 5); return list.length ? `${list.length} views. Worst (x,y,z,yaw,pitch): ` + worst.map(w => `${place(w)} (${w.n} dots, first at ${w.at}% of the picture, camera ${w.cam})`).join('; ') : ''; };
  const land = await page.run(async ({ inside, taken, fine, from, gap }) => {
    const [{ explore, spread }, layout, { floorAt }, { within }, { prepare }] = await Promise.all(['/tools/reach.mjs', '/src/world/layout.js', '/src/engine/physics.js', '/src/world/spots.js', '/tools/look.js'].map(f => import(f))), { world, exit, passages } = game.place, b = game.motor.body;
    const past = (v, [a, b]) => v < a || v > b, on = (p, [a, b, c, d]) => p.x >= a && p.x <= b && p.z >= c && p.z <= d, { rooms, dry = -Infinity, wade = [0, 0, 0, 0] } = inside ?? {}, ways = [exit, ...passages ?? [], ...taken].filter(Boolean);
    const outside = !inside ? () => false : typeof inside === 'string' ? layout[inside] : rooms ? p => !rooms.some(r => on(p, r)) || p.y < dry && !on(p, wade) : p => ['x', 'y', 'z'].some(k => inside[k] && past(p[k], inside[k]));
    /* The wheel turns even with the game held. Check every deck in the pose that was drawn,
       before the first simulated step advances the collision world. */
    const decks = world.rafts?.map(({ x, y, z }) => ({ x, y, z })) ?? [];
    const { places, leaks, endless, fixed } = explore({ world, outside, taken: p => ways.some(w => within(w, p.x, p.z)), fine, most: 6000, spawn: [{ x: b.x, y: b.y, z: b.z }, ...from.map(([x, z]) => ({ x, y: floorAt(world, x, z, .27, 40), z }))] });
    window.edge = await prepare(game);
    /* Starting from the outermost places, where the edges are closest. */
    const mid = k => places.reduce((s, p) => s + p[k], 0) / places.length, x = mid('x'), z = mid('z'), far = p => Math.max(Math.abs(p.x - x), Math.abs(p.z - z) * 1.2);
    places.sort((p, q) => far(q) - far(p));
    return { reached: places.length, leaks, endless, spots: spread(places, gap), feet: edge.feet([...decks, ...spread(places.filter(p => fixed.has(p)), Math.min(gap, 1.4))]), skies: edge.skies };
  }, { inside, taken, fine, from, gap });
  const { spots } = land, none = () => ({ views: 0, hole: [], behind: [], bare: [], out: [] }), seen = none();
  const look = async (spots, yaws, pitches, o, to = seen) => { for (let i = 0; i < spots.length; i += MANY) { const r = await page.run((...a) => edge.look(...a), spots.slice(i, i + MANY), yaws, pitches, o); to.views += r.views; for (const k of ['hole', 'behind', 'bare', 'out']) to[k].push(...r[k]); } return to; };
  /** When something is wrong, leave behind the pictures it was judged by. */
  const save = async (name, list, sky = false) => {
    if (!list.length) return;
    const dir = mkdtempSync(join(tmpdir(), 'edges-'));
    for (const w of list.slice(0, 4)) {
      const file = join(dir, `${name} ${place(w).replaceAll(',', ' ')}`), url = await page.run((w, sky) => edge.picture(w, sky), w, sky);
      writeFileSync(`${file} judged.png`, Buffer.from(url.split(',')[1], 'base64'));
      await page.run(w => edge.show(w), w); await page.shot(`${file}.png`);
    }
    ok.note(`pictures: ${dir} (magenta: sky, green: bare ground, red: the back of a wall)`);
  };
  await look(spots, turn(yaws), pitches, { closed, lens });
  if (land.endless) ok(`${what}: it ends somewhere`, false, `after ${land.reached} places one still gets further: there is no wall round it`);
  if (inside) ok(`${what}: nobody leaves it${doors ? ` but by ${doors}` : ''}`, !land.leaks.length, land.leaks.length ? `${land.leaks.length} ways out: ` + land.leaks.slice(0, 5).join('; ') : `${land.reached} places reached`);
  land.feet = land.feet.filter(p => !rim.some(([x, y, z]) => Math.hypot(p.x - x, p.y - y, p.z - z) < .4));
  ok(`${what}: he always stands on something`, !land.feet.length, land.feet.slice(0, 6).map(p => [p.x, p.y, p.z].map(v => v.toFixed(1)).join()).join('; '));
  ok(`${what}: ${closed ? 'no holes' : 'the ground never ends'}`, !seen.hole.length, show(seen.hole) || `${spots.length} places, ${seen.views} views`);
  await save('hole', seen.hole);
  if (seen.bare.length || !closed && !land.skies.length) { ok(`${what}: and has no gaps`, !seen.bare.length, show(seen.bare)); await save('gap', seen.bare); }
  if (walls) { ok(`${what}: no wall is seen from behind`, !seen.behind.length, show(seen.behind)); await save('behind', seen.behind); }
  if (lens) { ok(`${what}: the lens never leaves it`, !seen.out.length, show(seen.out)); await save('out', seen.out); }
  if (land.skies.length) { const r = await look(spots.filter((_, i) => i % 24 === 0), turn(10), [-.42, .1], { sky: true }, none()); ok(`${what}: the sky has no gaps`, !r.hole.length, show(r.hole)); await save('sky', r.hole, true); }

  /* ---------- What it costs ---------- */
  /* As a computer without a graphics card has it, for that is what the limits are for: there whatever falls between the dots is left out (src/engine/samples.js), also when this check runs with a card. */
  const card = await page.run(async () => { const { soft } = await import('/src/engine/samples.js'), was = soft.on; soft.on = true; return was; });
  const some = await page.run(async (spots, gap) => (await import('/tools/reach.mjs')).spread(spots, gap), spots, gap * 1.4), most = { calls: { n: 0 }, triangles: { n: 0 } };
  for (let i = 0; i < some.length; i += MANY) { const r = await page.run((l, y) => edge.weigh(l, y), some.slice(i, i + MANY), turn(yaws)); for (const k in most) if (r[k].n > most[k].n) most[k] = r[k]; }
  const from_ = w => `, from ${[w.x, w.y, w.z].map(v => v.toFixed(1)).join()} looking ${deg(w.yaw)}°`;
  await page.run(async was => { (await import('/src/engine/samples.js')).soft.on = was; return 1; }, card);
  ok(`${what}: objects in the heaviest view`, most.calls.n <= LIMIT.calls, `${most.calls.n} of ${LIMIT.calls}`);
  ok(`${what}: triangles in the heaviest view`, most.triangles.n <= corners, `${most.triangles.n} of ${corners}${from_(most.triangles)}`);
  ok(`${what}: its pictures`, ...pictures(await page.run(() => edge.pictures()), memory));
  ok.note(`${what} took ${((Date.now() - began) / 1000).toFixed(0)} s`);
}

/* A picture has at most as many dots as 128 × 128 (atlas() in paint.js complains otherwise). Packed sheets, the sky, the map of light and what is written on things and floors may be larger (docs/tech.md). */
/* The town stores one byte per quarter metre of the 200 × 120 m sun projection, including the clock tower. */
const SIZES = [[/^town light$/, 800, 480], [/^(far )?sky$/, 1536, 192], [/^sheet$/, 256, 1024], [/^light$/, 320, 160], [/ shade$/, 384, 384], [/^(writing|floor letters)$/, 1024, 1024]];
/** list: { name, w, h, mb } each. → what ok() wants to know */
function pictures(list, most = LIMIT.memory) {
  const big = list.filter(t => { const [, w, h] = SIZES.find(([name]) => name.test(t.name)) ?? []; return w ? t.w > w || t.h > h : t.w * t.h > 128 * 128; }), mb = list.reduce((s, t) => s + t.mb, 0);
  return [!big.length && mb <= most, `${list.length}, ${mb.toFixed(1)} of ${most} MB` + (big.length ? '. Too big: ' + big.map(t => `${t.name || 'no name'} ${t.w}×${t.h}`).join(', ') : '')];
}

/* The player that a script holds in its hands: p.go, p.use, p.read … What each word does is written in tools/play.mjs.
   hands.mjs presses, page.js stands beside the game and lets its time go by, path.js finds the way, words.js writes it down. */
import { inspect } from 'node:util';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { sleep } from '../../browser.mjs';
import { takeClock } from './clock.js';
import { Stop, createHands } from './hands.mjs';
import { lines, picture } from './words.js';

const DT = 1 / 60, DEG = Math.PI / 180, HARMLESS = /AudioContext was not allowed|GPU stall|GL Driver/;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), r1 = v => +v.toFixed(1);

/** chrome, url: from browser.mjs. folder: where pictures go. tell(text): one line of the diary.
    slow: a weak computer in real time. seed: for Math.random. options: whatever else stood on the command line. */
export async function createPlayer(chrome, url, { folder = '.', phone = false, slow = false, seed = 1, options = {}, tell = console.log } = {}) {
  const page = await chrome.page(url, slow ? {} : { before: `(${takeClock})(window, ${seed})` });
  const kit = (name, ...args) => page.run(`play.${name}(${args.map(a => JSON.stringify(a) ?? 'undefined').join()})`), now = () => kit('now'), pass = secs => kit('pass', secs);
  const heard = [], goals = [];   /* every line, question and message so far, and every goal the game has set */
  let read = 0, moving = false, logs = 0, errors = 0, bad = 0, drawn = null;   /* read: how many of them p.read() has given. moving: p.travel() is on its way */

  /* ---------- Starting the page ---------- */
  async function open() {
    for (const end = Date.now() + 60000; ; await sleep(40)) {
      if (await page.run('!!window.game && document.fonts.status === "loaded"').catch(() => false)) break;
      const wrong = page.logs.slice(logs).filter(l => /^(error|log): /.test(l) && !HARMLESS.test(l));
      if (!wrong.length && Date.now() < end) continue;
      await sleep(1500);
      if (await page.run('!!window.game').catch(() => false)) break;
      throw new Stop(`The game does not start.\n${wrong.join('\n') || 'It says nothing about why.'}\nIf that file is not yours, somebody is in the middle of changing it: wait a minute and try again.`);
    }
    await page.run(`import('/tools/play/kit/page.js').then(m => { window.play = m.watch(game, { slow: ${slow} }); })`);
    await pass(.6);   /* the curtain */
  }
  await open();
  const hands = await createHands({ page, phone, kit, pass });

  /** Turns the camera. false: it does not let itself be turned, or not that far. */
  async function face(yaw, pitch) {
    let s = await now(), still = 0;
    for (let i = 0; i < 12; i++) {
      const right = -wrap(yaw - s.yaw), down = pitch === undefined ? 0 : pitch - s.pitch;
      if (Math.abs(right) < .006 && Math.abs(down) < .01) return true;
      await hands.turn(right, down, s);
      await pass(slow ? .06 : DT);
      const t = await now();
      if (Math.abs(wrap(t.yaw - s.yaw)) + Math.abs(t.pitch - s.pitch) < .002) { if (++still > 1) break; } else still = 0;
      s = t;
    }
    return Math.abs(wrap(yaw - s.yaw)) < .03 && (pitch === undefined || Math.abs(pitch - s.pitch) < .03);
  }

  /* ---------- Walking ---------- */
  const question = a => `${a?.who || 'somebody'} asks «${a?.text ?? ''}» and waits: ${(a?.options ?? []).map((o, i) => `${i + 1}) ${o}`).join('  ')}. Answer with p.choose(1).`;
  /** The player can only walk while playing: doors have to open and scenes have to end first. */
  async function ready() {
    for (let hung = false; ;) {
      const s = await now();
      if (s.mode === 'title') throw new Stop('the start screen is still there: p.begin() comes first');
      if (s.mode === 'menu') throw new Stop(`the menu is open: p.key('Escape') closes it`);
      if (s.asking) throw new Stop(question(s.asked));
      if (s.mode === 'travel') await kit('arrive');
      else if (s.mode === 'scene') await listen();
      else if (s.waiting) { await pass(.25); if ((await now()).waiting) await hands.act(); await pass(.1); }   /* a line that is still there comes before anything else */
      else if (s.up && !hung) { hung = true; await kit('down'); }   /* nobody walks in the air. Once: a place may let it hang there */
      else return s;
    }
  }
  let going = false;
  const rest = async () => { going = false; await hands.stop(); for (let i = 0; i < 20 && (await now()).speed > .05; i++) await pass(.05); };
  /** Pushes in a direction of the world, whichever way the camera looks. */
  const push = async (yaw, s) => { going = true; const t = wrap(yaw - s.yaw); await hands.walk(-Math.sin(t), Math.cos(t)); };

  /** One straight line. how.fixed: the camera cannot be turned, so there are eight directions, and they have to be corrected often. */
  async function stretch(to, last, how) {
    let r = { leaning: [] };
    for (let i = 0, idle = 0, best = Infinity; idle < 12 && i < 400; i++) {
      const s = await now(), d = Math.hypot(to.x - s.x, to.z - s.z), yaw = Math.atan2(to.x - s.x, to.z - s.z);
      const corner = Math.abs(wrap(yaw - s.yaw)) > .4;
      if (!how.fixed && (corner || !phone || !going)) {
        if (corner && going) { going = false; await hands.stop(); }   /* or it runs on where it looked before, for as long as the turn takes */
        if (!await face(yaw)) how.fixed = true;
      }
      await push(yaw, await now());
      if (d < best - .05) { best = d; idle = 0; } else idle++;
      r = await kit('walk', to, last, how.fixed && !phone ? .08 : 30);
      if (r.how === 'turn' || r.how === 'on') continue;
      if (r.how !== 'there' || last) await rest();
      return r;
    }
    await rest();
    return { how: 'stuck', leaning: r.leaning };
  }
  async function hop(leg, how) {
    const { dx, dz, secs } = leg.jump, yaw = Math.atan2(dx, dz);
    if (!how.fixed && !await face(yaw)) how.fixed = true;
    await push(yaw, await now());
    if (secs) await pass(secs);
    await hands.jump(); await kit('land'); await rest();
  }

  /** In another place, and nobody meant to go there. */
  const strayed = (was, goal, s) => new Stop(`walked out of ${was} on the way to ${typeof goal === 'string' ? `«${goal}»` : `${r1(goal.x)}, ${r1(goal.z)}`}${s.gone?.name === was ? `, at ${r1(s.gone.x)}, ${r1(s.gone.z)}` : ''}, and is in ${s.name} now. To leave on purpose, p.go(…) right into the way out, or p.travel(…)`);

  /** goal: { x, z } or the name of a spot. near: metres, or for a spot the part of its reach.
      moved: the place took the pigeon away and has put it down here. On the way to a point that is the end: whoever steps on a plate that
      throws him over the pit has done what he came for, and must not walk back. On the way to a spot it goes on from there. */
  async function toward(goal, near) {
    const from = await ready(), how = { fixed: !!p.still };
    let length = 0, why = '', moves = 0;
    await kit('mark');
    const bad = [];   /* corners that did not work: the next way keeps clear of them */
    for (let tries = 0; tries < 16; tries++) {
      const s = await ready(); let way = await kit('plan', goal, near, bad);
      for (let i = 0; way.off && i < 15; i++) { await pass(.1); way = await kit('plan', goal, near, bad); }   /* whoever has just spoken answers again after a moment */
      if (s.name !== from.name) throw strayed(from.name, goal, s);
      if (!way.legs) throw new Stop(why ? `${why}. From there, ${way.why}` : way.why);
      let r = { how: 'there' }, at = null;
      for (const [i, leg] of way.legs.entries()) {
        const a = await now();
        at = leg;
        if (leg.jump) { await hop(leg, how); r = { how: 'jumped' }; }
        else r = await stretch(leg, i === way.legs.length - 1 || !!way.legs[i + 1].jump, how);
        const b = await now(), end = b.name === a.name ? b.taken ?? b : b.gone ?? a;
        length += Math.hypot(end.x - a.x, end.z - a.z);
        if (b.taken) break;
        if (leg.jump && b.name === a.name && Math.abs(b.y - leg.y) > .1) why = `jumped at ${r1(a.x)}, ${r1(a.z)} but did not land where it wanted (${r1(leg.x)}, ${r1(leg.z)}, ${r1(leg.y)} m up)`;
        if (r.how !== 'there') break;   /* and look for the way again from where it is now */
      }
      let b = await now();
      const { taken } = b;
      if (taken) { going = false; await hands.stop(); await kit('down'); b = await now(); }
      if (b.name !== from.name || b.mode === 'travel') {
        await kit('arrive');
        const t = await now(), { gone } = t;
        /* Right into the way out, or onto something that takes you elsewhere: that was the point of it. */
        if (typeof goal === 'string' || !way.out && !(gone && Math.hypot(gone.x - goal.x, gone.z - goal.z) < near + .5)) throw strayed(from.name, goal, t);
        return { ...t, length, left: true };
      }
      if (taken) {
        if (typeof goal !== 'string') return { ...b, length, moved: true };
        if (++moves > 5) throw new Stop(`the place moved him away from «${goal}» again and again, the last time to ${r1(b.x)}, ${r1(b.z)}`);
        await kit('mark'); continue;
      }
      if (r.how === 'there' || b.spot && b.spot === goal) return { ...b, length };   /* whoever keeps him off, but answers already, is reached */
      if (r.how === 'stuck') {
        why = `stuck at ${r1(b.x)}, ${r1(b.z)}, ${r.leaning.length ? `against ${r.leaning.map(l => `«${l}»`).join(' and ')}` : 'although nothing solid touches the pigeon (is it frozen, or does a panel take the keys?)'}`;
        bad.push({ x: at.x, z: at.z, r: Math.max(.1, Math.min(.4, Math.hypot(at.x - b.x, at.z - b.z) - .02)) });
        if (bad.length > 5) throw new Stop(why);
      }
    }
    throw new Stop(why || 'something stopped it again and again on the way');
  }

  /** Presses E until the spot has noticed. The first press may only finish a sentence. */
  async function press(id) {
    for (let i = 0; i < 4; i++) {
      const s = await now();
      await kit('used');
      await hands.act(); await pass(.1);
      if (await page.run('game.hero.doing') === 'peck') await pass(.4);   /* it happens when the beak hits */
      const used = await kit('used');
      if (used && used !== id) throw new Stop(`E used «${used}» instead of «${id}»`);
      if (used || !s.saying) break;
    }
    if ((await now()).mode === 'travel') await kit('arrive');
  }

  /* ---------- Listening ---------- */
  /** Goes on until nobody talks or somebody asks. In a scene it presses E, as a player does. Elsewhere it waits, because there E would use the same thing again. */
  async function listen(limit = 240) {
    const began = (await now()).time;
    for (let quiet = 0; ;) {
      const s = await now();
      if (s.asking || s.mode === 'menu' || s.mode === 'title') return s;
      if (s.time - began > limit) throw new Stop(`this has been going on for ${limit} s: does the scene ever end?`);
      if (s.mode === 'travel') await kit('arrive');
      else if (s.waiting || s.saying && s.mode === 'scene' && !s.bars?.skip) { quiet = 0; await pass(.25); if ((await now()).saying) await hands.act(); await pass(.1); }
      else if (s.saying || s.mode === 'scene') { quiet = 0; await kit('next', 2); }
      /* A scene without bars may still be on its way to the next line. One that never ends is part of the place. */
      else if ((quiet += .1) > (s.scenes ? 4 : .45)) return s;
      else await pass(.1);
    }
  }

  /* ---------- The diary ---------- */
  async function diary(head) {
    const { time = 0, frames = 0, secs = 0, list = [] } = await kit('news').catch(() => ({}));
    if (head) tell(`${time.toFixed(1).padStart(7)} s  ${head}${slow && secs > .5 ? `   ${Math.round(frames / secs)} fps` : ''}`);
    for (const n of list) {
      if (['line', 'ask', 'toast'].includes(n.kind)) heard.push(n);
      if (n.kind === 'goal') goals.push(n);
      if (n.kind === 'place' && moving) { read = heard.length; moving = false; }   /* what the old place said is over */
      tell('           ' + (n.kind === 'place' ? `→ ${n.name}` : n.kind === 'game' ? `* ${n.what} ${n.text}` : lines([n]).replace(/\n/g, '\n           ')));
    }
    for (const l of page.logs.slice(logs)) if (!HARMLESS.test(l)) { if (/^error/.test(l)) errors++; tell(`           ! ${l}`); }
    logs = page.logs.length;
  }

  const p = { page, options, phone, slow, folder }, show = a => typeof a === 'function' ? '…' : typeof a === 'string' ? a : inspect(a, { breakLength: Infinity }).replace(/\d+\.\d{3,}/g, v => +(+v).toFixed(2));
  let busy = null, last = null, count = 0;
  /** Adds a word. What work(note, …args) returns goes to the script, what it tells note() to the diary. */
  const word = (name, work) => {
    p[name] = async (...args) => {
      const where = (new Error().stack.split('\n').find(l => options.script && l.includes(options.script))?.match(/:(\d+):\d+\)?$/) ?? [])[1];
      if (busy) throw new Stop(`p.${name}${where ? ` in line ${where}` : ''} began before p.${busy.name} had ended: an await is missing`);
      const me = busy = last = { name, args: args.map(show).join(', ').replace(/\s+/g, ' '), where, n: ++count };
      if (me.args.length > 160) me.args = me.args.slice(0, 157) + '…';
      let note = '';
      try {
        const r = await work(n => { note = n; }, ...args);
        await diary(`${(name + ' ' + me.args).trimEnd().padEnd(24)} ${note}`.trimEnd());
        return r;
      } catch (e) { e.step ??= me; throw e; } finally { busy = null; }
    };
  };

  /* ---------- Words ---------- */
  async function begin() {
    /* Whoever has played is offered to go on where he was. Into the yard is the smaller button beside it. */
    await hands.press(await page.run(`!!document.querySelector('.title .anew:not([hidden])')`) ? '.title .anew' : '.title .go');
    /* A click on the button also catches the mouse, as it does for a player. The browser needs a moment. */
    if (!phone) for (let i = 0; i < 40 && !(await now()).locked; i++) await sleep(25);
    await pass(1.7);
  }
  const here = async () => { const s = await now(); return `${s.name}, at ${r1(s.x)}, ${r1(s.z)}`; };
  word('begin', async note => {
    if ((await now()).mode !== 'title') throw new Stop('the game has already begun');
    await begin(); note(await here());
  });
  word('travel', async (note, name, from) => {
    if ((await now()).mode === 'title') await begin();
    await ready();
    const said = page.logs.length;
    moving = true;
    await page.run(`void game.travel(${JSON.stringify(name)}, ${JSON.stringify(from) ?? 'undefined'})`);
    await kit('arrive');
    if ((await now()).name !== name) throw new Stop(`${name} did not open, the player is in ${await here()}.\n${page.logs.slice(said).join('\n')}`);
    note(await here());
  });
  word('warp', async (note, x, z, yaw) => { await ready(); await kit('warp', x, z, yaw === undefined ? undefined : yaw * DEG); await pass(.1); note(await here()); });
  word('go', async (note, x, z, { near = .3 } = {}) => {
    const s = await toward({ x, z }, near); note(`${r1(s.length)} m${s.left ? `, and into ${s.name}` : s.moved ? `, then the place moved him to ${r1(s.x)}, ${r1(s.z)}` : ''}`);
    const at = { x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2) };
    return { place: s.name, ...at, moved: s.moved ? at : null };
  });
  word('use', async (note, id) => {
    if ((await ready()).spot === id) { note(`«${(await kit('look')).prompt ?? ''}»`); return press(id); }   /* it is offered already: nobody walks then */
    for (const near of [.75, .5, .25]) {
      const { name } = await toward(id, near);
      for (let i = 0; i < 6; i++) {
        const s = await ready();
        if (s.name !== name) throw strayed(name, id, s);
        if (s.spot === id) { note(`«${(await kit('look')).prompt ?? ''}»`); return press(id); }
        /* Turn to it, a step closer each time. */
        const a = await kit('towards', id);
        if (a === null) break;
        if (!phone && !p.still) await face(a);
        await push(a, await now()); await pass(.13); await rest();
      }
    }
    const s = await now(), look = await kit('look'), it = [...look.near, ...look.far].find(o => o.id === id);
    throw new Stop(`stands ${it?.away} m from «${id}» and looks at it, but what the game offers is ${s.spot ? `«${s.spot}»` : 'nothing'}`);
  });
  word('read', async () => {
    const { asking, asked } = await listen();
    await diary();
    const list = heard.slice(read).filter(n => n.kind !== 'ask' || !asking || n.nr !== asked.nr);
    read = heard.length;
    return Object.assign(Lines.from(list), { ask: asking ? asked : null });
  });
  word('choose', async (note, which) => {
    const { asking, asked } = await now();
    if (!asking) throw new Stop('nobody is asking anything');
    const { options } = asked, i = typeof which === 'number' ? which - 1 : options.findIndex(o => o.includes(which));
    if (!options[i]) throw new Stop(`there is no answer ${inspect(which)} (they are counted from 1): ${options.map((o, i) => `${i + 1}) ${o}`).join('  ')}`);
    note(`«${options[i]}»`);
    for (let i = 0; i < 100 && (await now()).typing; i++) await pass(.1);   /* the answers come in after the last letter of the question */
    await pass(.4);   /* nobody answers before he has read it, and the game does not let him */
    for (let k = 0; k < 4; k++) { await hands.choose(i); await pass(.2); const t = await now(); if (!t.asking || t.asked?.nr !== asked.nr) return options[i]; }
    throw new Stop('pressed it, but the question is still there');
  });
  word('skip', async () => { if (!(await now()).bars?.skip) throw new Stop('there is no scene that can be skipped: only one that has been seen before can'); await hands.act(); await pass(.3); });
  word('jump', async () => { await hands.jump(); await kit('land'); });
  word('act', async note => { const { spot } = await now(); await hands.act(); await pass(.1); note(spot ? `at «${spot}»` : ''); });
  word('walk', async (note, right, ahead, secs = .5) => { going = true; await hands.walk(right, ahead); await pass(secs); await rest(); note(await here()); });
  word('key', (note, code, secs) => hands.key(code, secs));
  word('down', (note, code) => { noKeys(); return page.down(code); });
  word('up', (note, code) => { noKeys(); return page.up(code); });
  const noKeys = () => { if (phone) throw new Stop('a phone has no keys to hold down. p.walk(…) and p.drag(…) work on both'); };
  word('type', async (note, text) => { await page.send('Input.insertText', { text }); await pass(DT * 2); });
  word('click', (note, what) => hands.press(what));
  word('drag', (note, what, to) => hands.drag(what, to));
  const settle = () => pass(.4);   /* up and down the camera follows with a delay */
  const stiff = 'the camera does not turn that far';
  word('turn', async (note, right = 0, down = 0) => { const s = await now(); if (!await face(s.yaw - right * DEG, down ? s.pitch + down * DEG : undefined)) note(stiff); await settle(); });
  word('look', async (note, yaw, pitch) => { if (!await face(yaw * DEG, pitch === undefined ? undefined : pitch * DEG)) note(stiff); await settle(); });
  word('aim', async (note, x, z, y) => {
    const s = await now();
    if (!await face(Math.atan2(x - s.x, z - s.z))) note(stiff);
    if (y !== undefined) for (let i = 0; i < 6; i++) { const off = await kit('above', x, y, z), t = await now(); if (Math.abs(off) < .01 || !await face(t.yaw, t.pitch + off)) break; await settle(); }
  });
  word('wait', (note, secs) => pass(secs));
  word('until', async (note, code, secs = 10) => {
    for (let t = 0; ; t += .1) { if (await page.run(code)) return void note(`after ${r1(t)} s`); if (t > secs) throw new Stop(`it did not happen in ${secs} s: ${code}`); await pass(.1); }
  });
  word('shot', async (note, name) => {
    const { calls, triangles } = drawn = await kit('paint'), file = join(folder, name + (/\.(png|jpg)$/.test(name) ? '' : '.png'));
    await page.shot(file);
    note(`${file}   ${calls} objects, ${triangles} triangles${calls > 300 || triangles > 30000 ? '   TOO MANY (docs/rules.md: 300 and 30000)' : ''}`);
    return file;
  });
  word('state', async () => new State(await kit('look')));
  word('run', async (note, code, ...args) => page.run(code, ...args));
  /** The only word that needs no await. */
  p.ok = (label, good, detail = '') => { if (!good) bad++; tell(`${good ? '       ok  ' : '     FAIL  '}${label}${detail === '' ? '' : `: ${detail}`}`); };

  /* ---------- Progress ---------- */
  const store = `import('/src/game/save.js').then(m => m.save)`;
  word('save', async (note, file) => { const to = resolve(folder, file); await writeFile(to, await page.run(`${store}.then(s => s.text())`)); note(to); });
  word('load', async (note, file) => {
    const text = await readFile(resolve(file), 'utf8'), r = await page.run(`${store}.then(s => { s.reset(); return s.merge(${JSON.stringify(text)}); })`);
    if (!r.ok) throw new Stop(`${file}: ${r.error}`);
    await again(); note(r.summary);
  });
  word('reload', () => again());
  async function again() {
    await hands.stop(); going = false;
    await diary(); read = heard.length;
    await page.run(`${store}.then(s => { s.keep(); window.play = null; dispatchEvent(new Event('pagehide')); }).catch(() => {})`);
    logs = page.logs.length;
    await page.run('window.game = null');   /* so that open() waits for the new one */
    await page.send('Page.reload'); await sleep(100); await open();
  }

  Object.defineProperties(p, { heard: { value: heard }, goals: { value: goals }, picture: { get: () => drawn }, last: { get: () => last }, busy: { get: () => busy }, faults: { get: () => ({ errors, bad }) }, diary: { value: diary } });
  return p;
}

/** What p.read() gives: a list of { who, text }, and ask: { who, text, options } if somebody is waiting for an answer. */
class Lines extends Array {
  static get [Symbol.species]() { return Array; }
  [inspect.custom]() { return [lines(this), this.ask && lines([{ kind: 'ask', ...this.ask }])].filter(Boolean).join('\n') || '(nobody said anything)'; }
}
class State {
  constructor(o) { Object.assign(this, o); }
  [inspect.custom]() { return picture(this); }
}

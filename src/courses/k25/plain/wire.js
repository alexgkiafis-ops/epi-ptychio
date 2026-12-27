/* The desk sends once, then lets him try trains without changing the telegram.
   The telegraph and the four lines with the boards (docs/places/plain.md, 2.3; every word: docs/script-plain.md). The Mountain asks which trains the station lets in, and reads no drawing, only a, b
   and some signs. What the signs mean he finds out with his feet: four lines, each with its board and its little engine, and every letter he walks over is a wagon of its train (land/rails.js).
   Then he writes, and what he writes lies on the fifth line as rails at once, to be walked like the other four as soon as it can be read (the user, 26/12/2026: «the a*b* is not working»). The answer comes back on the ribbon: the shortest train on which he is wrong, and the fifth line shows how his own
   expression makes it, or where it gets stuck. What there is to know about that without a picture: wire-text.js.

   How it goes, all of it from mem: the arm for the Mountain has been red from the first picture on, and its question has hung on the wall since yesterday. As soon as the train is in, Lena says so where she
   stands, and runs (mem.lena 1) · at the telegraph she says what the Mountain wants and how far she has got with it, train by train, and asks whether he knows the signs (mem.lena 2, mem.known) · the small
   lines, first the one with a*, because that is the answer to a list that does not end, then the others in any order (mem.signs, mem.star). One may walk them from the first minute on, but nobody explains
   and nothing counts before · he writes even during a reply (mem.board), and sends each correction once (mem.lastTry, mem.tries) until it is right (mem.sent). The bell rings when an answer comes, and only then. The wall keeps the final answer. The desk clears it when he begins another example, and the explanation continues beside the speaker · Lena goes to the platform with the paper.
   The four lines lie two by two, so that each has its train right behind it and nothing of another one before it. While he is on any of the five nobody walks beside him there: apart(), posts(). guide() lets the rails take his feet (land/along.js). Whoever only stops on them is free.
   A train that comes to the end is answered by itself, every time (land/rails.js). Then somebody may say something to it, once: grandma what the sign does (tells() of wire-text.js), and at the fifth line Lena
   what the station says to such a train (sees()). It is said to that train: if he goes back with it, or it rolls off, before she has begun, it is not said, and a remark goes when the next one is there.
   An explanation once begun stays while he walks the line. If he leaves it unread she explains again before any remark. */
import { parse } from '../../../theory/regex.js';
import { createRails, guide } from '../land/rails.js';
import { picture } from '../land/track.js';
import { JUN21_1A } from '../sheets/abb.js';
import { GOAL, keepText, lets } from './play.js';
import { free } from '../../../people/steer.js';
import { SHORT, SIGNS, examples, half, hint, may, next, reply, sees, tells, tidy } from './wire-text.js';

/** x, z: where its > lies. tilt: how steeply its lens looks down, if not as usual. deep: so many metres more before it are in its picture. The crane of the station turns right behind whoever reads the first one: its lens stands over the line and not in the crane. */
export const YARD = [{ sign: 'ba', x: 24, z: -4.2, tilt: 1.2, deep: 1.9 }, { sign: 'a ∪ b', x: 36.4, z: -3, deep: 1.9 }, { sign: 'a*', x: 24, z: -13.6 }, { sign: '(ba)*', x: 35.6, z: -13.6 }], FIFTH = { x: 23.4, z: -24.4, fit: 17.4, tall: 6.4, least: 0 };
/** What a sign means is a lesson, and is owed until it has been read (createLessons). Its name. The keys of tells() that carry one. */
export const rail = (sign, word) => `rail-${sign.replace(/ /g, '')}-${word ? 'word' : 'empty'}`; const TEACHES = ['sign', 'with', 'without'];
const STAR = 2, star = sign => sign.includes('*'), spaced = text => text.replace(/∪/g, ' ∪ ');   /* STAR: which of them is a* */
const lies = (w, h) => w > h && h < 480;   /* a phone on its side */
/* What one is shown while somebody speaks of it: the arms that say whether a train may come and leave, and the four lines with their boards, from so high up that the crane is before none of them. */
export const ARM = { from: { x: 22, y: 3.2, z: 8.8 }, at: { x: 25.7, y: 5.5, z: 5.6 }, across: 4.5 }, ARMS = { from: { x: 22.6, y: 4, z: 12.6 }, at: { x: 25.9, y: 5.9, z: 5.6 }, across: 5.4 };   /* ARMS: both, the green one and the red one */
export const FOUR = (w, h) => ({ from: { x: 34, y: 22, z: lies(w, h) ? 2.4 : 1 }, at: { x: 34, y: 1, z: lies(w, h) ? -6.2 : -7.6 }, across: 24 });
/* While Lena gives him her paper: from inside the row of lamps, for from outside it one of them stands before somebody. He is at her side: across the platform. He stands south of her: along it, with the train and the station. */
export const PAPER = [{ from: { x: 31.8, y: 4.1, z: 10.1 }, at: { x: 31.55, y: 2.2, z: 7.8 }, across: 4.3 }, { from: { x: 27.1, y: 3.7, z: 8.5 }, at: { x: 32, y: 2.1, z: 7.6 }, across: 4.6 }];
const KEYS = { KeyA: 'a', KeyB: 'b', KeyU: '∪', Digit8: '*', NumpadMultiply: '*', Digit9: '(', Digit0: ')' }, SHOWN = { a: 'KeyA', b: 'KeyB', '∪': 'KeyU', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0' };

export function createWire(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: L, keep, tell, ask, act, film, exam, lay, near, panel, busy, talking, pause } = ctx, SAY = L.WIRE;
  const signs = () => mem.signs ?? [], all = () => signs().length === YARD.length, starred = () => signs().some(star), asked = () => (mem.lena ?? 0) > 1;
  let mine = false, called = false, asking = false, heard = 0;   /* called: Lena says, or has said, that he is to come there. heard: how much of what the Mountain wants she has said */

  /* ================ The four lines ================ */
  let line = null, last = null;   /* line: the one he is at. last: where she stood when he had tried them all, and has gone on from there by herself (people()) */
  /** Since he has entered the place, for each line: the words that have come to its end, and what she has said there. */
  let told = [];
  const speaks = () => talking() ? about ? 'now' : 'else' : about ? 'soon' : null;
  const yard = YARD.map(({ sign, x, z }, i) => lay(createRails(game, parse(sign), { id: `line-${i}`, x, z, y: 1, sign: { y: 3 }, halts: () => owes(i) === 'round' && !yard[i].reading?.word, speaks, on: { end: e => ended(i, e) } }), `line-${i}`));
  /* Whoever watches stands to the right of the end, on the side of the reader, and so far to the right that he does not run into her when he steps down from it (a screen held upright has no room for that): there she hides neither a plate nor a wagon that is just being read, and is in the picture. aside: so much further down, where two
     stand. She never comes over the rails he runs on: from the south along the lower edge of the line, from the north round its nearer end, and there behind the train with its board. She runs, and sets off while he is
     still on his way to the >: she has to be there before he is. */
  const post = (r, w, aside = 0) => {
    const { x, z } = r.where({ end: true }), p = { x: x + (innerWidth > innerHeight ? 1.9 : 1.2) - aside * .2, y: 1, z: z + 2.4 + aside, yaw: 0, run: true, watch: d => near(h, p, 11 + d), get way() {
      const { x0, z0, z1 } = r.box, open = (x, z) => free(room.world, x, z, w.r, 1, w.tall), up = z0 - (r === five ? 3 : 3.6), low = [1.5, 1, .6].map(d => z1 + d).find(z => open(x0 - .9, z) && open(p.x, z)) ?? z1 + .6, past = [2.2, 3, 3.6, 4.2, 4.8].map(d => x + d).find(x => [up, (up + z) / 2, z - .7, z, z + .7, p.z].every(z => open(x, z)));   /* round the buffer, and whatever stands beside it */
      const far = way => [...way, [p.x, p.z]].reduce(([l, ax, az], [x, z]) => [l + Math.hypot(x - ax, z - az), x, z], [0, w.x, w.z])[0];
      const ways = w.z < z - .6 ? [[[x0 - .9, Math.min(w.z, z)], [x0 - .9, low], [p.x, low]], ...past ? [[[Math.min(Math.max(w.x, x0), past), up], [past, up], [past, p.z]]] : []] : [w.x < p.x - 1.5 ? [[Math.max(w.x, x0), low], [p.x, low]] : []];
      return (ways.filter(w => w.every(q => open(...q))).sort((a, b) => far(a) - far(b))[0] ?? ways.at(-1)).map(([x, z]) => ({ x, z }));
    } };
    return p;
  }, hers = { r: null, at: null }, awaits = r => { if (hers.r !== r) Object.assign(hers, { r, at: post(r, WHO.granny, r === five ? 1.5 : 0) }); return hers.at; };
  const ahead = () => { const r = tries() ? toTry() : null; return r && near(h, r.where({ start: true }), hers.r === r ? 12 : 9) ? r : null; };
  const gran = () => {
    if (line !== null) return awaits(yard[line]);
    if (on5() && (hers.r === five || WHO.granny.z > FIFTH.z)) return awaits(five);   /* the telegraph is on the other side of it */
    if (writing || sending || !mem.sent && near(h, P.telegraph, 4)) return P.granny.wire;
    if (all() && !mem.sent) return last && !near(h, P.granny.wire, 11) ? last : P.granny.wire;
    const r = ahead(); if (r) return awaits(r);
    hers.r = null; return 'beside';
  };
  const views = yard.map((r, i) => (w, h) => r.view(w, h, YARD[i].tilt, YARD[i].deep));
  /* trains: how many have come to an end so far, on any line. about: the one that somebody speaks to, or is about to, or 0. remark: what is on the screen now goes when the next one comes */
  let trains = 0, about = 0, remark = false;
  ctx.lessons.add('lena', { call: SAY.call });
  ctx.lessons.moment('call', { views: { red: ARMS }, directions: ['desk'] });
  /* Only his own example at the buffer can illustrate a sign. Let the train answer first. */
  for (const [i, r] of yard.entries()) for (const w of ['a', '']) {
    const sign = YARD[i].sign, id = rail(sign, w);
    ctx.lessons.add('granny', { [id]: SAY.signs[sign](w) });
    ctx.lessons.moment(id, { near: () => r.inside(h.x, h.z, .8), when: () => !about && !r.reads && r.reading?.over && !!w === !!r.wagons });
  }
  /** She says it to the train that has just come to the end of r, as soon as it has been read and she is there: list as from tells(). far: from further away nobody says anything. lesson: what the list teaches. A new train gets its own words. */
  async function remarks(r, who, list, { far = Infinity, shows, lesson = null } = {}) {
    const mine = ++trains, stands = () => mine === trains && !!r.reading?.over; if (remark) game.ui.hush();
    if (!list.length) return;
    about = mine;
    try {
      for (let t = 0; t < 4 && stands() && (r.reads || !near(WHO[who], h, 6)); t += .1) await pause(.1);   /* she is on her way there */
      const rest = lesson ? list.filter(l => !TEACHES.includes(l.key)) : list;
      if (lesson && stands()) {
        /* A second train can arrive while she speaks. Reserve the explanation until he reads it or leaves. */
        const teaching = list.filter(l => TEACHES.includes(l.key));
        let begun = false;
        const read = await ctx.lessons.read(lesson, { still: () => begun || stands(), before() {
          begun = true; remark = false; arrives(r, WHO[who]); for (const l of teaching) l.said();
        } });
        if (read === false) for (const l of teaching) l.said(false);
      }
      if (rest.length && stands() && near(WHO[who], h, far)) await tell(who, rest.map(l => l.text), { shows, still: stands, between: n => { remark = !rest[n].stays; rest[n].said?.(); } });
    } finally { if (about === mine) { about = 0; remark = false; } }
  }
  /** Even a late arrival comes up to the track on foot. */
  const arrives = (r, w) => { if (near(w, h, 9)) return; const p = post(r, w); ctx.walks.send(w, p); };
  async function ended(i, { word, news }) {
    if (!asked() || !news) return;   /* he only crosses the yard, and nobody has spoken of words and rounds yet. Or he has only touched the end once more */
    /* a* counts once he has gone past its star and round it, whichever comes first: that it may be no time at all he has to see. The other star counts with its first round. What he has done counts at once, before anybody speaks. */
    const { sign } = YARD[i], had = signs().includes(sign), how = word ? 'round' : 'straight', half = i === STAR && !had && (mem.star ?? how) === how, { ended, said } = told[i], before = new Set(ended); ended.add(word);
    if (half) mem.star = how; if (!had && (i === STAR ? !half : !star(sign) || !!word)) { mem.signs = [...signs(), sign]; chalks(i); } keep();
    const list = tells(sign, word, { ended: before, said, owes: owes(i) }).map(l => ({ ...l, said: (yes = true) => yes ? said.add(l.key) : said.delete(l.key) })), lesson = list.some(l => TEACHES.includes(l.key)) ? rail(sign, word) : null;
    /* The new example replaces the old one for this sign. Never replace his train. */
    ctx.lessons.forget(rail(sign, !word));
    if (lesson) ctx.lessons.owe(lesson);
    await remarks(yard[i], 'granny', list, { lesson });
    if (!had && all() && mine && !mem.sent && line === i && signs().includes(sign)) { last = awaits(yard[i]); ctx.walks.send(WHO.granny, P.granny.wire); }   /* that was the last: she goes on to the telegraph, and he sees where */
  }
  /** What the line gives stands under its board from now on. */
  const chalks = i => { game.sound('mark', yard[i].where({ train: true })); yard[i].gives(SAY.gives[YARD[i].sign]); };
  /** What he still has to do on this line before it counts: go round, or straight past. The other star asks for its round only of whoever has passed it by. */
  const owes = i => !tries() || signs().includes(YARD[i].sign) ? null : i === STAR ? { round: 'straight', straight: 'round' }[mem.star] ?? null : star(YARD[i].sign) && told[i].ended.has('') ? 'round' : null;
  /** Is he here to try them? Whoever knows the signs, or has not been asked yet, only crosses the yard, and is at a line only once he writes a letter there. */
  const tries = () => asked() && !mem.sent && (lostStar() || !mem.known && !all());
  /** Which line is he at? A little further out than in, so that nobody stands on the edge. Whoever the rails have had is at theirs until he is away from it, for the picture he plays in. */
  const place = () => { const on = yard.findIndex(r => r.on), at = i => yard[i].holds || yard[i].inside(h.x, h.z, line === i ? 1.7 : .3) && (line === i || tries()); if (on >= 0) return on; if (line !== null && at(line)) return line; const i = yard.findIndex((r, i) => at(i)); return i < 0 ? null : i; };
  /** The line to go to next: first the one with a*, then the nearest that he has not tried. */
  const toTry = () => { const left = yard.map((r, i) => i).filter(i => !signs().includes(YARD[i].sign)); if (lostStar() || left.includes(STAR)) return yard[STAR]; const d = i => { const p = yard[i].where({ start: true }); return Math.hypot(p.x - h.x, p.z - h.z); }; return yard[left.sort((a, b) => d(a) - d(b))[0] ?? 0]; };
  /** Twice wrong, and he has neither written a star nor gone round one: what he is missing is a sign he has not seen at work. */
  const lostStar = () => (mem.tries ?? 0) > 1 && !starred() && !text.includes('*');

  /* ================ The other arm, and what the Mountain wants ================ */
  function calls() {
    called = true;
    stays = { x: WHO.lena.x, y: WHO.lena.y, z: WHO.lena.z, yaw: WHO.lena.yaw };
    ctx.lessons.read('call', { shows: [ARMS, near(WHO.lena, h, 9) ? null : CALLS] }).then(() => { stays = null; });
  }
  let stays = null;   /* where Lena stands until she has said it */
  const CALLS = { from: { get x() { return WHO.lena.x - 4.4; }, y: 3.3, get z() { return WHO.lena.z - 3.4; } }, at: { get x() { return WHO.lena.x; }, y: 2.1, get z() { return WHO.lena.z; } }, across: 5 };   /* who it is that calls, for somebody who is far away */
  const ROUND = { ...P.lena.train, way: [{ x: 21.7, z: -27 }, { x: 22.4, z: -9 }, { x: 22.4, z: 3.6 }, { x: 24.6, z: 8.3 }, { x: 28.5, z: 8.2 }] };   /* to the platform, round the end of the train that stands there */
  async function asks() {
    if (asking) return;
    asking = true; WHO.lena.look('hero');
    try {
      while (heard < SAY.asks.length) { await tell('lena', SAY.asks.slice(heard), { shows: [room.views.tape, room.views.ribbon, null, room.views.keys].slice(heard), still: () => near(WHO.lena, h, 8), between: () => { heard++; } }); if (!near(WHO.lena, h, 8)) return; }
      const yes = await ask('lena', SAY.ask, SAY.options);
      mem.lena = 2; if (yes) mem.known = true; keep();
      if (!yes) yard[STAR].board(true);
      try { await tell('lena', yes ? SAY.yes : SAY.no, { shows: yes ? [] : [FOUR] }); } finally { yard[STAR].board(false); }
      if (yes && near(h, P.telegraph, 3)) sits();
    } finally { asking = false; }
  }

  /* ================ Writing ================ */
  /* After the answer the same desk tries short trains locally, including ε. Only the original telegram travels home. */
  let samples = [], sample = 0;
  const five = lay(createRails(game, null, { id: 'five', ...FIFTH, y: 1, board: room.boards.five, speaks, judge: word => { const i = word.indexOf('ab'); return i < 0 ? -1 : i + 1; }, on: { end: e => made(e) } }), 'five');
  let watches = P.lena.wire, seen = { let: new Set(), not: new Set() };   /* watches: from where Lena sees what he makes of it. seen: what she has seen of the text as it stands now */
  /** His own line can be walked once it can be read, and not while he sits there and writes on. */
  const treads = () => { const writes = writing || sending; if (writes || !text || reply(text).kind === 'unread') return void five.rest(!writes); watches = post(five, WHO.lena); five.walk(); }, on5 = () => five.holds, view5 = (w, h_) => five.view(w, h_);
  /** A train that he has made of it with his own feet. Lena stands by, and says what the station says to such a train. Whether his expression is right she never says: that is the answer of the Mountain. */
  function made({ word, news }) {
    if (!asked() || mem.sent || !news) return;
    const text = sees(word, seen); seen[lets(word) ? 'let' : 'not'].add(word); remarks(five, 'lena', text ? [{ text }] : [], { far: 9 });
  }
  const before = room.scene.onBeforeRender, lines = [...yard, five];
  guide(room.world, lines);
  /* On the lines there is room for one: whoever walked beside him there stood in his way when he turned round (the user, 26/12/2026). under: seconds that he has been on one of them, below 0 off all of them. Whoever only runs across is not on it yet. */
  let under = -9; const beneath = who => lines.findIndex(r => r.led || r.inside(who.x, who.z, .5)), apart = () => under > .4 ? true : under < -.8 ? false : undefined, posts = who => {   /* if she stands on one herself: over its nearest edge. Otherwise she stays where she is */
    const r = lines[lines.findIndex(r => r.inside(who.x, who.z, .5))]; if (!r) return []; const { x0, x1, z0, z1 } = r.box;
    return [[who.x, z0 - .55], [who.x, z1 + .8], [x0 - .8, who.z], [x1 + .8, who.z]].map(([x, z]) => ({ x, z })).sort((a, b) => Math.hypot(a.x - who.x, a.z - who.z) - Math.hypot(b.x - who.x, b.z - who.z));
  };
  room.scene.onBeforeRender = function (renderer, scene, camera, ...more) {
    before.call(this, renderer, scene, camera, ...more);
    for (const r of lines) r.clear(camera.position, h);
  };
  let text = '', writing = false, sending = false, together = false, fault = '', look = '';   /* together: grandma does it with him, and the sign that comes next blinks. look: 'good' or 'bad' as soon as the answer is there */
  const desk = createDesk(ctx, { type, erase, send, leave: () => leaves(), SAY });
  function shows(now) {
    if (mem.sent) { samples = examples(text); sample = 0; fault = text && !samples.length ? SAY.faults[reply(text).word] : ''; }
    const t = spaced(text); five.set(half(text), { now, text: text ? t : '…' }); draws();
  }
  function draws() { desk.write(spaced(text), { fault, look, may: s => !sending && may(text, s), send: !sending && (mem.sent ? !!samples.length : !!text), erase: !sending && !!text, next: together && !sending ? next(text) ?? 'send' : null, busy: sending }); }
  function changes(t) {
    text = t; seen = { let: new Set(), not: new Set() }; fault = look = '';
    if (!mem.sent) { keepText(mem, 'board', text); keep(); }
    else {
      const answer = text === mem.board?.text ? SAY.replies.right()[0] : '';
      desk.print(answer, true);
    }
    shows();
  }
  /* The answer still belongs to the old text. Hold the edits in order until it ends. */
  let edits = [];
  function type(sign) { if (!writing) return; if (sending) return void edits.push(sign); if (!may(text, sign)) return void game.sound('stuck'); game.sound('tile', P.telegraph); changes(text + sign); }
  function erase() { if (!writing) return; if (sending) return void edits.push(null); if (!text) return; game.sound('unmark', P.telegraph); changes([...text].slice(0, -1).join('')); }
  /** He sits down to it: his keys are signs now, and one that means walking gets him up again. */
  async function sits() {
    if (writing || busy()) return;
    writing = true; draws(); panel('telegraph', () => desk.element);
    const type_ = Object.fromEntries(Object.entries(KEYS).map(([k, s]) => [k, () => type(s)])), up = () => { if (sending) return; leaves(); return false; }, go = () => talking() ? false : send();
    game.keys({ ...type_, Backspace: erase, Delete: erase, KeyX: erase, KeyE: go, Enter: go, KeyQ: () => leaves(), KeyW: up, KeyS: up, KeyD: up, ArrowUp: up, ArrowDown: up, ArrowLeft: up, ArrowRight: up });
    const p = P.telegraph;
    five.rest(); if (!near(h, p, .4)) await game.scene('to the telegraph', s => s.walk(h, p.x, p.z), { free: true });
    if (writing) { h.face(p.x, p.z - 2); h.freeze('calm'); }
  }
  function leaves(over = false) { if (!writing || sending && !over) return; writing = false; h.freeze(false); game.keys(null); panel(null); treads(); }
  /** The answer comes in the place of what Lena had sent, and with it the bell rings: seconds until it stands there. */
  const prints = t => { room.bell(); game.sound('bell', { ...P.telegraph, far: 20 }); room.tape([SAY.tape[0], t]); desk.print(t); return t.length / 34 + .3; };

  ctx.lessons.moment('telegram expression simpler', { view: room.views.talk, place: () => ({ ...P.telegraph, z: P.telegraph.z + 2.4, yaw: Math.PI }) });
  ctx.lessons.moment('telegram', { near: () => near(WHO.lena ?? P.telegraph, h, 9) });
  ctx.lessons.add('lena', { telegram: SAY.replies.right()[1] });
  ctx.lessons.add('granny', { expression: SAY.right, simpler: SAY.simpler });
  function send() {
    if (sending || busy() || talking() || !text) return;
    if (mem.sent) {
      if (!samples.length) return;
      sending = true; draws();
      return act(null, async s => { panel('telegraph', () => desk.element); await five.run(samples[sample++ % samples.length], { fast: () => s.skipped }); }).then(resume);
    }
    const r = reply(text);
    const repeat = mem.lastTry?.text === text;
    if (!repeat && r.kind !== 'unread') { keepText(mem, 'lastTry', text); mem.tries = (mem.tries ?? 0) + 1; keep(); }
    sending = true; fault = look = ''; draws();
    act(L.GOALS.wire.trial, async s => {
      panel('telegraph', () => desk.element);
      const fast = () => s.skipped, says = async (tape, is) => { await s.wait(prints(tape)); look = is; draws(); };
      game.sound('telegraph', P.telegraph); await s.wait(.6);
      if (r.kind === 'unread') { fault = SAY.faults[r.word]; return void await says(SAY.unread, 'bad'); }
      const [tape, answer] = SAY.replies[r.kind](r.word); await says(tape, r.kind === 'right' ? 'good' : 'bad');
      if (r.kind === 'right') {
        mem.sent = true; room.tape(['', tape], true); ctx.lessons.owe('telegram', 'expression', ...tidy(text) === SHORT ? [] : ['simpler']);
        game.won(['regex-write'], { spot: 'telegraph', hard: mem.tries < 2 ? 2 : 1 }); game.note('regex-write');
        await five.run('bba', { fast }); await s.wait(.3); return true;
      }   /* the train that has just come in comes out of it too */
      if (!repeat) game.lost(['regex-write'], { spot: 'telegraph' });
      await five.run(r.word, { fast }); await s.wait(.2);
      /* Their reply is about the train already shown. Give the keys and the
         touch buttons back before either speaker, keeping that example intact. */
      const more = hint(text, mem.tries); together = more === 2;
      return { answer, more, star: !more && lostStar() };
    }).then(async result => {
      if (result === true) await opens();
      resume();
      if (!result?.answer) return;
      const { answer, more, star } = result;
      await tell('lena', answer);
      if (more !== null) await tell('granny', [SAY.hints[more], ...star ? [SAY.star] : []]);
    });
  }
  function resume() {
    if (!sending) return;
    sending = false;
    if (writing) { for (const sign of edits.splice(0)) sign ? type(sign) : erase(); draws(); panel('telegraph', () => desk.element); }
    else treads();
  }
  /** It is right: the arm that kept the train here goes up. */
  function opens() {
    leaves(true); together = false; shows(true);
    return act(null, async s => {
      await film(s, [{ ...ARM, secs: 1.2, hold: 2.2, each: k => { if (k > .4) room.signal('out', true); } }]); room.signal('out', true); s.look(null, { secs: .9 });
      game.audio.layer('board', 1, 4);
      await ctx.lessons.read('telegram'); await ctx.lessons.read('expression'); await ctx.lessons.read('simpler');
    });
  }

  /* ================ Pictures ================ */
  /* While he writes: the ribbon and the board on the wall, him at the telegraph, and all of the fifth line before it, clear of what he presses and of what is said. On a phone nobody can read
     the wall: what stands there stands on the screen, and the line is as large as it can be, with Lena behind it. east: as far as the line may go in this picture. */
  const writes = east => (w, h) => {
    const at = (x, y, z) => { const p = five.net.page(x, z); return [p.x, p.y, y]; }, tall = w <= h, low = lies(w, h), south = FIFTH.z + 4, west = FIFTH.x - 1.2;
    return picture(five.net, [...tall ? [at(west, 1.6, -27)] : low ? [at(west, 1.7, -29.6)] : [at(20, 3.8, -31.5), at(Math.max(36.4, east), 3.8, -31.5), at(20.4, 0, -28.6)], at(west, 0, south), at(east, 0, south)], { w, h, y: 1, tilt: tall ? 1.05 : low ? .7 : .56, free: tall ? { x: .98, low: -.42, high: .5 } : low ? { x: .62, low: -.52, high: .6 } : { x: .95, low: -.58, high: .6 } });
  }, DESKS = [30, 34.7, 37.4, 42.2].map(east => ({ east, view: writes(east) }));
  const deskView = () => (DESKS.find(d => five.box.x1 <= d.east) ?? DESKS.at(-1)).view;
  /** The drawing of the signal beside the paper, which has the left half of a wide screen and the lower part of a tall one. */
  const beside = (w, h) => { const { x0, x1, z0, z1 } = room.floors.signalIn, x = (x0 + x1) / 2, z = (z0 + z1) / 2, tall = w <= h, off = tall ? 0 : lies(w, h) ? 13 : 9; return { from: { x: x + off, y: 17.6, z: z - (tall ? 24 : 12.6) }, at: { x: x + off, y: 1, z: z - (tall ? 10 : -.6) }, across: tall ? 16 : 32 }; };

  /* One rule for all five lines, before, during and after what is asked of him (the user, 27/12/2026: «does it only do the thing during the quest? not when I just play it after or before?»): on a line one sees it
     from above, off it from behind him. It goes up the moment the rails take him, also when he does not stop, or when he has stood on any part of it, or run along it, for a moment (along.js, above). Whoever
     only runs across it never gets it. It comes down as soon as he has taken one STEP off its bed, whichever way, whatever anybody is saying and however long ago he got on: no clock and no edge of the picture,
     because nobody could tell what those were («it may be a distance, or it may wait a moment»). Only between two lines of one row it does not go down and up again: as long as he goes on towards the
     next one it is already that one's. index.js asks for it whichever station has its turn, and makes it a picture that the arrow keys turn. */
  const STEP = .8, GAP = 3.7, above = { r: null, to: false, x: 0, z: 0, still: 0 };   /* to: he is on his way to this one. x, z: where he was. still: seconds that he has not come nearer to it */
  const far_ = r => r.beside(h.x, h.z);
  /** Does he go on towards this one: the line beside his own, from the end of one to the > of the other, or back? */
  const heads = r => { const { x0, x1 } = r.box, dx = h.x - above.x, dz = h.z - above.z, x = (h.x < x0 ? x0 : x1) - h.x, z = r.net.z - h.z; return (h.x < x0 || h.x > x1) && Math.abs(z) < 1.7 && dx * x + dz * z > .6 * Math.hypot(dx, dz) * Math.hypot(x, z); };
  function looks(dt) {
    const r = lines.find(r => r.takes), at = above.r; if (r) Object.assign(above, { r, to: false });
    else if (writing || sending && !mem.sent) above.r = null;
    else if (at && far_(at) > STEP) {
      const goes = heads(at); above.still = goes ? 0 : above.still + dt;
      if (!(above.to && far_(at) < GAP && above.still < .4)) { const next = yard.find(r => r !== at && far_(r) < GAP && heads(r)) ?? null; Object.assign(above, { r: next, to: !!next, still: 0 }); }
    } else if (at) above.to = false;
    above.x = h.x; above.z = h.z;
  }
  const over = () => above.r && (above.r === five ? view5 : views[yard.indexOf(above.r)]);
  const onPlatform = () => h.z > 5.6 && h.z < 10.6 && h.x > 25.5 && h.x < 54.5;
  return {
    goal(now) {
      const r = line === null ? null : yard[line], R = r?.reading, on = R?.ready && !R.over, begin = to => to.where({ start: true });
      const due = r && owes(line), full = on && !!R.word, done = !!r && signs().includes(YARD[line].sign), what = !r || done ? null : due === 'straight' || due === 'round' && !full && !r.led ? due : on ? 'walk' : above.r === r ? 'begin' : null;   /* one that counts already is done with, also while he plays on it: the arrow is over another, and the words say so too. «On the left» is the start only where one sees the line from above. Whoever does not yet is told what he is told in the yard, and may step onto it wherever he likes */
      return GOAL.wire(mem, { ...now, platform: onPlatform(), writes: writing, lost: lostStar(), line: writing ? null : what,
        /* straight past: as long as there is a wagon on it the train has to go back to the > */
        mark: writing || !r || done ? begin(toTry()) : what === 'round' ? r.where({ disc: r.net.discs[0].path }) : on && !(what === 'straight' && full) ? r.next() ?? r.where({ end: true }) : begin(r) });
    },
    talk: {
      lena() { if (mem.sent) { exam('lena', JUN21_1A, { ...L.LENA_SHEET, shows: (([side, along]) => { const x = h.x - WHO.lena.x, z = h.z - WHO.lena.z, v = z > Math.abs(x) ? along : x < 0 ? side : null; return v && L.LENA_SHEET.give.map(() => v); })(PAPER), award: 'june21-1a', seat: 'loop', skills: ['dfa-pattern', 'exam-regular-answer'], view: beside }); return; } if (!asked()) { if (near(WHO.lena, P.lena.wire, 2)) asks(); else tell('lena', SAY.call[1]); return; } tell('lena', SAY.again); },
      granny() { tell('granny', mem.sent ? onPlatform() ? L.IDLE.lena : L.IDLE.toLena : !asked() ? L.IDLE.toWire : writing || near(h, P.telegraph, 5) || all() || mem.known ? L.IDLE.write : L.IDLE.yard); }
    },
    people: () => ({ granny: gran(), lena: stays ?? (mem.sent && !sending ? ROUND : called ? on5() && asked() ? watches : P.lena.wire : P.lena.signal) }),
    apart, posts, rides: () => lines.some(r => r.on),   /* his feet are on the rails of a line */
    desk: () => writing ? deskView() : null,
    view: () => writing || sending && !mem.sent ? deskView() : (asking || mem.sent && talking()) && near(h, P.telegraph, 5) ? room.views.talk : null, needs: () => true, over,
    spots: [{ id: 'telegraph', x: P.telegraph.x, z: P.telegraph.z - 1.4, w: 1.6, d: 1.6, reach: 1.7, verb: 'Γράψε', title: 'Τηλέγραφος', when: () => !room.train.moving && (mem.sent || mine && asked()) && !writing && !asking && !talking(), do: () => { sits(); } }],
    update(dt, time, who, turn) {
      mine = turn; line = place(); looks(dt); { const r = tries() && !writing && !above.r && !talking() ? toTry() : null; for (const o of yard) o.calls(o === r && near(h, o.where({ start: true }), 12), dt); } desk.tick(dt); under = beneath(h) < 0 ? Math.min(0, under) - dt : Math.max(0, under) + dt;
      if (!mine || mem.sent || asked() || busy()) return;
      if (!called) { if (!talking() && WHO.lena && !room.train.moving) calls(); return; }
      if (!asking && !talking() && !stays && near(h, P.telegraph, 3.6) && near(WHO.lena, P.lena.wire, 1.6)) asks();
    },
    load() {
      edits = []; leaves(true); sending = asking = remark = false; stays = line = last = hers.r = above.r = null; about = 0; trains++; told = YARD.map(() => ({ ended: new Set(), said: new Set() })); seen = { let: new Set(), not: new Set() }; heard = 0; called = !!mem.entered || asked() || !!mem.sent; fault = look = ''; text = mem.board?.text ?? ''; together = hint(text, mem.tries ?? 0) === 2 && !mem.sent;
      yard.forEach((r, i) => { r.walk(); r.gives(signs().includes(YARD[i].sign) ? SAY.gives[YARD[i].sign] : null); }); under = -9; shows(true); treads();
      const t = mem.sent ? SAY.replies.right()[0] : SAY.tape[1]; room.tape(mem.sent ? ['', t] : SAY.tape, true); desk.print(mem.sent ? t : SAY.tape[0], true);   /* it has hung there since yesterday */
    },
    begun: () => !mem.sent && !!text, restart() { text = ''; keepText(mem, 'board', ''); keep(); },
    stop() { leaves(true); },
    probe: { yard, five, views, desks: DESKS.map(d => d.view), get line() { return line; }, get writing() { return writing; }, get sending() { return sending; }, get text() { return text; }, type, erase, send }
  };
}

/* ---------- What hangs on the screen while he writes ---------- */
/* The line he writes on is as wide as it will ever be and has room for what is wrong under it, so that nothing moves while he types. With a finger: held upright all of it is down by the thumbs, on
   its side the signs are under the left one and the rest under the right, and the ribbon of the wall is there too, because on a small screen nobody can read the wall. */
const STYLE = `.telegraph{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:.4rem}
.telegraph p{margin:0}
.telegraph .ribbon{display:none;width:100%;min-height:1.9em;padding:.3rem .6rem;background:#fff8ea;color:#2a1420;border:.125rem solid #d9cdb4;font:700 1.2rem/1.15 var(--big);letter-spacing:.02em;text-align:left}
.telegraph .line{flex-direction:column;align-items:flex-start;gap:0;width:17rem;height:3.7rem;padding:.25rem .7rem .2rem}
.telegraph .line b{min-height:1.1em;font:700 1.9rem/1.1 var(--big);white-space:pre}
.telegraph .line.long b{font-size:1.35rem;line-height:1.55}
.telegraph .line b::after{content:'';display:inline-block;width:.1em;height:.8em;margin-left:.12em;background:var(--yellow);vertical-align:-.08em;animation:caret 1s steps(2,start) infinite}
@keyframes caret{50%{opacity:0}}
.telegraph .line p{min-height:1.2em;color:#ffb39c;font:600 .92rem/1.2 Commissioner,system-ui,sans-serif;white-space:nowrap}
.telegraph .rows{display:flex;gap:.7rem;align-items:center}
.telegraph :is(.signs,.acts){display:flex;gap:.35rem}
#ui .telegraph .signs .press{min-width:3.4rem;justify-content:center;padding-right:.55rem}
#ui .telegraph .signs span{display:grid;justify-items:center;font:700 1.9rem/1 var(--big)}
.telegraph .signs small{font:600 .7rem/1 Commissioner,system-ui,sans-serif}
#ui .telegraph .press.next{border-color:var(--yellow);background:var(--yellow);color:var(--ink);animation:nextsign 1s steps(2,start) infinite}
@keyframes nextsign{50%{background:var(--ink);color:var(--cream)}}
#ui .telegraph .press.main:not(:disabled){border-color:var(--yellow)}
[data-hands=touch] .telegraph .ribbon{display:block}
[data-hands=touch] .telegraph{flex-direction:column;flex-wrap:nowrap}[data-hands=touch] .telegraph .line{width:100%}
[data-hands=touch] .telegraph .signs .press{min-width:0;flex:1;padding:.2rem 0 .3rem}
@media(max-aspect-ratio:1/1){[data-hands=touch] .panel:has(.telegraph){bottom:max(12px,env(safe-area-inset-bottom) + 8px)!important}[data-hands=touch] .telegraph{width:calc(100vw - 2*var(--l) - 4px)}[data-hands=touch] .telegraph .rows{flex-direction:column;width:100%}[data-hands=touch] .telegraph :is(.signs,.acts){width:100%;gap:6px}[data-hands=touch] .telegraph .acts .press{flex:1 1 auto;justify-content:center;padding-inline:.5rem}}
@media(max-height:480px){[data-hands=touch] .panel:has(.telegraph){top:0;bottom:0;padding:0}[data-hands=touch] .telegraph{position:absolute;inset:0;display:block}
[data-hands=touch] .telegraph>.ribbon,[data-hands=touch] .telegraph>.line{position:absolute;left:var(--l);width:calc(50% - var(--l) - 30px)}
[data-hands=touch] .telegraph>.ribbon{top:calc(var(--t) + var(--row,0px));min-height:0;height:3rem;font-size:1.05rem}[data-hands=touch] .telegraph>.line{left:calc(50% - 24px);top:calc(var(--t) + var(--row,0px));height:3rem;padding:.1rem .6rem;gap:0}
[data-hands=touch] .telegraph>.line b{font-size:1.4rem}[data-hands=touch] .telegraph>.line p{min-height:0;font-size:.85rem;line-height:1.1}
[data-hands=touch] .telegraph .signs{position:absolute;left:var(--l);bottom:var(--b);display:grid;grid-template-columns:repeat(3,54px);gap:6px}
[data-hands=touch] .telegraph .acts{position:absolute;right:var(--r);bottom:var(--b);flex-direction:column;gap:6px}}`;
function createDesk({ button, mem }, { type, erase, send, leave, SAY }) {
  const el = (tag, name, ...inside) => { const e = document.createElement(tag); e.className = name; e.append(...inside); return e; }, style = document.createElement('style'); style.textContent = STYLE;
  const ribbon = el('p', 'ribbon'), written = el('b', ''), wrong = el('p', ''), line = el('div', 'piece word line', written, wrong); wrong.setAttribute('role', 'status');
  const tiles = SIGNS.map(s => { const b = button(s === '*' ? '∗' : s, () => type(s), { key: SHOWN[s] }); if (SAY.keys[s]) b.lastChild.append(el('small', '', SAY.keys[s])); return b; }), back = button('Σβήσε ένα', erase, { key: 'KeyX' }), go = button(SAY.send, send, { key: 'KeyE' }), up = button('Άφησέ το', leave, { key: 'KeyQ' }); go.classList.add('main'); delete up.dataset.key;   /* otherwise ui.js would put it where E is */
  const element = el('div', 'telegraph', style, ribbon, line, el('div', 'rows', el('div', 'signs', ...tiles), el('div', 'acts', back, go, up)));
  let told = '', n = 0;
  return {
    element,
    write(text, { fault, look, may: ok, send: can, erase: some, next: hint, busy }) { line.classList.toggle('long', text.length > 13); line.dataset.look = look; written.textContent = text; wrong.textContent = fault; tiles.forEach((b, i) => { b.disabled = !ok(SIGNS[i]); b.classList.toggle('next', hint === SIGNS[i]); }); back.disabled = !some; back.classList.toggle('next', hint === 'back'); up.disabled = busy; if (!busy) go.set(mem.sent ? SAY.try : SAY.send); go.disabled = !can; go.classList.toggle('next', hint === 'send'); },
    print(text, now = false) { told = text; n = now ? text.length : 0; ribbon.textContent = now ? text : ''; }, tick(dt) { if (n < told.length) { n = Math.min(told.length, n + dt * 34); ribbon.textContent = told.slice(0, Math.floor(n)); } }
  };
}

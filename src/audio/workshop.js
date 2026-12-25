/* Makes every sound before it is needed, the most urgent first, and brings all of them to the same loudness. It runs in the background
   (worker.js), so the game never waits for it, or between frames where there are no workers (audio.js).

   What comes out: [shelf, name, key, rate, samples, more]. more: { right (second channel), loop, loud, pc (it is in a key), far (metres at which it is half as loud), last }
     effects  name → takes      band  instrument → pitches      loops  name      voices, throats  name → vowels
     and for a place, by its file: ['place', file, about]  [file, name, …]  ['score', file, piece]  ['done', file]  ['whole'] (every common sound is here)  ['fault', file, message]
              ['as', file, { name, of, as, loud, pc, far }]   its sound `name` is the one called `as` that the file `of` has already
              ['gone', file, { loops, band }]            after ['forget', file]: this file, and these loops and instruments, have nobody left */
import { FIRST as BAND_FIRST, YARD as BAND_YARD } from './band.js';
import { BIG, cues } from './cues.js';
import { RATE, bend } from './dsp.js';
import { EARLY, EFFECTS, FIRST, LOUD, TUNED } from './effects.js';
import { INSTRUMENTS } from './instruments.js';
import { LOOPS } from './loops.js';
import { crest, heard, pulse } from './measure.js';
import { level } from './score.js';
import { FIRST as VOICES_FIRST, makeHiss, makeVoice, voice } from './voice.js';

/** How many MB the sounds of one file may weigh. A phone keeps two or three places (audio.js). */
export const MOST = 16;
/** The common loudness, in LUFS: of a thing that answers the player, over its best .2 s, and of the wind in the yard, on the whole. */
export const COMMON = -17, AIR = -32.6;
/** A short knock would have to be enormous to get there. TOP: as far as its peak may go. EDGE: where the limiter at the exit begins, which
    pushes the music down together with the knock. At the first settings there is room under it for LOUD 1.4. OVER: how many times the edge
    a tip may be, before bending it makes another sound of it. */
const TOP = 1.2, EDGE = .62, OVER = 2.2, LONGEST = 12;
const YARD_LOOPS = ['yard', 'coolers', 'room'];   /* always there */

const gauge = (takes, rate, span) => { const all = takes.map(x => heard(x, rate, span)); return { loud: all.reduce((s, h) => s + h.loud, 0) / all.length, peak: Math.max(...all.map(h => h.peak)) }; };
/** All takes of a sound by the same amount, so that what makes them different stays. */
function even(takes, rate, target = COMMON, top = TOP, span) {
  const { loud, peak } = gauge(takes, rate, span), g = Math.min(10 ** ((target - loud) / 20), top / (peak || 1));
  for (const x of takes) for (let i = 0; i < x.length; i++) x[i] *= g;
  return takes;
}
/** The same, and the tips of something short and sharp are bent, so that it is loud without being tall. loud: how loud it is meant, as in LOUD. */
function rounded(takes, loud) {
  const edge = Math.min(TOP, EDGE / Math.min(1, loud)), { peak } = gauge(even(takes, RATE, COMMON, Infinity), RATE), most = OVER * edge / peak;
  if (peak <= edge) return takes;
  let out, g = Math.min(1, most);
  for (let i = 0; i < 4; i++) { out = takes.map(x => x.map(v => edge * bend(v * g / edge))); g = Math.min(most, g * 10 ** ((COMMON - gauge(out, RATE).loud) / 20)); }
  return out;
}
/* Is this a sound at all? Takes its offset away and gives back its peak. */
function sane(x) {
  if (!(x instanceof Float32Array) || !x.length) throw new Error('it did not give back a tape (an array of samples from tape(), sine(), noise() …), or a list of them');
  let mean = 0, peak = 0;
  for (const v of x) { if (!Number.isFinite(v)) throw new Error('it has numbers that are not numbers. A filter above half the rate? A division by zero?'); mean += v; }
  mean /= x.length;
  for (let i = 0; i < x.length; i++) { x[i] -= mean; peak = Math.max(peak, Math.abs(x[i])); }
  if (peak < 1e-5) throw new Error('it is silent');
  return peak;
}
/** What somebody made without listening: no clicks at its ends, no offset, no silence behind it. */
export function tidy(x, rate = RATE) {
  const peak = sane(x);
  if (x.length > LONGEST * rate) throw new Error(`it is ${(x.length / rate).toFixed(1)} seconds long. More than ${LONGEST} is music, or a loop`);
  let end = x.length;
  while (end > 1 && Math.abs(x[end - 1]) < peak * .0008) end--;
  const y = end < x.length - rate * .02 ? x.slice(0, end + Math.round(rate * .008)) : x, a = rate * .0005, b = rate * .008;
  for (let i = 0; i < a; i++) y[i] *= i / a;
  for (let i = 0; i < b && i < y.length; i++) y[y.length - 1 - i] *= i / b;
  return y;
}
const list = x => Array.isArray(x) ? x : [x];

function* shared(names, balance) {
  for (const name of names) {
    const loud = LOUD[name] ?? 1, takes = balance(EFFECTS[name](), loud);
    for (const [k, x] of takes.entries()) yield ['effects', name, k, RATE, x, { loud, pc: TUNED.includes(name) ? 2 : undefined }];
  }
}
/** What one workshop has made so far and does not make again. pulses: of every note, how its energy goes, for the balance of the pieces.
    For the places, so that what two of them share is there once, and goes when the last of them does:
    twins: the function that makes a sound → [{ edge (how it was rounded), at: [[file, name]…] }]     users: 'band marimba', 'loops cave' → files */
const empty = () => ({ pulses: {}, loops: new Set(), twins: new Map(), users: new Map() });
/** Nobody has been in this place for a while. What only it had will be made again when somebody asks. */
export function forget(file, { pulses, loops, twins, users }) {
  const gone = { loops: [], band: [] };
  for (const [id, files] of users) if (files.delete(file) && !files.size) {
    const [shelf] = id.split(' ', 1), name = id.slice(shelf.length + 1);
    users.delete(id); gone[shelf].push(name);
    if (shelf === 'band') delete pulses[name]; else loops.delete(name);
  }
  for (const [make, list] of twins) {
    for (const t of list) t.at = t.at.filter(([f]) => f !== file);
    const left = list.filter(t => t.at.length);
    if (left.length) twins.set(make, left); else twins.delete(make);
  }
  return ['gone', file, gone];
}
function* instrument(name, { pulses }) {
  const [rate, make, keys] = INSTRUMENTS[name], mine = pulses[name] ??= [];
  /* Somebody else may have begun it and been told to wait. */
  while (mine.length < keys.length) {
    const key = keys[mine.length], x = make(key), { loop } = x;
    mine.push({ key, loop, pulse: pulse(x, rate), peak: crest(x) });
    yield ['band', name, key, rate, x, { loop, last: mine.length === keys.length }];
  }
}
const air = (name, make) => { const [rate, x] = make(); sane(x); even([x], rate, AIR, 1, Infinity); return ['loops', name, 0, rate, x]; };
function* throat(shelf, id, v, seed) { for (const [vowel, x] of Object.entries(makeVoice(v, seed))) yield [shelf, id, vowel, RATE, even([x], RATE)[0]]; }

/** What the yard needs, in the order it may be asked for. */
export function* workshop(made = empty()) {
  /* These have been here from the first day, and stay as they are known: the limiter takes their tips. */
  const plain = x => even(x, RATE), bed = function* (name) { if (!made.loops.has(name)) { made.loops.add(name); yield air(name, LOOPS[name]); } };
  yield* shared(FIRST, plain);
  for (const name of BAND_YARD) yield* instrument(name, made);
  yield* bed('yard'); yield* bed('coolers');
  yield* shared(EARLY.filter(n => !FIRST.includes(n)), plain);
  yield ['effects', 'hiss', 0, RATE, makeHiss(), { loud: 1 }];
  for (const [k, name] of VOICES_FIRST.entries()) yield* throat('voices', name, voice(name), k);
  for (const name of BAND_FIRST) yield* instrument(name, made);
  yield* bed('room');
}
/** And what every other place may ask for. */
function* later() {
  yield* shared(Object.keys(EFFECTS).filter(n => !EARLY.includes(n)), rounded);
  yield ['whole'];
}
/** An award, and somebody who is saved: five times the work of all the other late ones together, and neither can happen in the yard, where the game opens. */
function* big() {
  for (const cue of cues(RATE / 2)) {
    if (!cue) { yield; continue; }
    const [name, pc, left, right] = cue;
    /* Both sides by the same amount */
    const n = left.length, both = new Float32Array(n);
    for (let i = 0; i < n; i++) both[i] = (left[i] + right[i]) / 2;
    const g = Math.min(10 ** ((COMMON - heard(both, RATE / 2).loud) / 20), 8);
    for (let i = 0; i < n; i++) { left[i] *= g; right[i] *= g; }
    yield ['effects', name, pc, RATE / 2, left, { right, pc, ...BIG[name] }];
  }
}

/* Places may share a piece: export { SCORE } from '../sounds.js'. It is balanced once, and keeps its number, so that it goes on from the one to the other. */
const levelled = new Map();
/* And so may they share a loop. It is called after the first file that asked for it. */
const loopNames = new WeakMap(), loopName = (file, name, own) => { if (!(name in own)) return name; if (!loopNames.has(own[name])) loopNames.set(own[name], `${file} ${name}`); return loopNames.get(own[name]); };
/** The sounds of a place: its module is sounds.js, as docs/sound.md describes it. */
export function* place(file, { EFFECTS: mine = {}, LOUD: loud = {}, FAR: far = {}, TUNED: tuned = [], LOOPS: own = {}, AIR: around = null, SCORE = null }, made = empty()) {
  const beds = around ? list(around.beds ?? []).map(b => typeof b === 'string' ? { name: b } : b) : [], trouble = [];
  let about = { air: around && { ...around, beds: beds.map(b => ({ ...b, loop: loopName(file, b.name, own) })) }, music: !!SCORE, trouble };
  try { structuredClone(about); } catch { about = { ...about, air: null }; trouble.push('AIR has to be plain data, without functions'); }
  for (const { name } of beds) if (!(name in own) && !(name in LOOPS)) trouble.push(`AIR: there is no bed «${name}». There are: ${[...Object.keys(own), ...Object.keys(LOOPS)].join(' ')}`);
  for (const [what, names] of [['LOUD', Object.keys(loud)], ['FAR', Object.keys(far)], ['TUNED', tuned]]) for (const n of names) if (!(n in mine)) trouble.push(`${what} has «${n}», which is not in EFFECTS`);
  const use = id => { if (!made.users.has(id)) made.users.set(id, new Set()); made.users.get(id).add(file); }, band = [...new Set(SCORE?.notes.map(n => n.i))];
  for (const { name } of beds) if (!YARD_LOOPS.includes(name) || name in own) use('loops ' + loopName(file, name, own));
  for (const i of band) if (!BAND_FIRST.includes(i)) use('band ' + i);
  yield ['place', file, about];
  const faulty = (what, e) => ['fault', file, `${what}: ${e.message}`];
  for (const [name, make] of Object.entries(mine)) {
    /* From 1 on, how loud it is changes nothing in the sound itself: see rounded(). */
    const more = { loud: loud[name] ?? 1, pc: tuned.includes(name) ? 2 : undefined, far: far[name] }, edge = Math.min(1, more.loud), twin = made.twins.get(make)?.find(t => t.edge === edge);
    if (twin) { const [of, as] = twin.at[0]; twin.at.push([file, name]); yield ['as', file, { name, of, as, ...more }]; continue; }
    let takes;
    try { takes = rounded(list(make()).map(x => tidy(x)), more.loud); } catch (e) { yield faulty(`EFFECTS.${name}`, e); continue; }
    for (const [k, x] of takes.entries()) yield [file, name, k, RATE, x, more];
    made.twins.set(make, [...made.twins.get(make) ?? [], { edge, at: [[file, name]] }]);
  }
  for (const { name } of beds) {
    const key = loopName(file, name, own);
    if (made.loops.has(key) || !(name in own) && !(name in LOOPS)) continue;
    /* A place gives its own loop as a tape at the full rate, or like the shared ones as [rate, tape]. */
    try { yield air(key, () => { const r = (own[name] ?? LOOPS[name])(); return Array.isArray(r) ? r : [RATE, r]; }); made.loops.add(key); } catch (e) { yield faulty(`LOOPS.${name}`, e); }
  }
  if (SCORE) {
    for (const i of band) yield* instrument(i, made);
    if (!levelled.has(SCORE)) { level(SCORE, made.pulses); levelled.set(SCORE, levelled.size + 1); }
    yield ['score', file, { ...SCORE, id: levelled.get(SCORE) }];
  }
  yield ['done', file];
}

/** How long the workshop rests after each thing nobody waits for, compared with the time it took. On a computer with one core the picture and
    the workshop share it: without rest the first seconds of the game ran at half speed. */
const REST = 3, sleep = (ms, done) => { const t = setTimeout(done, ms); return () => { clearTimeout(t); done(); }; };
/** Works for ever: what is asked for last goes first. post(item): it is ready. breathe(): a pause in which new requests can arrive.
    files: every sounds.js there is (places.js). pause(ms, done) → end it now: for the tests, which have no time to rest. */
export function createWorkshop(post, breathe, files, pause = sleep) {
  const made = empty(), jobs = [workshop(made)], slow = new Set();
  let busy = false, wake = null, grand = false;
  const someday = job => { slow.add(job); jobs.push(job); };
  /* Whoever asks for something ends the rest. */
  const rest = ms => new Promise(r => { wake = pause(ms, r); });
  async function work() {
    if (busy) return;
    busy = true;
    while (jobs.length) {
      const job = jobs[0], from = performance.now(), drop = () => jobs.splice(jobs.indexOf(job), 1);
      try { const { value, done } = job.next(); if (done) drop(); else if (value !== undefined) post(value); } catch (e) { drop(); post(['fault', '', e.stack ?? e.message]); }
      if (slow.has(job)) await rest(REST * (performance.now() - from)); else await breathe();
    }
    busy = false;
  }
  someday(later()); work();
  const hurry = job => { jobs.unshift(job); wake?.(); work(); };
  return {
    /** ['place', file, opening], ['forget', file] once it is done, ['voice', id, voice] or ['big']: the two of cues.js, which come by themselves
        after the first place that is not the opening one */
    async ask([what, id, v]) {
      const then = () => { if (!grand) { grand = true; someday(big()); work(); } };
      if (what === 'big') return then();
      if (what === 'forget') return post(forget(id, made));
      if (what === 'voice') return hurry(throat('throats', id, v));
      const load = files['../' + id];
      if (!load) return post(['fault', id, `There is no such file in src/courses. There are: ${Object.keys(files).join(' ') || 'none'}`, true]);
      try { hurry(place(id, await load(), made)); } catch (e) { post(['fault', id, e.message, true]); }
      if (!v) then();
    }
  };
}

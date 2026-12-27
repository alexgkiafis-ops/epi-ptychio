/* How far the road goes today (src/courses/k25/sofar.js), and what is said of it to whoever is awake and over there: to somebody who had done all there was before the last region opened, to somebody who
   has done all there is, and to somebody who has run past something. It holds for whichever region is the last one that is open (test/kit/road.js). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { walked } from './kit/road.js';
import { WANTS } from '../src/courses/k25/class/lines.js';
import { SAVED } from '../src/courses/k25/class/seats.js';
import { OVER } from '../src/courses/k25/coast/lines.js';
import { ENDS, SOFAR, asleep, awake, ended, news, opened, over, through } from '../src/courses/k25/sofar.js';

const coast = await import('../src/courses/k25/coast/index.js'), room = await import('../src/courses/k25/class/index.js'), yard = await import('../src/world/spots.js');
const copy = o => JSON.parse(JSON.stringify(o)), done = await walked(), fresh = await walked({ but: 'last' }), { last, before } = done, END = [SOFAR.goal, SOFAR.want, SOFAR.why], BOTH = { argyris: 1, arrow: 1 };
const course = (o, more = {}) => ({ at: before ?? last, places: { ...copy(o.places), k25: { slept: true, back: true, ...more.k25 } }, saved: more.saved ?? BOTH, awards: more.awards ?? {} }), all = o => typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(all) : [];
/** Beside a spot, turned to it. */
const to = (g, id) => { const s = g.place.spots.find(s => s.id === id), { x, z } = s.who ?? s; for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { g.stand(x + dx * 1.1, z + dz * 1.1); g.face({ x, z }); if (g.offered() === id) return true; } return false; };
const says = async (g, id, times = 1) => { const n = g.said.length; for (let i = 0; i < times; i++) { assert.ok(to(g, id), `beside ${id} E is ${g.offered()}`); await g.act(); await g.read(); await g.run(1.4); } return g.said.slice(n).map(([, l]) => l); };

test('every line is a sentence, whoever is named in it', () => {
  for (const [id, e] of Object.entries(ENDS)) for (const t of [...all(e), e.awake(['argyris']), e.awake(['argyris', 'arrow']), e.awake(['loop', 'union', 'pump', 'argyris', 'arrow']), e.here(['loop', 'union', 'pump', 'argyris', 'arrow'])]) assert.ok(t.trim() && !/undefined|null|NaN/.test(t), `${id}: ${t}`);
  assert.equal(SOFAR.awake(['argyris', 'arrow']), 'Στην τάξη ξύπνησαν ο Αργύρης και η Φανή.'); assert.equal(SOFAR.awake(['union']), 'Στην τάξη ξύπνησε η Μαρίνα.');
  /* a man and a woman in Greek: by the last letter of the name, for all twelve */
  for (const [id, { name }] of Object.entries(SAVED)) { const he = /ς$/.test(name); assert.equal(SOFAR.awake([id]), `Στην τάξη ξύπνησε ${he ? 'ο' : 'η'} ${name}.`); assert.equal(SOFAR.here([id]), `${he ? 'Ο' : 'Η'} ${name} ξύπνησε κι ${he ? 'αυτός' : 'αυτή'}.`); }
  assert.equal(SOFAR.here(['argyris', 'arrow']), WANTS.wait.want); assert.equal(SOFAR.here(['loop', 'union']), 'Η Λένα και η Μαρίνα ξύπνησαν κι αυτές.');
});

test('whoever had come to the end before the road went on hears that it goes on now, until he has set foot there', () => {
  const c = course(fresh);
  assert.ok(!through(c) && !ended(c), 'it is not the end any more');
  if (!before) return void assert.deepEqual([news(c), opened(c)], [null, null], 'nothing has opened yet');
  assert.deepEqual([news(c), opened(c)], [SOFAR.news, SOFAR.opened]); assert.match(SOFAR.news, /περάσεις απέναντι/); assert.match(SOFAR.opened[0], /περάσουμε απέναντι/, 'she says the same in her own words'); assert.deepEqual([asleep(c), asleep(c, 'sits'), asleep(c, 'rise')], [{ want: SOFAR.news, why: ENDS[before].still }, { want: SOFAR.news, why: ENDS[before].still }, { want: SOFAR.news, why: ENDS[before].rise }]);
  for (const there of [{ ...c, at: last }, { ...c, places: { ...c.places, [last]: { met: true } } }]) assert.deepEqual([news(there), opened(there), asleep(there)], [null, null, { want: ENDS[there.at].asleep }]);
  const unfinished = copy(c); for (const k of ['sheet', 'gone']) delete unfinished.places[before][k]; assert.equal(news(unfinished), null, 'and nobody hears it who has something to do before it');
});

test('whoever has walked as far as the road goes has ended when he has spoken with all who are awake, and nobody else is waited for', () => {
  const c = course(done, { k25: { met: { argyris: true } } });
  assert.deepEqual([through(c), ended(c), over(last, c)], [true, false, false]); assert.deepEqual(awake(c), { want: 'Στην τάξη ξύπνησε η Φανή.', why: 'Φαίνεται πως είδε στον ύπνο της το ίδιο μέρος με εσένα.' }); if (before) assert.ok(over(before, c), 'in a region before the last one there is nothing more to do');
  c.places.k25.met.arrow = true; assert.deepEqual([ended(c), over(last, c), awake(c)], [true, true, null]); assert.ok(ended(course(done, { saved: {} })), 'nobody is awake: he is not sent to anybody');
  assert.ok(!through(course(done, { awards: { sunset: 1 } })), 'after the end of the story it says something else'); assert.deepEqual([news(c), opened(c)], [null, null]);
});

test('the start screen, the yard and the class say to whoever comes back after days that the road goes on', async () => {
  if (!before) return;
  const met = { places: { ...copy(fresh.places), k25: { slept: true, back: true, met: { argyris: true, arrow: true } } }, saved: BOTH }, g = await enter(yard, { name: 'yard', course: 'campus', mem: { woke: true }, met, from: null }); await g.run(1.4);
  assert.equal(yard.news('k25'), SOFAR.news); assert.equal(yard.news('campus'), null); assert.match(g.goal.text, /^Μπες στο μάθημα/); assert.equal(g.goal.want, SOFAR.news);
  const heard = await says(g, 'granny', 3); assert.deepEqual(heard, [...SOFAR.opened, 'Θες να ξαναπάς εκεί που ήσουν πριν; Πήγαινε μέσα, κάτσε στο θρανίο σου και κλείσε λίγο τα μάτια σου.', 'Θες να ξαναπάς εκεί που ήσουν πριν; Πήγαινε μέσα, κάτσε στο θρανίο σου και κλείσε λίγο τα μάτια σου.'], 'once, and then how he gets there');
  const c = await enter(room, { name: 'k25', mem: { slept: true, back: true, met: { argyris: true, arrow: true } }, met }); await c.run(1.5); assert.match(c.goal.text, /ξανακοιμηθείς/); assert.equal(c.goal.want, SOFAR.news); assert.ok(END.every(t => t !== c.goal.want && t !== c.goal.text));
});

test('the professor says of the class what is true, and sends nobody back to sleep who has nothing to do there', async () => {
  const lines = async (saved, o) => { const g = await enter(room, { name: 'k25', mem: { slept: true, back: true }, met: { places: copy(o.places), saved: Object.fromEntries(saved.map(id => [id, 1])) } }); await g.run(1.5); return says(g, 'professor'); }, two = ['argyris', 'arrow'];
  const MOST = 'Μη σε νοιάζει που σε πήρε ο ύπνος. Σχεδόν όλοι κοιμούνται, το έχω συνηθίσει πια.', MORE = 'Επιτέλους, αρχίζετε και ξυπνάτε! Είχα αρχίσει να πιστεύω ότι μιλάω μόνος μου.', SLEEP = 'Αν νυστάζεις ακόμα, κάτσε λίγο στο θρανίο σου, δεν με πειράζει.', middle = { places: { 'k25/coast': { seen: true, hill: 'told' } } };
  assert.deepEqual(await lines(two, middle), [MOST, SLEEP]); assert.deepEqual(await lines(two, done), [MOST]); assert.deepEqual(await lines([...two, 'loop', 'union', 'pump'], done), [MORE]); assert.deepEqual(await lines([...two, 'loop', 'union'], middle), [MORE, SLEEP]);
});

test('in the village the goal is the bridge as long as the road goes on for him, then the end, and always first what he has left there', async () => {
  const at = async (o, mem = {}, more = {}) => { const places = copy(o.places), g = await enter(coast, { mem: { ...places['k25/coast'], ...mem }, met: { places, saved: BOTH, ...more } }); await g.run(1.2); if (g.said.length) await g.read(); await g.run(2.4); return g; };
  if (before) { const g = await at(fresh); assert.equal(g.goal.text, OVER.goal.text); assert.deepEqual(await says(g, 'granny'), [OVER.again], 'he comes back to a bridge that has long been down'); }
  if (before) { const g = await at(done); assert.deepEqual([g.goal.text, g.goal.want, g.goal.why], END, 'nothing sends him over the bridge to where nothing is, whether he has spoken with those who woke up or not'); assert.deepEqual(await says(g, 'granny'), [SOFAR.granny]); }
  { const g = await at(done, { sheet: undefined }); assert.equal(g.goal.text, 'Πάρε το χαρτί που σου δίνει η Φανή'); }
});

test('whoever has walked past the lesson of the little gate goes over the bridge, and may still turn back for it: she comes along and teaches him there', async () => {
  if (!before) return;
  const mem = o => { const m = copy(o.places['k25/coast']); for (const k of ['walked', 'rails', 'letters']) delete m[k]; return { ...m, turn: 'later', hands: 3 }; }, at = async o => { const g = await enter(coast, { mem: mem(o), met: { places: copy(o.places), saved: BOTH } }); await g.run(1.2); if (g.said.length) await g.read(); await g.run(2.4); return g; };
  const g = await at(fresh); assert.equal(g.goal.text, OVER.goal.text); assert.deepEqual(await says(g, 'granny'), [OVER.again]);
  const { P } = g.probe; g.stand(-3, 0); assert.ok(await g.until(() => g.probe.post === 'turnstile' && Math.hypot(g.probe.granny.x - P.granny.turnstile.x, g.probe.granny.z - P.granny.turnstile.z) < 1.5, 40), `she is at ${g.probe.granny.x.toFixed(1)}, ${g.probe.granny.z.toFixed(1)}, and her place is ${g.probe.post}`); await g.read(); await g.run(2.4); assert.notEqual(g.goal.text, OVER.goal.text);
  g.stand(8, -28); await g.run(3); await g.read(); await g.run(3); assert.equal(g.goal.text, OVER.goal.text, 'and when he leaves it again the bridge is still there'); assert.ok(await g.until(() => Math.hypot(g.probe.granny.x - g.hero.x, g.probe.granny.z - g.hero.z) < 6, 40), 'and she with him');
  const end = await at(done); assert.match(end.goal.text, /^Πήγαινε στο πορτάκι του μόλου/, 'when there is nothing else to do he is sent to it');
});

/* A bench on which a machine is put together out of instructions (docs/places/tower.md, 4): places in a row, a shelf with plates at its right end, turned
   towards the reader, and on every plate one whole instruction in the words of the sheet. What the hands do is plates.js. What is right the place says.

     const bench = createBench(game, { id: 'd', at: { x, y, z }, face, slots, plates, title, on });
     scene.add(bench.group);  world.solids.push(...bench.solids);  spots: [...bench.spots, …]  bench.update(dt, time)
       at       the floor under the middle of it all, shelf too. For four places and three plates it is 6.7 m long and needs 1.3 m in front of the shelf. face: where it looks, 0 south, π/2 east. The player stands before it
       slots    [{ id, head: 'Αν πει ΝΑΙ', fixed: 'Σβήσε τη x' }]  from left to right, .9 m each. head: the case, written over its place (the bench as a table).
                Without heads there are 1, 2, 3 … over them (the bench as a row). fixed: a plate that is screwed on
       plates   [{ id, text }]  what lies on the shelf, of each as many as are needed
       title    one or two lines on the board over it: 'Μηχανή M′. Είσοδος: μια λέξη x'
       side     'right' or 'left': where the shelf is. turn: how far it is turned to the reader (.4). shelf: { x, z, face }: it stands somewhere else
       room     places the bench is made for, if load() will bring more than there are now
       on       take({ plate, from: slot | null })  lay({ slot, plate, was })  drop({ plate })  clear()  fixed(slot): he tried a plate that is screwed on
                (if there is no on.fixed the bench says it itself)
     E takes from the shelf, lays into a place, lifts out of a place. A full place: what lay there goes back to the shelf. The plate that is held is on the
     pigeon's head (game.hero.carry). Spots of the place itself want when: () => !bench.held.
     bench.load({ slots, plates, title }, { now })   the other side of the bench: it turns over. The places are empty then
     bench.read()  { [slot id]: plate id | null }     bench.held  bench.missing [slot ids]     bench.count  { laid, all }
     bench.take(plate) lay(slot) lift(slot) drop() clear() put(slot, plate)     bench.near()  the place he stands at, or null
     bench.text()  bench.restore(text)   as one text, for game.mem. Call bench.drop() in stop() of the place: the pigeon keeps what it carries
     bench.lock(yes)       nothing moves while the machine is tried out
     bench.blame(slot | null)   its plate is red until it is lifted or told otherwise     bench.shine(slot | null)  this one is at work now
     bench.hint('shelf' | plate id | slot id | null)   blinks       bench.show(false)  it is under a canvas: no spots
     bench.panel(el…)      for game.panel(): the plates as buttons while nothing is held (keys 1, 2, 3; short: other words
                           for them), «Άφησέ το» (Q) while something is, and «Βγάλε όλες τις πλάκες μου» (R).
                           null when there is nothing to press. Call it when something has changed (every on), with what else belongs in the row
     bench.where(slot id | 'shelf' | plate id | 'title')     { x, y, z }      bench.frame   for game.frame() */
import { button, row } from '../../../ui/pieces.js';
import { createPlates } from './plates.js';
import { C, INK, THREE, away, bar, ease, fitted, moving, pulse, sheet, stand, thing } from './tools.js';

const P = .92, PW = .86, PH = .62, TILT = .62, LOW = .74, GAP = .05, HEAD = .25;   /* a place, its plate, how far the desk leans back, how high its lower edge is */
const SCREWED = 'Αυτή η πλάκα είναι βιδωμένη. Μένει όπως είναι.';

/** For a button and for the line of E: the whole of it if it is short. */
const brief = ({ short, text }) => { if (short || text.length < 38) return short ?? text; const cut = text.slice(0, 34); return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.]$/, '') + '…'; };
/** An instruction on a plate, as large as it fits. */
const say = (text, ground = null) => p => {
  p.box(0, 0, PW, PH, { line: 0, fill: ground ?? C.cream });
  p.box(.025, .025, PW - .05, PH - .05, { line: .02 });
  fitted(p, text, PW / 2, PH / 2, { wide: PW - .11, high: PH - .08, most: .19 });
};

export function createBench(game, { id = 'bench', at, face = 0, slots = [], plates = [], title = null, side = 'right', turn = .4, shelf = null, room = 0, on = {} } = {}) {
  const sign = side === 'left' ? -1 : 1, wing0 = shelf || !plates.length ? 0 : .1 + Math.cos(turn) * (plates.length * P + .1), mid = stand(at, face).world(-sign * wing0 / 2, 0, 0);
  const S = stand(mid, face), { group } = S;
  group.name = `bench ${id}`;
  const most = Math.max(room, slots.length), W = most * P + .12, noise = (name, o) => game.sound?.(name, { x: at.x, z: at.z, ...o });
  let kinds = Math.max(plates.length, 1), hands = null, cfg = { slots, plates, title }, shown = true, hint = null, blamed = null, shining = null, near = null, flip = 1, stale = true, hero = null;

  /* ---------- Wood ---------- */
  const leg = w => [[bar(-w / 2, w / 2, 0, .1, -.62, .06, 'y'), C.dark], [bar(-w / 2 + .06, w / 2 - .06, .1, LOW - .06, -.56, 0, 'yY'), C.wood], [bar(-w / 2, w / 2, LOW - .1, LOW, -.6, .1), C.brass]];
  const slope = (w, h) => [[bar(-w / 2, w / 2, -.04, h, -.1, 0), C.plank], [bar(-w / 2, w / 2, -.06, .01, -.02, .08), C.brass], [bar(-w / 2 - .02, w / 2 + .02, h, h + .05, -.12, .03), C.brass]];
  const lean = into => { const g = new THREE.Group(); g.position.set(0, LOW + .03, 0); g.rotation.x = -TILT; into.add(g); return g; };
  const TOP = PH + HEAD + GAP * 2 + .02;
  group.add(thing([...leg(W), [bar(-W / 2 + .1, W / 2 - .1, LOW - .05, LOW + TOP * .8, -.62, -.56), C.wood]]));
  const top = lean(group);
  top.add(thing(slope(W, TOP)));

  /* The shelf: a wing at the end, turned to the reader, or on its own. */
  let wing = null, wingAt = null;
  function wings(n) {
    wing?.removeFromParent();
    const w = n * P + .1, g = wing = new THREE.Group();
    if (shelf) { wingAt = stand({ ...shelf, y: shelf.y ?? at.y }, shelf.face ?? face); const p = wingAt.world(0, 0, 0), dx = p.x - mid.x, dz = p.z - mid.z, c = Math.cos(face), s = Math.sin(face); g.position.set(dx * c - dz * s, p.y - (at.y ?? 0), dx * s + dz * c); g.rotation.y = wingAt.face - face; }
    else {
      const a = -sign * turn, x = sign * (W / 2 + .1 + Math.cos(turn) * w / 2), z = .1 + Math.sin(turn) * w / 2, p = S.world(x, 0, z);
      g.position.set(x, 0, z); g.rotation.y = a; wingAt = stand(p, face + a);
    }
    group.add(g); g.add(thing(leg(w)));
    const t = lean(g);
    t.add(thing(slope(w, PH + GAP * 2 + .02)));
    return t;
  }

  /* ---------- Plates ---------- */
  const slab = tint => moving([[bar(-PW / 2, PW / 2, -PH / 2, PH / 2, 0, .06, 'z'), tint]], .02);
  function plate(into, x, y, text, tint = C.cream) {
    const g = new THREE.Group(); g.position.set(x, y, 0); into.add(g); g.add(slab(tint));
    const o = { g, x, text, k: 1, up: 0, sign: sheet(game, g, { at: { x: 0, y: 0, z: .06 }, w: PW, h: PH, fine: 200, ground: tint, draw: say(text, tint) }) };
    o.words = t => { if (t !== o.text) { o.text = t; o.sign.draw(say(t, tint)); } };
    return o;
  }
  let places = [], stock = [], bits = [], wingTop = null;
  const words = id => cfg.plates.find(p => p.id === id)?.text ?? '', xOf = i => (i - (cfg.slots.length - 1) / 2) * P;
  function build() {
    for (const b of bits.splice(0)) b.isObject3D ? b.removeFromParent() : b.remove();
    for (const o of [...places, ...stock]) { o.plate?.sign.remove(); o.plate?.g.removeFromParent(); }
    kinds = cfg.plates.length;
    wingTop = kinds ? wings(kinds) : null;
    if (!kinds) { wing?.removeFromParent(); wing = null; }
    const table = cfg.slots.some(s => s.head);
    places = cfg.slots.map((s, i) => {
      const x = xOf(i), y = PH / 2 + GAP, frame = thing([[bar(x - PW / 2 - .02, x + PW / 2 + .02, y - PH / 2 - .02, y + PH / 2 + .02, 0, .012), C.slate]], .01), o = { ...s, i, x, plate: null, k: 0 };
      top.add(frame); bits.push(frame);
      bits.push(sheet(game, top, { at: { x, y: PH + GAP * 2 + HEAD / 2 - .01, z: 0 }, w: table ? PW : .3, h: HEAD - .03, ground: table ? C.brass : null, ink: table ? INK : C.cream, draw: p => p.text(s.head ?? String(i + 1), (table ? PW : .3) / 2, (HEAD - .03) / 2, { size: table ? .17 : .22, wide: PW - .06 }) }));
      if (s.fixed) {
        o.plate = plate(top, x, y, s.fixed, '#d9c39a'); o.k = 1;
        const screws = thing([-1, 1].flatMap(a => [-1, 1].map(b => [bar(x + a * (PW / 2 - .05) - .03, x + a * (PW / 2 - .05) + .03, y + b * (PH / 2 - .05) - .03, y + b * (PH / 2 - .05) + .03, .06, .085), C.brass])), .012);
        top.add(screws); bits.push(screws);
      } else bits.push(o.ask = sheet(game, top, { at: { x, y, z: .012 }, w: .5, h: .5, ink: C.hot, draw: p => p.text('?', .25, .25, { size: .5 }) }));
      return o;
    });
    stock = cfg.plates.map((p, i) => { const x = (i - (kinds - 1) / 2) * P, y = PH / 2 + GAP, o = { ...p, x, plate: plate(wingTop, x, y, p.text) }; for (const n of [1, 2]) { const g = slab('#d8c79f'); g.position.set(x + n * .022, y + n * .018, -.02 * n); g.scale.z = .5; wingTop.add(g); } return o; });
    board(cfg.title);
    stale = false; if (hands) { mark(); refill(); }
  }
  let plank = null;
  function board(text) {
    plank?.g.removeFromParent(); plank?.sign.remove(); plank = null;
    if (!text) return;
    const lines = String(text).split('\n'), size = .27, w = Math.min(W + .3, Math.max(1.8, Math.max(...lines.map(l => [...l].length)) * .125 + .3)), h = lines.length * size * 1.15 + .12, y = LOW + TOP * Math.cos(TILT) + .16 + h / 2, z = -TOP * Math.sin(TILT) - .1;
    const g = thing([[bar(-w / 2 - .05, w / 2 + .05, y - h / 2 - .05, y + h / 2 + .05, z - .06, z), C.wood], ...[-1, 1].map(s => [bar(s * w * .4 - .03, s * w * .4 + .03, LOW, y - h / 2, z - .05, z - .01, 'yY'), C.wood])]);
    group.add(g);
    plank = { g, y: y + h / 2, z, sign: sheet(game, group, { at: { x: 0, y, z }, w, h, ground: C.slate, ink: C.cream, draw: p => lines.forEach((l, i) => p.text(l, w / 2, .06 + size * 1.15 * (i + .5), { size, wide: w - .12, ink: C.cream })) }) };
  }

  /* ---------- Hands ---------- */
  let load = null;   /* what is on the pigeon's head */
  const unload = () => { if (load && game.hero?.carrying === load) game.hero.carry(null); load = null; };
  function onHead() {
    const want = hands.held;
    if (!want) return unload();
    if (load?.plate === want) return;
    unload();
    const g = new THREE.Group(), o = plate(g, 0, 0, words(want));
    o.g.rotation.x = -Math.PI / 2 + .35; o.g.position.y = .04; g.scale.setScalar(.8); g.plate = want; load = g;
    game.hero?.carry(g, { weight: .3 });
  }
  const make = () => createPlates(cfg, { on: {
    changed: () => { if (hands) refill(); },
    take(e) { if (blamed === e.from) blamed = null; onHead(); noise(e.from ? 'lift' : 'flip'); on.take?.(e); },
    lay(e) { if (blamed === e.slot) blamed = null; onHead(); noise('disc'); on.lay?.(e); },
    drop(e) { onHead(); noise('back'); on.drop?.(e); },
    clear() { onHead(); noise('back'); on.clear?.(); }
  } });
  function refill() {
    if (stale) return;
    const lies = hands.read();
    for (const o of places) if (!o.fixed) {
      const text = lies[o.id] && words(lies[o.id]);
      if (text) { if (!o.plate) o.plate = plate(top, o.x, PH / 2 + GAP, text); else o.plate.words(text); if (!o.there) o.plate.up = 1; }
      o.there = !!text;
    }
  }
  const pos = o => S.world(o.x, 0, .1), src = o => wingAt.world(o.x, 0, .1), live = () => shown && !hands.locked && flip === 1;
  const spots = [];
  function mark() {
    const area = { y: at.y ?? 0, w: .3, d: .2, reach: 1 }, y = at.y ?? 0;
    spots.length = 0;
    for (const o of places) {
      const p = pos(o), name = o.head ?? `Θέση ${o.i + 1}`, w = { ...area, x: p.x, z: p.z, y };
      if (o.fixed) { spots.push({ ...w, id: `${id}-${o.id}`, reach: .7, verb: 'Κοίτα', title: 'Βιδωμένη πλάκα', when: () => live() && !hands.held, do: () => { noise('stuck'); o.plate.shake = 1; on.fixed ? on.fixed(o.id) : void game.say?.(SCREWED); } }); continue; }
      spots.push({ ...w, id: `${id}-${o.id}`, verb: () => hands.held ? 'Βάλε εδώ' : 'Σήκωσε', title: () => hands.held ? `Πλάκα · ${name}` : 'Πλάκα', when: () => live() && !!(hands.held || o.there), do: () => { hands.held ? hands.lay(o.id) : hands.lift(o.id); } });
    }
    for (const o of stock) { const p = src(o); spots.push({ ...area, id: `${id}-take-${o.id}`, x: p.x, z: p.z, y, verb: 'Πάρε', title: `Πλάκα «${brief(o)}»`, when: () => live() && !hands.held, do: () => { hands.take(o.id); } }); }
  }

  let me = null;
  build(); hands = make(); mark();
  const solids = [S.solid(0, -.26, W, .7, LOW + .5)];
  if (wing) solids.push(wingAt.solid(0, -.26, kinds * P + .1, .7, LOW + .4));
  me = {
    group, solids, spots, slots: () => cfg.slots.map(s => s.id),
    load(o, { now = false } = {}) {
      if (hands.held) { hands.lock(false); hands.drop(); }
      blamed = shining = hint = null; cfg = { ...cfg, ...o }; stale = true; hands = make();   /* what lies there is new at once, what one sees in the middle of the turn */
      if (now) { flip = 1; build(); } else { flip = 0; noise('flip'); }
      return me;
    },
    read: () => hands.read(), get held() { return hands.held; }, get missing() { return hands.missing; }, get count() { const all = hands.mine.length; return { laid: all - hands.missing.length, all }; },
    take: p => hands.take(p), lay: s => hands.lay(s), lift: s => hands.lift(s), drop: () => hands.drop(), clear: () => hands.clear(), put: (s, p) => hands.put(s, p),
    near: () => near, text: () => hands.text(), restore(t) { hands.load(t); refill(); return me; },
    lock(yes = true) { hands.lock(yes); return me; }, get locked() { return hands.locked; },
    blame(s) { if (s && s !== blamed) noise('blame'); blamed = s ?? null; return me; }, get blamed() { return blamed; },
    shine(s) { shining = s ?? null; return me; }, hint(s) { hint = s ?? null; return me; }, show(yes = true) { shown = !!yes; return me; },
    panel(...more) {
      const list = !shown || hands.locked ? [] : hands.held ? [button('Άφησέ το', () => hands.drop(), { key: 'KeyQ' })]
        : [...cfg.plates.map((o, i) => button(brief(o), () => hands.take(o.id), { key: `Digit${i + 1}` })), ...me.count.laid ? [button('Βγάλε όλες τις πλάκες μου', () => hands.clear(), { key: 'KeyR' })] : []];
      return list.length || more.length ? row(...more, ...list) : null;
    },
    where(what) {
      if (what === 'title') return S.world(0, (plank?.y ?? 1.5) + .2, plank?.z ?? 0);
      const s = places.find(o => o.id === what), k = stock.find(o => o.id === what);
      return s ? S.world(s.x, 1.55, -.25) : k ? wingAt.world(k.x, 1.5, -.25) : what === 'shelf' && wingAt ? wingAt.world(0, 1.5, -.25) : null;
    },
    get frame() { const w = kinds && !shelf ? kinds * P : 0, x = sign * (w * Math.cos(turn)) / 2, c = S.world(x, 0, -.2), all = W + w * Math.cos(turn); return { yaw: face + Math.PI, pitch: .62, reach: Math.max(4, all * .76), across: all + .6, about: { x: c.x, z: c.z, k: .6 } }; },
    update(dt, time, who = game.hero) {
      hero = who;
      const close = away(who, at) < 20;   /* from farther only the wood is drawn */
      top.visible = close; if (wingTop) wingTop.visible = close; plank?.sign.show(close);
      if (flip < 1) { const was = flip; flip = Math.min(1, flip + dt * 2.2); if (was < .5 && flip >= .5) build(); top.scale.y = Math.max(.02, Math.abs(Math.cos(flip * Math.PI))); }
      else top.scale.y = 1;
      let min = 1.2; near = null;
      if (hero) for (const o of places) { const p = pos(o), d = Math.hypot(p.x - hero.x, p.z - hero.z); if (d < min) { min = d; near = o.id; } }
      if (!close) return;
      const blink = pulse(time);
      for (const o of places) {
        const on = o.fixed || o.there, p = o.plate;
        o.k = ease(o.k, on ? 1 : 0, dt, 12); if (o.ask) { o.ask.show(!on); o.ask.fade(hint === o.id || hands.held ? .5 + .5 * blink : .75); }
        if (!p) continue;
        p.g.visible = o.k > .03; p.up = ease(p.up, 0, dt, 8); p.shake = Math.max(0, (p.shake ?? 0) - dt * 2.5);
        p.g.position.set(o.x + Math.sin(p.shake * 26) * .025 * p.shake, PH / 2 + GAP, .5 * p.up + (hint === o.id ? .06 * blink : 0)); p.g.scale.setScalar(Math.max(.03, o.k));
        const tint = blamed === o.id ? C.bad : shining === o.id ? C.hot : '#ffffff'; if (p.tint !== tint) p.sign.tint(p.tint = tint);
      }
      for (const o of stock) { const hot = shown && !hands.held && (hint === 'shelf' || hint === o.id); o.plate.g.position.z = hot ? .05 + .05 * blink : 0; const tint = hot && blink > .5 ? '#ffe680' : '#ffffff'; if (o.plate.tint !== tint) o.plate.sign.tint(o.plate.tint = tint); }
    }
  };
  return me;
}

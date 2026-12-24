/* A tape with a machine at work on it (docs/places/tower.md, 4): squares in a row, a head that rolls over them, over it the ribbon ⟨⟨M⟩⟩ with a piece for
   each line of the table, a counter of steps and two small lamps. It is the universal machine, small and large. What it runs is worked out in tapes.js.

     const reel = createReel(game, { id: 'trial', at: { x, y, z }, face, cells: 12, crank: true, on });
     scene.add(reel.group);  world.solids.push(...reel.solids);  spots: [...reel.spots, …]  reel.update(dt, time, who)
       at       the floor under the middle of its front. face: where it looks, 0 south, π/2 east. Local x is to the right of whoever reads it
       cells    how many squares can be seen, .5 m each (size). lit: only so many round the head are bright, the rest are dark. 0: all
       up       how high the middle of the squares is, 1.35. stand: false: it hangs on a wall and has no legs and nothing to bump into
       bend     radius in metres: the row follows a round wall, seen from inside. at is then the middle of the row, on the wall
       crank    true: a crank stands at its right end, and E turns it: on.turn(), or reel.step() if there is no on.turn. crankWhen: () => …
       ribbon counter lamps   false: it has none
       on       step(e)  a step was made: { steps, line, next, state, head, tape, halted }      halt(e)  it stands in a halting state (the lamp ΝΑΙ is lit by then)
                turn()   the crank      Nothing is told by load()
     What is on it
     reel.load({ machine, word, name: '⟨⟨Α⟩⟩', input: 'w = aa', ribbon, after })      machine as in src/theory/turing.js. name: before the ribbon. input: on a slip
                       behind it. ribbon: other words than code(machine).pieces, a list of strings, e.g. ['⟨⟨D⟩⟩']; [] none. after: so many steps are behind it already
     reel.load(null)   it is empty: dark squares and no ribbon
     reel.step()       one step → the same as on.step gets, or null when there is nothing to do. The piece that was carried out is lit
     reel.run(speed)   steps a second, until it halts or reel.stop(). reel.running          reel.rewind()   the same machine from the beginning
     reel.light('yes' | 'no' | null)     reel.show(false): no spot     reel.auto = false: it lights nothing by itself
     reel.now          { steps, line, next, state, head, tape, halted } or null, for tape() of src/ui/pieces.js: t.set(now.tape, now.head, now.state)
     reel.hint(yes)    the crank blinks        reel.where('crank' | 'head' | 'ribbon' | 'lamps' | 'middle')   { x, y, z } for the arrow of a goal
     reel.frame        for game.frame(): the picture from which one reads it       reel.width  metres
     reel.strip        a piece for game.panel(row(reel.strip)): the same tape, and it stays right by itself
     see (26)           from farther than this only the squares are drawn, without letters. A floor up or down counts twice, here and at the others */
import { tape as paper } from '../../../ui/pieces.js';
import { C, PIECES, THREE, away, bar, ease, lamp, lying, moving, pulse, rounded, sheet, stand, thing } from './tools.js';
import { code, createRun, view } from './tapes.js';
import { loft, placed, pose } from '../../../engine/shapes.js';

const DARK = '#565e92', OUT = '#a9a4b8';   /* squares that are not lit, pieces of the ribbon that rest */

export function createReel(game, { id = 'reel', at, face = 0, cells = 12, size = .5, lit = 0, up = 1.35, stand: legs = true, bend = 0, crank = false, crankWhen = () => true, ribbon = true, counter = true, lamps = true, silent = false, see = 26, on = {} } = {}) {
  const S = stand(at, face), { group } = S, k = size / .5, W = cells * size, H = size / 2, F = legs ? 0 : .16, BOX = 1.16, END = .34, near = new THREE.Group();
  group.name = `reel ${id}`; group.add(near);
  /** Along the row, s metres to the right of its middle: where that is and how it is turned. */
  const place = (s, out = 0) => { if (!bend) return { x: s, z: F + out, ry: 0 }; const a = s / bend, r = bend - F - out; return { x: Math.sin(a) * r, z: bend - Math.cos(a) * r, ry: -a }; };
  const put = (shape, s, y, out = 0) => { const p = place(s, out); return placed(shape, pose(p.x, y, p.z, p.ry)); };
  const hold = (s, y, out = 0, into = near) => { const g = new THREE.Group(), p = place(s, out); g.position.set(p.x, y, p.z); g.rotation.y = p.ry; into.add(g); return g; };
  const noise = (name, s = 0, o) => { if (!silent) { const p = place(s), w = S.world(p.x, 0, p.z); game.sound?.(name, { x: w.x, z: w.z, ...o }); } };

  /* ---------- What stands still ---------- */
  const bx = W / 2 + BOX / 2, RAIL = up + H + .5 * k + .38, parts = [];
  for (let i = 0; i < cells; i++) {
    const s = (i - (cells - 1) / 2) * size, t = i ? .012 : 0;
    parts.push([put(bar(-size / 2 - .01, size / 2 + .01, -H - .05, H + .05, -.13, -.02, 'xX'), s, up), C.iron], [put(bar(-size / 2 - .01, size / 2 + .01, -H - .13, -H - .05, -.13, .09, 'xX'), s, up), C.brass], [put(bar(-size / 2 - .01, size / 2 + .01, H + .05, H + .1, -.13, .05, 'xX'), s, up), C.dark]);
  }
  parts.push([put(bar(-END / 2, END / 2, -H - .18, H + .18, -.16, .14), -W / 2 - END / 2, up), C.brass]);
  parts.push([put(bar(-BOX / 2, BOX / 2, -.72, .72, -.2, .1), bx, up), C.steel], [put(bar(-BOX / 2 - .04, BOX / 2 + .04, .72, .8, -.24, .14), bx, up), C.brass], [put(bar(-.5, .5, .18, .68, .08, .13), bx, up), C.dark]);
  if (legs) for (const s of [-W / 2 - END / 2, bx]) parts.push([put(bar(-.09, .09, -up, -H - .1, -.14, -.02, 'yY'), s, up), C.wood], [put(bar(-.16, .16, -up, -up + .1, -.4, .28, 'y'), s, up), C.wood]);
  if (ribbon) for (let i = 0, n = Math.max(1, Math.ceil((W + BOX) / (bend ? 1 : 9))), w = (W + BOX) / n; i < n; i++) parts.push([put(bar(-w / 2, w / 2, 0, .05, -.1, -.05, bend ? 'xX' : ''), -W / 2 + w * (i + .5), RAIL + .2 * k), C.brass]);
  if (ribbon) for (const s of [-W / 2 - .06, W / 2 + BOX - .1]) parts.push([put(bar(-.035, .035, up + H, RAIL + .25 * k, -.12, -.06), s, 0), C.brass]);
  group.add(thing(parts));

  /* ---------- Squares ---------- */
  const G = size * .88, squares = Array.from({ length: cells }, (_, i) => { const s = (i - (cells - 1) / 2) * size, g = hold(s, up); return { s, sign: sheet(game, g, { at: { x: 0, y: 0, z: 0 }, w: G, h: G, ground: C.white, text: '' }) }; });
  let run = null, first = 0, slid = 0, spoken = '', hint = false, on_ = true;
  const row = i => (i - (cells - 1) / 2) * size;

  /* ---------- The head ---------- */
  const T = Math.max(.62, size * .95), head = moving([
    [bar(-H - .05, -H + .015, -H - .09, H + .09, .02, .1), C.hot], [bar(H - .015, H + .05, -H - .09, H + .09, .02, .1), C.hot], [bar(-H - .05, H + .05, H + .03, H + .11, .02, .12), C.hot], [bar(-H - .05, H + .05, -H - .11, -H - .03, .02, .12), C.hot],
    [bar(-T / 2 - .03, T / 2 + .03, H + .1, H + .1 + .4 * k, -.02, .1), C.brass], [bar(-.05, .05, H + .1 + .4 * k, H + .16 + .4 * k, -.02, .06), C.dark]]);
  const state = sheet(game, head, { at: { x: 0, y: H + .1 + .2 * k, z: .1 }, w: T, h: .34 * k, ground: C.cream, text: '' });
  near.add(head);
  let hs = 0, dip = 0;

  /* ---------- Counter, lamps, crank ---------- */
  const desk = hold(bx, up, .1), digits = counter ? [0, 1, 2, 3].map(i => sheet(game, desk, { at: { x: -.36 + i * .24, y: .34, z: .03 }, w: .21, h: .27, ground: '#1d2036', ink: '#ffd98a', text: '0' })) : [];
  if (counter) sheet(game, desk, { at: { x: 0, y: .575, z: .03 }, w: .94, h: .19, ground: C.dark, ink: C.cream, text: 'ΒΗΜΑΤΑ' });
  const lights = lamps ? { yes: lamp(game, desk, { x: -.27, y: 0, z: .01, w: .48, h: .3, words: 'ΝΑΙ' }), no: lamp(game, desk, { x: .27, y: 0, z: .01, w: .48, h: .3, words: 'ΟΧΙ', yes: false }) } : {};
  const wheel = crank && moving([[lying(loft([[0, .26], [.05, .26]], 14), 0, 0, 0), C.brass], [lying(loft([[.05, .07], [.11, .07]], 8), 0, 0, 0), C.dark], [bar(-.035, .035, 0, .3, .06, .11), C.iron], [lying(loft([[.08, .055], [.3, .065], [.32, .03]], 8), 0, .27, 0), '#e2452b']]);
  if (wheel) { wheel.position.set(0, -.45, .02); desk.add(wheel); }
  let turn = 0, turned = 0;
  const count = n => digits.forEach((d, i) => d.set(String(Math.min(9999, n)).padStart(4, '0')[i]));

  /* ---------- The ribbon ---------- */
  const strips = [], mark = moving([[bar(-.5, .5, -.5, .5, -.012, 0), C.hot], [bar(-.5, .5, -.5, .5, -.024, -.012), C.wood]], .02);   /* wood behind: whoever walks round it sees the back of a ribbon */
  mark.visible = false; near.add(mark);
  function hang(name, pieces, input) {
    for (const s of strips.splice(0)) { s.sign.remove(); s.g.removeFromParent(); }
    mark.visible = false;
    if (!ribbon || !pieces) return;
    const h = .38 * k, all = W + BOX - .2, end = t => t ? Math.max(.7, .13 * [...t.replace(/⟨⟨|⟩⟩/g, 'M')].length + .3) * k : 0, a = end(name), b = end(input), w = Math.min(2.35 * k, (all - a - b - .1) / Math.max(1, pieces.length));
    let x = bend ? -(a + b + pieces.length * (w + .02) + .12) / 2 : -W / 2 + .02;
    const add = (words, w, tint, kind, i) => {
      const g = hold(x + w / 2, RAIL, .02); x += w + .02;
      strips.push({ g, w, h, kind, i, tint, sign: sheet(game, g, { at: { x: 0, y: 0, z: 0 }, w, h, fine: 170, ground: '#ffffff', draw: p => { if (kind === 'piece') p.box(.012, .012, w - .024, h - .024, { line: .02 }); rounded(p, words, w / 2, h / 2, { size: h * (kind === 'piece' ? .78 : .86), wide: w * .93 }); } }).tint(tint) });
    };
    if (name) add(name, a, C.white, 'name');
    pieces.forEach((t, i) => add(t, w, PIECES[i % PIECES.length], 'piece', i));
    if (input) { x += .08; add(input, b, C.white, 'input'); }
  }
  const piece = i => strips.find(s => s.kind === 'piece' && s.i === i);
  function glow(i) {
    const p = piece(i);
    for (const s of strips) if (s.kind === 'piece') s.sign.tint(!p || s === p ? s.tint : '#' + new THREE.Color(s.tint).multiply(new THREE.Color(OUT)).getHexString());
    mark.visible = !!p;
    if (p) { mark.position.copy(p.g.position); mark.rotation.copy(p.g.rotation); mark.scale.set(p.w + .1, p.h + .1, 1); }
  }

  /* ---------- Running ---------- */
  const now = () => run && { steps: run.steps, line: run.line, next: run.next, state: run.state, head: run.head, tape: run.tape, halted: run.halted };
  function paint(still) {
    const was = first;
    first = run ? view({ head: run.head, first }, cells) : 0;
    if (run && Math.abs(first - was) === 1 && !still) slid = (first - was) * size; else if (first !== was || still) slid = 0;
    const t = run?.tape ?? [], h = run ? run.head - first : -99;
    squares.forEach((q, i) => {
      q.sign.set(run ? t[first + i] ?? '⊔' : '');
      const tint = !run || lit && Math.abs(i - h + .5) > lit / 2 ? DARK : '#ffffff';
      if (q.tint !== tint) q.sign.tint(q.tint = tint);
    });
    if (run) { state.set(run.state); if (still) hs = row(h); }
    head.visible = !!run;
    count(run?.steps ?? 0); glow(run && run.line >= 0 ? run.line : null);
    strip?.set(t, run?.head ?? 0, run?.state ?? '');
  }
  let strip = null, speed = 0, wait = 0, loaded = null;
  function step() {
    if (!run?.step()) return null;
    dip = 1; paint();
    noise('disc', hs, { gain: .5 });
    const e = now();
    on.step?.(e);
    if (run?.halted) { speed = 0; if (reel.auto) { reel.light('yes'); noise('yes', bx); } on.halt?.(e); }
    return e;
  }
  function crankIt() { turned += Math.PI * 2; noise('roll', bx, { gain: .6 }); if (on.turn) on.turn(); else step(); }

  /* The spot is the crank itself, so whoever turns it looks at it, and so does his lens. */
  const mid = place(bx, .2), spot = S.world(mid.x, 0, mid.z), over = (s, y) => { const p = place(s, .1); return S.world(p.x, y, p.z); };
  const reel = {
    group, auto: true, width: W + BOX + END,
    solids: legs ? [S.solid((BOX - END) / 2, F - .06, W + BOX + END, .36, up + .7)] : [],
    spots: crank ? [{ id: `${id}-crank`, x: spot.x, z: spot.z, y: at.y ?? 0, w: .4, d: .4, reach: 1.7, verb: 'Γύρνα', title: 'Μανιβέλα', when: () => on_ && crankWhen(), do: crankIt }] : [],
    load(o, { keep = false } = {}) {
      loaded = o; speed = 0; slid = 0; first = 0;
      run = o ? createRun(o.machine, o.word ?? '', { after: o.after ?? 0 }) : null;
      if (!keep) hang(o?.name, o ? o.ribbon ?? code(o.machine).pieces : null, o?.input);
      reel.light(null); paint(true);
      return reel;
    },
    rewind() { return loaded ? reel.load({ ...loaded, after: 0 }, { keep: true }) : reel; },
    step, crank: crankIt,
    run(v = 1) { speed = v; wait = 0; return reel; }, stop() { speed = 0; return reel; }, get running() { return speed > 0; },
    light(what) { for (const l in lights) lights[l].light(l === what); return reel; },
    get now() { return now(); }, get loaded() { return loaded; },
    /** The same tape for game.panel(), and it stays right by itself. */
    get strip() { strip ??= paper('', { name: 'Ταινία' }); strip.set(run?.tape ?? [], run?.head ?? 0, run?.state ?? ''); return strip; },
    hint(yes = true) { hint = !!yes; return reel; }, show(yes = true) { on_ = !!yes; return reel; },
    where(what = 'middle') { return what === 'crank' ? over(bx, up + .3) : what === 'lamps' ? over(bx, up + 1) : what === 'head' ? over(hs, up + H + .6 * k) : what === 'ribbon' ? over(0, RAIL + .4) : over(0, up); },
    get frame() { const c = S.world(BOX / 2, 0, 0), wide = Math.min(W + BOX, 9); return { yaw: face + Math.PI, pitch: .3, reach: Math.max(5, wide * .8), across: wide + .6, about: { x: c.x, z: c.z, k: .5 } }; },
    update(dt, time, who = game.hero) {
      near.visible = away(who, at) < see;
      if (speed > 0) { wait += dt; for (let n = 0; wait > 1 / speed && speed > 0 && n < 4; n++) { wait -= 1 / speed; if (!step()) speed = 0; } wait = Math.min(wait, 1 / speed || 0); }
      if (!near.visible) return;
      const h = run ? row(run.head - first) : 0;
      slid = ease(slid, 0, dt, 12); hs = ease(hs, h, dt, 12); dip = Math.max(0, dip - dt * 4);
      if (slid !== spoken) { spoken = slid; for (const q of squares) { const i = q.sign.mesh.parent, p = place(q.s + slid, 0); i.position.set(p.x, up, p.z); i.rotation.y = p.ry; q.sign.mesh.visible = Math.abs(q.s + slid) < W / 2 + size * .2; } }
      const p = place(hs, .02 + .05 * Math.sin(dip * Math.PI)); head.position.set(p.x, up, p.z); head.rotation.y = p.ry;
      for (const l in lights) lights[l].update(dt, time);
      if (wheel) { turn = ease(turn, turned, dt, 9); wheel.rotation.z = -turn; wheel.scale.setScalar(1 + (hint ? .12 * pulse(time) : 0)); }
    }
  };
  paint(true);
  return reel;
}

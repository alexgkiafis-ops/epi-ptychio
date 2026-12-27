/* The rails of a regular expression on the ground (docs/places/plain.md, 4): every sign of the expression is a piece of track, steel on sleepers in a bed of stones. What becomes what is
   told in track.js, which is all of this without a picture: a letter is a straight with its plate, ∪ opens into branches and closes again, a star is a round beside the line that comes back
   to the same small turning disc: it leaves it the way he was going and comes back from behind, and small arrows between the rails say so. On the left the > , on the right the buffer where the line ends. Right behind the line, away from the reader, stands a small engine on a track of its own, and
   every letter that is read adds a wagon at the end of its train: engine, b, a, from left to right, as the word is written. Try it: ?place=k25/land-plain.

     const rails = createRails(game, tree, { id, x, z, face, y: 1, fit, tall, least, sign, board, on, silent, halts, judge, speaks });   scene.add(rails.group)
     world.solids.push(...rails.solids);   spots: [...rails.spots, …]    rails.update(dt, time, who) in every frame
       tree       of src/theory/regex.js: parse('(ba)*'). null, or null anywhere in it: a piece that is still missing, with its sleepers and without rails
       x, z       the > at the left end, on the axis of the line. From there it goes to the right of whoever looks towards face (π, the north, if not told)
       fit, tall  metres it may be long and deep (40, 40). Longer ones are drawn smaller, down to least (a half, 0 to fit everything the telegraph can write). rails.fits: false when even that is too long, then all of it is a missing piece
       sign       true: the expression on a board on two legs, behind the train. { w }: so many metres wide (2.4). board: a surface of the place that has it too: { at: { x, y, z }, face, w, h, ground, ink, size }
       halts      () → is he to go round now? Then he stops on the disc, also with a key held (along.js)
       judge      (word) → which wagon must not be there, or −1. The train at the end is read by it: green, up to the red one. Without it every wagon is only read
       speaks     () → 'now' somebody speaks about the train at the end: it stays, even if he goes. 'soon' or 'else': she is on the way to it, or speaks of something else. As long as it is not null E does not send him home
       on         ready()  a word begins, and the train is an engine alone                                 turn({ path })  he has turned in at a disc
                  step({ letter, i, word, path })   the plate goes down, the letter is read, its wagon comes      back({ i, word })   he went back over it, or past the disc where he won it: wagons roll off
                  wrong({ got, path })              there is no train, and what lies ahead rattles. path null: the end      end({ word, news })  he is through (createWalk)       open()  he goes back from there       gone()  he has left

     The one idea: the train behind the line is always the word of the way from the > to where he stands, and the line always answers. Walked forward a plate gives its wagon, walked back it takes it
     again, and past a disc go all that were won there. Whoever comes in at a disc or at the end has a train at once if no letter is missing before him. Otherwise there is none: the > blinks hard, plates,
     disc and buffer rattle, and the rails lead only back. At the end the train is read, every time, also when nobody stands there. From there he may go back and do more, and it is another train.
     Bright is what can still come, dark is what cannot, but for the letters that hang on the train: those he has, and has not lost (the user, 27/12/2026: «how does it become clear in the tracks that we have made the change from a* to b* and so going back to a is no longer an option?»).
     It goes by the word: as soon as the wagon of a letter has coupled, every rail, plate, disc and sign of the expression that this train can no longer come to goes dark (walk.shut, SHUT), and a switch is heard
     if a letter goes with it that he has not just read. The wagons roll off, and it is bright again. No train, nothing dark.
     Walking    guide(world, lines)   let the rails steer his feet (along.js). The arrow keys are the camera’s, as everywhere
                rails.walk()   from now on. rails.rest(dead)  no more: he sits down to write. dead: what lies there cannot be read, and looks it
                E: at a disc, and all the way round it, `<id>-round-<i>`. Where there is no train, and beside one that is through, `<id>-home`: he runs back to the > by himself
                rails.reading  null or { word, ready, over, path } (createWalk)      rails.next()  where he goes next, { x, y, z }: the >, the plate that is due, the end. null: the word is over
                rails.wagons  the letters on the train, without those that are rolling off      rails.leaves  how many are rolling off      rails.answers  how often the end has answered      rails.reads  it is being read just now
                rails.trail  the edges behind him, from the > on, or null      rails.on  the rails lead him      rails.takes  he is on the line, led or not (above of along.js): here one sees it from above      rails.waiting  they have stopped him      rails.led  he goes by himself      rails.holds  they have had him since he came, and he is still beside them
     Alone      await rails.run('ab', { each, fast })   a light goes along the rails as far as the word goes, the plates go down under it, and the train gets its wagons
                               → { word, yes, read, letter }. each(letter, i), fast: () => s.skipped      rails.hurry()  whatever moves is there at once
     Building   rails.set(tree, { now, text })   other rails: what lay there already stays, the rest is laid piece by piece. text: what its board says instead      rails.tree  rails.words  the expression as text
     Seen       rails.show(yes)   rails.train('ab')   these wagons stand there at once
                rails.hint({ path } | { disc: path } | null)  it blinks        rails.board(yes)  its board is lit as long as somebody speaks of it        rails.gives('ε, a, aa, …')  with chalk under its board. null: nothing
     Where      rails.where({ path } | { start: true } | { end: true } | { disc: path } | { train: true })  → { x, y, z } or null       rails.inside(x, z, m)      rails.beside(x, z)  metres from its bed      rails.calls(yes, dt)  a light runs over it now and then: here one walks      rails.box  { x0, x1, z0, z1 }
                rails.clear(eye, who)  hide the sign if it gets between the lens and him, after the camera moves
                rails.view(w, h, tilt, deep)  the picture for game.frame(): all of it, with the train and its sign, on a screen of that shape. tilt: how steeply it looks down, in radians, if not as usual. deep: metres before the line that are in it too (.2). A phone has no room for that. There the board on the wall is in it anyway
     wagon(game, 'b')   one small wagon alone, with its letter, for whoever needs one: a Group on y 0 that looks along x
     How much room it takes, before it is built: room(tree) of track.js → { long, up, down } in metres from the axis: ba 7.2, .7, .7 · a ∪ b 8.5, 1.7, 1.7 · a* 7.7, .7, 3.9 · (ba)* 9.9, .7, 3.9 ·
     b*a* 12.6, .7, 3.9. The train wants 2.3 more behind it, and its sign 1.1 more behind that. The > wants 1.1 on the left, the buffer 1.1 on the right */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { INK, pixel } from '../../../engine/ink.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { statue } from '../../../engine/statue.js';
import { sampleBatch, samples } from '../../../engine/samples.js';
import { TINT, stroke } from './look.js';
import { TRACK, chain, createNet, createWalk, picture, pieces, point, route, shaded, spell, within } from './track.js';
import { createRunner } from './along.js';

const T = TRACK, CLOSE = .9, BLINKS = 1.44, MOST = 60, DISCS = 8, LEFT = MOST + DISCS, TRAIN = LEFT + 1;   /* in the list of states: the edges, one disc per pair of signs at the telegraph, the > and the track of the train */
const LETS = .3, GAUGE = .3, SLEEPER = { long: .54, wide: .1, high: .06, every: .5 }, RAIL = { wide: .034, high: .125 }, TOP = .05;   /* halves of what is wide or long. TOP: of a disc. LETS: seconds in which a wagon that is taken off is lit before it rolls: one sees which, and when */
const PLATE = { high: .15, sink: .045 }, WAGON = 1.46, OFF = 1.75;   /* WAGON: from one to the next. OFF: from the outermost bed to the track of the train: whoever stands on the line hides nothing of it */
const NEAR = 26, SIGNS = 130, FAR = 130;   /* metres: from here on the rails are only painted on their bed and all that stands on them is one thing (statue.js), that is gone, and nothing at all is drawn */
const clock = { value: 0 }, colour = c => new THREE.Color(c), mix = (a, b, k) => k ? '#' + colour(a).lerp(colour(b), k).getHexString() : a, ease = (now, to, dt, speed) => { const v = now + (to - now) * (1 - Math.exp(-dt * speed)); return Math.abs(v - to) < .002 ? to : v; };

/* ---------- What lies on the ground is one thing to draw, or two for whoever is near ---------- */
const SHUT = .3, TILE = '#74675c';   /* seconds in which it goes dark, or is bright again. TILE: a plate then */
/* kind of a corner: 0 the bed · 1 sleepers and 2 rails, painted · 3 wood · 4 the top of a rail · 5 its side · 6 a disc · 7 brass · 8 ink · 9 iron
   state, for each edge: how much is dull (below 0: dark), how many metres of it lie there, how strongly it glows (below 0: red), and where on it the light is that goes along */
const ground = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  uniforms: { time: clock, state: { value: Array.from({ length: TRAIN + 1 }, () => new THREE.Vector4(0, 1e3, 0, -99)) }, alpha: { value: 1 }, every: { value: SLEEPER.every }, dark: { value: colour(INK) }, brass: { value: colour(TINT.brass) }, hot: { value: colour(TINT.hot) }, bad: { value: colour(TINT.bad) } },
  vertexShader: `attribute vec4 at; attribute vec2 of; uniform vec4 state[${TRAIN + 1}]; varying vec4 p; varying vec2 q; varying float kind; varying vec4 st;
    void main() {
      p = at; kind = of.x; q = position.xz; st = state[int(of.y + .5)];
      vec3 v = position; if (kind > .5) v.y += (1. - clamp((st.y - at.x) * 1.4, 0., 1.)) * .55;   /* what is just being laid comes down from above */
      gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.);
    }`,
  fragmentShader: `uniform float time, alpha, every; uniform vec3 dark, brass, hot, bad; varying vec4 p; varying vec2 q; varying float kind; varying vec4 st;
    float hash(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      if (p.x > st.y) discard;
      float u = abs(p.y), far = clamp(max(fwidth(q.x), fwidth(q.y)) * 9. - .5, 0., 1.), glow = abs(st.z), on = exp(-pow((p.x - st.w) * 1.2, 2.));
      vec3 shine = st.z < 0. ? bad : hot, c; float much = 0.;
      if (kind < .5) {
        /* stones, a few to a hand, darker between them; at its edge they lie loose */
        vec2 g = q / .062; float h = hash(floor(g)), k = hash(floor(g / 3.) + 7.);
        if (u > .57 + .13 * mix(hash(floor(vec2(p.x, sign(p.y)) / vec2(.1, 1.))), .5, far)) discard;
        c = mix(h < .3 ? vec3(.60, .53, .49) : h < .62 ? vec3(.70, .63, .57) : h < .9 ? vec3(.79, .72, .63) : vec3(.48, .42, .42), vec3(.69, .62, .56), far);
        c *= (.93 + .12 * k) * (1. - .2 * smoothstep(.44, .7, u)); much = .3;
      } else if (kind < 2.5) {
        float n = floor(p.z / every + .5), s = fract(p.x * n / p.z), w = fwidth(p.x * n / p.z), v = fwidth(p.y);
        if (kind < 1.5) { if (u > .54 || s < .3 || s > .7) discard; c = mix(vec3(.45, .29, .20), vec3(.33, .21, .16), step(.6, s)); }
        else { float r = abs(u - .3); if (r > .055 + v * .5) discard; c = mix(vec3(.93, .87, .76), dark, step(.034, r)); much = .9; }
      } else if (kind < 3.5) { float g = hash(vec2(floor(p.z * 26.), floor(p.x * 3.7))); c = mix(vec3(.50, .33, .22), vec3(.40, .26, .18), g) * p.w; much = .25; }
      else if (kind < 4.5) { c = mix(vec3(.95, .89, .78), vec3(.80, .76, .76), step(.5, fract(p.x * 1.7 + p.z))) * p.w; much = 1.; }
      else if (kind < 5.5) { c = vec3(.46, .33, .30) * p.w; much = .6; }
      else if (kind < 6.5) {
        /* a small disc that turns, of planks in a ring of iron, with a piece of track across it */
        vec2 d = p.yz; float r = length(d), e = fwidth(r), row = floor(d.y * 4.6 + .5), gap = abs(fract(d.y * 4.6 + .5) - .5);
        if (r > 1.) discard;
        c = mix(vec3(.62, .42, .27), vec3(.52, .34, .22), hash(vec2(row, floor(d.x * 1.3 + row * .4)))); c = mix(c, vec3(.27, .17, .14), step(.44, gap));
        float rail = abs(abs(d.y) * .8 - .3); c = mix(c, vec3(.92, .86, .76), step(rail, .034)); c = mix(c, vec3(.30, .21, .20), step(.034, rail) * step(rail, .06));
        float ring = smoothstep(.83 - e, .83 + e, r); c = mix(c, vec3(.36, .31, .35) * (1.12 - .35 * dot(normalize(d + 1e-4), vec2(.55, .83))), ring); c = mix(c, dark, smoothstep(.95 - e, .95 + e, r)); much = .35 + .5 * ring;
      } else c = kind < 7.5 ? brass : kind < 8.5 ? dark : vec3(.15, .11, .12) * p.w;
      if (kind > 6.5 && kind < 7.5) much = 1.;
      c *= 1. - .66 * clamp(-st.x, 0., 1.);
      c = mix(c, shine, min(1., glow * much)); c = mix(c, vec3(1., .97, .74), min(1., on * (.55 + much)));
      c = mix(c, vec3(.72, .60, .49), max(st.x, 0.) * .7);
      gl_FragColor = vec4(c, alpha);
    }`
});

/** Corners for that: every method adds something to one of the two lists. s: how large a metre is. */
function corners(s) {
  const pos = [], at = [], of = [];
  const put = (x, y, z, a, b, c, light, kind, edge) => { pos.push(x, y, z); at.push(a, b, c, light); of.push(kind, edge); };
  /** Which way is left of a line, at each of its points: a unit, longer in a corner. */
  const sides = pts => pts.map((p, i) => { const u = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, d = i ? u(pts[i - 1], p) : u(p, pts[1]), e = i < pts.length - 1 ? u(p, pts[i + 1]) : d, m = [d[0] + e[0], d[1] + e[1]], l = Math.hypot(...m) || 1, k = 1 / Math.max(.6, (m[0] * d[0] + m[1] * d[1]) / l); return [m[1] / l * k, -m[0] / l * k]; });
  /** A strip along pts from off0, y0 to off1, y1 across it. from, to: only this part of it, in metres. */
  function strip(pts, off0, y0, off1, y1, kind, edge, { from = 0, to = Infinity, lit = () => 1, long } = {}) {
    let line = pts, start = 0;
    const len = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), end = Math.min(to, len);
    if (from > 0 || end < len) { const a = point(pts, from), b = point(pts, end), out = [[a.x, a.y]]; let m = 0; for (let i = 1; i < pts.length; i++) { m += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (m > from + .01 && m < end - .01) out.push(pts[i]); } out.push([b.x, b.y]); line = out; start = from; }
    if (end - start < .02) return;
    const n = sides(line); let m = start, last = null;
    line.forEach((p, i) => {
      if (i) m += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]);
      const k = lit(n[i]), a = [p[0] + n[i][0] * off0 * s, y0, p[1] + n[i][1] * off0 * s, m / s, off0, (long ?? len) / s, k, kind, edge], b = [p[0] + n[i][0] * off1 * s, y1, p[1] + n[i][1] * off1 * s, m / s, off1, (long ?? len) / s, k, kind, edge];
      if (last) for (const v of [last[0], a, last[1], last[1], a, b]) put(...v);
      last = [a, b];
    });
  }
  /** A bar that lies across the line at a point: its top and its two long sides. Its ends are as high as two fingers, and nobody has ever seen them. */
  function bar(p, half, wide, y0, y1, kind, edge, m, id) {
    const nx = p.dy, ny = -p.dx, c = (a, b, y) => [p.x + nx * a * s + p.dx * b * s, y, p.y + ny * a * s + p.dy * b * s], q = [[-half, -wide], [half, -wide], [half, wide], [-half, wide]];
    const face = (list, light) => { for (const i of [0, 1, 2, 0, 2, 3]) put(...list[i], m, 0, id, light, kind, edge); };
    face(q.map(([a, b]) => c(a, b, y1)), 1);
    for (const i of [0, 2]) { const [a, b] = q[i], [e, f] = q[i + 1]; face([c(a, b, y0), c(e, f, y0), c(e, f, y1), c(a, b, y1)], i ? .74 : .5); }
  }
  const build = () => { const g = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', pos, 3], ['at', at, 4], ['of', of, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); g.computeBoundingSphere(); return g; };
  return { put, strip, bar, build };
}

/* ---------- Small things ---------- */
const shade = ([nx, ny, nz]) => { const k = .7 + .3 * Math.max(0, ny) + .1 * nz - .06 * nx; return [k * 1.02, k * .99, k * .98]; };
function thing(parts, line = .02) { const b = batch(shade), m = flat(); for (const [s, tint, o] of parts) if (s) b.add(s, m, { tint, line: true, ...o }); return sampleBatch(b.build({ line })); }
const bar = (x0, x1, y0, y1, z0, z1, tint, o) => [block(x0, x1, y0, y1, z0, z1, { size: 0 }), tint, o], thin = { line: false };
const G = { green: '#2c5a48', dark: '#1f4236', cream: '#f1dfb6', black: '#2b2632', red: '#b9342a', brass: '#dfa93a', lit: '#ffdf8c', wood: '#a8683f', rust: '#a5563a', stone: '#c9bdb0', seat: '#8f4634', case: '#7d4a63' };
/** The wheels as one sees them, a dark disc each, on both sides; and the frame that rests on them. */
const wheels = (xs, r = .16) => shape(tri => { for (const x of xs) for (const s of [1, -1]) for (let i = 1; i < 6; i++) { const c = k => { const a = k / 7 * 6.2832 * -s; return [x + Math.sin(a) * r, r + Math.cos(a) * r, s * .4, 0, 0]; }; tri(c(0), c(i), c(i + 1)); } }, { flat: true });
const under = (l, xs, r) => [[wheels(xs, r), '#4a4048', thin], bar(-l, l, .2, .3, -.36, .36, G.black, thin)], roller = (x0, x1, y, r, sides, tint, o) => [placed(loft([[x0, r], [x1, r]], sides), pose(0, y, 0, 0, 1, 0, -Math.PI / 2)), tint, o], upright = (x, y0, y1, r0, r1, tint, o) => [placed(loft([[y0, r0], [y1, r1]], 6), pose(x, 0, 0)), tint, o];
/** Leaning on the side that the reader sees, large enough to be read from above. */
const LEAN = .62, PLACARD = { y: .52, z: .56, size: .72 }, placard = placed(block(-.4, .4, -.4, .4, -.07, -.01, { size: 0 }), pose(0, PLACARD.y, PLACARD.z, 0, 1, -LEAN));
/* A narrow line as one has it in a yard, and as large as such things are: somebody of 1.7 m has a seat under each roof. They are no small copies of the train at the platform. */
const four = (x0, x1, z, y0, y1, tint) => [x0, x1].flatMap(x => [-z, z].map(k => bar(x - .035, x + .035, y0, y1, k - .035, k + .035, tint, thin)));
const MODELS = {
  /* It looks to the left: the wagons are behind it. */
  engine: () => thing([...under(.72, [-.48, 0, .48], .2), roller(-.76, .2, .68, .3, 8, G.green), bar(.14, .24, .3, 1.02, -.36, .36, G.green), ...[-1, 1].map(s => bar(.24, .74, .3, .74, s * .33 - .03, s * .33 + .03, G.green)), bar(.4, .72, .66, .73, -.28, .28, G.wood), ...four(.18, .74, .34, .74, 1.7, G.dark), bar(.04, .88, 1.68, 1.78, -.46, .46, G.dark),
    upright(-.54, .94, 1.44, .075, .15, G.black), upright(-.14, .94, 1.12, .13, .05, G.brass), bar(-.84, -.76, .78, .94, -.09, .09, G.lit, { lit: false }), bar(-.86, -.78, .2, .4, -.42, .42, G.red)], .022),
  /* goods: a low open wagon with stone in it */
  a: () => thing([...under(.6, [-.36, .36]), bar(-.58, .58, .3, .64, -.38, .38, G.rust), ...[[-.28, .08, .3, .22], [.24, -.06, .32, -.3]].map(([x, z, k, turn]) => [placed(block(-.2, .2, 0, .34, -.2, .2, { size: 0, skip: 'y' }), pose(x, .6, z, turn, k * 3)), G.stone]), [placard, '#5b3b2a']], .022),
  /* passengers: a bench under a roof */
  b: () => thing([...under(.6, [-.36, .36]), bar(-.6, .6, .3, .4, -.38, .38, G.green), bar(-.5, .5, .66, .73, -.3, .3, G.wood), bar(-.5, .5, .4, .66, -.05, .05, G.dark, thin), bar(-.5, .5, .73, 1.1, -.035, .035, G.wood), ...four(-.55, .55, .33, .4, 1.56, G.green), [placed(block(-.68, .68, 0, .1, -.46, .46, { size: 0 }), pose(0, 1.55, 0)), G.cream], bar(-.64, .64, 1.45, 1.55, -.42, .42, G.red, thin), [placard, '#1f3b3a']], .022)
};
/** The letter on that board. */
const letter = (game, on, l) => game.writing({ on, at: { x: 0, y: PLACARD.y, z: PLACARD.z }, face: 0, tilt: LEAN, w: PLACARD.size, h: PLACARD.size, ground: TINT.cream, lift: .012, same: `placard ${l}`, draw: p => { p.box(.025, .025, PLACARD.size - .05, PLACARD.size - .05, { line: .045, ink: INK }); p.text(l, PLACARD.size / 2, PLACARD.size / 2, { size: .78, ink: INK }); } });

/** One small wagon with its letter, a Group on y 0 that looks along x: 'a' goods, 'b' passengers, or 'engine', which has none. */
export function wagon(game, l) { const g = new THREE.Group(); g.add((MODELS[l] ?? MODELS.a)()); g.traverse(q => { q.matrixAutoUpdate = true; }); if (l !== 'engine') letter(game, g, l); return g; }

export function createRails(game, tree, { id = 'rails', x = 0, z = 0, face = Math.PI, y = 0, fit = 40, tall = 40, least, sign = false, board = null, on = {}, silent = false, halts, judge = null, speaks = () => null } = {}) {
  const tell = (what, ...a) => on[what]?.(...a), noise = (what, p, o) => { if (!silent) game.sound?.(what, { ...p && { x: p.x, z: p.z }, ...o }); };
  const group = new THREE.Group(), near = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = face - Math.PI; group.name = 'rails'; group.add(near);   /* local x and z are x and y of the page */
  let net, long = false, way, walk = null, dead = false, seen = true, k = 1, hinted = null, runner, still = true, now = 0;   /* way: his word on these rails. walk: the same, as long as it is read. dead: they cannot be read */
  const up = (p, h = 0) => { const w = net.world(p.x, p.y); return { x: w.x, y: y + h, z: w.z }; }, size = () => Math.max(net.s, .68);

  /* ---------- The track ---------- */
  const m = ground(), S = m.uniforms.state.value, bed = new THREE.Mesh(new THREE.BufferGeometry(), m), paint = new THREE.Mesh(new THREE.BufferGeometry(), m), solid = m.clone(), iron = new THREE.Mesh(new THREE.BufferGeometry(), solid);
  Object.assign(solid.uniforms, m.uniforms); Object.assign(solid, { depthWrite: true, polygonOffset: false });
  /* The sleepers and both rails are very narrow seen across the fields. While they are still
     coming down their corners are in the hands of the shader. */
  samples(iron, { moving: () => net.edges.some((e, i) => S[i].y < e.length / net.s + 1) });
  for (const [o, into, order] of [[bed, group, 1], [paint, group, 1.1], [iron, near, 1.2]]) { o.renderOrder = order; o.position.y = .012; into.add(o); }
  let grown = new Map(), row = 0;   /* grown: the edges that lie there, by their keys, and how many metres of each. row: y of the track of the train, on the page */
  function lie(at) {
    const old = grown, s = net.s, A = corners(s), B = corners(s), C = corners(s), rim = T.disc * s, discs = new Set(net.discs.map(d => d.n)); grown = new Map();
    const track = (pts, i, long, from = 0, to = long, steel = true) => {
      A.strip(pts, -.7, 0, .7, 0, 0, i);
      for (const kind of steel ? [1, 2] : [1]) B.strip(pts, -.7, 0, .7, 0, kind, i, { from, to, long });
      if (net.foot < 1) return;   /* At this size the painted sleepers and rails alone suffice. */
      const n = Math.max(1, Math.round(long / s / SLEEPER.every)); for (let j = 0; j < n; j++) { const at = (j + .5) * long / n; if (at > from && at < to) C.bar(point(pts, at), SLEEPER.long, SLEEPER.wide, 0, SLEEPER.high, 3, i, at / s, (j * 7 + i * 3) % 13 / 13); }
      if (steel) for (const side of [-GAUGE, GAUGE]) {
        const lit = d => ([nx, ny]) => .74 + .26 * Math.max(0, d * ny * .5 - d * nx * .9), w = RAIL.wide, h = RAIL.high, o = { from, to };
        C.strip(pts, side - w, SLEEPER.high, side - w, h, 5, i, { ...o, lit: lit(-1) }); C.strip(pts, side + w, h, side + w, SLEEPER.high, 5, i, { ...o, lit: lit(1) }); C.strip(pts, side - w, h, side + w, h, 4, i, o);
      }
    };
    /* from and to a disc the rails end at its rim */
    net.edges.forEach((e, i) => { track(e.pts, i, e.length, discs.has(e.from) ? rim : 0, discs.has(e.to) ? e.length - rim : e.length, e.part !== 'none'); const was = old.get(e.key); grown.set(e.key, was ?? (at ? 1e3 : 0)); });
    /* The brass arrows light up with the branch he chooses. On a round they tell which way to go. There one goes from right to left, and without them (ba)* would read a b. */
    let mark;
    const arrow = (e, i, m) => {
      mark ??= stroke([[-.14, -.17], [.11, 0], [-.14, .17]].map(q => q.map(v => v * s)), .1 * s, { edge: .04 });
      const p = point(e.pts, m), { position: { array: v }, ink: { array: ink } } = mark.attributes;
      for (const [o, high] of net.foot < 1 ? [[B, .004]] : [[B, .004], [C, SLEEPER.high + .008]]) for (const layer of [1, 0]) for (let n = 0; n < ink.length; n++) if (ink[n] === layer) { const u = v[n * 3], w = v[n * 3 + 2]; o.put(p.x + p.dx * u - p.dy * w, high + (layer ? 0 : .006), p.y + p.dy * u + p.dx * w, m / s, 0, 0, 1, layer ? 8 : 7, i); }
    };
    net.edges.forEach((e, i) => { if (e.part === 'round' || e.part === 'fork') arrow(e, i, e.length * .5); else if (e.ring !== null && e.letter !== null && net.edges.some(o => o.to === e.from && o.letter !== null)) arrow(e, i, .02 * s); });
    mark?.dispose();
    /* the discs, a hand high, with their own piece of track */
    for (const [i, d] of net.discs.entries()) {
      const e = MOST + Math.min(i, DISCS - 1), n = 26, c = a => [Math.sin(a) * rim, Math.cos(a) * rim];
      for (let j = 0; j < n; j++) { const [ax, ay] = c(j / n * 6.2832), [bx, by] = c((j + 1) / n * 6.2832); for (const [px, py] of [[0, 0], [ax, ay], [bx, by]]) A.put(d.x + px, TOP, d.y + py, 0, px / rim, py / rim, 1, 6, e); for (const [px, py, h] of [[ax, ay, 0], [bx, by, 0], [bx, by, TOP], [ax, ay, 0], [bx, by, TOP], [ax, ay, TOP]]) A.put(d.x + px, h, d.y + py, 0, 0, 0, 1, 8, e); }
    }
    {
      const g = stroke([[-1.05, -.52], [-.4, 0], [-1.05, .52]].map(p => p.map(v => v * s)), .24 * s, { edge: .07 }), a = g.attributes;
      for (const layer of [1, 0]) for (let v = 0; v < a.position.count; v++) if (a.ink.array[v] === layer) A.put(a.position.array[v * 3], layer ? .006 : .012, a.position.array[v * 3 + 2], 0, 0, 0, 1, layer ? 8 : 7, LEFT);
      g.dispose();
    }
    row = net.box.y0 - OFF * Math.max(.5, s); track([[-1.3, row], [Math.max(9.5 * s, net.box.x1), row]], TRAIN, Math.max(9.5 * s, net.box.x1) + 1.3);
    for (const [o, c] of [[bed, A], [paint, B], [iron, C]]) { o.geometry.dispose(); o.geometry = c.build(); }
    iron.geometry.setIndex(Array.from({ length: iron.geometry.attributes.position.count }, (_, i) => i));
    if (post) post.position.set(.3 + SIGN.w / 2, 0, row - SIGN.back);
    dress(at); write(); fence();
  }
  function relay(at) {
    net = createNet(tree, { x, z, face, fit, tall, least }); long = !net.fits; if (long) net = createNet(null, { x, z, face, fit });
    way = createWalk(net, { on: steps }); runner = createRunner(way, { halts, on: steps }); stood = shows = null; if (walk) walk = way; lie(at);
  }

  /* ---------- The plates, and the buffer at the end ---------- */
  /* The n-th plate is always the same one: when the line gets longer it slides to its new place. */
  const plates = [], geo = new THREE.BoxGeometry(1, 1, 1), enamel = new THREE.MeshBasicMaterial({ color: '#d8c69c' }), rim = new THREE.MeshBasicMaterial({ color: '#241a1c' });
  function plate(n, l) {
    let p = plates[n];
    if (!p) { p = plates[n] = { g: new THREE.Group(), top: new THREE.Group(), sink: 0, shake: 0, glow: 0, on: false, k: 0, tint: null }; const f = new THREE.Mesh(geo, rim), b = new THREE.Mesh(geo, enamel); f.scale.set(T.plate + .16, .09, T.plate + .16); f.position.y = .045; b.scale.set(T.plate, .05, T.plate); b.position.y = -.026; p.g.add(f, p.top); p.top.add(b); p.f = f; near.add(p.g); }
    if (p.letter !== l) { p.w?.remove(); p.letter = l; p.w = game.writing({ on: p.top, at: { x: 0, y: 0, z: 0 }, face: 'up', look: Math.PI, w: T.plate, h: T.plate, ground: TINT.cream, lift: .003, same: `plate ${l}`, draw: q => { q.box(.03, .03, T.plate - .06, T.plate - .06, { line: .025, ink: '#cdb98a' }); q.text(l, T.plate / 2, T.plate / 2, { size: .86, ink: INK }); } }); }
    return p;
  }
  const buffer = thing([...[-.5, .36].map(v => [block(-.09, .09, 0, .5, v, v + .14, { size: 0, skip: 'yY' }), G.black]), ...[-1, 0, 1].map(i => [block(-.12, .08, .46, .78, i * .43 - .215, i * .43 + .215, { size: 0 }), i ? G.red : G.cream]), ...[-.44, .38].map(v => bar(.06, .6, 0, .1, v, v + .06, G.black, thin))]);
  const stop = new THREE.Group(); stop.add(buffer); near.add(stop);
  function dress(at) {
    let n = 0;
    for (const e of net.edges) if (e.letter !== null) { const p = plate(n++, e.letter), fresh = !p.edge; p.edge = e; if (fresh || at) p.g.position.set(e.plate.x, 0, e.plate.y); }
    for (const p of plates.slice(n)) p.edge = null;
    const e = net.nodes[net.end]; stop.position.set(e.x + Math.max(.58, .95 * net.s), 0, 0); stop.scale.setScalar(size());
  }

  /* ---------- The board with the expression: what he walks on is lit there too ---------- */
  let papers = [], drawn = null, lit = null;
  let text = null, said = null;   /* text: what stands on the board instead, letter for letter. said: the pieces of it, until it is another */
  const one = statue(group, { signs: true });
  const words = () => said ??= text === null ? spell(tree) : pieces(text, tree) ?? [{ text, path: null }], post = sign ? new THREE.Group() : null;
  let glows = false, given = null;   /* glows: somebody speaks of this board. given: what stands on the slate under it */
  const SIGN = { w: 2.4, h: 1, y: 2.25, tilt: .5, back: .62, ...typeof sign === 'object' ? sign : {} };
  if (post) { const { w, h, y: high, tilt } = SIGN; post.add(thing([...[-w / 2 + .2, w / 2 - .2].map(v => bar(v - .06, v + .06, 0, high - .02, -.22, -.1, '#5d3a12')), [placed(block(-w / 2 - .08, w / 2 + .08, -h / 2 - .08, h / 2 + .08, -.08, 0, { size: 0 }), pose(0, high, 0, 0, 1, -tilt)), '#7a5238']])); group.add(post); }
  /** How dark each piece of it is, in thirds: a board is drawn anew for each of them. */
  const shades = () => { if (!shut.some) return words().map(() => 0); return shaded(net, words(), e => dark(e.i)).map(v => Math.round(v * 3)); };
  function write(force) {
    const dark = shades(), key = `${lit} ${glows} ${dark.join('')} ${words().map(o => o.text).join('')}`;
    if (!force && key === drawn) return;
    drawn = key;
    const list = words(), draw = (w, h, large, ink, shade) => p => {
      const none = 'rgba(0,0,0,0)', space = o => o.text.trim() !== o.text ? .24 : 0, wide = (o, s) => p.text(o.text.trim(), -99, -99, { size: s, ink: none, align: 'left' }).w + s * (space(o) * 2 + .04), total = s => list.reduce((n, o) => n + wide(o, s), 0);
      let s = large; const t = total(s); if (t > w * .92) s *= w * .92 / t;
      let left = (w - total(s)) / 2; if (glows) p.box(.03, .03, w - .06, h - .06, { fill: TINT.hot, ink: '#c98a10', line: .06 });
      const at = list.map((o, i) => { const l = wide(o, s), a = left; left += l; return { o, a, l, dark: dark[i] / 3 }; }), on = o => lit !== null && within(o.path, lit);
      /* A cream board lies in the shadow there. On a dark one the chalk goes out. */
      if (shade) for (const { a, l, dark } of at) if (dark) p.box(a - .02, h / 2 - s * .56, l + .04, s * 1.12, { fill: mix(TINT.cream, shade, dark), ink: mix(TINT.cream, shade, dark), line: .001 });
      for (const { o, a, l } of at) if (on(o)) p.box(a - .01, h / 2 - s * .54, l + .02, s * 1.08, { fill: TINT.hot, ink: TINT.hot, line: .001 });
      for (const { o, a, dark } of at) p.text(o.text.trim(), a + s * (space(o) + .02), h / 2, { size: s, align: 'left', ink: on(o) ? INK : dark && !shade ? mix(ink, '#71857d', dark) : ink });
    };
    const all = [...post ? [{ on: post, at: { x: 0, y: SIGN.y, z: 0 }, face: 0, tilt: SIGN.tilt, w: SIGN.w, h: SIGN.h, fine: 80, ground: TINT.cream, ink: INK, lift: .015, size: .9, shade: '#94836f' }] : [], ...board ? [{ face: 0, ground: '#2f4a45', ink: '#fff2cf', size: .8, ...board }] : []];
    all.forEach(({ size: large, shade, ...o }, i) => { const d = draw(o.w, o.h, large, o.ink, shade); if (papers[i]) papers[i].draw(d); else papers[i] = game.writing({ ...o, draw: d }); });
  }

  /** On a slate under the board, with chalk: all the words the line gives. It hangs lower than the board and a little before it, over the train. */
  function gives(text) {
    if (!post || (given?.text ?? null) === text) return;
    if (given) { given.w.remove(); given.plate.removeFromParent(); given = null; } if (!text) return;
    const h = .54, wide = SIGN.w + .5, y_ = SIGN.y - (SIGN.h / 2 + .06) * Math.cos(SIGN.tilt) - h / 2 + .02, z_ = (SIGN.h / 2 + .06) * Math.sin(SIGN.tilt) + .05, at = { x: 0, y: y_, z: z_ }, plate = thing([[placed(block(-wide / 2, wide / 2, -h / 2, h / 2, -.06, 0, { size: 0 }), pose(0, y_, z_, 0, 1, -.3)), '#5d3a12']]); post.add(plate);
    given = { text, plate, w: game.writing({ on: post, at, face: 0, tilt: .3, w: wide - .1, h: h - .1, fine: 80, ground: '#2f4a45', ink: '#f6f1e2', lift: .012, draw: p => p.text(text, (wide - .1) / 2, (h - .1) / 2, { size: .46, wide: wide - .3 }) }) };
  }

  /* ---------- The train ---------- */
  /* It is made from left to right: a new wagon rolls in from the right and takes hold of the last one. A long one goes on to the left, so that its end stays in sight. */
  const engine = wagon(game, 'engine'); near.add(engine);
  const wagons = [], pool = [], leaving = [], front = { x: 0, k: 0, puff: 0 }, tinge = (o, c = '#ffffff') => { if (o.tint !== c) { o.tint = c; o.w.tint(c); } };
  function pull(l) {
    const i = pool.findIndex(w => w.letter === l), o = i < 0 ? { letter: l, g: new THREE.Group() } : pool.splice(i, 1)[0];
    if (i < 0) { o.g.add((MODELS[l] ?? MODELS.a)()); o.g.traverse(q => { q.matrixAutoUpdate = true; }); o.w = letter(game, o.g, l); }
    near.add(o.g); tinge(o); return Object.assign(o, { nod: 0, shake: 0, hot: 0, wait: 0, gone: false });
  }
  const slot = i => .15 + (i + 1) * WAGON, room_ = () => Math.max(4, Math.floor((Math.max(9.5 * net.s, net.box.x1) / size() - 1) / WAGON)), start = () => -Math.max(0, wagons.length - room_()) * WAGON, at = o => up({ x: (o?.x ?? front.x) * size(), y: row });
  function couple(l, now) { const o = pull(l); Object.assign(o, { x: now ? slot(wagons.length) + start() : slot(wagons.length) + start() + 3.4, k: now ? 1 : 0, hit: now }); wagons.push(o); }
  /** All behind the first n roll off, the last one first, and each is heard. */
  function empty(n = 0) {
    plain(); const off = wagons.splice(n).reverse(), m = off.length, gain = m < 2 ? .5 : Math.min(.5, Math.max(.1, 1.5 / m));
    off.forEach((o, i) => { tinge(o, TINT.hot); leaving.push(Object.assign(o, { wait: LETS + i * Math.min(.09, .45 / m), gain, last: i === m - 1 })); });
  }
  /** The train is this word: what they have in common stays. */
  function hitch(word) { let n = 0; while (n < wagons.length && wagons[n].letter === word[n]) n++; if (n < wagons.length) empty(n); for (const l of word.slice(n)) couple(l); }

  /* He has come to the end with it: it whistles and is read, wagon by wagon from the engine on, in the order of the word. Every sound comes in the frame it is due, so that whatever cuts it short is silent at once. */
  let reads = null, answers = 0, since = -9, spoke = -9;   /* reads: { t: seconds, i: how many wagons, bad: which must not be there, to: when it stands still }. since, spoke: when he came to the end, and when somebody last spoke of it */
  function plain() { reads = null; if (bare) { tinge(bare); bare.hot = 0; } for (const o of wagons) { tinge(o); o.hot = 0; } }
  /* The train without wagons has nothing on which one could read it. So its engine carries the empty word itself, on a plate like those of the wagons, and that is read (R10: an answer every time, also the second one). */
  let bare = null; const nothing = () => { if (!bare) { bare = { letter: '', g: new THREE.Group(), k: 0 }; bare.w = letter(game, bare.g, 'ε'); bare.g.position.set(-.06, 0, .02); engine.add(bare.g); } return bare; };
  function whistles(word) { answers++; if (walk) shows = { s: -.4, edges: [...walk.trail], quick: true }; if (!word) { const o = nothing(); o.nod = 1; tinge(o, judge ? TINT.good : TINT.hot); o.hot = judge ? 0 : .42; } since = now; front.puff = 1; noise('whistle', at(), { gain: .5 }); reads = { t: 0, i: 0, bad: judge ? judge(word) : -1, to: judge ? Infinity : .5 }; }
  function reading(dt) {
    const r = reads, n = wagons.length, step = Math.min(.12, .8 / (n - 1)), gain = n > 5 ? Math.max(.1, 1.5 / n) : .3; if (!r) return;
    r.t += dt;
    for (; r.i < n && wagons[r.i].hit && r.t >= .1 + r.i * step; r.i++) {
      const o = wagons[r.i];
      if (r.i === r.bad) { tinge(o, TINT.bad); o.shake = 1; noise('blame', at(o)); r.i = n; r.yes = true; r.to = r.t + .6; break; }
      o.nod = 1; tinge(o, judge ? TINT.good : TINT.hot); o.hot = judge ? 0 : .3; r.last = r.t; if (!judge) r.to = r.t + .42; noise(o.letter, at(o), { gain });
    }
    if (judge && !r.yes && r.i >= n && r.t >= Math.max(.55, (r.last ?? 0) + .15)) { r.yes = true; r.to = r.t + .5; front.puff = 1; noise('yes', at(), { gain: .6 }); }
    if (r.i >= n && r.t >= r.to) reads = null;
  }
  function roll(dt, time) {
    const s = size(), x0 = start(); front.x += (x0 - front.x) * Math.min(1, dt * 7); front.k = ease(front.k, seen ? 1 : 0, dt, 9); front.puff = Math.max(0, front.puff - dt * 2);
    if (bare) { const on = !!walk?.reading.over && !wagons.length; if (bare.hot > 0 && (bare.hot -= dt) <= 0) tinge(bare); bare.nod = Math.max(0, bare.nod - dt * 2.4); bare.k = ease(bare.k, on ? 1 : 0, dt, 14); bare.g.visible = bare.k > .02; bare.g.scale.setScalar(Math.max(.01, bare.k * (1 + .35 * Math.sin(bare.nod * 3.14)))); }
    const set = (g, px, k, nod = 0) => { g.visible = k > .02; g.position.set(px * s, .012 + RAIL.high, row); g.scale.setScalar(Math.max(.01, k * s)); g.rotation.z = nod; };
    set(engine, front.x, front.k, Math.sin(front.puff * 9) * .05 * front.puff);
    wagons.forEach((o, i) => {
      const to = slot(i) + front.x, d = to - o.x; o.k = ease(o.k, seen ? 1 : 0, dt, 12);
      /* it comes at walking pace, bumps, and all of the train feels it */
      if (!o.hit) { o.x = Math.max(to, o.x - dt * 7.5); if (o.x <= to + .001) { o.hit = true; front.puff = 1; o.nod = 1; noise('couple', up({ x: o.x * s, y: row })); } } else o.x += d * Math.min(1, dt * 14);
      o.nod = Math.max(0, o.nod - dt * 2.4); o.shake = Math.max(0, o.shake - dt * 1.7); if (o.hot > 0 && (o.hot -= dt) <= 0) tinge(o);
      set(o.g, o.x, o.k * (o.x < -4.5 ? Math.max(0, 1 + (o.x + 4.5) * .8) : 1), Math.sin(o.nod * 14) * .05 * o.nod + Math.sin(o.shake * 34) * .09 * o.shake);
    });
    for (const o of [...leaving]) {
      if (!o.gone) { if ((o.wait -= dt) > 0) { set(o.g, o.x, o.k); continue; } o.gone = true; noise('clank', at(o), { gain: o.gain }); if (o.last) { if (wagons.length) wagons.at(-1).nod = .6; else front.puff = .6; } }
      o.x += dt * 6; o.k = ease(o.k, 0, dt, 5); set(o.g, o.x, o.k); if (o.k < .03) { o.g.visible = false; leaving.splice(leaving.indexOf(o), 1); pool.push(o); } }
  }

  /** Who goes back sees beforehand what that costs: from the moment he turns round, and while he stands at a disc on his way, the wagons that go next blink. */
  let risk = Infinity; function risks(time) {
    const n = walk && !reads ? runner.keeps ?? Infinity : Infinity, lit = Math.floor(time * 5) % 2 < 1; if (n === Infinity && risk === Infinity) return;
    wagons.forEach((o, i) => { if (i >= n) tinge(o, lit ? TINT.hot : '#ffffff'); else if (i >= risk && !(o.hot > 0)) tinge(o); }); risk = n;
  }

  /* ---------- What can still come ---------- */
  /* shut: for as many wagons as have coupled. ahead: null, or what can still come. off: the pieces that are closed. some: something is dark, or still on its way there. */
  const shut = { n: 0, ahead: null, some: false, off: new Set() }, dark = i => Math.max(0, -S[i].x);
  const gone = e => !!walk?.shut(e, shut.n);
  function shuts(dt) {
    let n = 0; if (walk) while (n < wagons.length && wagons[n].hit) n++;
    const now = walk?.ahead(n) ?? null, more = n > shut.n; shut.n = n;
    if (now !== shut.ahead) {
      const was = shut.off, over = net.edges.filter(e => e.letter !== null && gone(e) && !was.has(e)); shut.ahead = now; shut.off = new Set(net.edges.filter(gone));
      if (more && over.length) noise('junction', up(over.at(-1).plate), { gain: .4 });
    }
    shut.some = !!now; const to = (v, off) => { if (off) v.x = Math.max(-1, Math.min(0, v.x) - dt / SHUT); else if (v.x < 0) v.x = Math.min(0, v.x + dt / SHUT); if (v.x < 0) shut.some = true; };
    net.edges.forEach((e, i) => to(S[i], shut.off.has(e))); net.discs.forEach((d, i) => { if (i < DISCS) to(S[MOST + i], !!now && !now.nodes.has(d.n)); });
  }

  /* ---------- Walking ---------- */
  /* flashes: seconds of the strong blink of the >, that says «no train yet». shook: of the buffer. knocked: a disc that nobody can turn in at, and the edges of a fork between which he has pushed, for a moment. shows: { edges, s, quick } a light goes once round, the way a round goes: he wanted into it from behind. Or along all of his way as the end answers: that way is the word. Or from the > to the end of a line that he is sent to: these are the rails one walks, and not those of the train */
  let stood = null, fresh = false, called = 0, flashes = 0, shook = 0, twice = 0, knocked = { d: null, edges: [], t: 0 }, shows = null, was = false, holds = false;
  const stuck = (p, o) => noise('stuck', p && up(p), o), of = e => plates.find(o => o.edge === e);
  const steps = {
    ready() { lit = null; if (way.trail.length === 1) noise('disc', up(net.nodes[net.start])); tell('ready'); },
    step(e) { const p = plates.find(o => o.edge?.path === e.path); if (p) p.down = .22; fresh = true; noise(e.letter, p && up(p.edge.plate)); hitch(e.word); tell('step', e); },
    back(e) { fresh = false; hitch(e.word); tell('back', e); },
    turn(d) { tell('turn', { path: d.path }); },
    /* there is no train: what he pushes towards rattles */
    wrong(e) { const p = e && of(e); flashes = BLINKS; if (p) { p.shake = 1; stuck(e.plate); } else { answers++; shook = 1; twice = .11; stuck(net.nodes[net.end]); } tell('wrong', { got: e?.letter ?? null, path: e?.path ?? null }); },
    knock(d) { flashes = BLINKS; knocked = { d, edges: [], t: .3 }; stuck(d); },
    against(d) { knocked = { d, edges: [], t: .3 }; stuck(d); const ring = net.edges.filter(e => e.ring === d.path); shows = { s: -.4, edges: ring.length ? wayRound(d, ring) : [] }; }, torn(edges) { knocked = { d: null, edges, t: .3 }; stuck(net.nodes[edges[0].from], { gain: .5 }); },
    end(e) { lit = null; whistles(e.word); tell('end', e); }, open() { plain(); tell('open'); }, gone() { plain(); tell('gone'); }
  };
  /** The pieces of a round in the order in which one runs over them, through the first branch of a fork. */
  function wayRound(d, ring) { const out = []; let e = ring.find(e => e.from === d.n && e.part === 'round'); while (e && !out.includes(e)) { out.push(e); const n = e.to; e = n === d.n ? null : ring.find(o => o.from === n && o.part !== 'none'); } return out; }
  const discAt = (p, m = 0) => net.discs.find(d => Math.hypot(d.x - p.x, d.y - p.y) < T.disc * net.s + m) ?? null;
  /** On the straight track a step short of a disc, or past it, E is for that disc already: whoever presses it as he comes up to it means nothing else. Past it not quite so far: he has to go back. */
  function close(who) {
    if (!runner.on && !runner.waiting || runner.led || way.reading.over) return null;
    const p = net.page(who.x, who.z), before = d => net.nodes[net.edges.find(e => e.to === d.n && e.part !== 'round').from].x - d.x, far = d => Math.abs(p.y - d.y) < .3 ? Math.abs(p.x - d.x) * ((p.x - d.x) * before(d) > 0 ? 1 : 1.35) : Infinity, d = net.discs.toSorted((a, b) => far(a) - far(b))[0];
    return d && far(d) < T.disc * net.s + CLOSE * net.foot ? d : null;
  }
  function feel(who) {
    if (!walk || !who) return;
    runner.feel(); const far = way.gone(who.x, who.z), { over } = way.reading;
    if (far && !(over && (reads || speaks() === 'now'))) way.drop();
    holds = !far && (holds || runner.on || runner.ends || runner.waiting); stood = discAt(net.page(who.x, who.z), stood ? .12 : 0) ?? close(who);
    if (runner.lost && !was) flashes = BLINKS; was = runner.lost;
    /* The last letter he has read is lit. If it cannot come again it goes dark as its wagon couples, like all that is over. What he has taken back lights nothing: the letter before it is not under his feet. */
    const r = walk.reading, last = r.path !== null && walk.trail?.findLast(e => e.path === r.path); lit = stood && walk.may(stood.n) ? stood.path : r.over || !fresh || runner.returns || last && shut.off.has(last) ? null : r.path;
  }
  function drive(m, want, dt) {
    if (!walk || !seen || !inside(m.body.x, m.body.z, .5)) { runner.clear(!inside(m.body.x, m.body.z, 3)); return want; }
    const input = game.input, hand = input && (input.right || input.ahead) ? { x: input.right, y: -input.ahead } : null;
    if (hand && (runner.on || runner.ends || runner.waiting) && game.view?.camera) {
      const e = game.view.camera.matrixWorld.elements;
      hand.yaw = Math.atan2(-e[8], -e[10]);
    }
    return runner.drive(m, want, dt, hand);
  }

  /* ---------- Alone ---------- */
  let going = null, runs = null;   /* going: { to, done } for the light on its way. runs: { edges, s: how far it is, fades: seconds until it goes out, stuck: seconds that the piece blinks where it cannot go on } */
  function finish() { const g = going; going = null; g?.done(); }
  async function run(w, { each, fast } = {}) {
    finish(); rest(); empty();
    const r = route(net, w), way = chain(r.edges), quick = () => !!fast?.(), mine = runs = { edges: r.edges, s: -.6 }, go = to => new Promise(done => { going = { to, done }; });
    let i = 0;
    for (const s of way.plates) {
      if (!quick()) await go(s); if (runs !== mine) break; mine.s = s;
      const e = r.edges.filter(o => o.letter !== null)[i], p = plates.find(o => o.edge === e); if (p) p.down = .35; lit = e.path; noise(e.letter, up(e.plate)); couple(e.letter, quick());
      if (each) await each(e.letter, i); i++;
    }
    if (runs === mine) { if (!quick()) await go(way.length + (r.yes ? .3 : 0)); mine.s = way.length; mine.fades = .6; if (!r.yes) { noise('stuck'); mine.stuck = 1.6; } lit = null; }
    return { word: w, yes: r.yes, read: r.read, letter: r.letter };
  }

  function rest(is = false) { walk = shows = null; dead = is; runner.clear(); way.drop(); lit = null; holds = was = false; flashes = 0; }

  /* ---------- Where things are ---------- */
  function where({ path, start: first, end, disc, train } = {}) {
    if (first) return up(net.nodes[net.start], .4);
    if (end) return up(net.nodes[net.end], .4);
    if (train) return up({ x: 3 * size(), y: row }, 1);
    if (disc !== undefined) { const d = net.discs.find(o => o.path === disc); return d ? up(d, .4) : null; }
    const e = net.edges.find(o => o.path === path && o.plate); return e ? up(e.plate, .4) : null;
  }
  const inside = (wx, wz, r = 0) => { const p = net.page(wx, wz), b = net.box; return p.x > b.x0 - r && p.x < b.x1 + r && p.y > b.y0 - r && p.y < b.y1 + r; };

  const click = p => noise('tile', up(p.edge.plate), { gain: .5 });

  /* ---------- What E does, and what a finger on the ground means ---------- */
  const h = () => game.hero, here = () => h() ? discAt(net.page(h().x, h().z), .1) : null;
  /** The disc at which E is one round more: the one whose round he runs, the one he is at, or the one in whose round he has stopped. */
  const turns = () => { if (!walk || runner.homes) return null; const d = here() ?? (h() ? close(h()) : null); return !runner.led && d && walk.may(d.n) ? d : runner.ring; };
  const rounds = Array.from({ length: DISCS }, (_, i) => {
    const at = v => { const d = net.discs[i]; return !d ? 1e6 : turns() === d && here() !== d ? h()[v] : net.world(d.x, d.y)[v]; };
    return { id: `${id}-round-${i}`, get x() { return at('x'); }, get z() { return at('z'); }, y, w: 1.3, d: 1.3, reach: .3, verb: 'Κάνε έναν γύρο', title: () => { const { path } = net.discs[i] ?? {}; return spell(tree).filter(o => within(o.path, path ?? null)).map(o => o.text).join(''); }, when: () => !!net.discs[i] && turns() === net.discs[i], do: () => { const d = net.discs[i]; if (d && turns() === d) runner.round(d); } };
  });
  /* The one press too many that was meant for the last words about his train does not send him off: nobody speaks, or is about to, and it has been read. */
  const home = { id: `${id}-home`, get x() { return h()?.x ?? 1e6; }, get z() { return h()?.z ?? 1e6; }, y, w: .6, d: .6, reach: .3, verb: 'Πήγαινε στην αρχή', title: () => words().map(o => o.text).join(''), when: () => !!walk && !runner.homes && !turns() && (runner.lost || runner.strays || runner.ends && !(way.reading.over && (reads || now - since < .9 || now - spoke < .6))), do: () => { if (home.when()) runner.home(); } };
  const spots = [...rounds, home, { id: `${id}-ground`, x, z, y, w: 0, d: 0, reach: 0, verb: '', title: '', when: () => false, do() {}, ground: {
    /* The usual seven metres round a drawing reach across the next line. */
    y, inside: (wx, wz, m) => !!walk && inside(wx, wz, Math.min(m, 1.7)),
    pointed(wx, wz) {
      if (!walk) return null;
      /* Where he stands already it is E, and a plate only clicks. */
      const on = h() && Math.hypot(h().x - wx, h().z - wz) < .5 * net.s && (rounds.concat(home).find(s => s.when()) ?? plates.find(p => p.foot)); if (!on) return runner.pointed(wx, wz);
      return { x: h().x, z: h().z, points: [], spots: [], along() { if (on.do) on.do(); else { on.down = .22; click(on); } } };
    }
  } }];
  /* The buffer is round for his feet, and a little to the far side: whoever leaves the line over its end runs into it, and slides past it to the side of the reader instead of standing before it. */
  /* Solid are the buffer, the legs of the sign and the train, as long as it is. They come and go, so they are raised out of the ground and sunk again. */
  const solids = [circle(x, z, .6, y - 9, y - 9, { cam: false }), turned(x, z, 1.5, .9, 0, y - 9, y - 9, { cam: false }), ...sign ? [-1, 1].map(() => circle(x, z, .16, y, y + 2.6, { cam: false })) : [], ...Array.from({ length: 12 }, () => turned(x, z, 1.3, .9, 0, y - 9, y - 9, { cam: false }))];
  let fenced = '';
  function fence() {
    const now = `${net.nodes[net.end].x} ${row} ${seen} ${wagons.length}`; if (now === fenced) return; fenced = now;
    const put = (i, p, w, d, high, ok) => { const q = net.world(p.x, p.y); Object.assign(solids[i], ok ? turned(q.x, q.z, w, d, face - Math.PI, y, y + high, { cam: false }) : { y0: y - 9, y1: y - 9 }); }, s = size();
    { const r = .62 * s, q = net.world(Math.max(stop.position.x + .15 * s, net.nodes[net.end].x + r + .4), -.22 * s); Object.assign(solids[0], seen ? circle(q.x, q.z, r, y, y + .75 * s, { cam: false }) : { y0: y - 9, y1: y - 9 }); } put(1, { x: 0, y: row }, 1.6 * s, .9 * s, 1.1 * s, seen);
    if (sign) [-1, 1].forEach((k, i) => { const q = net.world(.3 + SIGN.w / 2 + k * (SIGN.w / 2 - .2), row - SIGN.back); Object.assign(solids[2 + i], circle(q.x, q.z, .16, y, y + 2.6, { cam: false })); });
    const from = sign ? 4 : 2; for (let i = 0; i < 12; i++) put(from + i, { x: (slot(i) + start()) * s, y: row }, 1.35 * s, .85 * s, 1 * s, seen && i < wagons.length);
    if (game.place?.world) game.place.world.grid = null;
  }

  /* ---------- Every frame ---------- */
  function update(dt, time, who) {
    clock.value = now = time; if (speaks()) spoke = now;
    const c = net.world((net.box.x0 + net.box.x1) / 2, (net.box.y0 + net.box.y1) / 2), off = who ? Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - (net.box.x1 - net.box.x0) / 2) : 0, blink = .5 + .5 * Math.sin(time * 6.5);
    feel(who);
    if (shows) { const l = shows.edges.reduce((l, e) => l + e.length, 0); if ((shows.s += dt * (shows.quick ? Math.max(18, l / .7) : 15 * net.s)) > l + 1) shows = null; }
    const g = going; if (g && runs) { runs.s += dt * 8 * net.s; if (runs.s >= g.to) { runs.s = g.to; finish(); } }
    k = ease(k, seen ? 1 : 0, dt, 9); m.uniforms.alpha.value = solid.uniforms.alpha.value = k; group.visible = off < FAR * detail.reach && k > .01; near.visible = off < SIGNS * detail.reach; iron.visible = net.foot === 1 && off < Math.max(NEAR, .076 / pixel.value) * detail.reach; paint.visible = !iron.visible;
    shuts(dt); write();
    /* Each piece is laid from its beginning, and the next one begins when the one before it lies. */
    const light = runner.light, asks = runner.asks, turn = asks && Math.floor(time * 2.6) % asks.length, waits = dead && who && !who.moving && inside(who.x, who.z);
    flashes = Math.max(0, flashes - dt); knocked.t = Math.max(0, knocked.t - dt); if (shook) { shook = Math.max(0, shook - dt * 1.7); if (twice > 0 && (twice -= dt) <= 0) stuck(net.nodes[net.end]); stop.rotation.y = Math.sin(shook * 34) * .08 * shook; }
    let first = true, left = 0; for (const e of net.edges) left += Math.max(0, e.length / net.s + 1 - grown.get(e.key));
    const pace = dt * Math.max(16, left / .7);
    net.edges.forEach((e, i) => {
      const long = e.length / net.s, g = grown.get(e.key); if (g < long + 1 && first) grown.set(e.key, g + pace); if (g < long * .6) first = false;
      const v = S[i], here = lit !== null && walk && e.letter !== null && e.path === lit, hint = hinted?.path === e.path && e.path !== undefined, stuck = runs?.stuck > 0 && e === runs.edges.at(-1), one = asks?.[turn] === e || knocked.t > 0 && knocked.edges.includes(e), lacks = waits && e.part === 'none', quick = light === e || light && e.part === 'fork';
      if (v.x >= 0) v.x = ease(v.x, dead && e.part !== 'none' ? .75 : 0, dt, 8); v.y = still ? 1e3 : grown.get(e.key); v.z = stuck ? -(.4 + .6 * blink) : ease(Math.max(0, v.z), light === e ? 1 : one ? .9 : hint || lacks ? .25 + .75 * blink : here ? .8 : 0, dt, quick ? 38 : 12);
      let s = -99; const light_ = shows ?? runs; if (light_ && light_.s > -99) { let m = 0; for (const o of light_.edges) { if (o === e && light_.s >= m && light_.s <= m + o.length) s = (light_.s - m) / net.s; m += o.length; } } v.w = s;
    });
    /* A disc where he may turn in says so: it is lit as long as he stands on it. */
    net.discs.forEach((d, i) => { const v = S[MOST + Math.min(i, DISCS - 1)], on = stood === d && walk?.may(d.n), knock = knocked.t > 0 && knocked.d === d; v.y = grown.get(net.edges.find(e => e.to === d.n)?.key) > .5 ? 1e3 : -1; v.z = knock ? -1 : ease(Math.max(0, v.z), light?.ring === d.path ? 1 : hinted?.disc === d.path ? .3 + .7 * blink : runner.calls === d ? .2 + .8 * blink : on ? .55 + .2 * blink : 0, dt, 12); });
    S[LEFT].z = ease(S[LEFT].z, !walk || walk.reading.ready ? 0 : flashes ? (Math.floor((BLINKS - flashes) / .18) % 2 ? .1 : 1) : .25 + .75 * blink, dt, flashes ? 40 : 10);
    if (runs?.stuck > 0) runs.stuck -= dt;
    if (runs?.fades > 0 && (runs.fades -= dt) <= 0) runs.s = -99;
    for (const p of plates) {
      const e = p.edge, lies = !!e && seen && (still || grown.get(e.key) * net.s > e.at - .2); p.k = ease(p.k, lies ? 1 : 0, dt, 12); p.g.visible = p.k > .02;
      if (!p.g.visible) continue;
      const s = size() * net.foot; if (e) { p.g.position.x = ease(p.g.position.x, e.plate.x, dt, 10); p.g.position.z = ease(p.g.position.z, e.plate.y, dt, 10); }
      p.down = Math.max(0, (p.down ?? 0) - dt); const foot = who && e && Math.hypot(who.x - up(e.plate).x, who.z - up(e.plate).z) < .62 * net.foot; if (foot && !p.foot && walk && !runner.on) click(p); p.foot = foot; p.sink = ease(p.sink, foot || p.down > 0 ? 1 : 0, dt, 22); p.shake = Math.max(0, p.shake - dt * 1.7);
      p.g.scale.setScalar(p.k * s); p.top.position.y = PLATE.high - PLATE.sink * p.sink; p.top.rotation.y = Math.sin(p.shake * 34) * .1 * p.shake;
      const tint = p.shake > .2 ? '#ff8a70' : e && walk && lit === e.path || runs && p.down > 0 || e && hinted?.path === e.path && blink > .5 ? TINT.hot : mix('#ffffff', TILE, e ? Math.round(dark(e.i) * 4) / 4 : 0); if (tint !== p.tint) { p.tint = tint; p.w.tint(tint); }
    }
    reading(dt); risks(time); roll(dt, time); fence();
    if (post) post.visible = seen; still = false;
    one(off > NEAR * detail.reach && near.visible && !going && !runner.on && !shut.some && !(runs?.s > -99));
  }

  /* A board on the next line may lie anywhere between him and the lens. Take it away whole, chalk and legs too.
     Allow a shoulder each side of the ray and room to turn close behind the board. */
  const box = new THREE.Box3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
  function free(g, w, h, near, far) {
    box.min.set(-w, 0, -.85); box.max.set(w, h, 1.1); box.applyMatrix4(g.matrixWorld);
    return box.distanceToPoint(ray.origin) > near && (!ray.intersectBox(box, hit) || hit.distanceToSquared(ray.origin) > far);
  }
  function clear(eye, who) {
    if (!seen || one.on || !group.visible) return;
    ray.origin.copy(eye); ray.direction.set(who.x, who.y + 1, who.z).sub(eye);
    const far = ray.direction.lengthSq(); ray.direction.normalize();
    if (post) post.visible = free(post, SIGN.w / 2 + .85, SIGN.y + SIGN.h / 2 + .5, 2.5, far);
    /* Looking level he can also put the cab or a carriage roof right across his face. */
    engine.visible = front.k > .02 && free(engine, 1.2, 2.1, 1.2, far);
    for (const { g } of wagons) g.visible = g.scale.x > .02 && free(g, .95, 1.95, 1.2, far);
  }

  const me = {
    group, solids, spots, update, clear, get net() { return net; }, get fits() { return !long; }, get tree() { return tree; }, get words() { return words().map(o => o.text).join(''); }, get box() { const { x0, x1, y0, y1 } = net.box, a = net.world(x0, y0), b = net.world(x1, y1); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }; },
    /* walked */
    drive, get on() { return runner.on; }, get waiting() { return runner.waiting; },
    walk() { finish(); rest(); runs = null; empty(); walk = way; stood = null; return me; }, rest(dead) { rest(dead); return me; }, get reading() { return walk?.reading ?? null; }, get led() { return runner.led; },
    get trail() { return walk?.trail ?? null; }, get wagons() { return wagons.map(o => o.letter).join(''); }, get answers() { return answers; }, get leaves() { return leaving.length; }, get reads() { return !!reads; }, get takes() { return !!walk && runner.above; }, dark: o => { const i = o.disc === undefined ? net.edges.findIndex(e => e.path === o.path && e.letter !== null) : MOST + net.discs.findIndex(d => d.path === o.disc); return dark(i); }, get shades() { return shades(); }, get holds() { return holds; },
    next() { const p = walk && !runner.led && walk.next(); return p ? up(p, .5) : null; },
    run, hurry() { if (runs && going) runs.s = going.to; finish(); for (const key of grown.keys()) grown.set(key, 1e3); still = true; return me; },
    /* built */
    set(t, { now = false, text: says = null } = {}) { tree = t; text = says; said = null; hinted = null; finish(); runs = null; way.drop(); runner.clear(); empty(); holds = dead = false; relay(now); if (now) still = true; return me; },
    /* seen */
    show(yes) { seen = !!yes; return me; }, hint(o) { hinted = o ?? null; return me; },
    board(yes) { glows = !!yes; return me; }, gives(text) { gives(text); return me; }, get given() { return given?.text ?? null; },
    train(word) { for (const o of [...wagons.splice(0), ...leaving.splice(0)]) { o.g.visible = false; pool.push(o); } plain(); for (const l of word) couple(l, true); return me; },
    /* where */
    /** How far he is from its bed, in metres: 0 on it, and inside a round. */ beside: (wx, wz) => way.beside(wx, wz),
    /** He is sent to this line, and stands near it: every few seconds a light runs over the rails on which one walks. */
    calls(yes, dt) { called = yes ? called - dt : .4; if (called > 0 || shows) return; called = 3.4; const list = []; for (let n = net.start, e; (e = net.edges.find(e => e.from === n && e.part !== 'round' && e.part !== 'none')) && !list.includes(e); n = e.to) list.push(e); shows = { s: -.4, edges: list }; },
    where, inside, view: (w, h, tilt, more = .2) => { const b = net.box, s = size(), back = post ? [row - SIGN.back, SIGN.y + .5] : [row, 1.8 * s], large = w > h && h >= 480, deep = large ? more : .2, wall = board && large ? [-1, 1].map(k => { const p = net.page(board.at.x + k * board.w / 2, board.at.z); return [p.x, p.y, board.at.y + board.h / 2 - y]; }) : []; return picture(net, [...wall, [b.x0, ...back], [b.x1 + .2, ...back], [b.x0, b.y1 + deep, 0], [b.x1 + .2, b.y1 + deep, 0]], { w, h, y, tilt }); }
  };
  relay(true);
  return me;
}

/** One yard, one pair of feet. The arrow keys belong to the camera here as everywhere (the user, twice): they never walk. */
export function guide(world, lines) {
  world.beforeDrive = (m, want, dt) => {
    for (const r of lines) want = r.drive(m, want, dt);
    return want;
  };
}

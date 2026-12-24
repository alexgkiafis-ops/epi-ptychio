/* What lives in the village of the coast while the country stands still: washing that the wind from the sea moves, gulls over the harbour and
   on the bollards, a cat that waits for the boats and one asleep in the sun, smoke from the stove of the café, and three people of the village
   at their work, who say one plain thing each (docs/world.md: what stopped this morning, and what does not ask the tower). All of it is cheap:
   one object for the washing and the smoke, one for each of the two gulls in the air, and nobody is drawn from far away.

     const life = createLife({ town, game, scene, solids, measures: { G, laneY } })
       life.spots                 [spot…] «Μίλα» for the three: whoever lists the spots of the place (index.js) adds them. They stand there from the
                                  moment somebody asks for this list and not before: whoever is seen has to answer (docs/rules.md)
       life.update(dt, time, who) every frame. What moves here moves a few times a second, like everything else */
import * as THREE from 'three';
import { box } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { role } from '../../../people/cast.js';

/* What they say. One thing each, in whole sentences. now(mem): which line fits what the player has mended. */
const SAY = {
  cafe: m => m.bridge ? 'Ήρθε αλεύρι από τον Κάμπο, με το πρώτο κάρο. Αύριο έχει και ψωμί.' : 'Καφέ δεν έχει σήμερα. Η καφετιέρα ρωτάει τον Πύργο πότε βράζει το νερό.',
  harbour: m => m.lamp ? 'Ο φάρος φέγγει πάλι. Οι βάρκες μπήκαν όλες στο λιμάνι.' : 'Οι βάρκες περιμένουν έξω από το λιμάνι. Χωρίς τον φάρο δεν μπαίνουν.',
  washing: () => 'Τα ρούχα στεγνώνουν και σήμερα. Τον αέρα δεν τον κουμαντάρει ο Πύργος.'
};

export function createLife({ town, game, scene, solids, measures: { G, laneY } }) {
  const { M, fine, skin: { at } } = town, bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
  town.part('life');

  /* ---------- Washing: every line is one picture that hangs from a rope, and its lower edge goes with the wind ---------- */
  const LINES = [[[38.8, 8.7, 3.05], [38.8, 8.3, -5.15]], [[47.3, 9.6, 3.05], [47.3, 9.3, -2.95]]];
  /* The smoke of the café's stove is in the same object: five puffs that rise, grow and go with the wind. One draw call for both. */
  const wind = { value: 0 }, STOVE = { x: 17.6, y: G + 8.8, z: 17.2 }, PUFFS = 5, pos = [], uv = [], sway = [];
  LINES.forEach(([a, c], i) => {
    const [u0, v0, u1, v1] = at.wash, d = Math.hypot(c[0] - a[0], c[2] - a[2]), n = [-(c[2] - a[2]) / d, 0, (c[0] - a[0]) / d], h = 1.75 * d / 5, flip = i % 2;
    const P = (p, low, u) => { pos.push(p[0], p[1] - (low ? h : 0), p[2]); uv.push(flip ? u1 + (u0 - u1) * u : u0 + (u1 - u0) * u, low ? v0 : v1); sway.push(n[0] * low, 0, n[2] * low); };
    P(a, 1, 0); P(c, 1, 1); P(c, 0, 1); P(a, 1, 0); P(c, 0, 1); P(a, 0, 0);
    /* on a roof the rope needs two sticks */
    if (i > 3) for (const p of [a, c]) fine.add(bar(p[0] - .04, p[0] + .04, p[1] - 1.9, p[1] + .05, p[2] - .04, p[2] + .04, 'y'), M.plain, { tint: '#6a4a3a' });
  });
  const first = pos.length;
  { const [u0, v0, u1, v1] = at.spray; for (let i = 0; i < PUFFS * 2; i++) { uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let n = 0; n < 6; n++) { pos.push(0, 0, 0); sway.push(0, 0, 0); } } }
  const cloth = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(pos), 3);
  cloth.setAttribute('position', sp); cloth.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cloth.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
  { const linen = new THREE.MeshBasicMaterial({ map: M.cut.map, alphaTest: .5, side: THREE.DoubleSide, fog: false, color: '#f6ead8' });
    linen.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\nattribute vec3 sway;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += sway * (.16 + .2 * sin(wind * 2.1 + position.x * .8 + position.z * .6) + .08 * sin(wind * 5.3 + position.x));'); };
    linen.customProgramCacheKey = () => 'coast washing';
    const m = new THREE.Mesh(cloth, linen); m.name = 'washing'; m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); }
  function puff(step) {
    for (let i = 0; i < PUFFS; i++) {
      const t = ((step / 30 + i / PUFFS) % 1), s = .35 + t * 1.1, x = STOVE.x + t * t * 3.2, y = STOVE.y + t * 4.6, z = STOVE.z + Math.sin(i * 2.4 + t * 3) * .3, o = first + i * 36;
      [[-s, 0, s, 0], [0, -s, 0, s]].forEach(([ax, az, cx, cz], q) => { [[ax, -s * .5, az], [cx, -s * .5, cz], [cx, s * .5, cz], [ax, -s * .5, az], [cx, s * .5, cz], [ax, s * .5, az]].forEach(([px, py, pz], n) => sp.setXYZ((o + q * 18) / 3 + n, x + px, y + py, z + pz)); });
    }
    sp.needsUpdate = true;
  }

  /* ---------- Gulls ---------- */
  /* In the air a gull is two wings and a body, six triangles, in three shapes: wings up, level, down. */
  const wings = lift => { const pos = [], col = [], tri = (c, ...p) => { for (const v of p) { pos.push(...v); col.push(...c); } }, W = [1, .98, .94], Gr = [.72, .72, .8], tip = [.2, .16, .2];
    for (const s of [-1, 1]) { tri(W, [.16, 0, 0], [-.2, 0, 0], [-.02, lift * .45, s * .55]); tri(Gr, [.12, lift * .45, s * .55], [-.12, lift * .45, s * .55], [0, lift, s * 1.15]); }
    tri(W, [.34, .02, 0], [-.3, .06, .09], [-.3, .06, -.09]); tri(tip, [.34, .02, 0], [.44, 0, .02], [.44, 0, -.02]);
    const k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); k.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return k; };
  const SHAPES = [wings(.5), wings(.12), wings(-.3)], feather = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const gulls = [[-24, 14, 12, 17, .33], [-56, 24, -5, 14, .26]].map(([x, y, z, r, speed], i) => { const m = new THREE.Mesh(SHAPES[1], feather); m.name = 'gull'; scene.add(m); return { m, x, y, z, r, speed, i }; });
  /* One that stands: a body, a head, a beak. They sit where no boat is tied today. */
  const standing = (x, y, z, turn) => { const P = (s, tint) => fine.add(s, M.plain, { at: pose(x, y, z, turn), tint }); P(loft([[.1, .1, .07], [.24, .13, .09], [.36, .06, .05]], 4), '#fffaf0'); P(bar(-.05, .05, .32, .43, .02, .14, 'y'), '#fffaf0'); P(bar(-.02, .02, .35, .39, .14, .22, 'y'), '#ffb23a'); P(bar(-.11, .11, .16, .3, -.2, -.02, 'y'), '#9a9ab0'); P(bar(-.015, .015, 0, .12, 0, .03, 'y'), '#ffb23a'); };
  standing(-28, G + .5, 2.2, -1.2); standing(-11, G + .5, 22, -1.9); standing(-40, G + .5, 2.2, 2.4);

  /* ---------- Cats ---------- */
  const cat = (x, y, z, turn, fur, asleep) => {
    const P = (s, tint = fur) => fine.add(s, M.plain, { at: pose(x, y, z, turn), tint });
    if (asleep) { P(loft([[0, .2, .15], [.12, .21, .16], [.2, .12, .09]], 5)); P(bar(.1, .26, .02, .16, -.06, .1, 'y')); }
    else { P(loft([[0, .15, .19, 0, -.04], [.2, .14, .16, 0, -.02], [.36, .08, .09, 0, .04]], 5)); P(bar(-.09, .09, .3, .47, .02, .2, 'y')); P(bar(-.06, .06, 0, .22, .08, .14, 'y'), '#fffaf0'); P(bar(-.022, .022, .01, .055, -.5, -.16, 'y')); }
    const ex = asleep ? .18 : 0, ez = asleep ? .02 : .11, ey = asleep ? .16 : .47;
    for (const s of [-1, 1]) P(shape(tri => { const e = [[ex + s * .08, ey, ez, 0, 0], [ex + s * .02, ey, ez, 0, 0], [ex + s * .06, ey + .08, ez, 0, 0]]; tri(...e); tri(e[1], e[0], e[2]); }, { flat: true }));
  };
  cat(-8.5, G, 13.5, -1.75, '#e09a52', false); cat(3.2, G + .47, 5.05, 1.2, '#8f8a96', true);

  /* ---------- Three people of the village ---------- */
  /* Whoever sits on a bench needs room in it: the bench is solid, and so is he. */
  const seatAt = (x, z) => { const i = solids.findIndex(s => s.edges && s.x0 < x && s.x1 > x && s.z0 < z && s.z1 > z && s.y1 - G > .3 && s.y1 - G < .6); if (i < 0) return; const { x0, x1, z0, z1, y0, y1 } = solids[i]; solids.splice(i, 1, box(x0, x1, z0, z - .36, y0, y1, { cam: false }), box(x0, x1, z + .36, z1, y0, y1, { cam: false })); };
  let people = [], spots = null;
  const arrive = () => { seatAt(-10.02, 11.5); people = [
    { key: 'cafe', as: 'cook', name: 'Καφετζής', x: 17.4, z: 11.2, yaw: Math.PI - .5, pose: 'idle' },
    { key: 'harbour', as: 'bursar', name: 'Λιμενάρχης', x: -10.02, z: 11.5, yaw: -Math.PI / 2, pose: 'sit', seat: .45, look: 'ahead' },
    { key: 'washing', as: 'mother', name: 'Γειτόνισσα', x: 37.4, z: 2.1, y: laneY(37.4), yaw: Math.PI + .5, pose: 'hold' }
  ].map(p => { const a = game.actor({ ...role(p.as), id: `local-${p.key}`, name: p.name, x: p.x, z: p.z, yaw: p.yaw, y: p.y ?? G, give: p.seat ? 0 : .2 }); if (p.seat) a.seat(p.seat); a.pose(p.pose); if (p.look) a.look(p.look); return { ...p, a }; });
    return people.map(p => p.a.spot({ id: `local-${p.key}`, reach: p.seat ? 2.2 : 1.8, do: () => game.scene(`local-${p.key}`, async s => { await s.say(p.a, SAY[p.key](game.mem ?? {})); }, { free: true }) })); };

  let beat = -1;
  return {
    get spots() { return spots ??= arrive(); },
    update(dt, time, who) {
      const n = Math.floor(time * 6);
      if (n !== beat) {
        beat = n; wind.value = n / 6; puff(n);
        for (const g of gulls) g.m.geometry = SHAPES[(Math.floor(n / 9 + g.i) % 4 === 0) ? 1 : [0, 1, 2, 1][(n + g.i) % 4]];
      }
      for (const g of gulls) { const a = time * g.speed + g.i * 2.1; g.m.position.set(g.x + Math.cos(a) * g.r, g.y + Math.sin(a * 1.7 + g.i) * 1.2, g.z + Math.sin(a) * g.r); g.m.rotation.set(0, -a - Math.sign(g.speed) * Math.PI / 2, Math.sign(g.speed) * -.25, 'YXZ'); }
      /* a person is 1,300 triangles: nobody is drawn who is too far to be known */
      if (who) { const hidden = town.within(who).lane; for (const p of people) p.a.model.root.visible = !hidden && Math.hypot(who.x - p.x, who.z - p.z) < 27; }
    }
  };
}

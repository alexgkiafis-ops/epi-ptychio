/* Ρολογάδες is open from the start. Nothing here asks for progress in the fields.
   The people keep their own hours even while seen from the other bank. Only the player affects the lens. */
import { GRAVITY } from '../../../player/motor.js';
import { pixel } from '../../../engine/ink.js';
import { createGranny } from '../granny.js';
import { createRoom } from './room.js';
import { LINES } from './lines.js';
import { HOUSES, inside as housed, street } from './plan.js';
import { residents, air } from './life.js';
import { BENCHES, GLASS, HORSE, PLANK } from './square.js';
import { SHADE } from './workshops.js';

const SHOPS = HOUSES.filter(h => h.shop);
const at = ([x, y, z]) => ({ x, y, z });
/* Γιαγιά goes with him along the road, the lanes, the stairs and the square, and on the lids of the two lower rows, for those are the edge of the street above them, with the benches and the telescope. Not on
   any other roof, a scaffold or a wooden horse, and into no shop: there is room for one, and the lens looks in through the door. */
function may(h) {
  const home = housed(h.x, h.z), floor = !home ? street(h.x, h.z) : home.row !== undefined && h.y > home.top - 1 ? home.top : -9;
  return h.y < floor + .55;
}
const posts = h => { const s = SHOPS.find(s => s === housed(h.x, h.z) && h.y < s.y + 1); return s ? [2.5, -2.5].map(d => ({ x: s.x + d, z: s.z + s.k * d + 1.3 })) : []; };

/* Like the telescope in the village, a much narrower angle, with the rim of the eyepiece left in view.
   Look from the objective, so the lens never passes through the rail or sees the brass barrel from within. */
function telescope(game) {
  return game.scene('telescope', async s => {
    const { camera } = game.view, tube = document.createElement('canvas'), from = { x: 19.3, y: 15.43, z: 5.32 };
    tube.style.cssText = 'position:fixed;inset:0;pointer-events:none';
    const zoom = (n, k) => {
      const { width: w, height: h } = game.view, g = tube.getContext('2d');
      camera.zoom = n; camera.updateProjectionMatrix(); pixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / h / n;
      if (!k) return tube.remove();
      const view = document.getElementById('view');
      if (!tube.isConnected) view.after(tube);
      tube.width = w; tube.height = h; tube.style.width = view.style.width; tube.style.height = view.style.height;
      const r = Math.min(h, w) * .437 * k + Math.hypot(w, h) * .56 * (1 - k);
      for (const [d, col] of [[0, '#312439aa'], [4, '#a47144'], [8, '#120f16']]) {
        g.fillStyle = col; g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h / 2, r + d, 0, Math.PI * 2, true); g.fill('evenodd');
      }
    };
    try {
      for (const [x, y, z, mag] of [[54, 9.69, 170, 4], [174, 12, 174, 5]]) {
        const n = camera.zoom, secs = n === 1 ? .85 : 1.8, f = 4 / Math.hypot(x - from.x, y - from.y, z - from.z);
        s.look({ from, at: { x: from.x + (x - from.x) * f, y: from.y + (y - from.y) * f, z: from.z + (z - from.z) * f }, across: .5 }, { secs });
        await s.wait(secs, k => zoom(n + (mag - n) * k - (n > 1 ? 3 * Math.sin(Math.PI * k) : 0), n === 1 ? k : 1));
        await s.wait(2.6);
      }
      s.look(null, { secs: .8 }); await s.wait(.8, k => zoom(5 - 4 * k, 1 - k));
    } finally { zoom(1, 0); }
  }, { always: true });
}

export async function createPlace(game) {
  const room = await createRoom(game), spots = [], h = game.hero;
  const pop = await residents(game, room, spots), breeze = air(room), lad = pop.all.find(q => q.id === 'lad');
  const granny = createGranny(game, { name: 'k25/town', scene: room.scene, world: room.world, lines: LINES.granny, may, posts, talks: () => pop.speaking, decks: [{ to: 'k25/plain', x: 64, z: 96.1, w: 2.5, d: 3.7 }] });
  spots.push(granny.spot);
  let seat = null, inside;
  function stand() {
    if (!seat) return;
    game.board(null); h.freeze(false); h.act(null); h.place(seat.x, seat.z, seat.yaw, seat.y); seat = null;
  }
  function sit(id, title, [x, y, z, yaw = 0], raise = .47) {
    spots.push({ id, title, verb: 'Κάθισε', x, y, z, w: 1.1, d: .64, reach: 1.54, do() {
      seat = { x: h.x, y: h.y, z: h.z, yaw: h.yaw };
      h.act('seat', Infinity); h.freeze('calm');
      game.board({ tick() {
        if (game.input?.ahead || game.input?.right) { stand(); return null; }
        return { x, y: y + raise, ground: y, z, yaw };
      }, lost() { seat = null; },
        spot: { id: 'stand', x, z, verb: 'Σήκω', title, do: stand } });
    } });
  }
  for (const [i, [x, ...rest]] of BENCHES.entries()) sit('bench-' + i, 'Παγκάκι', [i ? x : x + 1.47, ...rest]);
  sit('plank', 'Μαδέρι', PLANK, 0); sit('horse', 'Καρουζέλ', [...HORSE, Math.PI / 2], 1.12);
  spots.push({ id: 'glass', title: 'Κιάλι', verb: 'Κοίτα', ...at(GLASS), w: .5, d: .5, reach: 1.55, do: () => telescope(game) });
  const ring = (id, x, y, z, chain = false) => spots.push({ id, x, y, z, w: .3, d: .3, reach: 1.3, verb: chain ? 'Τράβηξε' : 'Χτύπα', title: chain ? 'Αλυσίδα' : 'Καμπανάκι',
    do() { h.act('peck'); game.sound(chain ? 'locked' : 'bell', { x, y: y + 1.72, z }); } });
  for (const { id, x, y, z } of SHOPS) ring('bell-' + id, x + 1.54, y, z + .32);
  ring('cuckoo', SHADE.x - 2.78, 3, 19.62, true);

  const alive = (dt, time, who) => { room.update(dt, time); pop.tick(dt, who); breeze(time, lad.time); };
  return {
    ...room, spots, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url), leave: { to: 'k25' },
    start(from, how) { game.goal?.(null); pop.place(); granny.start(from, how); }, dress: pop.place, alive(dt, time, who) { alive(dt, time, who); granny.alive(dt, who); }, probe: { room, pop, granny },
    stop() { stand(); if (inside) game.frame(null); inside = null; },
    update(dt, time, who) {
      alive(dt, time, who); granny.update(dt);
      const shop = SHOPS.find(p => Math.abs(h.x - p.x) < 1.8 && h.z <= p.z + (inside === p ? .55 : -.02) && h.z > p.z - 4.1 && Math.abs(h.y - p.y) < 2);
      if (inside === shop) return;
      inside = shop;
      game.frame(shop ? { from: { x: shop.x, y: shop.y + 1.97, z: shop.z + 4.4 }, at: { x: shop.x, y: shop.y + 1.32, z: shop.z - 1.8 }, across: .5 } : null, .35);
    },
    on: { land() {
      if (Math.abs(h.y - SHADE.y) < .05 && Math.abs(h.x - SHADE.x) < 2.7 && Math.abs(h.z - SHADE.z) < 1.55) h.push(0, Math.sqrt(4 * GRAVITY), 4.6);
    } }
  };
}

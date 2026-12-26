/* What an automaton on the ground needs whichever kind it is (floor.js, many.js): the picture it is read from, a place for a lantern that is not in him, and the end of an arrow
   that he has in his beak. Each of them belongs to one plan (plan.js).

     createView(game, plan)         → { frame, watch(dt, who, far), wants(change), low() }     frame: for game.frame(), made for the screen as it is now. watch: every frame.
                                      wants: change() is for plan.focus() or plan.lower(). It is called when the picture can move there. low(): on a phone on its side
     createSeats(plan)              → seat(id, now, hero, tiles) → { x, y } on the page: where a lantern stands on this disc. now: where it stands already. tiles: what lies on the rim.
                                      In a picture that comes near it goes back to its place when he is gone: elsewhere it may stand on the >
     createTip(plan, look, noise)   → unroll(held, who, over, dt, moves)    held: { from, letter } or null. over: the disc he stands on, where he could lay it. moves: what lies there */

export function createView(game, plan) {
  /** Is the picture of the moment the one of this floor? The camera keeps the point it was given (src/engine/camera.js). there: and it looks at it already, nobody stands before it with his face. */
  const mine = () => game.camera?.frame?.about === plan.frame.about;
  const there = c => { const e = c.matrixWorld.elements, { about: a, up } = plan.frame, dx = a.x - e[12], dy = plan.y + up - e[13], dz = a.z - e[14], l = Math.hypot(dx, dy, dz) || 1; return -(e[8] * dx + e[9] * dy + e[10] * dz) / l > .9995; };
  /* What the place has hung up at the top (game.panel): the question, the word that is read. Nothing of the machine lies behind it. Once it was there the
     room is kept until he goes away, or the picture would move with every word. While it is still on its way to its place it does not count. In halves
     of the screen, −1 to 1. */
  let strip = null, base = null, asked = 0, hung = '';   /* base: on a screen that is held upright the word that is read and its buttons stand below, over the thumbs, and begin here */
  function hangs() {
    const b = globalThis.document?.querySelector('.panel.on')?.firstElementChild?.getBoundingClientRect(), W = globalThis.innerWidth, H = globalThis.innerHeight;
    const low = H > W && b?.top > H * .4, was = hung; hung = b?.width && (low || b.bottom < H / 2) ? `${b.left | 0} ${b.top | 0} ${b.bottom | 0} ${b.width | 0}` : '';
    if (!hung || hung !== was) return;
    if (low) { base = Math.min(base ?? 1, Math.floor((b.top / H * 2 - 1.03) * 50) / 50); return; }
    const wide = b.width > W * .3, k = v => Math.ceil(v * 50) / 50, now = { x0: wide ? -1 : -k(-(b.left / W * 2 - 1) + .04), x1: wide ? 1 : k(b.right / W * 2 - 1 + .04), y1: k(b.bottom / H * 2 - 1 + .02) };
    strip = strip ? { x0: Math.min(strip.x0, now.x0), x1: Math.max(strip.x1, now.x1), y1: Math.max(strip.y1, now.y1) } : now;
  }
  const hands = () => globalThis.document?.getElementById?.('ui')?.dataset?.hands, low = () => hands() === 'touch' && globalThis.innerWidth > globalThis.innerHeight;
  /** On a phone on its side, and on a tablet: the word at the top, speech below, and the corners of the two thumbs, with what is pressed over the right one (play.css, «Over a
      machine»). In halves of the screen, from where the stick and the button lie when nobody holds them. null: another screen */
  let thumbs = null, shape = '';
  function corners() {
    if (!low()) return null;
    const H = globalThis.innerHeight, W = globalThis.innerWidth, ui = globalThis.document.getElementById('ui');
    const box = q => ui.querySelector(q)?.getBoundingClientRect(), s = box('.stick:not(.held)'), j = box('.jump'), now = `${W} ${H}`, x = v => v / W * 2 - 1, y = v => v / H * 2 - 1;
    if (s?.width && j?.width || now !== shape) { shape = now; const l = s?.width ? s.right : 170, t = s?.width ? s.top : H - 160, r = j?.width ? j.right + 12 : W - 34, u = j?.width ? j.top : H - 124; thumbs = { top: y(H <= 480 ? 110 : 190), left: { x: x(l + 6), y: y(t - 4) }, right: { x: x(r - 126), y: y(u - 112) } }; }
    /* Leave the lower row of circles above the speech. Its box can grow as the words come. */
    const talk = ui.dataset.talk && box('.talk');
    if (!talk?.height || talk.bottom < H * .65) return thumbs;
    const card = ui.dataset.panel === 'word' && box('.panel');
    return { ...thumbs, top: y(card ? card.bottom + 5 : 42), low: y(Math.max(H * .58, talk.top - 8)) };
  }
  let change = null;
  const fitted = c => { change?.(); change = null; plan.fit(c.aspect, Math.tan(c.fov * Math.PI / 360), strip, corners(), base); };
  return {
    low, wants(what) { change = what; },
    /* A place asks for it again and again. As long as it is the picture of the moment it changes only in watch(), together with the camera. */
    get frame() { const c = game.view?.camera; if (c && !mine()) fitted(c); return plan.frame; },
    /** The picture over it: for the screen as it is now, and with him if he walks out of it. far: how far away he is. */
    watch(dt, who, far) {
      const lens = game.view?.camera;
      if (far > 9) strip = base = null;
      if (!lens || far >= 14) return;
      if ((asked -= dt) < 0) { asked = .3; const was = mine(), f = plan.frame, { reach, pitch } = f, { x, y } = f.home; if (was && there(lens)) hangs(); fitted(lens); if (was && Math.abs(f.reach - reach) + Math.abs(f.pitch - pitch) + Math.hypot(f.home.x - x, f.home.y - y) > .15) game.frame?.(f, .6); }   /* a phone was turned, something hangs over it now, or it wants to be seen from nearer */
      plan.follow(who.x, who.z, dt);
    }
  };
}

/** Behind the middle, as on paper. If he is on it, the place that is furthest from him for the eye, which looks down on the floor from the front: he is so tall that
    on the page he reaches BACK upwards, and it reaches FRONT, and his beak goes further to one side than his wings (WING, BEAK). Never on the tile of an arrow that is not
    laid yet. now: where it stands already, and stays while that is free. */
const WING = .78, BEAK = .32, BACK = 1.45, FRONT = 1.1, ROUND = Array.from({ length: 16 }, (_, i) => [Math.sin(i * Math.PI / 8), -Math.cos(i * Math.PI / 8)]);
export const createSeats = plan => (id, now, hero, tiles = []) => {
  const { r } = plan, q = plan.state(id), p = plan.page(hero.x, hero.z), hides = c => plan.near && tiles.some(t => Math.abs(t.x - c.x) < .75 && t.y < c.y && c.y - t.y < 1.5);   /* it stands before what lies behind it on the page */
  let home = plan.seat(id); if (hides(home)) home = { x: q.x, y: q.y + r * .32 };
  if (Math.hypot(p.x - q.x, p.y - q.y) > r + .3) return plan.near ? home : now ?? home;
  const looks = plan.page(hero.x + Math.sin(hero.yaw ?? 0), hero.z + Math.cos(hero.yaw ?? 0)).x - p.x;
  const free = c => {
    if (hides(c) || tiles.some(t => Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y)) < .7)) return 0;
    const dx = c.x - p.x, dy = c.y - p.y;
    return Math.min(1.8, Math.max(Math.abs(dx) / (WING + BEAK * Math.max(0, looks * Math.sign(dx))), dy < 0 ? -dy / BACK : dy / FRONT));
  }, from = now ?? home;
  if (free(from) >= 1) return from;
  return ROUND.map(([x, y]) => ({ x: q.x + x * r * .66, y: q.y + y * r * .66 })).map(c => ({ c, n: free(c) - .05 * Math.hypot(c.x - from.x, c.y - from.y) })).reduce((a, b) => b.n > a.n ? b : a).c;
};

/** From the socket to his beak. On a disc: how it would lie if he let go of it here. The end he holds is heavy: it comes after him on a spring,
    swings past when he turns or stops, and settles. */
export function createTip(plan, look, noise) {
  const tip = { on: false, x: 0, y: 0, vx: 0, vy: 0 };
  let unrolled = 0, shown = null;
  return (h, who, over, dt, moves) => {
    const ghost = plan.rows === 2 && h && over ? `${h.from} ${h.letter} ${over}` : null;
    if (ghost !== shown) { shown = ghost; look.room(plan.rails(ghost ? [...moves, [h.from, h.letter, over]] : moves)); }   /* a name gives way before the arrow lies there */
    if (!h) { tip.on = false; unrolled = 0; return look.reel.set(null); }
    const s = plan.socket(h.from, h.letter), q = plan.state(h.from), p = plan.page(who.x, who.z);
    if (!tip.on) Object.assign(tip, { on: true, x: p.x, y: p.y, vx: 0, vy: 0 });
    for (let left = Math.min(dt, .1); left > 0; left -= .02) { const t = Math.min(left, .02); tip.vx += ((p.x - tip.x) * 110 - tip.vx * 9) * t; tip.vy += ((p.y - tip.y) * 110 - tip.vy * 9) * t; tip.x += tip.vx * t; tip.y += tip.vy * t; }
    if (over) { const w = plan.way(h.from, over); if (w) return look.reel.set(w.pts, true); }
    const out = Math.hypot(s.x - q.x, s.y - q.y), d = Math.hypot(tip.x - s.x, tip.y - s.y), b = Math.min(.9, d * .3), cx = s.x + (s.x - q.x) / out * b, cy = s.y + (s.y - q.y) / out * b;
    if (d < .5) return look.reel.set(null);
    if (Math.floor(d / 1.2) > unrolled) noise('reel', who); unrolled = Math.floor(d / 1.2);
    look.reel.set(Array.from({ length: 13 }, (_, i) => { const t = i / 12, u = 1 - t; return [u * u * s.x + 2 * u * t * cx + t * t * tip.x, u * u * s.y + 2 * u * t * cy + t * t * tip.y]; }));
  };
}

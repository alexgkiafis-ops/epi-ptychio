/* The line as of 43a1bbe, before the room said who came. Only the paths of its imports have changed. Keep it alongside the older page that knew nothing of borders (line.js). */
/* The line to the others who play at this moment. Everybody has a world of his own, and nothing of it is told: only where one stands, what his legs do, and whether he reads (the user,
   25/12/2026: «position and rotation of a player and if he does the reading animation or not and if he jumps stuff like that, everything else stays local»), and what he writes to the others
   under the name he has given himself (the same day). The other end is online/room.js, a small program at Cloudflare on its free plan, so what is said is little: nothing at all while nobody else sees him
   or he stands still, except one answer together for those who have just come. He says where he steps every 120 ms, sooner when what he does changes. Answers are at least 40 ms apart. If it does not answer, everybody plays alone and nobody notices. No three.js here, so the tests can listen.

     where()                      the address of the room, or null: the tools and our own computers are not on it, unless the address of the page says ?online (or ?online=ws://…)
     createLine({ url, hear, … }) → {
       open()   close()           from when he plays until he goes. A line that breaks is picked up again by itself, each time a little later
       at(place, style, sees, stays)     he is in this place now, and sees into that one, or none (null). stays: he has stepped over a border, and whoever he saw is still where he was: nobody is forgotten
       sees(place)                he sees into that other place from now on, because it is drawn beside his own (src/game/next.js), or, null, into none      look(place)   he only sees who is there, from the start screen, and nobody sees him
       name(name)   say(text)     what he is called, and a line that he writes to everybody who plays, wherever they are
       paint(style)               he has other feathers now
       tell(m, flags)             every frame, whatever the game does: his motor (player/motor.js), and { reads, bag, scarf, whom, to, hard, leaves, free, still }. whom: the id of the one he pushes, or 0. to: { x, z } where that one is now, in his picture. hard: he has knocked him over. leaves: he has just let him go, there. free: he can be pushed. still: his game stands (the menu), and so does he
       again()                    the network is back: at once, and not when the next attempt would be due
     }                            hear(a) is called with what comes from the room: ['in', id, style, place, name, looks, deaf], ['out', id], [id, ...pack()] in the metres of the place that his last 'in' named, ['say', id, name, text], ['here', how many others play], ['you', his own id],
                                  or null for that number when there is no line, and [] when nobody is in his place any more, because he has left it or the line is broken
     pack(m, flags, t), unpack(list)      how he stands, as eight whole numbers, and three more while he pushes somebody; and back, or null if it is no such word:
       { t, x, y, z, yaw, act, doing, part, reads, bag, scarf, whistle, hard, free, leaves, whom, to }   t: ms of his own clock. act: what the legs do. doing, part: the move on top and how far it has come (player/moves.js), or null */
import { ONLINE } from '../../../src/config.js';
import { ACT, DOING, standing } from '../../../src/online/word.js';
export { ACT, DOING };

export const EVERY = 120;   /* ms between two messages of somebody who moves */
const SOON = 40, PING = 30e3, DEAD = 80e3, AGAIN = 2e3, LATEST = 300e3;   /* ms: between two when what he does has changed, between two pings, without any word after which the line is broken, before it is tried again, and at most */
const NEAR = 1, TURNED = 3;    /* cm and hundredths of a radian that are not worth a message */
const cm = v => Math.round(v * 100), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function pack(m, { reads = false, bag = false, scarf = false, whom = 0, to = null, hard = false, leaves = false, free = false, still = false } = {}, t = 0) {
  const b = m.body, d = still ? null : m.doing, pushes = whom && to && !still;
  /* An old page ignores the two new bits. It must see him sitting, even while he blows. */
  const blow = d?.name === 'blow', name = blow ? 'sat' : d?.name;
  return [Math.round(t), cm(b.x + m.soft.x), cm((still ? b.ground : b.y) + m.soft.y), cm(b.z + m.soft.z), cm(wrap(m.yaw)), still ? 0 : Math.max(0, ACT.indexOf(m.act)), d ? Math.max(0, DOING.indexOf(name)) * 8 + d.part : 0, +!!reads + 2 * !!bag + 4 * !!scarf + 8 * (hard && !still) + 16 * (free && !still) + 32 * (pushes && leaves) + 64 * !!m.whistle + 128 * blow, ...pushes ? [whom, cm(to.x), cm(to.z)] : []];
}
export function unpack(a) {
  if (!standing(a)) return null;
  const [t, x, y, z, yaw, act, doing, flags, whom = 0, wx, wz] = a;
  const blow = (flags & 128) && doing === DOING.indexOf('sat') * 8;
  return { t, x: x / 100, y: y / 100, z: z / 100, yaw: yaw / 100, act: ACT[act] ?? 'idle', doing: blow ? 'blow' : DOING[doing >> 3] ?? null, ...(flags & 64 ? { whistle: true } : null), part: doing & 7, reads: !!(flags & 1), bag: !!(flags & 2), scarf: !!(flags & 4), hard: !!(flags & 8), free: !!(flags & 16), leaves: !!(flags & 32), whom, to: whom ? { x: wx / 100, z: wz / 100 } : null };
}

export function where(at = globalThis.location) {
  if (!at) return null;
  if (!/^(localhost|127\.0\.0\.1)$/.test(at.hostname)) return at.hostname === 'epi-ptychio.vercel.app' ? ONLINE : null;
  const q = new URLSearchParams(at.search);
  return q.has('online') ? q.get('online') || ONLINE : null;
}

export function createLine({ url = where(), hear, Socket = globalThis.WebSocket, now = () => performance.now(), later = (f, ms) => setTimeout(f, ms), never = clearTimeout, chance = Math.random }) {
  let ws = null, wanted = false, place = null, called = null, tries = 0, heard = 0, clock = null, last = null, him = null, sent = -Infinity, answer = null;
  const asked = new Set();   /* who still waits to see him */
  const near = new Map();   /* id → does he hear him? Who else is where he sees them, or looks on */
  let ears = 0;             /* how many of them hear him: only for them it is worth saying anything */
  const knows = (id, hears) => { if (hears === null) near.delete(id); else near.set(id, hears); ears = 0; for (const yes of near.values()) if (yes) ears++; };
  const say = a => { if (ws?.readyState === 1) ws.send(typeof a === 'string' ? a : JSON.stringify(a)); };
  const set = (f, ms) => { never(clock); clock = later(f, ms); };

  function enough() { asked.clear(); never(answer); answer = null; }
  /* One step over the bridge can bring fifty-nine «in»s together. The next frame answers them all. A window out of sight has no frames, so it has its own clock for this, apart from the ping. */
  function soon() {
    if (answer === null && asked.size && him) answer = later(() => { answer = null; if (asked.size && him) tell(...him); }, Math.max(0, Math.ceil(sent + SOON - now())));
  }
  function alone() { enough(); near.clear(); ears = 0; last = him = null; hear([]); }
  function beat() {
    if (now() - heard > DEAD) return lost();
    say('ping'); set(beat, PING);
  }
  function lost() {
    const old = ws; ws = null; never(clock);
    if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; try { old.close(); } catch { /* it is shut */ } alone(); hear(['here', null]); }
    if (wanted) set(dial, Math.min(LATEST, AGAIN * 2 ** tries++) * (.7 + .6 * chance()));
  }
  function dial() {
    if (!wanted || ws) return;
    try { ws = new Socket(url); } catch { return lost(); }
    heard = now(); set(lost, 20e3);   /* one that neither opens nor breaks */
    ws.onopen = () => { heard = now(); if (called) say(called); if (place) say(place); set(beat, PING); };
    ws.onclose = ws.onerror = lost;
    ws.onmessage = ({ data }) => {
      heard = now();
      tries = 0;   /* it works, whether anybody else is there or not */
      if (data === 'pong') return;
      let a; try { a = JSON.parse(data); } catch { return; }
      if (!Array.isArray(a)) return;
      /* Word of a place that he has left meanwhile, or does not see into any more, is late, and nobody would ever take it back. Whom he knew is gone there. */
      if (a[0] === 'in' && a[3] !== place?.[1] && !(place?.[3] && a[3] === place[3])) { if (!near.has(a[1])) return; a = ['out', a[1]]; }
      /* Whoever has just come has seen nothing of him yet. */
      if (a[0] === 'in' || a[0] === 'out') {
        const yes = a[0] === 'in' ? !a[6] : null;
        knows(a[1], yes);
        if (yes) { asked.add(a[1]); soon(); } else asked.delete(a[1]);
      } else if (!['say', 'here', 'you'].includes(a[0]) && !near.has(a[0])) return;
      hear(a);
    };
  }

  function tell(m, flags) {
    him = [m, flags];
    if (!ears || ws?.readyState !== 1) return;
    const t = now(), s = pack(m, flags, t), l = last;
    if (asked.size && t < sent + SOON) return soon();
    if (!asked.size) {
      const other = !l || s[5] !== l[5] || s[6] !== l[6] || s[7] !== l[7] || s[8] !== l[8], moved = other || Math.abs(s[1] - l[1]) > NEAR || Math.abs(s[2] - l[2]) > NEAR || Math.abs(s[3] - l[3]) > NEAR || Math.abs(wrap((s[4] - l[4]) / 100)) * 100 > TURNED;
      if (!moved || t - sent < (other ? flags.still ? 0 : SOON : EVERY)) return;   /* after the word that he stands there may be no other frame */
    }
    if (asked.size) enough();
    last = s; sent = t; say(s);
  }

  return {
    get on() { return ws?.readyState === 1; }, get others() { return near.size; }, tell,
    open() { if (!url || !Socket || wanted) return; wanted = true; tries = 0; dial(); },
    close() { wanted = false; lost(); },
    again() { if (wanted) { tries = 0; lost(); } },   /* the old one went with the old network */
    look(name) { place = ['look', name]; alone(); say(place); },
    /* He begins to play where he has been looking on: whom he saw he sees still. */
    at(name, style, sees = null, stays = false) { const saw = stays || place?.[0] === 'look' && place[1] === name; place = ['at', name, style, ...sees ? [sees] : []]; if (!saw) alone(); say(place); },
    /* Whom he sees no more he may still have to tell how he stands, because they see him. The room says so (['out'], or ['in'] with looks), and until then he goes on. */
    sees(name) { if (place?.[0] !== 'at' || (place[3] ?? null) === name) return; place = [...place.slice(0, 3), ...name ? [name] : []]; say(['sees', name]); },
    name(name) { called = ['name', name]; say(called); }, say(text) { say(['say', text]); },
    paint(style) { if (place?.[0] === 'at') { place[2] = style; say(['style', style]); } }
  };
}

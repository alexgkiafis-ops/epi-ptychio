/* The one thing of the game that runs somewhere else: a small program at Cloudflare that tells whoever plays where the others are. It is no part of the site, and the site works without
   it. It goes there with `npm run deploy:online`, and after that nobody has to look after it: only the next alarm is kept while it sleeps, and on the free plan it can cost nothing. When
   the day's share is used up it does not answer until midnight UTC, and until then everybody plays alone (docs/tech.md, «Οι άλλοι παίκτες»).

   Everybody is in one room, and each says in which place of the game he is, and into which other one he can see: near a border his game draws the place behind it too (src/game/next.js, «beside»). Who is in the
   same place hears of him, and who sees into his place. One may see the other without being seen: then the other hears only that somebody looks on, for he has to go on saying how he stands.
     from a player   ["at", place, style, sees]              he is there now, with the feathers of that style (src/player/plumage.js). sees: the place he sees into from there, or left out. In one message, so that whoever
                                                             steps over a border and sees back is not gone for a moment. Whoever says it may have forgotten everybody, so he hears of all of them anew, and they of him. A fresh start in the same place takes his old pigeon away first
                     ["sees", place]                         he sees into that place from now on, or, null, into none
                     ["look", place]                         he has not begun yet, and looks on from the start screen: he hears of those who are there, and they see nobody
                     [t, x, y, z, yaw, act, doing, flags, …]     8 or 11 whole numbers: how he stands, and whom he pushes where (src/online/line.js, pack). Both ends check them (src/online/word.js). The room passes on one copy when an old page answers many at once
                     ["name", name]   ["say", text]        what he is called, and what he writes to everybody
                     ["style", style]                      he has other feathers now. As with another name, whoever sees him hears ["in", …] of him once more
     to a player     ["you", id]                            who he is for the others, as soon as he comes
                     ["in", id, style, place, name, looks, deaf]   ["out", id]     somebody is where he sees him, or no more. place: where that is, his own or the one he sees into; he may have left it while this was on its way, and then
                                                             it is nothing to him. Said again of the same one it is no second one: something of it is another now, also the place, and in between he was never gone. looks: 1 if he
                                                             only looks on, from the start screen or from the place behind the border, and is only somebody to speak to; place is his own then. deaf: 1 if he does not hear him, else
                                                             left out. For somebody deaf nobody has to say anything
                     [id, t, x, y, z, yaw, act, doing, flags, …]     in the metres of the place in which its sender is: the last "in" of him says which
                     ["say", id, name, text]                somebody has written it, wherever he is
                     ["came", id, name]   ["went", id, name]   somebody has begun to play or stopped. Only the others who play hear this, wherever they are
                     ["here", n]                              so many others play now, those who only look on not counted
     ping → pong     answered by Cloudflare itself, without waking the room. One alarm wakes it when the first of them could have fallen silent, until the last goes
   What he writes goes on as one plain line, short, and only so many in ten seconds. It is kept nowhere. Nobody reads it before the others do: whoever opens the game to people he does not know
   has to think of that. */
import { DurableObject } from 'cloudflare:workers';
import { standing } from '../src/online/word.js';

const SITE = 'https://epi-ptychio.vercel.app', MOST = 60;   /* so many at once. Whoever comes after them plays alone, and asks again later */
const SAME = 30;                                            /* of them from one address: a whole university may have one, but nobody alone takes every seat */
const FAST = 400, SPAN = 10e3, SILENT = 150e3, SWEEP = 30e3;   /* so many messages from one player in so many ms: whose line has stuttered sends all he has kept at once. ms without a ping after which he is gone, ms between two looks for those */
const SOON = 40, COPIES = 20 * MOST;   /* ms as in line.js. Even the old page can cross twice a second in a full room: so many repeated answers at most in SPAN */
const PLACE = /^[a-z0-9]{1,12}(\/[a-z0-9-]{1,16})?$/, NAME = 16, WORDS = 120, LINES = 20;   /* letters of a name and of a line, and lines in SPAN: what is more is not passed on */
/** Words of a player as they go on to the others: one line, nothing that cannot be seen, no towers of accents, so many letters at most. */
const plain = (s, most) => typeof s !== 'string' ? '' : [...s.normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, most).join('').trim();
/** What y knows of x, as he is told it, or '' for nothing. Nobody who has not said yet where he is hears anything, or is anywhere. */
const hears = (y, x) => !!x.at && !!y.at && !x.looks && (x.at === y.at || x.at === y.sees);
const plays = o => !!o.at && !o.looks;
const word = (y, x) => hears(y, x) ? JSON.stringify(['in', x.id, x.style, x.at, x.name, 0, ...hears(x, y) ? [] : [1]]) : hears(x, y) ? JSON.stringify(['in', x.id, x.style, y.at, x.name, 1]) : '';
const STYLE = n => Number.isInteger(n) && n >= 0 && n < 1000, INTO = p => p === null || typeof p === 'string' && PLACE.test(p);
/** The game itself, or our own computers while we work on it. */
const ours = origin => origin === SITE || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin ?? '');

export default {
  fetch(request, env) {
    const no = status => new Response(null, { status });
    if (new URL(request.url).pathname !== '/v1') return no(404);
    if (!ours(request.headers.get('Origin'))) return no(403);
    if (request.headers.get('Upgrade') !== 'websocket') return no(426);
    /* It stays for ever where it is made, so it is made near those who play, whoever asks first. */
    return env.ROOM.get(env.ROOM.idFromName('v1'), { locationHint: 'eeur' }).fetch(request);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    /* It has slept, and those who were there still are: what it knew of them hangs on their lines. A line that was shut and never answered is still among them, and is nobody. */
    this.all = new Map(ctx.getWebSockets().filter(ws => ws.readyState === 1).map(ws => [ws, ws.deserializeAttachment()]));
    this.swept = -Infinity; this.due = this.all.size ? undefined : null;   /* the alarm itself survives sleep */
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  fetch(request) {
    const next = this.sweep();
    const from = request.headers.get('CF-Connecting-IP') ?? '';   /* hangs on his line as long as it is open, and is told to nobody */
    if (this.all.size >= MOST || [...this.all.values()].filter(o => o.from === from).length >= SAME) { this.wake(next); return new Response(null, { status: 503 }); }
    const [client, ws] = Object.values(new WebSocketPair()), who = { id: crypto.getRandomValues(new Uint32Array(1))[0], at: null, sees: null, looks: 0, style: 0, name: '', since: Date.now(), from };
    this.ctx.acceptWebSocket(ws); ws.serializeAttachment(who); this.all.set(ws, who); this.wake(Math.min(next, who.since + SWEEP));
    this.send(ws, JSON.stringify(['you', who.id])); this.count();
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, text) {
    const who = this.all.get(ws);
    if (!who) return;
    const now = Date.now();
    if (!(now - who.began < SPAN)) { who.began = now; who.said = who.wrote = who.copies = 0; }
    if (++who.said > FAST || typeof text !== 'string' || text.length > 600) return this.gone(ws, 1008);
    let a = null;
    try { a = JSON.parse(text); } catch { /* it is nothing of ours */ }
    if (!Array.isArray(a)) return this.gone(ws, 1008);
    if (a[0] === 'at' || a[0] === 'look') {
      const looks = +(a[0] === 'look'), [, at, style = who.style, sees = null] = a, was = plays(who);
      if (a.length < 3 - looks || a.length > 4 - 2 * looks || typeof at !== 'string' || !PLACE.test(at) || !STYLE(style) || !INTO(sees)) return this.gone(ws, 1008);
      const first = !who.at;
      this.change(ws, { at, sees, looks, style }, true);
      if (was !== plays(who)) { this.count(); this.tell(who, looks ? 'went' : 'came'); }
      if (first) this.wake(this.sweep());
    } else if (a[0] === 'sees') {
      if (a.length !== 2 || !INTO(a[1])) return this.gone(ws, 1008);
      this.change(ws, { sees: a[1] });
    } else if (a[0] === 'style') {
      if (!STYLE(a[1])) return this.gone(ws, 1008);
      this.change(ws, { style: a[1] });
    } else if (a[0] === 'name') {
      this.change(ws, { name: plain(a[1], NAME) });
    } else if (a[0] === 'say') {
      const words = plain(a[1], WORDS);
      if (words && ++who.wrote <= LINES) for (const [other, o] of this.all) if (o !== who) this.send(other, JSON.stringify(['say', who.id, who.name, words]));
    } else {
      if (!standing(a)) return this.gone(ws, 1008);
      /* An old page answers every «in» separately. Spare it only copies we asked for, identical down to the last cm, apart from the clock. The first after a new listener always goes through. */
      if (who.asked) {
        who.asked--;
        const same = JSON.stringify(a.slice(1));
        if (who.same === same && now - who.sent < SOON && who.copies < COPIES) { who.copies++; who.said--; return; }
        who.same = same; who.sent = now;
      }
      const state = JSON.stringify([who.id, ...a]);
      for (const [other, o] of this.all) if (o !== who && hears(o, who)) this.send(other, state);
    }
    if (now - this.swept >= SWEEP) {
      const n = this.all.size, next = this.sweep();
      if (this.all.size !== n) this.wake(next);
    }
  }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }

  /** What the room has to know of him after it has slept. */
  keep(ws, { id, at, sees, looks, style, name, since, from }) { ws.serializeAttachment({ id, at, sees, looks, style, name, since, from }); }
  /** Something of him is another now. For each pair he is one of, what the two know of each other is held against what they knew, and only the difference is said. anew: all that they know, whether they knew it or not. That is
      also how two begin to see each other: one answer tells everybody who can hear him how he stands (src/online/line.js), and whoever is no longer deaf is said anew. */
  change(ws, what, anew = false) {
    const who = this.all.get(ws), pairs = [], again = anew && !who.looks && !what.looks && who.at === what.at;
    for (const [other, o] of this.all) if (o !== who) pairs.push([other, o, who, word(o, who), hears(o, who)], [ws, who, o, word(who, o), hears(who, o)]);
    Object.assign(who, what); this.keep(ws, who);
    for (const [to, y, x, was, heard] of pairs) {
      const is = word(y, x);
      /* Whom he saw and sees no more, although that one looks on, is gone first: a page that is still open from before one saw into the next place takes the words over his head away only then. */
      /* The same page keeps even a knock in mid air until «out». Only a restart takes it back, never a step over the border. */
      if (was && (!is || heard && (!hears(y, x) || again && x === who))) this.send(to, JSON.stringify(['out', x.id]));
      if (is && (anew || is !== was)) {
        if (hears(x, y)) { y.asked = Math.min(MOST, (y.asked ?? 0) + 1); y.same = null; }
        this.send(to, is);
      }
    }
  }
  /** Everybody hears how many others there are. */
  count() {
    const n = [...this.all.values()].reduce((n, o) => n + plays(o), 0);
    for (const [ws, o] of this.all) this.send(ws, JSON.stringify(['here', n - plays(o)]));
  }
  /* The user, 27/12/2026, wants to «see other classmate joined the world without needing to check out from the book». A change of place is no arrival. */
  tell(who, what) {
    const text = JSON.stringify([what, who.id, who.name]);
    for (const [ws, o] of this.all) if (o !== who && plays(o)) this.send(ws, text);
  }
  send(ws, text) { try { ws.send(text); } catch { /* he is just leaving */ } }
  gone(ws, why = 1000, sweeping = false) {
    const who = this.all.get(ws);
    if (this.all.delete(ws)) {
      for (const [other, o] of this.all) if (word(o, who)) this.send(other, JSON.stringify(['out', who.id]));
      this.count(); if (plays(who)) this.tell(who, 'went');
      if (!sweeping) this.wake(this.sweep());
    }
    try { ws.close(why); } catch { /* it is shut already */ }
  }
  /** The pings go on while the room sleeps. Ask again only when somebody could be gone, even if nobody takes another step. */
  wake(at) {
    if (at === Infinity) at = null;
    if (this.due === at) return;
    this.due = at;
    const { storage } = this.ctx, writing = at === null ? storage.deleteAlarm() : storage.setAlarm(at);
    this.ctx.waitUntil(writing);
    return writing;
  }
  alarm() { this.due = null; return this.wake(this.sweep()); }
  /** Whoever shut his laptop says no goodbye, and whoever never says where he is does not play. */
  sweep() {
    const t = this.swept = Date.now();
    let next = Infinity;
    for (const [ws, who] of this.all) {
      const by = who.at ? Math.max(who.since, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) ?? 0)) + SILENT : who.since + SWEEP;
      if (by <= t) this.gone(ws, 1001, true); else next = Math.min(next, by);
    }
    return next;
  }
}

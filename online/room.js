/* The one thing of the game that runs somewhere else: a small program at Cloudflare that tells whoever plays where the others are. It is no part of the site, and the site works without
   it. It goes there with `npm run deploy:online`, and after that nobody has to look after it: it sleeps while nobody plays, it keeps nothing, and on the free plan it can cost nothing. When
   the day's share is used up it does not answer until midnight UTC, and until then everybody plays alone (docs/tech.md, «Οι άλλοι παίκτες»).

   Everybody is in one room, and each says in which place of the game he is. Who is in the same place hears of him.
     from a player   ["at", place, style]                    he is there now, with the feathers of that style (src/player/plumage.js)
                     ["look", place]                         he has not begun yet, and looks on from the start screen: he hears of those who are there, and they see nobody
                     [t, x, y, z, yaw, act, doing, flags, …]     8 to 11 whole numbers: how he stands, and whom he pushes where (src/online/line.js, pack). It is passed on and not looked at
                     ["name", name]   ["say", text]        what he is called, and what he writes to everybody
                     ["style", style]                      he has other feathers now. As with another name, whoever sees him hears ["in", …] of him once more
     to a player     ["you", id]                            who he is for the others, as soon as he comes
                     ["in", id, style, place, name, looks]   ["out", id]     somebody is in his place, or no more. looks: 1 if he only looks on, and is only somebody to speak to. place: he may have left it while this was on its way, and then it is nothing to him
                     [id, t, x, y, z, yaw, act, doing, flags, …]
                     ["say", id, name, text]                somebody has written it, wherever he is
                     ["here", n]                              so many others play now, those who only look on not counted
     ping → pong     answered by Cloudflare itself, without waking the room
   What he writes goes on as one plain line, short, and only so many in ten seconds. It is kept nowhere. Nobody reads it before the others do: whoever opens the game to people he does not know
   has to think of that. */
import { DurableObject } from 'cloudflare:workers';

const SITE = 'https://epi-ptychio.vercel.app', MOST = 60;   /* so many at once. Whoever comes after them plays alone, and asks again later */
const SAME = 30;                                            /* of them from one address: a whole university may have one, but nobody alone takes every seat */
const FAST = 400, SPAN = 10e3, SILENT = 150e3, SWEEP = 30e3;   /* so many messages from one player in so many ms: whose line has stuttered sends all he has kept at once. ms without a ping after which he is gone, ms between two looks for those */
const PLACE = /^[a-z0-9]{1,12}(\/[a-z0-9-]{1,16})?$/, NAME = 16, WORDS = 120, LINES = 20;   /* letters of a name and of a line, and lines in SPAN: what is more is not passed on */
/** Words of a player as they go on to the others: one line, nothing that cannot be seen, no towers of accents, so many letters at most. */
const plain = (s, most) => typeof s !== 'string' ? '' : [...s.normalize('NFC').replace(/[\p{C}\p{Z}]+/gu, ' ').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim()].slice(0, most).join('').trim();
const STYLE = n => Number.isInteger(n) && n >= 0 && n < 1000;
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
    this.swept = 0;   /* it sleeps so often that otherwise it would never look */
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  fetch(request) {
    this.sweep(true);
    const from = request.headers.get('CF-Connecting-IP') ?? '';   /* hangs on his line as long as it is open, and is told to nobody */
    if (this.all.size >= MOST || [...this.all.values()].filter(o => o.from === from).length >= SAME) return new Response(null, { status: 503 });
    const [client, ws] = Object.values(new WebSocketPair()), who = { id: crypto.getRandomValues(new Uint32Array(1))[0], at: null, looks: 0, style: 0, name: '', since: Date.now(), from };
    this.ctx.acceptWebSocket(ws); ws.serializeAttachment(who); this.all.set(ws, who); this.send(ws, JSON.stringify(['you', who.id])); this.count();
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, text) {
    const who = this.all.get(ws);
    if (!who) return;
    const now = Date.now();
    if (!(now - who.began < SPAN)) { who.began = now; who.said = who.wrote = 0; }
    if (++who.said > FAST || typeof text !== 'string' || text.length > 600) return this.gone(ws, 1008);
    let a = null;
    try { a = JSON.parse(text); } catch { /* it is nothing of ours */ }
    if (!Array.isArray(a)) return this.gone(ws, 1008);
    if (a[0] === 'at' || a[0] === 'look') {
      const looks = +(a[0] === 'look'), [, at, style = who.style] = a, was = !!who.at && !who.looks;
      if (a.length !== 3 - looks || typeof at !== 'string' || !PLACE.test(at) || !STYLE(style)) return this.gone(ws, 1008);
      this.tell(ws, ['out', who.id]);
      Object.assign(who, { at, looks, style }); this.keep(ws, who);
      if (was === !!looks) this.count();
      for (const o of this.all.values()) if (o !== who && o.at === at && !(looks && o.looks)) this.send(ws, JSON.stringify(['in', o.id, o.style, at, o.name, o.looks]));
      this.tell(ws, ['in', who.id, style, at, who.name, looks]);
    } else if (a[0] === 'style') {
      if (!STYLE(a[1])) return this.gone(ws, 1008);
      who.style = a[1]; this.keep(ws, who); this.tell(ws, ['in', who.id, who.style, who.at, who.name, who.looks]);
    } else if (a[0] === 'name') {
      who.name = plain(a[1], NAME); this.keep(ws, who); this.tell(ws, ['in', who.id, who.style, who.at, who.name, who.looks]);
    } else if (a[0] === 'say') {
      const words = plain(a[1], WORDS);
      if (words && ++who.wrote <= LINES) for (const [other, o] of this.all) if (o !== who) this.send(other, JSON.stringify(['say', who.id, who.name, words]));
    } else {
      if (a.length < 8 || a.length > 11 || !a.every(n => Number.isInteger(n) && Math.abs(n) < 1e10)) return this.gone(ws, 1008);
      this.tell(ws, [who.id, ...a]);
    }
    this.sweep();
  }
  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }

  /** What the room has to know of him after it has slept. */
  keep(ws, { id, at, looks, style, name, since, from }) { ws.serializeAttachment({ id, at, looks, style, name, since, from }); }
  /** Everybody hears how many others there are. */
  count() {
    const plays = o => +(!!o.at && !o.looks), n = [...this.all.values()].reduce((n, o) => n + plays(o), 0);
    for (const [ws, o] of this.all) this.send(ws, JSON.stringify(['here', n - plays(o)]));
  }
  /** To all the others in his place. */
  tell(ws, what) {
    const who = this.all.get(ws);
    if (!who?.at) return;
    const text = JSON.stringify(what);
    for (const [other, o] of this.all) if (o !== who && o.at === who.at) this.send(other, text);
  }
  send(ws, text) { try { ws.send(text); } catch { /* he is just leaving */ } }
  gone(ws, why = 1000) {
    this.tell(ws, ['out', this.all.get(ws)?.id]);
    if (this.all.delete(ws)) this.count();
    try { ws.close(why); } catch { /* it is shut already */ }
  }
  /** Whoever shut his laptop says no goodbye, and whoever never says where he is does not play. */
  sweep(now = false) {
    const t = Date.now();
    if (!now && t - this.swept < SWEEP) return;
    this.swept = t;
    for (const [ws, who] of [...this.all]) if (t - Math.max(who.since, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) ?? 0)) > SILENT || !who.at && t - who.since > SWEEP) this.gone(ws, 1001);
  }
}

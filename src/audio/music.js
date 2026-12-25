/* Plays the pieces a little ahead of time and fades their layers. All layers of a piece share one clock,
   so a layer that comes in late is already at the right place.

   From one piece to another: the old one lets go, the instrument that will have the tune runs up the last chord before home of the new
   key, at the new tempo, a cymbal swells, and the new piece begins on the beat. The old one goes on until the new one can be played.

     play(piece)            another one (yard.js, score.js). Without it, the yard's
     set(mood)              which layers are heard: a mood of the yard ('yard', 'inside', 'silence') or a layer of the piece. A piece of a place is heard whatever the mood is called: 'silence'
                            there only means that the place does not want the music of the classroom while its own is being made. To silence it: layer(name, 0)
     layer(name, v, secs)   one layer by hand, 0 to 1, until the next piece      near(v)   how close the door of the course is
     chord()                what the music stands on right now: { root, minor } or null      key   of the whole piece
     beat                   { at: beats since the piece began, secs: seconds in a beat, bar: beats in a bar } or null, always the same object
     duck(secs, left, wait)   step back for something more important */
import { BAND } from './band.js';
import { glide } from './mixer.js';
import { SWELL, YARD } from './yard.js';

const AHEAD = .9, LEAD = 1.2;

export function createMusic(ctx, mixer, band, home = YARD) {
  const left = new Map(), extra = mixer.channel('music', .55, .35);   /* left: the beat where each piece was, the last time it was heard */
  /* A place that was let go and comes back brings a copy of its piece, with the same number. */
  const known = s => s.id ?? (s.name || s);
  const count = { at: 0, secs: .5, bar: 4 };
  let mood = 'silence', near = 0, off = false, on, coming = null, leaving = [];

  /* A piece that is being played. needs: layer → its instruments. zero: when its first beat was, or would have been. home: when it really began. long: seconds of its longest note */
  const cast = notes => { const needs = {}; for (const n of notes) (needs[n.l] ??= new Set()).add(n.i); return needs; };
  const deck = score => ({
    score, notes: score.notes, pans: {}, needs: cast(score.notes), zero: null, home: -Infinity, next: 0, round: 0, ends: Infinity,
    long: score.notes.reduce((m, n) => Math.max(m, n.d), 0) * score.beat + .1,
    layers: Object.fromEntries(Object.entries(score.layers).map(([name, { trim, wet }]) => [name, { fader: mixer.channel('music', 0, wet), trim, want: 0, awake: false, rest: 0, by: null }]))
  });
  on = deck(home);
  const close = d => { for (const l of Object.values(d.layers)) l.fader.close(); };

  const time = (d, i, r) => d.zero + (r * d.score.length + d.notes[i].t) * d.score.beat;
  /* It begins as soon as the layers that are wanted now can be played. What is not made yet is left out, here and in strike(). */
  const ready = d => Object.entries(d.layers).every(([name, l]) => !l.want || [...d.needs[name] ?? []].every(i => band[i]?.full));
  function pan(d, layer, p) {
    const id = layer + p;
    if (!d.pans[id]) { d.pans[id] = new StereoPannerNode(ctx, { pan: p }); d.pans[id].connect(d.layers[layer].fader.in); }
    return d.pans[id];
  }

  /* One note. secs: until it is let go. to: where it goes. fall: how fast it dies then */
  function strike(i, n, v, at, secs, to, now, fall = BAND[i].letgo) {
    const from = Math.max(at, now), late = from - at, tones = band[i];
    if (!tones?.full) return;
    let best = tones[0];
    for (const t of tones) if (Math.abs(t.key - n) < Math.abs(best.key - n)) best = t;
    const rate = n ? 2 ** ((n - best.key) / 12) : 1, end = at + secs, { loop, buffer } = best;
    let offset = late * rate;
    if (loop) { if (offset > loop[1]) offset = loop[0] + (offset - loop[0]) % (loop[1] - loop[0]); } else if (offset >= buffer.duration) return;
    const s = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate }), g = ctx.createGain();
    if (loop) { s.loop = true; s.loopStart = loop[0]; s.loopEnd = loop[1]; }
    if (late > 0) { g.gain.value = 0; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(v, from + .04); } else g.gain.value = v;
    s.connect(g).connect(to);
    s.start(from, offset);
    if (fall) { const over = Math.max(end, from + .05); g.gain.setTargetAtTime(0, over, fall); s.stop(over + fall * 7); }
  }
  const sound = (d, n, at, now) => strike(n.i, n.n, n.v, at, n.d * d.score.beat, pan(d, n.l, n.pan), now, n.fall);

  /** Bring in a layer that was asleep: also the notes that are already sounding. */
  function wake(d, name, now) {
    d.layers[name].awake = true;
    if (d.zero === null) return;
    for (let i = d.next - 1, r = d.round; ; i--) {
      if (i < 0) { i = d.notes.length - 1; if (--r < 0) return; }
      const at = time(d, i, r), n = d.notes[i];
      if (at < now - d.long || at < d.home) return;
      if (n.l === name && (at >= now || (BAND[n.i].letgo && at + n.d * d.score.beat > now + .1))) sound(d, n, at, now);
    }
  }

  /* Only the piece of the yard knows silence */
  const hushed = () => mood === 'silence' && !!on.score.mix;
  /* How much of each layer should be heard now */
  function wants(d) {
    const { mix, layers } = d.score, out = mix ? mix(mood, near) : Object.fromEntries(Object.entries(layers).map(([name, l]) => [name, mood in layers ? +(name === mood) : l.on]));
    for (const [name, l] of Object.entries(d.layers)) if (l.by !== null) out[name] = l.by;
    return out;
  }
  function aim(d, tau) {
    const now = ctx.currentTime, all = wants(d);
    for (const [name, l] of Object.entries(d.layers)) {
      const want = all[name];
      if (Math.abs(want - l.want) < .02 && (want > 0) === (l.want > 0)) continue;
      if (want > 0 && !l.awake && !off) wake(d, name, now);
      /* Loudness adds up as energy, so fade along a square root: the sum stays steady. */
      glide(l.fader.level, l.trim * Math.sqrt(want), tau, now);
      l.want = want; l.rest = want ? Infinity : now + tau * 8;
    }
  }

  /* ---------- From one piece to the next ---------- */
  function cross(now) {
    const was = on, d = on = coming, { score } = d;
    coming = null;
    const beats = Math.max(1, Math.round(LEAD / score.beat)), quiet = was.zero === null || off || Object.values(d.layers).every(l => !l.want);
    /* The old piece finishes its beat. */
    const from = quiet ? now + .1 : was.zero + Math.ceil((now + .1 - was.zero) / was.score.beat) * was.score.beat, home = from + (quiet ? .2 : beats * score.beat);
    /* It begins with the part after the one that was heard last. */
    const old = left.get(known(score)), start = old === undefined ? 0 : score.starts.find(b => b > old - .01) ?? 0;
    d.zero = home - start * score.beat; d.home = home - .001;
    while (d.next < d.notes.length && d.notes[d.next].t < start - .001) d.next++;
    if (d.next === d.notes.length) { d.next = 0; d.round++; }
    if (was.zero === null) return close(was);
    left.set(known(was.score), ((now - was.zero) / was.score.beat) % was.score.length);
    for (const l of Object.values(was.layers)) { glide(l.fader.level, 0, .24, from); l.want = 0; l.rest = from; }
    was.ends = from + 3; leaving.push(was);
    if (!quiet) lead(d, from, home, beats, now);
  }

  /* The last chord before home, climbing: 2 4 5 7 of the new key, and then the piece itself says 1. */
  const CLIMB = [-10, -7, -5, -1, 2, 5, 7, 11];
  function lead(d, from, home, beats, now) {
    const { key, beat, notes, drums } = d.score, layer = Object.keys(d.layers).find(l => d.layers[l].want) ?? Object.keys(d.layers)[0];
    const first = notes.find(n => n.l === layer && BAND[n.i].low !== undefined && n.n > 52) ?? { i: 'celesta', v: .5 }, { low, high } = BAND[first.i];
    const run = CLIMB.slice(-Math.min(CLIMB.length, beats * 2)), step = beats * beat / run.length;
    let one = low + 7;
    while (one % 12 !== key.root) one++;
    run.forEach((q, k) => { let n = one + q; if (n > high) n -= 12; if (n < low) n += 12; strike(first.i, n, first.v * (.5 + .5 * k / run.length), from + k * step, step * 1.1, pan(d, layer, first.pan ?? 0), now); });
    const deep = 36 + (key.root + 7) % 12, tonic = 36 + key.root, much = drums ? 1 : .4;
    if (drums) {
      const rolls = Math.round((home - from) / .085);
      for (let k = 0; k < rolls; k++) strike('timpani', deep, .06 + .22 * (k / rolls) ** 1.5, from + k * (home - from) / rolls, .3, extra.in, now);
      strike('timpani', tonic, .4, home, 1, extra.in, now); strike('crash', 0, .2, home, 2, extra.in, now);
    }
    if (!band.swell?.full) return;
    /* The cymbal is loudest at home, however short the way. */
    const s = new AudioBufferSourceNode(ctx, { buffer: band.swell[0].buffer }), g = new GainNode(ctx, { gain: .34 * much }), cut = Math.max(0, SWELL - (home - from));
    s.connect(g).connect(extra.in); s.start(home - SWELL + cut, cut);
  }

  function write(d, now, ahead) {
    for (const l of Object.values(d.layers)) if (l.awake && now > l.rest) l.awake = false;
    for (;;) {
      const at = time(d, d.next, d.round), n = d.notes[d.next];
      if (at > now + ahead) return;
      /* After a long stall, skip what is already over. */
      if (d.layers[n.l].awake && at > now - .25) sound(d, n, at, now);
      if (++d.next === d.notes.length) { d.next = 0; d.round++; }
    }
  }

  return {
    get layers() { return (coming ?? on).layers; }, get zero() { return on.zero; }, get length() { return on.score.length * on.score.beat; }, get mood() { return mood; },
    get piece() { return on.score.name; }, get coming() { return coming?.score.name ?? null; }, get leaving() { return leaving.length; },
    get key() { return on.score.key; },
    get beat() {
      if (off || on.zero === null || hushed()) return null;
      count.secs = on.score.beat; count.bar = on.score.bar; count.at = (ctx.currentTime - (ctx.outputLatency || 0) - on.zero) / count.secs;
      return count;
    },
    chord() {
      const now = ctx.currentTime;
      if (off || on.zero === null || !Object.values(on.layers).some(l => l.want > .05)) return null;
      const { harmony, length, beat } = on.score, t = ((now + .03 - on.zero) / beat % length + length) % length;
      let k = harmony.length - 1;
      while (k && harmony[k].t > t) k--;
      return harmony[k];
    },
    play(score) {
      score ??= home;
      if ((coming ?? on).score === score) return;
      if (coming) close(coming);
      coming = on.score === score ? null : deck(score);
      aim(coming ?? on, coming ? .001 : .45);
    },
    /** The game's own wishes about layers were for the place it has just left. */
    forget() { for (const l of Object.values((coming ?? on).layers)) l.by = null; },
    /** Something more important is heard: for `secs` only `left` of the music stays. */
    duck(secs, left, wait) { mixer.stepBack(secs, left, wait); },
    set(name, tau = .45) { mood = name; aim(coming ?? on, coming ? .001 : tau); },
    near(v) { near = v; if (mood === 'yard') aim(coming ?? on, .35); },
    layer(name, v, secs = .8) {
      const d = coming ?? on, l = d.layers[name];
      if (!l) return console.warn(`The music has no layer «${name}». It has: ${Object.keys(d.layers).join(' ')}`);
      l.by = v === null ? null : Math.max(0, Math.min(1, v)); aim(d, secs / 3);
    },
    /** The player turned the music down to nothing: stop playing notes nobody hears. The clock keeps running. */
    set off(v) {
      if (v === off) return;
      off = v;
      for (const [name, l] of Object.entries(on.layers)) if (off) l.awake = false; else if (l.want > 0) wake(on, name, ctx.currentTime);
      if (coming) for (const l of Object.values(coming.layers)) l.awake = !off && l.want > 0;
    },
    /** Call often. until: how far ahead to write notes. */
    tick(ahead = AHEAD) {
      const now = ctx.currentTime;
      if (coming && ready(coming)) cross(now);
      if (leaving.length) leaving = leaving.filter(d => { if (now < d.ends) { write(d, now, Math.min(ahead, .3)); return true; } close(d); return false; });
      if (on.zero === null) { if (hushed() || !ready(on)) return; on.zero = now + .9; }
      write(on, now, ahead);
    }
  };
}

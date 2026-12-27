/* The sound of the game. Everything is made in code (docs/sound.md): no files, no downloads.
   Nothing is heard before the player's first click or key, because browsers do not allow it.

     play(name, { x, z, far, gain, rate, delay, place })   an effect of everybody (effects.js), or of the place if only it has that name. place: true, a place asks: its own first (game.sound).
                                             x, z: where it comes from. far: metres at which it is half as loud. delay: seconds until it
                                             sounds, to the thousandth, for a row of notes that is asked for in one go
     place(sounds | null) → Promise          the player is somewhere else. sounds: its sounds.js. The promise is kept when all of it is made
     mood(name)                              which layer of the music plays: 'yard', 'inside', 'silence', or a layer of the place. And which air,
                                             where the place does not bring its own
     layer(name, 0 … 1, secs)                more or less of one layer of the place's music. null: as the place started. All forgotten on leaving
     bed(name, 0 … 1, secs)                  the same for something in its air that never stops
     reads(on)                               the music steps back while he reads. The air of the place stays as it is
     beat                                    where the music is, for pictures that move with it: { at, secs, bar }, or null when there is none:
                                             at: beats, going up. A whole number is a beat. secs: how long one lasts. bar: how many in a bar
     letter(char, voice)                     one letter of what somebody is saying. voice: a name or { like, pitch, speed, rough } (voice.js) */
import { createAmbience } from './ambience.js';
import { FIRST } from './band.js';
import { createMixer } from './mixer.js';
import { createMusic } from './music.js';
import { mumbler, voice as known } from './voice.js';

/** A place may call a sound of its own by a name that the game has too: the town has a little door «flap», and so has every wing. Whoever asks gets his own: the place what it has made,
    the pigeon and the menu what they always sound like (the user, 27/12/2026: his wings were the door of a cuckoo clock wherever that clock hung). */
export const which = (name, common, own, place) => (place ? own?.[name] ?? common?.[name] : common?.[name] ?? own?.[name]);
/** The file of a place as the workshop knows it: from src on. The build writes it like that by itself (vite.config.js). */
const fileOf = sounds => sounds ? decodeURIComponent(String(sounds)).replace(/^.*?((?:courses|trials)\/)/, '$1').replace(/[?#].*$/, '') : null;

/** The sounds of the places may weigh this much together, in bytes. Beyond it, the place that was left the longest ago is let go, and made again
    when somebody comes back. The one the player is in and the one he came from stay in any case: he may turn round at the door. */
export const ROOM = 24 * 2 ** 20;
const LATER = 8000;   /* ms, so that the music of the old place has faded */

export function createAudio() {
  const shelves = { effects: {}, band: {}, loops: {}, voices: {}, throats: {} }, places = {}, last = {}, asked = new Set(), mumble = mumbler();
  let reading = false, ctx = null, dead = false, mixer, music, air, near, far, asleep = false, whole = false, said = 0, levels = null;
  /* here: the place. file, about (what it brings, once known), score, made. mood and layers: what the game asked for */
  let here = {}, mood = null, layers = {};
  const ear = {
    x: 0, z: 0, yaw: 0,
    /** How loud and from which side something is heard. far: metres at which it is half as loud. */
    heard(p, half) {
      const dx = p.x - ear.x, dz = p.z - ear.z, d = Math.hypot(dx, dz), side = d ? (-dx * Math.cos(ear.yaw) + dz * Math.sin(ear.yaw)) / d : 0;
      return { gain: 1 / (1 + (d / half) ** 1.6), pan: side * .75 * Math.min(1, d / 2) };
    }
  };

  /* ---------- Making the sounds, in the background ---------- */
  const trail = [];   /* the files of the places he was in, the last one at the end */
  let timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(sweep, LATER); };
  /** Everything that is here only because of the places. What several of them have counts once. */
  function weight() {
    const all = new Set(), add = list => list?.forEach(t => all.add(t.buffer));
    for (const p of Object.values(places)) {
      Object.values(shelves[p.file] ?? {}).forEach(add);
      for (const b of p.about?.air?.beds ?? []) add(shelves.loops[b.loop]);
      for (const i of new Set(p.score?.notes.map(n => n.i))) if (!FIRST.includes(i)) add(shelves.band[i]);
    }
    let sum = 0;
    for (const b of all) sum += b.length * b.numberOfChannels * 4;
    return sum;
  }
  function sweep() {
    if (here.file && !here.made) return;   /* it comes back when that is done */
    const old = trail.filter(f => places[f]?.made && places[f] !== here).slice(0, -1);
    while (old.length && weight() > ROOM) { const file = old.shift(); trail.splice(trail.indexOf(file), 1); delete places[file]; order(['forget', file]); }
  }
  const news = {
    /* The worker says it, and not sweep(): until then it may still lend them to another place. */
    gone(p, { loops, band }, _, file) { delete shelves[file]; for (const l of loops) delete shelves.loops[l]; for (const i of band) delete shelves.band[i]; },
    as(p, { name, of, as, loud, pc }, _, file) { (shelves[file] ??= {})[name] = shelves[of][as].map(t => ({ ...t, loud, pc })); },
    place(p, about) { p.about = about; for (const t of about.trouble) console.warn(`${p.file}: ${t}`); },
    /* The same piece in two places is one object, so the music goes on from the one to the other. */
    score(p, score) { p.score = Object.values(places).find(q => q.score?.id === score.id)?.score ?? score; },
    /* All the common sounds are here. */
    whole() { whole = true; },
    done(p) { p.about ??= {}; p.made = true; p.keep(true); later(); },
    /* A sound that could not be made is missing, and everything else goes on. fatal: the whole file is. The next visit asks for it again. */
    fault(p, message, fatal) { console.error(`${p?.file ?? 'The sounds'}: ${message}`); if (fatal && p) { p.about = {}; p.keep(false); delete places[p.file]; } }
  };
  function store(item) {
    const [shelf, name, key, rate, x, more = {}] = item;
    if (shelf in news) { const p = places[name]; news[shelf](p, key, rate, name); if (p === here) settle(); return; }
    const buffer = new AudioBuffer({ length: x.length, sampleRate: rate, numberOfChannels: more.right ? 2 : 1 }), list = (shelves[shelf] ??= {})[name] ??= [];
    buffer.copyToChannel(x, 0);
    if (more.right) buffer.copyToChannel(more.right, 1);
    list.push({ key, buffer, loop: more.loop, loud: more.loud ?? 1, pc: more.pc, duck: more.duck });
    if (more.last) list.full = true;
  }
  let shop = null, begun = 0;
  const requests = [], order = request => { requests.push(request); shop?.(request); };
  async function byHand() {
    /* No workers here: make them one by one between frames. */
    const [{ createWorkshop }, { PLACES }] = await Promise.all([import('./workshop.js'), import('./places.js')]);
    const { ask } = createWorkshop(store, () => new Promise(r => setTimeout(r, 8)), PLACES);
    shop = ask; requests.forEach(ask);
  }
  /** On one core the workshop and the yard would share it, and the first picture came almost a second later. So it waits for that picture. */
  function begin() {
    begun = 2;
    try {
      const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      let any = false;
      shop = request => w.postMessage(request);
      w.onmessage = e => { any = true; store(e.data); };
      w.onerror = () => { if (!any) { any = true; shop = null; byHand().catch(console.error); } };
      requests.forEach(shop);
    } catch { shop = null; byHand().catch(console.error); }
  }

  /* ---------- What is heard where ---------- */
  /** Everything as the place and the game want it, as far as it is here. Called whenever one of them changes. */
  function settle() {
    if (!ctx || mood === null) return;
    /* Nobody knows yet what this place brings. Until then nothing changes. */
    if (here.file && !here.about) return;
    air.place(here.about?.air); air.set(mood);
    near.wet.setTargetAtTime(air.echo, ctx.currentTime, .1);
    if (here.about?.music && !here.score) return;   /* the old music stays until the new one can be played */
    music.play(here.score); music.set(mood);
    for (const [name, [v, secs]] of Object.entries(layers)) music.layer(name, v, secs);
    layers = {};
  }
  function wakeUp() {
    if (begun < 2) begin();
    if (dead || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return false;
    try {
      if (!ctx) {
        ctx = new AudioContext({ latencyHint: .02 });
        mixer = createMixer(ctx);
        near = mixer.channel('effects', 1, .16); far = mixer.channel('effects', 1, .5);
        music = createMusic(ctx, mixer, shelves.band);
        air = createAmbience(ctx, mixer, shelves.loops, (name, o) => play(name, { ...o, place: true }));
        if (levels) { mixer.levels(levels, .001); music.off = levels.mute || !levels.music; }
        settle();
        setInterval(() => { if (!asleep && ctx.state === 'running') { music.tick(); air.tick(ear); } }, 90);
      }
      if (ctx.state !== 'running' && !asleep) ctx.resume().catch(() => {});
      return !asleep;
    } catch (e) { console.warn('No sound on this computer:', e); dead = true; return false; }
  }

  /* ---------- Playing ---------- */
  function strike(buffer, gain, rate, pan, to, at = 0) {
    const s = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate }), g = ctx.createGain();
    /* A panner takes 3 dB from a sound in the middle. Give them back, so that sides and middle match. */
    g.gain.value = pan ? gain * Math.SQRT2 : gain;
    if (pan) s.connect(new StereoPannerNode(ctx, { pan })).connect(g); else s.connect(g);
    g.connect(to); s.start(ctx.currentTime + at);
    return s;
  }
  /* How the sound of a move depends on the move */
  const SHADES = {
    land: o => o.hard ? [1, 1] : [.62, 1.12],
    carry: o => [.8 + .4 * (o.weight ?? .3), 1.18 - .36 * (o.weight ?? .3)]
  };
  /** What fits what the music stands on: [take, how much faster it has to run] */
  function inKey(list, k) {
    const { pc } = list[k];
    if (pc === undefined) return [list[k], 1];
    /* The long ones go to the key of the piece and not to the chord, which will be another one before they are over. */
    const root = (list[k].duck ? music.key : music.chord() ?? music.key).root, away = t => ((root - t.pc) % 12 + 18) % 12 - 6;
    let best = list[k];
    for (const t of list) if (Math.abs(away(t)) < Math.abs(away(best))) best = t;
    return [best, 2 ** (away(best) / 12)];
  }
  function play(name, o = {}) {
    if (!wakeUp()) return;
    const own = shelves[here.file], find = n => which(n, shelves.effects, own, o.place);
    let list = name === 'step' ? find(name = 'step-' + (o.surface ?? 'stone')) ?? find(name = 'step-stone') : find(name);
    if (!list) {
      /* The two big ones are made on the way into a place with sounds of its own. Here nobody has: the next one will be heard. */
      if (name === 'award' || name === 'rescue') { if (!asked.has(name)) { asked.add(name); order(['big']); } return; }
      /* Said once, and not while the sounds are still on their way. */
      if (whole && (!here.file || here.made) && !asked.has(name)) { asked.add(name); console.warn(`There is no sound «${name}»`); }
      return;
    }
    const wait = o.delay ?? 0, now = ctx.currentTime + wait, l = last[name] ??= { k: -1, at: -1, n: 0 };
    /* Twenty lamps that break at once are three lamps to the ear, and twenty to the speakers. */
    if (Math.abs(now - l.at) > .012) l.n = 0; else if (l.n >= 3) return;
    l.n++; l.at = now;
    let k = Math.floor(Math.random() * list.length);
    if (k === l.k) k = (k + 1) % list.length;
    l.k = k;
    const [take, tuned] = inKey(list, k), many = list.length > 1 && take.pc === undefined, [soft, quick] = SHADES[name]?.(o) ?? [1, 1];
    const right = o.x === undefined || o.foot !== undefined, h = right ? { gain: 1, pan: o.foot === undefined ? 0 : o.foot ? .14 : -.14 } : ear.heard(o, o.far ?? 7);
    if (take.duck) music.duck(...take.duck, wait);
    if (name === 'slip') { const mop = find('mop'); if (mop) strike(mop[0].buffer, mop[0].loud, 1, .2, far.in, wait + .55); }
    strike(take.buffer, (o.gain ?? 1) * take.loud * h.gain * soft, (o.rate ?? 1) * tuned * quick * (many ? .95 + Math.random() * .1 : 1), h.pan, right ? near.in : far.in, wait);
  }

  return {
    play, mood(name) { mood = name; if (wakeUp()) settle(); },
    /** Must be called from a click or a key. */
    unlock: wakeUp,
    letter(char, who) {
      if (!ctx || asleep || dead) return;
      const v = known(who), s = mumble(char, v, ctx.currentTime - said);
      said = ctx.currentTime;
      if (!s) return;
      if (s.hiss) { const h = shelves.effects.hiss; if (h) strike(h[0].buffer, s.gain, 1, 0, near.in); return; }
      const throat = shelves.voices[v.id] ?? shelves.throats[v.id];
      /* A new voice: it is there before the second word. */
      if (!throat) { if (!asked.has('voice ' + v.id)) { asked.add('voice ' + v.id); order(['voice', v.id, v]); } return; }
      const vowel = throat.find(t => t.key === s.vowel);
      if (vowel) strike(vowel.buffer, s.gain, s.rate, 0, near.in);
    },
    place(sounds) {
      const file = fileOf(sounds);
      layers = {};
      if (file) { const i = trail.indexOf(file); if (i >= 0) trail.splice(i, 1); trail.push(file); }
      if (!file) here = {};
      else {
        if (!places[file]) { const p = places[file] = { file }; p.ready = new Promise(r => { p.keep = r; }); order(['place', file, begun < 2]); }   /* true: the game opens here */
        here = places[file];
      }
      music?.forget(); air?.forget(); later();
      return here.ready ?? Promise.resolve(true);
    },
    layer(name, v, secs) { layers[name] = [v, secs]; if (ctx && (!here.about?.music || here.score)) settle(); },
    bed(name, v, secs) { if (ctx && !dead) { air.turn(name, v, secs); air.tick(ear); } },
    get beat() { return ctx && !dead ? music.beat : null; },
    near(v) { if (ctx && !dead) music.near(v); },
    /** Once for every picture, before it is drawn. When the second one comes, the first is on the screen. */
    listen(x, z, yaw) { ear.x = x; ear.z = z; ear.yaw = yaw; if (begun < 2 && ++begun === 2) begin(); },
    levels(s) { levels = { music: s.music, effects: s.effects, mute: s.mute }; if (ctx) { mixer.levels(levels); music.off = s.mute || !s.music; } },
    /** The menu is open: the music moves to the next room, the yard goes quiet. */
    pause() { if (ctx) { mixer.muffle(true); air.hush(true); } },
    reads(on) { if (ctx && on !== reading) { reading = on; mixer.reads(on); air.hush(false); } },
    resume() { this.wake(); if (reading) this.reads(false); else if (ctx) { mixer.muffle(false); air.hush(false); } },
    /** The tab is hidden: stop completely, after a very short fade. */
    sleep() {
      if (!ctx || asleep) return;
      asleep = true; mixer.shut(true);
      setTimeout(() => { if (asleep) ctx.suspend().catch(() => {}); }, 200);
    },
    wake() { if (!ctx || !asleep) return; asleep = false; ctx.resume().catch(() => {}); mixer.shut(false, .06); },
    /** For the checks in tools/ */
    get parts() { return { ctx, mixer, music, air, shelves, ear, asleep, here, weight }; }
  };
}

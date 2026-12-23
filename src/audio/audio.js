/* The sound of the game. Everything is made in code (see docs/sound.md): no files, no downloads.
   Nothing is heard before the player's first click or key, because browsers do not allow it. */
import { createAmbience } from './ambience.js';
import { createMixer } from './mixer.js';
import { createMusic } from './music.js';
import { mumbler } from './voice.js';

/* How loud each effect is. Worked out from measured loudness: at the first settings the music sits near
   -25 LUFS, steps a little under it, everything that answers the player a little over it. */
const LOUD = {
  'step-stone': 1.4, 'step-tile': 1.4, 'step-soil': 1.4, 'step-metal': 1.6, 'step-wet': 1.5,
  jump: .56, flap: .95, land: 1.2, slip: .48, mop: .83, open: 1.7, close: 1.9, locked: .98, phone: .8, start: .77,
  click: 1.3, back: 1.2, hover: 2, tick: 1.2
}, SPEECH = .5;

export function createAudio() {
  const shelves = { effects: {}, band: {}, loops: {}, voices: {} }, last = {}, mumble = mumbler();
  let ctx = null, dead = false, mixer, music, air, near, far, asleep = false, said = 0, levels = null;
  const ear = {
    x: 0, z: 0, yaw: 0,
    /** How loud and from which side something is heard. far: metres at which it is half as loud. */
    heard(p, half) {
      const dx = p.x - ear.x, dz = p.z - ear.z, d = Math.hypot(dx, dz), side = d ? (-dx * Math.cos(ear.yaw) + dz * Math.sin(ear.yaw)) / d : 0;
      return { gain: 1 / (1 + (d / half) ** 1.6), pan: side * .75 * Math.min(1, d / 2) };
    }
  };

  /* ---------- Making the sounds, in the background ---------- */
  function store(item) {
    if (!item) { for (const s of Object.values(shelves)) for (const list of Object.values(s)) list.full = true; return; }
    const [shelf, name, key, rate, samples] = item, buffer = new AudioBuffer({ length: samples.length, sampleRate: rate });
    buffer.copyToChannel(samples, 0);
    (shelves[shelf][name] ??= []).push({ key, buffer });
  }
  async function byHand() {
    /* No workers here: make them one by one between frames. */
    const { workshop } = await import('./workshop.js');
    for (const item of workshop()) { store(item); await new Promise(r => setTimeout(r, 8)); }
    store(null);
  }
  try {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    let any = false;
    w.onmessage = e => { any = true; store(e.data); };
    w.onerror = () => { if (!any) { any = true; byHand().catch(console.error); } };
  } catch { byHand().catch(console.error); }

  /* ---------- Playing them ---------- */
  function wakeUp() {
    if (dead || !navigator.userActivation?.hasBeenActive && navigator.userActivation) return false;
    try {
      if (!ctx) {
        ctx = new AudioContext({ latencyHint: .02 });
        mixer = createMixer(ctx);
        near = mixer.channel('effects', 1, .16); far = mixer.channel('effects', 1, .5);
        music = createMusic(ctx, mixer, shelves.band);
        air = createAmbience(ctx, mixer, shelves.loops, play);
        if (levels) { mixer.levels(levels, .001); music.off = levels.mute || !levels.music; }
        setInterval(() => { if (!asleep && ctx.state === 'running') { music.tick(); air.tick(ear); } }, 90);
      }
      if (ctx.state !== 'running' && !asleep) ctx.resume().catch(() => {});
      return !asleep;
    } catch (e) { console.warn('No sound on this computer:', e); dead = true; return false; }
  }
  function strike(buffer, gain, rate, pan, to, at = 0) {
    const s = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate }), g = ctx.createGain();
    /* A panner takes 3 dB from a sound in the middle. Give them back, so that sides and middle match. */
    g.gain.value = pan ? gain * Math.SQRT2 : gain;
    if (pan) s.connect(new StereoPannerNode(ctx, { pan })).connect(g); else s.connect(g);
    g.connect(to); s.start(ctx.currentTime + at);
    return s;
  }

  /** name: an effect. o.x and o.z: where it comes from. Without them it is right here. */
  function play(name, o = {}) {
    if (!wakeUp()) return;
    if (name === 'step') name = 'step-' + (o.surface ?? 'stone');
    const list = shelves.effects[name];
    if (!list) return;
    let k = Math.floor(Math.random() * list.length);
    if (k === last[name]) k = (k + 1) % list.length;
    last[name] = k;
    const here = o.x === undefined || o.foot !== undefined, h = here ? { gain: 1, pan: o.foot === undefined ? 0 : o.foot ? .14 : -.14 } : ear.heard(o, o.far ?? 7);
    let gain = (o.gain ?? 1) * (LOUD[name] ?? 1) * h.gain, rate = list.length > 1 ? .95 + Math.random() * .1 : 1;
    if (name === 'land') { gain *= o.hard ? 1 : .62; if (!o.hard) rate *= 1.12; }
    if (name === 'slip') strike((shelves.effects.mop ?? list)[0].buffer, LOUD.mop, 1, .2, far.in, .55);
    strike(list[k].buffer, gain, rate, h.pan, here ? near.in : far.in);
  }

  return {
    play,
    /** Must be called from a click or a key. */
    unlock: wakeUp,
    /** One letter of what somebody is saying. */
    letter(char, voice) {
      if (!ctx || asleep || dead) return;
      const s = mumble(char, voice, ctx.currentTime - said);
      said = ctx.currentTime;
      if (!s) return;
      const buffer = s.hiss ? shelves.effects.hiss?.[0].buffer : shelves.voices[s.voice]?.find(v => v.key === s.vowel)?.buffer;
      if (buffer) strike(buffer, s.gain * SPEECH, s.rate ?? 1, 0, near.in);
    },
    mood(name) {
      if (!wakeUp()) return;
      music.set(name); air.set(name);
      const inside = name === 'inside';
      near.wet.setTargetAtTime(inside ? .5 : .16, ctx.currentTime, .1);
    },
    near(v) { if (ctx && !dead) music.near(v); },
    listen(x, z, yaw) { ear.x = x; ear.z = z; ear.yaw = yaw; },
    levels(s) { levels = { music: s.music, effects: s.effects, mute: s.mute }; if (ctx) { mixer.levels(levels); music.off = s.mute || !s.music; } },
    /** The menu is open: the music moves to the next room, the yard goes quiet. */
    pause() { if (ctx) { mixer.muffle(true); air.hush(true); } },
    resume() { this.wake(); if (ctx) { mixer.muffle(false); air.hush(false); } },
    /** The tab is hidden: stop completely, after a very short fade. */
    sleep() {
      if (!ctx || asleep) return;
      asleep = true; mixer.shut(true);
      setTimeout(() => { if (asleep) ctx.suspend().catch(() => {}); }, 200);
    },
    wake() { if (!ctx || !asleep) return; asleep = false; ctx.resume().catch(() => {}); mixer.shut(false, .06); },
    /** For the checks in tools/ */
    get parts() { return { ctx, mixer, music, air, shelves, ear, asleep }; }
  };
}

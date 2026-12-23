/* Writes the music of a place (docs/sound.md, «Μουσική»). You give a key, a tempo, chords, a tune, and who plays what. The rest follows
   by itself: voices of chords that move by small steps, bass, drums, fills, accents, and how loud everybody is (level()).

     export const SCORE = piece({
       key: 'Gm', tempo: 96, bar: 4,                      bar: beats in it. 3 is a waltz, 3.5 a kalamatianos (3+2+2 eighths), 4.5 a karsilamas
       parts: {
         A: { chords: 'Gm | Cm | D7 | Gm', tune: 'G4:1 Bb4:.5 D5:.5 G5:2 | …' },       chords: one or more a bar. Lines: see parse() in notes.js
         B: { chords: 'Eb | Bb | Cm | D7', tune: '…', second: '…' }                    as many lines as you like, with names of your own
       },
       form: 'A A B A',                                   without it, each part once
       layers: {                                          the first one plays when you come in. The game brings in the others: audio.layer('duel', 1)
         calm: { tune: 'clarinet', chords: 'lute broken', bass: 'bass walk', drums: 'folk' },
         duel: { second: 'brass', chords: 'accordion stabs', bass: 'fuzz drive', drums: 'kit' }
       }
     })

   A layer says who plays each line, and how the chords, the bass and the drums go. A number makes room for more of them: chords2, drums2.
     tune, second …   'clarinet'                 the line of that name
     chords           'lute broken'              hold  broken  rolling  oompah  off  stabs  tremble
     bass             'bass walk'                slow  oompah  walk  drive  push  heart
     drums            'folk'                     shaker  folk  kit  march  stomp  toms  tense  clock
   Your own way of playing is a row of steps that share the bar: chords 'lute 1.3.5.8.' (1 3 5 8: one string, x: all of them, o: softly),
   bass 'bass 1..5..n.' (n leads to the next chord), drums { kick: 'x...x.o.', hat: 'xoxoxoxo' }. - holds on, . is silence.
   Instead of the words you can write { play: 'lute broken', loud: 1, pan: -1…1, up: 12, only: 'B', thirds: true }. */
import { BAND, HAND, isDrum } from './band.js';
import { above, chord, lean, parse, third, voice } from './notes.js';

const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], hijaz: [0, 1, 4, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] };
/* How a bar is felt, in eighths. Every ready pattern is made from these groups, so all of them fit any bar. */
const GROUPS = { 2: [2, 2], 2.5: [3, 2], 3: [2, 2, 2], 3.5: [3, 2, 2], 4: [2, 2, 2, 2], 4.5: [2, 2, 2, 3], 5: [2, 2, 2, 2, 2], 6: [2, 2, 2, 2, 2, 2] };

const round = (s, n) => Array.from({ length: n }, (_, i) => s[i % s.length]).join('');
/* One letter where each group begins, dots for the rest of it. */
const starts = (groups, letter) => groups.map((n, i) => (letter(i, groups.length) ?? '.').padEnd(n, '.')).join('');
/* Who has the beat: with an even number of groups they take turns, with an odd one the first stands alone. */
const down = (i, n) => n % 2 ? i === 0 : i % 2 === 0;

const CHORDS = {
  hold: null,                                                      /* until the next chord */
  broken: g => round('13538353', eighths(g)),
  rolling: g => round('1358', eighths(g) * 2),
  oompah: g => starts(g, (i, n) => down(i, n) ? '.' : 'x'),
  off: g => g.map(n => ('.x' + '.'.repeat(n)).slice(0, n)).join(''),
  stabs: g => eighths(g) === 8 ? 'x..x..x.' : starts(g, () => 'x'),
  tremble: g => round('xooo', eighths(g) * 2)
};
const BASS = {
  slow: null,
  oompah: g => { let k = 0; return starts(g, (i, n) => down(i, n) ? k++ % 2 ? '5-' : '1-' : '.'); },
  walk: g => starts(g, (i, n) => i === n - 1 ? 'n-' : ['1-', '3-', '5-', '8-'][i % 4]),
  drive: g => '1'.repeat(eighths(g)),
  push: g => eighths(g) === 8 ? '1--1--5-' : starts(g, i => i % 2 ? '5-' : '1-'),
  heart: g => ('1-1-' + '.'.repeat(20)).slice(0, eighths(g))
};
const DRUMS = {
  shaker: g => ({ shaker: starts(g, () => 'xo') }),
  folk: g => ({ doum: eighths(g) === 8 ? 'x..o....' : starts(g, (i, n) => i === 0 ? 'x' : down(i, n) ? 'o' : '.'), tek: eighths(g) === 8 ? '..x..oxo' : starts(g, (i, n) => down(i, n) ? '.' : 'x'), shaker: round('xo', eighths(g)) }),
  kit: g => ({ kick: eighths(g) === 8 ? 'x...x.o.' : starts(g, (i, n) => down(i, n) ? 'x' : '.'), snare: starts(g, (i, n) => down(i, n) ? '.' : 'x'), hat: round('xo', eighths(g)) }),
  march: g => ({ kick: starts(g, (i, n) => down(i, n) ? 'x' : '.'), snare: starts(g, (i, n) => down(i, n) ? 'x' : 'oo') }),
  stomp: g => ({ kick: starts(g, (i, n) => down(i, n) ? 'x' : '.'), clap: starts(g, (i, n) => down(i, n) ? '.' : 'x'), tamb: round('ox', eighths(g)) }),
  toms: g => ({ kick: ('x' + '.'.repeat(20)).slice(0, eighths(g)), tom: eighths(g) === 8 ? 'x..x..xo' : starts(g, () => 'xo') }),
  tense: g => ({ kick: ('x.o' + '.'.repeat(20)).slice(0, eighths(g)), wood: starts(g, i => i % 2 ? '.' : 'o'), hat: round('o', eighths(g) * 2) }),
  clock: g => ({ tick: starts(g, i => i % 2 ? '.' : 'x'), tock: starts(g, i => i % 2 ? 'x' : '.') })
};
/* What announces the next part, in the last beat of the one before. */
const FILLS = { folk: 'doum tek', kit: 'snare tom', march: 'snare snare', stomp: 'clap tom', toms: 'tom tom' };
/** A plucked string rings on after its note, but only while it fits: until its own line moves a step away, another line of the layer comes a
    semitone near it, or the chord changes to one that does not have it. Then a hand stops it. It is never shorter than it was written.
    rung: [{ a: the note, over: where it was written to end, ring (beats) }]   lines: the notes of the layer's lines */
function hush(rung, lines, harmony, length) {
  /* After the last bar comes the first one again. */
  const again = list => list.concat(list.map(e => ({ ...e, t: e.t + length }))), chords = again(harmony), sung = again(lines.sort((a, b) => a.t - b.t));
  for (const { a, over, ring } of rung) {
    const full = Math.max(over, a.t + ring), change = chords.find(h => h.t > over - .001 && !h.tones.includes(a.n % 12));
    const near = sung.find(b => { const far = Math.abs(b.n - a.n); return b.t > a.t + .001 && (far === 1 || far === 13 || far === 2 && b.p === a.p); });
    const end = Math.min(full, change?.t ?? full, near ? Math.max(over, near.t) : full);
    a.d = end - a.t;
    if (end < full) a.fall = Math.min(HAND, BAND[a.i].letgo ?? HAND);
  }
}
const eighths = groups => groups.reduce((s, n) => s + n, 0);

/** How loud each kind of part is next to the tune, in dB. */
const ROLE = { tune: 0, line: -4, chords: -8, bass: -5, drums: -7 };
const PAN = { tune: -.1, line: .22, chords: .3, bass: 0, drums: -.12 };

function player(what, where, role, table) {
  const o = typeof what === 'string' ? { play: what } : { ...what }, [i, ...rest] = (o.play ?? '').trim().split(/\s+/), how = rest.join('');
  if (!BAND[i] || isDrum(i)) throw new Error(`${where}: there is no instrument «${i}». There are: ${Object.keys(BAND).filter(b => !isDrum(b)).join(' ')}`);
  if (role === 'chords' && !BAND[i].hold) throw new Error(`${where}: the ${i} does not play chords. These do: ${Object.keys(BAND).filter(b => BAND[b].hold).join(' ')}`);
  if (table && how && !(how in table) && !/^[13580xon.-]+$/.test(how)) throw new Error(`${where}: I do not know how to play «${how}». Ready ones: ${Object.keys(table).join(' ')}. Or a row of steps, like 1.3.5.8.`);
  return { loud: 1, up: 0, ...o, i, how: how || null };
}

/** → what music.js plays: { key, beat (seconds), bar, length (beats), starts, harmony, layers, notes }. Plain data, so the background can send it over.
    A note: { t, d (beats), i, n, v, l (layer), pan, p (place in crew), fall (seconds, when it is stopped by hand) } */
export function piece({ key, scale, tempo = 100, bar = 4, groups = GROUPS[bar], swing = 0, parts, form, layers, name = '' }) {
  if (!groups || eighths(groups) !== bar * 2) throw new Error(`A bar of ${bar} beats needs groups: the eighths of it, e.g. groups: [3, 2, 2]`);
  if (!parts || !layers) throw new Error('A piece needs parts: { A: { chords, tune } } and layers: { calm: { tune: \'clarinet\' } }');
  const tonic = chord(key), modes = SCALES[scale ?? (tonic.minor ? 'minor' : 'major')].map(s => (tonic.root + s) % 12);
  const order = (form ?? Object.keys(parts).join(' ')).trim().split(/\s+/), harmony = [], opens = [], sung = {}, wide = groups.map((n, i) => groups.slice(0, i).reduce((s, v) => s + v, 0) / 2);
  let length = 0;
  const spans = order.map(id => {
    const p = parts[id];
    if (!p?.chords) throw new Error(`The form asks for part «${id}», and it has no chords. Parts: ${Object.keys(parts).join(' ')}`);
    const bars = p.chords.split('|').map(b => b.trim().split(/\s+/).map(chord)), from = length;
    bars.forEach((list, b) => list.forEach((c, k) => harmony.push({ t: from + (b + k / list.length) * bar, ...c })));
    for (const [line, text] of Object.entries(p)) if (line !== 'chords') {
      const count = text.split('|').length;
      if (count !== bars.length) throw new Error(`Part ${id}: ${bars.length} bars of chords, but ${count} bars of ${line}`);
      try { (sung[line] ??= []).push(...parse(text, bar).map(n => ({ ...n, t: n.t + from, part: id }))); } catch (e) { throw new Error(`Part ${id}, ${line}. ${e.message}`); }
    }
    opens.push(from); length += bars.length * bar;
    return { id, from, to: length };
  });
  const at = t => { let i = harmony.length - 1; while (i && harmony[i].t > t + .001) i--; return i; };
  const partAt = t => spans.find(s => t < s.to - .001);
  /* Off beats come late when it swings. */
  const late = t => swing && Math.abs(t % 1 - .5) < .01 ? t + swing / 2 : t;
  const accent = t => { const b = t % bar; return b < .01 ? 1 : wide.some(w => Math.abs(w - b) < .01) ? .9 : .78; };

  const notes = [], crew = [], out = {};
  Object.entries(layers).forEach(([layer, roles], first) => {
    const { loud = 1, echo, on = first ? 0 : 1, ...rest } = roles, wets = [], rung = [], lines = [];
    for (const [id, what] of Object.entries(rest)) {
      const where = `Layer ${layer}, ${id}`, role = id.replace(/\d+$/, ''), kind = role in ROLE && role !== 'line' ? role : 'line', p = crew.length;
      if (!(role in ROLE) && !sung[id] && !sung[role]) throw new Error(`${where}: no part has a line called «${id}». Lines: ${Object.keys(sung).join(' ') || 'none'}`);
      const add = (t, d, i, n, v, pan) => { const a = { t, d, i, n, v, l: layer, pan, p }; notes.push(a); if (kind === 'tune' || kind === 'line') lines.push(a); return a; };
      const only = !!what.only && what.only.split(/\s+/), here = t => !only || only.includes(partAt(t)?.id);
      crew.push({ layer, role: id, kind, loud: what.loud ?? 1, pan: what.pan ?? PAN[kind] });

      if (kind === 'drums') {
        const word = typeof what === 'string' ? what : what.play, ready = word && DRUMS[word];
        if (word && !ready) throw new Error(`${where}: there is no beat «${word}». Ready ones: ${Object.keys(DRUMS).join(' ')}. Or your own: { kick: 'x...x...', hat: 'xoxoxoxo' }`);
        const beat = ready ? ready(groups) : Object.fromEntries(Object.entries(what).filter(([k]) => !['loud', 'pan', 'only', 'fill'].includes(k))), fill = what.fill === false ? null : (FILLS[word] ?? '').split(' ').filter(Boolean);
        for (const [i, steps] of Object.entries(beat)) {
          if (!BAND[i] || !isDrum(i)) throw new Error(`${where}: there is no drum «${i}». There are: ${Object.keys(BAND).filter(isDrum).join(' ')}`);
          const row = [...steps.replace(/\s/g, '')], size = bar / row.length;
          for (let b = 0; b < length; b += bar) row.forEach((c, k) => {
            const t = b + k * size;
            /* A fill has the last beat to itself. */
            if (!here(t) || c !== 'x' && c !== 'o' || fill?.length && t >= partAt(t).to - 1 && fill.concat('hat').includes(i)) return;
            add(late(t), size, i, 0, (c === 'x' ? .9 : .42) * accent(t) ** .5, crew[p].pan * (['kick', 'doum', 'snare'].includes(i) ? .3 : -2.4));
          });
          wets.push(BAND[i].wet);
        }
        if (fill?.length) for (const s of spans) if (here(s.from)) {
          [0, .25, .5, .75].forEach((q, k) => add(s.to - 1 + q, .25, fill[k < 2 ? 0 : 1], 0, .4 + .15 * k, crew[p].pan));
          if (s.from && ['kit', 'stomp', 'toms'].includes(word)) add(s.from, 1, 'crash', 0, .5, .3);
        }
        continue;
      }

      const o = player(what, where, kind, { chords: CHORDS, bass: BASS }[kind]), facts = BAND[o.i], pan = crew[p].pan;
      const ring = (facts.ring ?? 0) * tempo / 60, plucked = !!facts.ring, pluck = (t, d, ...how) => rung.push({ a: add(...how), over: t + d, ring });
      wets.push(facts.wet);
      const fits = (n, t) => { if (n < facts.low || n > facts.high) throw new Error(`${where}: the ${o.i} plays from ${facts.low} to ${facts.high} (60 is C4), and bar ${Math.floor(t / bar) + 1} asks for ${n}. Another instrument, or up: ${n < facts.low ? 12 : -12}`); return n; };

      if (kind === 'tune' || kind === 'line') {
        for (const { t, d, n, roll, part } of sung[id] ?? sung[role]) {
          if (only && !only.includes(part)) continue;
          const tones = harmony[at(t)].tones, sing = (m, v, pan) => {
            fits(m, t);
            if (!plucked) return add(late(t), d * .96, o.i, m, v, pan);
            if (!roll) return pluck(t, d, late(t), d, o.i, m, v, pan);
            for (let q = 0; q < d * 4 - .01; q++) add(t + q / 4, .3, o.i, m, v * (q ? .5 + .2 * Math.sin(q / (d * 4) * Math.PI) : .9), pan);
          };
          sing(n + o.up, .85 * accent(t) ** .7, pan);
          if (o.thirds) {
            /* The scale bends to the chord: over D7 a tune in G minor has an F sharp. */
            const bent = modes.map(s => tones.includes(s) ? s : tones.find(c => !modes.includes(c) && [1, 11].includes((c - s + 12) % 12)) ?? s);
            sing((d >= 1 ? lean(n, tones) : third(n, bent)) + o.up, .5 * accent(t) ** .7, -pan * 2);
          }
        }
        continue;
      }

      /* Chords and bass: a row of steps, or once for each chord */
      const row = o.how && !({ chords: CHORDS, bass: BASS }[kind][o.how] === null) ? [...(({ chords: CHORDS, bass: BASS }[kind][o.how])?.(groups) ?? o.how)] : null;
      const hits = [];
      if (row) {
        const size = bar / row.length;
        for (let b = 0; b < length; b += bar) row.forEach((c, k) => { if (c === '.' || c === '-') return; let n = 1; while (row[k + n] === '-') n++; hits.push([b + k * size, n * size, c]); });
      } else harmony.forEach((c, k) => hits.push([c.t, (harmony[k + 1]?.t ?? length) - c.t, kind === 'bass' ? '1' : 'x']));

      if (kind === 'bass') {
        const low = Math.max(facts.low, 31), base = i => above(harmony[i % harmony.length].low, low);
        for (const [t, d, c] of hits) {
          if (!here(t)) continue;
          const i = at(t), h = harmony[i], root = base(i), next = base(i + 1), fifth = above(h.tones[h.tones.length > 2 ? 2 : 1], low);
          const n = { 1: root, 8: root + 12, 5: h.low === h.root ? (fifth > root + 7 ? fifth - 12 : fifth) : above(h.root, low), 3: above(h.tones[1], root), n: next === root ? root + 7 : next + (next > root ? -2 : 2) }[c] ?? root;
          add(late(t), d * .92, o.i, fits((n < facts.low ? n + 12 : n > facts.high ? n - 12 : n) + o.up, t), .85 * accent(t), pan);
        }
        continue;
      }
      let last = null, seen = -1;
      for (const [t, d, c] of hits) {
        if (!here(t)) continue;
        const i = at(t), { tones } = harmony[i];
        /* A seventh chord can do without its fifth, but not without its seventh. */
        if (i !== seen) { last = voice(tones.length > 3 ? [tones[0], tones[1], tones[3]] : tones, last, facts.hold[0], facts.hold[1]) ?? last; seen = i; }
        const v = (c === 'o' ? .4 : .8) * accent(t);
        if (c === 'x' || c === 'o') last.forEach((n, k) => { const to = [o.i, fits(n + o.up, t), v * .75, pan + (k - 1) * .12]; if (plucked) pluck(t, d, late(t) + k * .024 * tempo / 120, d, ...to); else add(late(t), d * .97, ...to); });
        else { const n = { 1: last[0], 3: last[1], 5: last[2], 8: last[0] + 12 }[c], to = [late(t), d, o.i, fits((n > facts.high - o.up ? n - 12 : n) + o.up, t), v, pan]; if (plucked) pluck(t, d, ...to); else add(...to); }
      }
    }
    hush(rung, lines, harmony, length);
    out[layer] = { trim: 1, loud, on, wet: echo ?? (wets.length ? wets.reduce((s, v) => s + v, 0) / wets.length : .2) };
  });
  if (!notes.length) throw new Error('Nobody plays anything in this piece');
  return { name, key: tonic, beat: 60 / tempo, bar, length, starts: opens, harmony, layers: out, crew, notes: notes.sort((a, b) => a.t - b.t), drums: Object.keys(Object.values(layers)[0]).some(r => /^drums/.test(r)) };
}

/* ---------- How loud everybody is ---------- */

const db = v => 10 ** (v / 20), BIN = .01;
/** Loudness of music, the way broadcasters measure it: windows of .4 s, and whatever is far quieter than the rest does not count. */
function gated(energy) {
  const list = [];
  let sum = 0;
  for (let i = 0; i < energy.length; i++) { sum += energy[i] - (i >= 40 ? energy[i - 40] : 0); if (i >= 39 && i % 10 === 9) list.push(sum / 40); }
  const loud = list.filter(e => e > 1e-7), mean = l => l.reduce((s, v) => s + v, 0) / (l.length || 1), gate = mean(loud) / 10;
  return -.691 + 10 * Math.log10(mean(loud.filter(e => e > gate)) + 1e-14);
}
/** Where the yard's music sits, with the slider at the top, and how high a single stroke may go. */
export const MUSIC = -18.6, TOP = .8;

/** Brings every part to its place in the mix and every layer to the level of the yard, by adding up the energy of all notes.
    pulses: instrument → [{ key, pulse (energy of every hundredth of a second, from measure.js), peak, loop }]. Changes the piece and returns it. */
export function level(score, pulses) {
  const size = Math.ceil(score.length * score.beat / BIN) + 400, field = score.crew.map(() => new Float32Array(size)), tops = score.crew.map(() => 0), one = {};
  /* Each instrument to the same loudness first, over its best .2 s. */
  for (const n of score.notes) one[n.i] ??= (() => {
    const list = pulses[n.i].map(({ pulse }) => { let sum = 0, top = 1e-12; for (let i = 0; i < pulse.length; i++) { sum += pulse[i] - (i >= 20 ? pulse[i - 20] : 0); top = Math.max(top, sum / 20); } return 10 * Math.log10(top); });
    return db(-20 - list.reduce((s, v) => s + v, 0) / list.length + (BAND[n.i].sit ?? 0));
  })();
  for (const n of score.notes) {
    let best = pulses[n.i][0];
    for (const p of pulses[n.i]) if (Math.abs(p.key - n.n) < Math.abs(best.key - n.n)) best = p;
    const { pulse, loop } = best, rate = n.n ? 2 ** ((n.n - best.key) / 12) : 1, from = Math.round(n.t * score.beat / BIN), end = n.d * score.beat / BIN, fall = n.fall ?? BAND[n.i].letgo, e = field[n.p];
    n.v *= one[n.i]; tops[n.p] = Math.max(tops[n.p], n.v * best.peak);
    for (let b = 0; b < 1200 && from + b < size; b++) {
      let k = b * rate;
      if (loop && k >= loop[1] / BIN) k = loop[0] / BIN + (k - loop[0] / BIN) % ((loop[1] - loop[0]) / BIN);
      const g = fall && b > end ? Math.exp(-2 * (b - end) * BIN / fall) : 1;
      if (k >= pulse.length || g < .001) break;
      e[from + b] += n.v * n.v * pulse[k | 0] * g;
    }
  }
  /* A lonely drum is all peak and no loudness. It is not raised until it breaks. */
  const gains = score.crew.map((c, p) => Math.min(db(ROLE[c.kind] - 20 - gated(field[p])) * c.loud, TOP * .7 / tops[p]));
  for (const n of score.notes) n.v *= gains[n.p];
  Object.entries(score.layers).forEach(([name, l], first) => {
    const all = new Float32Array(size);
    let top = 0;
    score.crew.forEach((c, p) => { if (c.layer === name) { top = Math.max(top, tops[p] * gains[p]); for (let i = 0; i < size; i++) all[i] += field[p][i] * gains[p] ** 2; } });
    l.trim = Math.min(db(MUSIC - (first ? 1 : 0) - gated(all)) * l.loud, TOP / top);
  });
  return score;
}

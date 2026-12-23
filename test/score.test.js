import test from 'node:test';
import assert from 'node:assert/strict';
import { BAR, LENGTH, SECTIONS, chord, compose, parse } from '../src/audio/score.js';

const notes = compose();

test('every bar is full and every note fits its instrument', () => {
  for (const s of SECTIONS) { assert.equal(s.chords.length, 8); for (const line of [s.bouzouki, s.flute]) if (line) { parse(line); assert.equal(line.split('|').length, 8, s.name); } }
  const range = { bouzouki: [54, 84], guitar: [48, 72], bass: [29, 48], flute: [63, 82], choir: [53, 76], cello: [36, 60], celesta: [69, 89], pad: [46, 68], timpani: [35, 50] };
  for (const n of notes) {
    assert.ok(n.t >= 0 && n.t < LENGTH && n.v > 0 && n.v <= 1, JSON.stringify(n));
    if (range[n.i]) assert.ok(n.n >= range[n.i][0] && n.n <= range[n.i][1], `${n.i} at ${n.n}`);
  }
});

test('the tune agrees with the chords', () => {
  /* On a strong beat: a note of the chord, or a leaning note that moves by step to one. */
  const wrong = [];
  let all = 0;
  for (const s of SECTIONS) for (const line of [s.bouzouki, s.flute]) if (line) parse(line).forEach((n, i, list) => {
    const tones = t => chord(s.chords[Math.floor(t / BAR) % 8]).tones, next = list[i + 1];
    if (n.t % 2) return;
    all++;
    if (tones(n.t).includes(n.n % 12) || (next && Math.abs(next.n - n.n) <= 2 && next.t - n.t <= 1.5 && tones(next.t).includes(next.n % 12))) return;
    wrong.push(`${s.name}, bar ${Math.floor(n.t / BAR) + 1}, beat ${n.t % BAR + 1}: ${n.n} over ${s.chords[Math.floor(n.t / BAR)]}`);
  });
  console.log(`# ${all - wrong.length} of ${all} strong beats explained by the harmony`);
  assert.deepEqual(wrong, []);
});

test('no two parts grind against each other', () => {
  /* A semitone or minor ninth that sounds for a whole beat. Fast passing notes are fine. */
  const moods = { yard: ['lead', 'band'], door: ['lead', 'band', 'door'], inside: ['inside'] }, bad = [];
  for (const [mood, layers] of Object.entries(moods)) {
    const list = notes.filter(n => layers.includes(n.l) && n.n > 0);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].t < list[i].t + list[i].d; j++) {
      const a = list[i], b = list[j], together = Math.min(a.t + a.d, b.t + b.d) - b.t;
      if ([1, 13].includes(Math.abs(a.n - b.n)) && together >= 1) bad.push(`${mood} bar ${Math.floor(b.t / 4) + 1} beat ${b.t % 4 + 1}: ${a.i} ${a.n} with ${b.i} ${b.n}, ${together.toFixed(1)} beats`);
    }
  }
  assert.deepEqual(bad, []);
});

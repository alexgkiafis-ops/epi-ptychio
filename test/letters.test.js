/* The letters of Handjet were put together from little squares, up to 55 for one letter, ten thousand corners. A browser joins them each time a letter is seen in a new size, a millisecond or two for each of them, and a sign is
   painted in seven sizes: that was two thirds of all the painting of a new place (26/12/2026). tools/letters.py joins them once and for all. Whoever fetches the font again has to do that again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

/** What a woff2 says of its letters: how many there are, how many are put together from others, and how many corners all of them have. */
function outlines(file) {
  const b = readFileSync(file); assert.equal(b.toString('latin1', 0, 4), 'wOF2');
  let at = 48, sum = 0, glyf = null; const long = () => { let v = 0, x; do { x = b[at++]; v = v * 128 + (x & 127); } while (x & 128); return v; };
  for (let i = 0; i < b.readUInt16BE(12); i++) {
    const flags = b[at++], tag = flags & 63, way = flags >> 6; if (tag === 63) at += 4;
    let size = long(); if (tag === 10 || tag === 11 ? way !== 3 : way) size = long();   /* glyf and loca are packed unless they say 3, everything else only if it says so */
    if (tag === 10) { assert.notEqual(way, 3, 'the letters are packed as usual'); glyf = sum; }
    sum += size;
  }
  const g = brotliDecompressSync(b.subarray(at, at + b.readUInt32BE(20))).subarray(glyf), n = g.readUInt16BE(4), contours = g.readUInt32BE(8);
  let together = 0, all = 0; for (let i = 0; i < n; i++) { const c = g.readInt16BE(36 + i * 2); if (c < 0) together++; else all += c; }
  let p = 36 + contours, corners = 0; for (let i = 0; i < all; i++) { const x = g[p++]; if (x === 253) { corners += g.readUInt16BE(p); p += 2; } else corners += x === 255 ? g[p++] + 253 : x === 254 ? g[p++] + 506 : x; }
  return { letters: n, together, corners };
}

test('the letters of the signs are whole, and not put together from little squares while the game runs', () => {
  for (const name of ['handjet-greek', 'handjet-latin']) {
    const { letters, together, corners } = outlines(new URL(`../public/fonts/${name}.woff2`, import.meta.url));
    /* an accent may still stand on its letter. When every letter was made of squares, 92 of the 97 Greek ones were made of others */
    assert.ok(letters > 90, name); assert.ok(together / letters < .5, `${name}: ${together} of ${letters} letters are made of others: tools/letters.py`); assert.ok(corners / letters < 40, `${name}: ${(corners / letters).toFixed(0)} corners a letter`);
  }
});

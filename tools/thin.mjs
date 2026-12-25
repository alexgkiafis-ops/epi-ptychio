/* A picture with at most 256 colours: a third of the size, and nobody sees the difference. Whoever looks at pictures over the net sends each of them many times
   (25/12/2026: the line of the house was full of them). No packages: PNG in, PNG out.
     thin(png) → a smaller PNG of the same size, or the same buffer if it is not one that Chrome makes (8 bits, RGB or RGBA) or did not get smaller */
import { deflateSync, inflateSync, crc32 } from 'node:zlib';

const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };

/** The rows without their filters, as one block of n bytes a pixel. */
function pixels(png) {
  let at = 8, head = null; const parts = [];
  while (at < png.length) { const n = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), data = png.subarray(at + 8, at + 8 + n); if (type === 'IHDR') head = data; if (type === 'IDAT') parts.push(data); at += 12 + n; }
  const w = head.readUInt32BE(0), h = head.readUInt32BE(4), n = { 2: 3, 6: 4 }[head[9]];
  if (head[8] !== 8 || !n || head[12]) return null;
  const raw = inflateSync(Buffer.concat(parts)), row = w * n, out = new Uint8Array(row * h);
  for (let y = 0, i = 0; y < h; y++) {
    const f = raw[i++], o = y * row, u = o - row;
    for (let x = 0; x < row; x++) {
      const a = x >= n ? out[o + x - n] : 0, b = y ? out[u + x] : 0, c = x >= n && y ? out[u + x - n] : 0; let p = 0;
      if (f === 1) p = a; else if (f === 2) p = b; else if (f === 3) p = a + b >> 1;
      else if (f === 4) { const q = a + b - c, da = Math.abs(q - a), db = Math.abs(q - b), dc = Math.abs(q - c); p = da <= db && da <= dc ? a : db <= dc ? b : c; }
      out[o + x] = raw[i++] + p;
    }
  }
  return { w, h, n, out };
}

export function thin(png, most = 256) {
  const p = pixels(png); if (!p) return png;
  const { w, h, n, out } = p, size = w * h, count = new Uint32Array(32768), sum = new Float64Array(32768 * 3), bin = new Uint16Array(size);
  for (let i = 0, k = 0; i < size; i++, k += n) { const r = out[k], g = out[k + 1], b = out[k + 2], c = r >> 3 << 10 | g >> 3 << 5 | b >> 3; bin[i] = c; count[c]++; sum[c * 3] += r; sum[c * 3 + 1] += g; sum[c * 3 + 2] += b; }
  /* Median cut: the box with the most to lose is cut in two, where half of its pixels lie on each side. */
  const part = (c, k) => c >> 10 - 5 * k & 31, box = list => { let total = 0, best = 0, wide = -1; for (const c of list) total += count[c]; for (let k = 0; k < 3; k++) { let lo = 31, hi = 0; for (const c of list) { const v = part(c, k); if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo > wide) { wide = hi - lo; best = k; } } return { list, total, k: best, wide, worth: wide * Math.sqrt(total) }; };
  let boxes = [box([...count.keys()].filter(c => count[c]))];
  while (boxes.length < most) {
    const b = boxes.reduce((a, x) => x.list.length > 1 && x.worth > (a?.worth ?? 0) ? x : a, null); if (!b) break;
    const list = b.list.sort((x, y) => part(x, b.k) - part(y, b.k)); let half = 0, at = 0;
    while (at < list.length - 1 && half + count[list[at]] <= b.total / 2) half += count[list[at++]];
    at = Math.max(1, at); boxes = boxes.filter(x => x !== b); boxes.push(box(list.slice(0, at)), box(list.slice(at)));
  }
  const place = new Uint8Array(32768), palette = Buffer.alloc(boxes.length * 3);
  boxes.forEach((b, i) => { for (let k = 0; k < 3; k++) { let s = 0; for (const c of b.list) s += sum[c * 3 + k]; palette[i * 3 + k] = Math.round(s / b.total); } for (const c of b.list) place[c] = i; });
  const rows = Buffer.alloc((w + 1) * h);
  for (let y = 0, i = 0, o = 0; y < h; y++) { o++; for (let x = 0; x < w; x++) rows[o++] = place[bin[i++]]; }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 3;
  const small = Buffer.concat([png.subarray(0, 8), chunk('IHDR', head), chunk('PLTE', palette), chunk('IDAT', deflateSync(rows, { level: 7 })), chunk('IEND', Buffer.alloc(0))]);
  return small.length < png.length ? small : png;
}

/* One railway for the hands, the slit and the signal. Distances are measured from the west end of each vehicle, including one lying on the table.
   The hooks need no separate memory: at exactly one pitch the two are coupled. Only the stop clock belongs to a row. */
export const RAIL = -3.6, LANE = -2.84, BUFFER = -5.9, CORNER = -3.4, END = 6.1, LENGTH = .72, PITCH = .8, WAIT = 1.48;
const EPS = .00001;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const width = v => v.kind === 'π' ? .72 : .4;
export const centre = v => v.x + LENGTH / 2;
export const start = n => Math.min(WAIT,END - LENGTH - n * PITCH);
export const train = (word, x = start(word.length)) => [...'Ε' + word].map((kind, i) => ({ kind, x: x + i * PITCH, z: RAIL, rail: true, stones: kind === 'π', out: false, still: 0 }));
export const wordOf = row => row.map(v => v.kind).join('');
export const rear = row => row.at(-1).x + LENGTH;
export const limit = v => v.kind === 'π' ? CORNER : BUFFER;
export const touch = (a, b) => Math.abs(b.x - a.x - PITCH) < EPS;
export function rows(all) {
  const list = [];
  for (const v of all.filter(v => v.rail).sort((a, b) => a.x - b.x)) {
    if (!list.length || !touch(list.at(-1).at(-1), v)) list.push([]);
    list.at(-1).push(v);
  }
  return list;
}
export function stop(row) { return Math.max(...row.map((v, i) => limit(v) - i * PITCH)); }
export const beside = v => v.x >= BUFFER - EPS && v.x + LENGTH <= CORNER + EPS;
export const stopped = row => row[0].x <= stop(row) + EPS;

/** A change of neighbours starts a new wait. Pegs already out beside the platform need not hop in and out at every change of hook. */
export function rest(all, dt) {
  const arrived = [];
  for (const row of rows(all)) {
    if (!stopped(row)) continue;
    const was = Math.min(...row.map(v => v.still));
    if (was >= .35) continue;
    for (const v of row) v.still = was + dt;
    if (row[0].still < .35) continue;
    for (const v of row) v.out = v.kind === 'κ' && beside(v);
    arrived.push(row);
  }
  return arrived;
}
export function lift(v) { v.rail = v.out = false; v.still = 0; }
export function put(v, x, z = RAIL) { Object.assign(v, { x, z, rail: z === RAIL, out: false, still: 0 }); }

/** Use the whole free interval between neighbours, also when the closest possible seat is on the other side of a wide wagon. */
export function seat(all, v, wanted) {
  const line = all.filter(o => o.rail && o !== v).sort((a, b) => a.x - b.x);
  let lo = limit(v), best, distance = Infinity;
  for (const right of [...line, null]) {
    const hi = right ? right.x - PITCH : END - LENGTH;
    if (lo <= hi + EPS) {
      let x = clamp(wanted, lo, hi);
      const near = line.map(o => o.x + Math.sign(x - o.x) * PITCH).filter(p => p >= lo - EPS && p <= hi + EPS && Math.abs(x - p) <= PITCH * .6);
      if (near.length) x = near.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
      if (Math.abs(x - wanted) < distance) { best = x; distance = Math.abs(x - wanted); }
    }
    if (right) lo = Math.max(lo, right.x + PITCH);
  }
  return best;
}
/** Roll up to the first knock. If it was another row the very next step takes that one along too. */
export function roll(all, v, dx) {
  const list = rows(all), i = list.findIndex(r => r.includes(v)), row = list[i], a = row[0], b = row.at(-1);
  const west = stop(row) - a.x, east = END - rear(row), lo = i ? Math.max(west, list[i - 1].at(-1).x + PITCH - a.x) : west;
  const hi = list[i + 1] ? Math.min(east, list[i + 1][0].x - PITCH - b.x) : east;
  const moved = clamp(dx, lo, hi);
  if (Math.abs(moved) > EPS) for (const o of row) { o.out = false; o.still = 0; o.x += moved; }
  const hit = dx < 0 && dx <= lo ? lo === west ? stopped(row) && a.x > BUFFER + EPS ? 'corner' : 'buffer' : 'hook' : dx > 0 && dx >= hi ? hi === east ? 'end' : 'hook' : null;
  return { moved, hit };
}

/* Beyond the box, imagine a platform long enough for the coaches in front of the stones. The first coach left behind decides the word. */
export function known(word) {
  const i = word.indexOf('π'), j = i < 0 ? -1 : word.indexOf('κ', i);
  return j < 0 ? Infinity : j + 1;
}
export const admits = word => known(word) === Infinity;
export const BOX = [''];
for (const w of BOX) for (const c of 'κπ') if (w.split(c).length <= 2) BOX.push(w + c);

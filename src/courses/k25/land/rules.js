/* What stands on the board of the crane (slab.js), without a picture. In every line stands one rule: what is left of the arrow is given, what comes after it the player writes, sign by sign.
   What stands there is what holds. There is no draft: a line he leaves half done is a rule like any other, and the crane will show him. No opinion here about what is right, that is
   mountain/check.js. test/land-mountain.test.js plays it in Node.

     createRules({ on }) → everything of slab.js that has no picture, by the same names, and
       set({ lines, letters })   lines: [{ left: 'S', body: ['a', 'S', 'b'] | [] (ε) | null (nothing yet), open: may he write here }…]   letters: ['a', 'b', 'S', 'ε'], in the order of their keys
       lines          the same list as it is now      letters      missing   how many open lines have nothing after the arrow yet      opens   how many lines he may write now
       write(line)    the pen goes to this line. Without a line to the one that is to blame, the one that is asked for (hint), the one he put it down at in the middle, the first with nothing in it, the first
                      that is open. write(null): the pen is put down
       next()         the line that something is still to be done with: to blame, asked for, or open with nothing in it. Otherwise null. As missing, it says so also while nobody may write (lock)
       pen            the line it is at, or null      cell   the place of the next sign: 0 is the first after the arrow. An ε gives way to it
       can(sign)      may this sign come next? ε only where there is nothing yet, and no more than MOST signs in a line
       sign('a')  unsign()    one more, one less      whole   there is something in the line, so that it may be finished
       finish()       done with this line: the pen goes to the next that has nothing in it, or is put down     other(1 | -1)   to the next open line below or above
       places('S')    [{ line, at }…] wherever this sign stands, line by line, at −1: left of the arrow          change({ line, at }, 'X')   there it is this sign now
       put(line, body)   another hand than his has written there: also in a line that is shut, and on.write does not hear of it
       on             write({ line, body, was })   the pen has left a line that says something else than before        changed()   anything at all is another now
       text()         'S → aSb\nS → ε', for the memory. A line with nothing after the arrow is no rule and is not in it          load(text)   each line takes the next rule for its sign
     spell({ left, body }) → 'S → aSb', and 'S →' as long as nothing stands there      read(text) → [{ left, body }…], back again from a rule in every line
     capital('S')   is it a sign that still changes (μη τερματικό), or a stone? */
export const MOST = 7;
export const capital = sign => /^\p{Lu}/u.test(sign), spell = ({ left, body }) => `${left} → ${body === null ? '' : body.join('') || 'ε'}`.trimEnd();
export const read = text => String(text ?? '').split('\n').map(t => t.split('→').map(p => p.trim())).filter(p => p.length === 2 && p[0]).map(([left, right]) => ({ left, body: right === '' ? null : right === 'ε' ? [] : [...right] }));
const same = (a, b) => a === b || !!a && !!b && a.join('\n') === b.join('\n'), copy = r => ({ ...r, body: r.body && [...r.body] });

export function createRules({ on = {} } = {}) {
  let rows = [], letters = [], pen = null, was = null, locked = false, bad = null, asked = null, half = null;   /* half: he has changed this line, and put the pen down before he was done with it */
  const changed = () => { on.changed?.(); return true; }, his = i => !!rows[i]?.open, open = i => !locked && his(i), any = f => { const i = rows.findIndex((r, i) => his(i) && f(r)); return i < 0 ? null : i; };

  function set({ lines = [], letters: signs = letters } = {}) {
    const old = rows[half];
    pen = was = bad = asked = null; letters = [...signs];
    rows = lines.map(({ left, body = null, open = false }) => ({ left, body: body && [...body], open: !!open }));
    if (!old || rows[half]?.left !== old.left || !same(rows[half].body, old.body)) half = null;
    return changed();
  }

  /* ---------- The pen ---------- */
  /** It leaves the line it is at, and he is done with that one or not. Whoever listens may do anything then, also put the pen somewhere else. */
  function leave(done = false) {
    if (pen === null) return;
    const line = pen, body = rows[line].body, before = was;
    pen = was = null; half = done || same(body, before) ? null : line; changed();
    if (same(body, before)) return;
    if (asked === line) asked = null;
    on.write?.({ line, body: body && [...body], was: before });
  }
  const next = () => his(bad) ? bad : his(asked) ? asked : any(r => r.body === null);
  function write(line = his(bad) || his(asked) || !his(half) ? next() ?? any(() => true) : half) {
    if (line === null) { const had = pen !== null; leave(); return had; }
    if (!open(line)) return false;
    if (pen === line) return true;
    leave(); if (pen !== null || !open(line)) return false;
    pen = line; was = rows[line].body && [...rows[line].body];
    return changed();
  }
  function finish() {
    if (pen === null || rows[pen].body === null) return false;
    const at = pen; leave(true);
    if (pen !== null) return true;
    const empty = i => open(i) && rows[i].body === null, n = rows.length, to = rows.map((_, k) => (at + 1 + k) % n).find(empty);
    if (to !== undefined) write(to);
    return true;
  }
  function other(by = 1) {
    if (pen === null) return false;
    const n = rows.length, to = Array.from({ length: n - 1 }, (_, k) => (pen + by * (k + 1) + n * n) % n).find(open);
    return to === undefined ? false : write(to);
  }

  /* ---------- Signs ---------- */
  const can = s => pen !== null && letters.includes(s) && (s === 'ε' ? rows[pen].body === null : (rows[pen].body?.length ?? 0) < MOST);
  const edit = body => { rows[pen].body = body; if (bad === pen) bad = null; return changed(); };   /* whoever changes a line is not told any more that it is wrong */
  const sign = s => can(s) && edit(s === 'ε' ? [] : [...rows[pen].body ?? [], s]);
  const unsign = () => pen !== null && rows[pen].body !== null && edit(rows[pen].body.length > 1 ? rows[pen].body.slice(0, -1) : null);
  const places = s => rows.flatMap((r, line) => [r.left, ...r.body ?? []].flatMap((c, i) => c === s ? [{ line, at: i - 1 }] : []));
  function change({ line, at }, to) { const r = rows[line]; if (at < 0) r.left = to; else r.body[at] = to; return changed(); }
  function put(line, body) { rows[line].body = body && [...body]; if (bad === line) bad = null; return changed(); }

  /* ---------- As one text ---------- */
  const text = () => rows.filter(r => r.body !== null).map(spell).join('\n');
  /** Each line of the board takes the next line of the text that has the same sign on the left. A text that was cut off, or one with signs that this board does not know, says nothing. */
  function load(words) {
    const known = new Set([...letters, ...rows.flatMap(r => [r.left, ...r.body ?? []])]), said = read(words);
    pen = was = bad = asked = half = null;
    for (const r of rows) {
      const i = said.findIndex(({ left }) => left === r.left); if (i < 0) continue;
      const [{ body }] = said.splice(i, 1);
      if (!body || body.length <= MOST && body.every(s => s !== 'ε' && known.has(s))) r.body = body;
    }
    return changed();
  }

  return {
    set, write, finish, other, next, can, sign, unsign, places, change, put, text, load,
    get lines() { return rows.map(copy); }, get letters() { return [...letters]; }, get missing() { return rows.filter(r => r.open && r.body === null).length; }, get opens() { return rows.filter((_, i) => open(i)).length; },
    get pen() { return pen; }, get cell() { return pen === null ? null : rows[pen].body?.length ?? 0; }, get whole() { return pen !== null && rows[pen].body !== null; },
    /** What judge() of mountain/check.js wants. */
    rules: () => rows.map(({ left, body }) => ({ sign: left, body: body && [...body] })),
    get blamed() { return bad; }, set blamed(line) { bad = line ?? null; changed(); }, get hinted() { return asked; }, set hinted(line) { asked = line ?? null; changed(); },
    get locked() { return locked; }, lock(yes = true) { if (yes) leave(); locked = !!yes; changed(); }
  };
}

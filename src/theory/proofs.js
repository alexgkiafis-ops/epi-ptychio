/* Proofs as cards that go on the table one by one. A proof is plain data:

     { claim: 'Η L δεν είναι κανονική',
       steps: [{ id: 'n', text: 'Έστω n ο αριθμός του θεωρήματος', needs: ['suppose'] }, …],
       wrong: [{ id: 'pick-y', text: 'Διαλέγω y = a', why: 'Το y το διαλέγει ο αντίπαλος.' }, …] }

   `needs` are the steps that must already be on the table, so a proof may have many right orders. `needs` and `wrong` may be
   left out. `wrong` are cards that only look like steps. An order is a list of ids.

   check(proof, order)   { ok: true }, or the first card that is off: { ok: false, at: place in the order, kind, needs?, why? }
                           unknown   there is no such card
                           twice     it is already on the table
                           wrong     why: what is wrong with it
                           early     needs: the ids it is still waiting for
                           missing   every card so far is right. at: order.length, needs: the ids that are not there yet
   next(proof, order)    ids of the steps that may come next. Cards in the order that are not steps count for nothing
   orders(proof)         how many orders are right. 0 when some step can never come, null when they are too many to count
   problems(proof)       mistakes of whoever wrote it, [] when there are none: [{ kind, id, needs?, ids? }]
                           twice     two cards with this id
                           unknown   needs: an id that is not a step
                           cycle     ids: steps that wait for each other
                           stuck     it can never come, because of one of the above further back
                           idle      nothing needs it, so it leads nowhere. The last such step in the list is the conclusion and is fine
                           silent    a card without text, or a wrong one without why
                           empty     no steps at all, id: null */

const needsOf = step => step.needs ?? [];

export function check(proof, order) {
  const steps = new Map(proof.steps.map(s => [s.id, s])), wrong = new Map((proof.wrong ?? []).map(w => [w.id, w])), done = new Set();
  const list = [...order ?? []];
  for (const [at, id] of list.entries()) {
    const off = (kind, more) => ({ ok: false, at, kind, ...more });
    if (wrong.has(id)) return off('wrong', { why: wrong.get(id).why });
    if (!steps.has(id)) return off('unknown');
    if (done.has(id)) return off('twice');
    const needs = needsOf(steps.get(id)).filter(n => !done.has(n));
    if (needs.length) return off('early', { needs });
    done.add(id);
  }
  const needs = [...steps.keys()].filter(id => !done.has(id));
  return needs.length ? { ok: false, at: list.length, kind: 'missing', needs } : { ok: true };
}

export function next(proof, order) {
  const done = new Set(order);
  return [...new Set(proof.steps.filter(s => !done.has(s.id) && needsOf(s).every(n => done.has(n))).map(s => s.id))];
}

/** The steps left over when everything that can come has come. */
function never(steps) {
  const done = new Set();
  let left = steps;
  for (let before = -1; before !== done.size;) {
    before = done.size;
    left = left.filter(s => !needsOf(s).every(n => done.has(n)) || !done.add(s.id));
  }
  return left;
}

export function orders(proof, { limit = 6000 } = {}) {
  const steps = [...new Map(proof.steps.map(s => [s.id, s])).values()], n = steps.length;
  if (never(steps).length) return 0;
  if (n > 30) return null;
  /* Sets of steps are bits. Parts that have nothing to do with each other are counted apart and shuffled together.
     A set that hangs together loses a first or a last step, whichever there are fewer of. */
  const place = new Map(steps.map((s, i) => [s.id, i])), before = steps.map(s => needsOf(s).reduce((set, id) => set | 1 << place.get(id), 0));
  const after = steps.map((_, i) => before.reduce((set, b, j) => b >> i & 1 ? set | 1 << j : set, 0)), known = new Map([[0, 1]]);
  const lowest = set => 31 - Math.clz32(set & -set), size = set => { let k = 0; for (; set; set &= set - 1) k++; return k; };
  const count = set => {
    if (known.has(set)) return known.get(set);
    if (known.size > limit) return NaN;
    let part = set & -set, first = 0, last = 0, total = 0;
    for (let look = part; look;) { const i = lowest(look), more = (before[i] | after[i]) & set & ~part; part |= more; look = look & ~(1 << i) | more; }
    if (part !== set) {
      let ways = 1;
      for (let i = 1, k = size(part), rest = size(set) - k; i <= k; i++) ways = ways * (rest + i) / i;
      total = ways * count(part) * count(set & ~part);
    } else {
      for (let look = set; look; look &= look - 1) { const i = lowest(look); if (!(before[i] & set)) first |= 1 << i; if (!(after[i] & set)) last |= 1 << i; }
      for (let look = size(first) < size(last) ? first : last; look; look &= look - 1) total += count(set & ~(1 << lowest(look)));
    }
    known.set(set, total);
    return total;
  };
  const total = count(2 ** n - 1);
  return Number.isSafeInteger(total) ? total : null;
}

export function problems(proof) {
  const steps = proof.steps ?? [], cards = [...steps, ...proof.wrong ?? []], ids = new Set(steps.map(s => s.id)), out = [];
  if (!steps.length) out.push({ kind: 'empty', id: null });
  for (const id of new Set(cards.map(c => c.id))) if (cards.filter(c => c.id === id).length > 1) out.push({ kind: 'twice', id });
  for (const s of steps) for (const n of needsOf(s)) if (!ids.has(n)) out.push({ kind: 'unknown', id: s.id, needs: n });
  /* Everything a step waits for, directly or not. A step that waits for itself is on a cycle, with all that wait both ways. */
  const near = new Map(steps.map(s => [s.id, needsOf(s)])), far = new Map(), told = new Set();
  for (const id of ids) { const all = new Set(near.get(id)); for (const n of all) for (const m of near.get(n) ?? []) all.add(m); far.set(id, all); }
  for (const id of ids) if (far.get(id).has(id) && !told.has(id)) {
    const ring = [...ids].filter(n => far.get(id).has(n) && far.get(n).has(id));
    ring.forEach(n => told.add(n)); out.push({ kind: 'cycle', id, ids: ring });
  }
  for (const s of new Set(never(steps).map(s => s.id))) if (!told.has(s) && near.get(s).every(n => ids.has(n))) out.push({ kind: 'stuck', id: s });
  const used = new Set(steps.flatMap(s => needsOf(s).filter(n => n !== s.id))), ends = [...ids].filter(id => !used.has(id));
  for (const id of ends.slice(0, -1)) out.push({ kind: 'idle', id });
  for (const c of cards) if (!c.text || (!steps.includes(c) && !c.why)) out.push({ kind: 'silent', id: c.id });
  return out;
}

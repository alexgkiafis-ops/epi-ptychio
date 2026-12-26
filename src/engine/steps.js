/** A builder with a synchronous caller too (a model in a test, a picture in the workshop).
    Yield after a small piece, keeping all the local state and the order of the paint. */
export function steps(iterator, rest) {
  if (!rest) { let q; do q = iterator.next(); while (!q.done); return q.value; }
  return (async () => { for (;;) { const q = iterator.next(); if (q.done) return q.value; await rest(); } })();
}

/* What he says when the same thing happens once more. A person does not say the same sentence twice: the second time it is something
   shorter that remembers the first, or a help he has not given yet, and after that shorter still, or nothing. 27/12/2026: with whole
   sentences instead of telegrams the same joke came after every burnt tray.

     const said = again([[SAY.coal, ['Ωχ, πάλι κάηκαν.', '']], …])     [what is said the first time, [the second time, from the third on]]. '' : he says nothing
     said(SAY.coal)      → what he says this time, or ''                  a list of lines (two sentences, one after the other) is one thing: said(list) → list, text or ''
     said.clear()        a visit from the beginning: he has said nothing yet
   What is not in the table is said as it is, always. */
const name = line => [line].flat().join('\n');
export function again(table) {
  const after = new Map(table.map(([first, next]) => [name(first), next])), times = new Map();
  const said = line => {
    const key = name(line), next = after.get(key), n = times.get(key) ?? 0;
    if (!next) return line;
    times.set(key, n + 1);
    return n ? next[Math.min(n, next.length) - 1] : line;
  };
  said.clear = () => times.clear();
  return said;
}

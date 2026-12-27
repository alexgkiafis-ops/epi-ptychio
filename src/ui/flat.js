/* A machine that stands on the ground, as somebody sees it who reads it on paper. On the ground x, y are the x, z of the world and a loop is told in
   degrees from the north. On paper the way the reader looks is up. So the floor, the page of a book and the sheet of an exam are one drawing.

     flat(machine, { names, notes = true }) → { states: [{ id, name, note, x, y, loop }], alphabet, start, finals, moves, may }   for createDrawing()
       machine   { states: [{ id, name, side, stubs, x, y, loop }], alphabet, start, finals, moves, face }   face: where the reader looks (π: to the north, if not told)
       names     { id: 'q_0' }, or not told: q_0, q_1 … in the order of the states. The word of the ground becomes the note beside the circle
       may       only the arrows that this machine has, so the drawing is as small as it can be
     tells(machine, { start, finals, moves }, verdict) → { word, says } | null   the shortest word that shows why another start, other finals or other arrows are not the same machine,
                 and what is wrong with that. verdict(word, yes): how the sheet says it, yes: his drawing takes the word. null: nothing shows it, they take the same words */
export function flat({ states, alphabet, start, finals, moves, face = Math.PI }, { names = {}, notes = true } = {}) {
  const sin = Math.sin(face), cos = Math.cos(face), up = (Math.atan2(sin, -cos) * 180 / Math.PI + 360) % 360, tidy = v => Math.round(v * 1000) / 1000 || 0;
  return {
    states: states.map((s, i) => ({ id: s.id, name: names[s.id] ?? `q_${i}`, ...(notes && s.name && { note: s.name }), ...s.side && { side: s.side }, ...s.stubs && { stubs: s.stubs }, x: tidy(s.y * sin - s.x * cos), y: tidy(-s.x * sin - s.y * cos), loop: tidy(((s.loop ?? 0) - up + 720) % 360) })),
    alphabet: [...alphabet], start, finals: [...finals], moves: moves.map(m => [...m]), may: moves.map(([from, , to]) => [from, to])
  };
}

export function tells(m, { start = m.start, finals = m.finals, moves = m.moves }, verdict = null) {
  const go = (q, l, all = m.moves) => all.find(x => x[0] === q && x[1] === l)?.[2], seen = new Set();
  for (const list = [[m.start, start, '']]; list.length;) {
    const [right, his, word] = list.shift(), key = `${right} ${his}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const yes = finals.includes(his);
    if (yes !== m.finals.includes(right)) return { word, says: verdict?.(word, yes) ?? `Έτσι, η ${word || 'κενή λέξη ε'} ${yes ? 'θα' : 'δεν θα'} ήταν αποδεκτή. Όμως πρέπει να πάρει ${yes ? 'ΟΧΙ' : 'ΝΑΙ'}.` };
    for (const l of m.alphabet) list.push([go(right, l), go(his, l, moves), word + l]);
  }
  return null;
}

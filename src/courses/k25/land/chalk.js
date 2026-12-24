/* Numbers in chalk on the discs of a floor: each time somebody stands on one it gets the next (docs/places/plain.md, 11 and 12). For any floor of floor.js or many.js.

     const chalk = createChalk(game, floor);        in update(): chalk.update(dt, time)
     chalk.stand(id) → { n, twice }    the next number goes on this disc. twice: it had one already, and then it blinks
     chalk.clear()   chalk.count   chalk.on(id) → [1, 4]    chalk.twice → [ids]      chalk.blink(yes) */
export function createChalk(game, floor) {
  const signs = new Map(), numbers = new Map(), { plan } = floor;
  let count = 0, blinks = true;
  const paint = id => {
    const q = plan.state(id), list = numbers.get(id) ?? [], w = plan.r * 1.5, h = plan.r * .5;
    if (!q) return;
    if (!signs.has(id)) signs.set(id, game.writing({ on: floor.group, at: { x: q.x, y: .075, z: q.y - plan.r * .42 }, face: 'up', look: Math.PI, w, h, ink: '#ffffff', tint: '#1f5fb4', worn: .15, text: '' }));
    signs.get(id).set(list.join('  ')).show(list.length > 0);
  };
  const twice = () => [...numbers].filter(([, l]) => l.length > 1).map(([id]) => id);
  const me = {
    stand(id) { if (!plan.state(id)) return null; const l = numbers.get(id) ?? []; l.push(++count); numbers.set(id, l); paint(id); return { n: count, twice: l.length > 1 }; },
    clear() { count = 0; numbers.clear(); for (const s of signs.values()) s.show(false); return me; },
    on: id => [...numbers.get(id) ?? []], get count() { return count; }, get twice() { return twice(); }, blink(yes) { blinks = yes; return me; },
    update(dt, time) { for (const [id, s] of signs) s.tint(blinks && (numbers.get(id)?.length ?? 0) > 1 && Math.sin(time * 6.5) > 0 ? '#e0301c' : '#1f5fb4'); }
  };
  return me;
}

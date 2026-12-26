/* Who walks through what gives way: the wheat of the plain and of the valley of the Wheel (engine/tufts.js).

     const w = walkers(game)
     w.crowd(who, others) → [{ x, y, z, lying }…]   he first (who: where he is in the metres of the place), then those of `others` (name → actor) who are seen, then the friends who play at this moment
                                                    (src/online/others.js), each as his own game shows him. The same list and the same objects in every frame
     w.brushed(e)     what one hears of it: a brush of ears for every half metre somebody goes through them, the louder the faster he is, his own loudest. For `on.brush` of createWheat */
export function walkers(game) {
  const list = [], me = { x: 0, y: 0, z: 0, lying: false }, mates = new Map(), own = { gain: 1, rate: 1 }, theirs = { x: 0, z: 0, far: 5, gain: 1 };   /* the same two for every brush: ten of them a second make no rubbish */
  let turn = 0;
  const mate = v => {
    if (!v.s || !v.on) return; let o = mates.get(v.id); if (!o) mates.set(v.id, o = { x: 0, y: 0, z: 0, lying: false });
    o.x = v.s.x; o.y = v.s.y; o.z = v.s.z; o.lying = v.s.doing === 'hurt' && v.s.y < 1.3; o.seen = turn; list.push(o);
  };
  return {
    crowd(who, others = null) {
      const all = game.online?.all, h = game.hero; list.length = 0; turn++;
      me.x = who.x; me.y = who.y; me.z = who.z; me.lying = h?.doing === 'hurt' && !!h.grounded; list.push(me);
      for (const k in others) { const a = others[k]; if (a && a.model?.root?.visible !== false) list.push(a); }
      if (all?.size) all.forEach(mate);
      if (mates.size && !all?.size) mates.clear(); else if (mates.size > (all?.size ?? 0)) for (const [id, o] of mates) if (o.seen !== turn) mates.delete(id);
      return list;
    },
    brushed(e) {
      const fast = Math.min(1, e.speed / 7.8);
      if (e.first) { own.gain = .25 + .75 * fast; own.rate = .92 + .16 * fast; game.sound('brush', own); }
      else { theirs.x = e.x; theirs.z = e.z; theirs.gain = .2 + .6 * fast; game.sound('brush', theirs); }
    }
  };
}

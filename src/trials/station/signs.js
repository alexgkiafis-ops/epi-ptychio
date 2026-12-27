/* Each circle has a nameplate beyond its loop. Use the game's labels to keep the small
   print sharp on a phone. An arrow laid later can never rename a standing circle. */
import { mind } from './reader.js';
import { SIGNS } from './words.js';

export function signs(game,places,origin) {
  const meaning = new Map(), boards = new Map();
  let flash, left = 0, visible = false;
  function paint(id,n) {
    meaning.set(id,n);
    boards.get(id).set?.(SIGNS[n]);
  }
  for (const { id,x } of places) {
    const top = boards.size < 3;
    boards.set(id,game.label({
      look:'slate two',through:true,far:60,when:() => visible && meaning.has(id),
      at:{ x,y:.04,z:origin.z + (top ? -1.60 : 7.34) }
    }));
  }
  function clear() { meaning.clear(); left = 0; paint('p0',0); }
  clear();
  function light(dt,lit,bright,pair) {
    left = Math.max(0,left-dt);
    for (const [id,n] of meaning) {
      const match = pair ? pair.includes(id) : left && n === flash;
      const shade = match || id === lit && bright ? ' hot' : id === lit ? ' good' : '';
      const b = boards.get(id);
      if (shade !== b.shade) { b.shade = shade; b.look?.('slate two' + shade); }
    }
  }
  return {
    clear,meaning,light,
    show(on) { visible = on; },
    remove(id) { meaning.delete(id); },
    add({ from,to,letter },prefix) {
      const n = prefix ? mind(prefix) : mind(['','π','πκ'][meaning.get(from)] + letter);
      const match = [...meaning.keys()].find(id => meaning.get(id) === n);
      if (match) { flash = n; left = 1.15; }
      paint(to,n); return match;
    }
  };
}

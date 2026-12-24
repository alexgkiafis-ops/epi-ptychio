/* What the hands do at a bench with instructions (bench.js): which plate lies in which place, which one is held. No picture, and no opinion about
   what is right. test/land-tower.test.js plays it in Node.

     createPlates({ slots: [{ id, fixed }], plates: [{ id }] }, { on }) → { held, load(text) … }
       slots   from left to right. fixed: the words of a plate that is screwed on. It never moves and is not in read()
       plates  what lies on the shelf. Of every one there are as many as there are places
     take(plate)     from the shelf            lay(slot)   into a place. What lay there goes back to the shelf
     lift(slot)      out of its place again    drop()      what is held goes back to the shelf        clear()   all of them go back
     read()          { [slot]: plate | null }, only the places that are the player's      held   plate or null      missing   [slots that are empty]
     text(), load(text)   the same as one text. What is broken or unknown loads as nothing
     lock(yes)       nothing can be moved, while the machine is being tried out
     Each call says true or false: whether something happened. on: take({ plate, from: slot | null })  lay({ slot, plate, was })  drop({ plate })  clear()  changed() */
export function createPlates({ slots, plates }, { on = {} } = {}) {
  const mine = slots.filter(s => !s.fixed).map(s => s.id), ids = plates.map(p => p.id), lies = new Map(), tell = (name, ...a) => on[name]?.(...a);
  let held = null, locked = false;
  const ok = slot => !locked && mine.includes(slot), done = (name, e) => { tell('changed'); tell(name, e); return true; };
  const read = () => Object.fromEntries(mine.map(s => [s, lies.get(s) ?? null]));
  const me = {
    mine, read, get held() { return held; }, get locked() { return locked; }, get missing() { return mine.filter(s => !lies.has(s)); },
    take(plate) { if (locked || held || !ids.includes(plate)) return false; held = plate; return done('take', { plate, from: null }); },
    lift(slot) { if (held || !ok(slot) || !lies.has(slot)) return false; held = lies.get(slot); lies.delete(slot); return done('take', { plate: held, from: slot }); },
    lay(slot) { if (!held || !ok(slot)) return false; const plate = held, was = lies.get(slot) ?? null; lies.set(slot, plate); held = null; return done('lay', { slot, plate, was }); },
    put(slot, plate) { if (!mine.includes(slot) || plate && !ids.includes(plate)) return false; plate ? lies.set(slot, plate) : lies.delete(slot); tell('changed'); return true; },
    drop() { if (!held) return false; const plate = held; held = null; return done('drop', { plate }); },
    clear() { if (locked) return false; held = null; lies.clear(); return done('clear'); },
    lock(yes = true) { locked = !!yes; tell('changed'); return me; },
    text: () => JSON.stringify(read()),
    load(text) {
      let t = null;
      try { t = JSON.parse(text); } catch { /* a text that was cut off is no text */ }
      held = null; lies.clear();
      for (const s of mine) if (t && typeof t === 'object' && ids.includes(t[s])) lies.set(s, t[s]);
      tell('changed');
      return me;
    }
  };
  return me;
}

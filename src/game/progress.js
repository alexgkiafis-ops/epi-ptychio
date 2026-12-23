/* What the player has got done, as the places of the game write it (docs/engine.md, «Μνήμη και δεξιότητες») and as the notebook
   and the yard read it. It joins three things: the save (save.js), what the player knows (learn.js) with the map of skills of
   each course, and who and what a course has to offer (COURSES in places.js).

   createProgress({ save, courses, maps, tell, now })
     maps     id → () => Promise of the map of skills. A course whose map did not arrive plays on without: nothing is learned or lost
     tell(t)  a message for the player, see ui.toast()
   Every place has a course to write in. For one that belongs to none, like the yard, that is CAMPUS.
     study(id)            fetches the map. Never fails; true if it is there
     mem(course, place)   what this place remembers (game.mem)
     lost(…, { sign })    the first words of a `sign` in the map are enough
     won(course, ids, o)  o.quiet: nobody is told about the grade   lost(course, ids, o)   stuck(course, spot)   note(course, skill)   award(course, id)   rescue(course, id)
     seen(course, scene)   saw(course, scene)
     at(course)   went(course, place)     where to go on
     begun(course)        has anything happened in it?
     of(course)           { saved, seats, bar, signed, doors }, bar: how much of the course the player knows, 0 to 1. signed: how many
                          envelopes (whoever has `signed` in what a place remembers), doors: how many doors are open (game.shared). The same object until
                          something in it changes, so whoever looks at every frame only has to compare
     model(course)        all of it for the notebook, see src/ui/ui.js. null before the first visit
     kept()   touch()     something was changed here, or it was changed somewhere else
     read(course)         the notebook has been read: nothing in it is new any more */
import { createLearn } from './learn.js';

export const CAMPUS = 'campus';
const SMALL = .5;   /* the grade has to rise this much before we say so */
const comma = n => String(n).replace('.', ',');

export function createProgress({ save, courses, maps = {}, tell = () => {}, now = Date.now }) {
  const known = {}, asked = {}, learners = {}, shown = {};
  let version = 0;
  const kept = () => { version++; save.keep(); };

  const study = async id => {
    if (!maps[id]) return false;
    try { known[id] = await (asked[id] ??= maps[id]()); version++; return true; } catch (e) { console.error(e); delete asked[id]; return false; }
  };
  /** After a reset there is a new object to write in. */
  function learner(id) {
    const store = save.course(id).skills;
    if (!known[id]) return null;
    if (learners[id]?.store !== store) learners[id] = { store, learn: createLearn({ skills: known[id], store, now }) };
    return learners[id].learn;
  }
  const lookup = (id, kind, name) => courses[id]?.[kind]?.[name] ?? (console.error(`${name} is not among the ${kind} of ${id} in src/game/places.js`), { name });
  const skill = (id, name) => { try { return known[id]?.skill(name) ?? null; } catch { return null; } };
  /** The mistakes the map can tell apart at these skills, and at what they stand on. */
  const signs = (id, ids) => [...new Set([ids].flat().flatMap(i => [i, ...known[id].below(i) ?? []]).flatMap(i => skill(id, i)?.traps ?? []).map(t => t.sign))];
  const begun = id => { const c = save.course(id); return !!c.at || ['places', 'skills', 'notes', 'saved', 'awards', 'seen'].some(k => Object.keys(c[k]).length > 0); };
  const count = o => Object.values(o).filter(Boolean).length;

  const marked = (id, name) => Object.values(save.course(id).places).flatMap(p => Object.values(p ?? {})).filter(v => v?.[name] === true).length;
  function measure(id) {
    const all = known[id]?.SKILLS, learn = learner(id), saved = count(save.course(id).saved), seats = courses[id]?.seats ?? 0;
    const names = all ? Object.values(all).map(s => s.id) : [];
    return { saved: Math.min(saved, seats), seats, bar: names.length ? names.filter(learn.knows).length / names.length : 0, signed: marked(id, 'signed'), doors: marked(id, 'open') };
  }
  function of(id) {
    const s = shown[id] ??= { version: -1, value: null };
    if (s.version === version) return s.value;
    const v = measure(id), was = s.value;
    s.version = version;
    return s.value = was && Object.keys(v).every(k => was[k] === v[k]) ? was : v;
  }

  return {
    study, of, begun,
    mem: (id, place) => save.course(id).places[place] ??= {},
    seen: (id, scene) => !!save.course(id).seen[scene],
    saw(id, scene) { save.course(id).seen[scene] = true; kept(); },
    at: id => save.course(id).at,
    went(id, place) { if (save.course(id).at !== place) { save.course(id).at = place; kept(); } },
    kept,
    touch() { version++; },

    won(id, ids, o) {
      const learn = learner(id), c = save.course(id);
      if (!learn) return [];
      const fresh = learn.won(ids, o), grade = Math.floor(learn.grade() / SMALL) * SMALL;
      /* Said once for every half grade, not again after a loss has been made up for. */
      if (grade > (c.best ?? 0)) { c.best = grade; if (!o?.quiet) tell({ kind: 'grade', title: `${comma(grade)} στα 10`, text: grade >= 5 && grade - SMALL < 5 ? 'Αν έγραφες σήμερα, θα περνούσες.' : '' }); }
      kept();
      return fresh;
    },
    lost(id, ids, o) {
      const learn = learner(id);
      if (!learn) return;
      /* The signs are whole sentences: their first words are enough, if they fit only one. */
      if (o?.sign) {
        const all = signs(id, ids), fit = all.includes(o.sign) ? [o.sign] : all.filter(s => s.startsWith(o.sign));
        if (fit.length !== 1) console.error(`«${o.sign}» fits ${fit.length} mistakes of ${ids}, so nobody learns from it. There are: ${all.join(' | ')}`);
        o = { ...o, sign: fit.length === 1 ? fit[0] : undefined };
      }
      learn.lost(ids, o); kept();
    },
    stuck(id, spot) { const gap = learner(id)?.stuck(spot) ?? null; if (gap) kept(); return gap; },
    note(id, name) {
      const { notes } = save.course(id);
      if (notes[name]) return;
      if (known[id] && !skill(id, name)) return console.error(`No such skill: ${name}`);
      notes[name] = 1; kept();
      tell({ kind: 'note', title: skill(id, name)?.name ?? '' });
    },
    award(id, name) {
      const { awards } = save.course(id), a = lookup(id, 'awards', name);
      if (awards[name]) return;
      awards[name] = now(); kept();
      tell({ kind: 'award', title: a.name, text: a.text });
    },
    rescue(id, name) {
      const { saved } = save.course(id), a = lookup(id, 'saved', name);
      if (saved[name]) return;
      saved[name] = now(); kept();
      tell({ kind: 'rescue', title: a.name, text: a.line });
    },

    model(id) {
      if (!begun(id)) return null;
      const { code, name, saved, awards, seats } = courses[id], c = save.course(id), learn = learner(id), map = known[id], areas = new Map();
      if (map) for (const s of Object.values(map.SKILLS)) {
        if (!c.notes[s.id]) continue;
        const area = String(s.area ?? map.AREAS?.[s.unit] ?? map.UNITS?.[s.unit] ?? s.unit ?? '');
        if (!areas.has(area)) areas.set(area, []);
        const { id: name, name: title, simple, formal, symbols, asked, example } = s;
        areas.get(area).push({ id: name, name: title, simple, yes: example?.yes, no: example?.no, formal, symbols, asked, strength: learn.strength(name), fresh: c.notes[name] === 1 });
      }
      const first = (a, b) => c.saved[a] - c.saved[b];
      return {
        course: { code, name }, grade: learn?.grade() ?? 0, bar: of(id).bar, seats,
        saved: Object.keys(c.saved).filter(k => c.saved[k]).sort(first).map(k => ({ id: k, name: saved[k]?.name ?? k, line: saved[k]?.line })),
        awards: Object.entries(awards).map(([k, a]) => ({ id: k, name: a.name, text: a.text, got: c.awards[k] ?? null })),
        notes: [...areas].map(([area, items]) => ({ area, items })),
        exams: learn ? [learn.readiness()].flat().filter(e => e?.id) : []
      };
    },
    read(id) {
      const { notes } = save.course(id), fresh = Object.keys(notes).filter(k => notes[k] === 1);
      for (const k of fresh) notes[k] = 2;
      if (fresh.length) kept();
    }
  };
}

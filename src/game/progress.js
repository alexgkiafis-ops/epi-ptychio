/* What the player has got done, as the places of the game write it (docs/engine.md, «Μνήμη και δεξιότητες») and as the notebook
   and the yard read it. It joins three things: the save (save.js), what the player knows (learn.js) with the map of skills of
   each course, and who and what a course has to offer (COURSES in places.js).

   createProgress({ save, courses, maps, tell, came, now })
     maps     id → () => Promise of the map of skills. It is the largest file of the game, so on a weak network it may come late. Meanwhile
              the game plays on: wins and losses wait in the save (`later`) and count when it is here, today or another day, and it
              is asked for again and again
     tell(t)  a message for the player, see ui.toast()     came(id)  a map has arrived
   Every place has a course to write in. For one that belongs to none, like the yard, that is CAMPUS.
     study(id)            fetches the map. Never fails; true if it is there. If not, it goes on trying by itself
     mem(course, place)   what this place remembers (game.mem)
     lost(…, { sign })    the first words of a `sign` in the map are enough
     won(course, ids, o)  o.quiet: nobody is told about the grade   lost(course, ids, o)   stuck(course, spot)   note(course, skill)   award(course, id)   rescue(course, id)
     seen(course, scene)   saw(course, scene)
     at(course)   went(course, place)     where to go on
     doing(course) → { place, text } | null   does(course, place, text)   where he is and what he is about to do there, for the start screen. It is written with whatever is
                          kept next. Without a text the place alone, and what was asked of him there before still holds
     begun(course)        has anything happened in it?
     of(course)           { saved, seats, bar }, bar: how far along its way he is, 0 to 1: everybody who is awake and every step that is
                          done (`way` in places.js) counts as one, and all his skills together as one more, so every win moves it a little.
                          The same object until something in it changes, so whoever looks at every frame only has to compare
     model(course)        all of it for the notebook, see src/ui/ui.js. null before the first visit. late: true as long as the map is
                          missing: the grade is then that of the last time,
                          paper: { name, points, today } the newest past exam, how much of it he has written himself, 0 to 1, and with what he could do of the rest today; and the notes are there without their words
     kept()   touch()     something was changed here, or it was changed somewhere else
     read(course)         the notebook has been read: nothing in it is new any more

   slip(list)  many messages as one: the rarest in its own colours, and all others in its second line. For game.quiet() */
import { createLearn } from './learn.js';

export const CAMPUS = 'campus';
const SMALL = .5;   /* the grade has to rise this much before we say so */
const AGAIN = 5, LONGEST = 60;   /* seconds until the map is asked for once more: 5, 10, 20, … */
const comma = n => String(n).replace('.', ',');

const RANK = ['award', 'rescue', 'grade', 'note'];
const ALSO = { award: t => `διάκριση: ${t.title}`, rescue: t => `στην τάξη: ${t.title}`, grade: t => t.title };
export function slip(list) {
  const [first, ...rest] = [...list].sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind)), notes = rest.filter(t => t.kind === 'note');
  if (!rest.length) return first ?? null;
  if (first.kind === 'note') return { kind: 'note', title: `${list.length} καινούργια`, text: '' };
  const also = rest.filter(t => t.kind !== 'note').map(t => ALSO[t.kind](t));
  if (notes.length) also.push(notes.length > 1 || !notes[0].title ? `${notes.length} ${notes.length > 1 ? 'καινούργια' : 'καινούργιο'} στο σκονάκι` : `στο σκονάκι: ${notes[0].title}`);
  return { kind: first.kind, title: first.title, text: `και ${also.join(' · ')}` };
}

export function createProgress({ save, courses, maps = {}, tell = () => {}, came = () => {}, now = Date.now }) {
  const known = {}, asked = {}, fails = {}, timers = {}, learners = {}, shown = {};
  let version = 0, promised = false;   /* promised: the player has heard that what he does will count */
  const kept = () => { version++; save.keep(); };

  const study = id => {
    if (!maps[id]) return Promise.resolve(false);
    clearTimeout(timers[id]);
    return asked[id] ??= maps[id]().then(map => { known[id] = map; settle(id); remember(id); version++; came(id); return true; }, e => {
      if (!fails[id]) console.error(e);
      fails[id] = (fails[id] ?? 0) + 1; asked[id] = null;
      timers[id] = setTimeout(study, 1000 * Math.min(LONGEST, AGAIN * 2 ** (fails[id] - 1)), id);
      timers[id].unref?.();
      return false;
    });
  };
  const late = id => !!maps[id] && !known[id];
  /** Kept for the map, in the order it happened. Of { n, text } the larger n wins (save.js): 1 waits, 2 has been counted, so no other
      tab and no older file can make it count twice. */
  function wait(id, ...what) {
    const box = save.course(id).later ??= {};
    let t = now();
    while (box[t]) t++;
    box[t] = { n: 1, text: JSON.stringify(what) };
    kept();
  }
  function settle(id) {
    const box = save.course(id).later ?? {};
    let any = false, loud = false;
    for (const t of Object.keys(box).sort((a, b) => a - b)) {
      if (box[t]?.n !== 1) continue;
      let what = [];
      try { what = JSON.parse(box[t].text); } catch { /* nobody can read it, so it counts for nothing */ }
      box[t] = { n: 2, text: '' }; any = true;
      const [how, ids, o] = what;
      if (how === 'won') { learner(id).won(ids, o ?? {}); loud ||= !o?.quiet; } else if (how === 'lost') learner(id).lost(ids, heard(id, ids, o ?? {}));
    }
    if (any) { raise(id, !loud); kept(); }
  }
  /** What the notebook and the yard say while the map is on its way. */
  function remember(id) { const c = save.course(id); if (begun(id)) c.last = { grade: learner(id).grade(), bar: strong(id) }; }
  function strong(id) {
    const all = Object.values(known[id].SKILLS), learn = learner(id);
    return all.length ? all.reduce((n, s) => n + learn.strength(s.id), 0) / all.length : 0;
  }
  /** Said once for every half grade, not again after a loss has been made up for. */
  function raise(id, quiet) {
    const c = save.course(id), grade = Math.floor(learner(id).grade() / SMALL) * SMALL;
    if (grade <= (c.best ?? 0)) return;
    c.best = grade;
    if (!quiet) tell({ kind: 'grade', title: `${comma(grade)} στα 10`, text: grade >= 5 && grade - SMALL < 5 ? 'Αν έγραφες σήμερα, θα περνούσες.' : '' });
  }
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
  const pages = (id, s) => known[id].pages?.(s) ?? [[s.id, s]], page = (id, name) => known[id] ? Object.values(known[id].SKILLS).flatMap(s => pages(id, s)).find(([n]) => n === name)?.[1] ?? null : null;   /* what the notebook writes: one page for each skill, or one for each step of it */
  const signs = (id, ids) => [...new Set([ids].flat().flatMap(i => [i, ...known[id].below(i) ?? []]).flatMap(i => skill(id, i)?.traps ?? []).map(t => t.sign))];
  const begun = id => { const c = save.course(id); return !!c.at || ['places', 'skills', 'notes', 'saved', 'awards', 'seen'].some(k => Object.keys(c[k]).length > 0); };
  const count = o => Object.values(o).filter(Boolean).length;

  function measure(id) {
    const c = save.course(id), saved = count(c.saved), seats = courses[id]?.seats ?? 0;
    const way = courses[id]?.way ?? [], steps = Math.min(saved, seats) + way.filter(a => c.awards[a]).length, skills = known[id] ? strong(id) : +c.last?.bar || 0;
    return { saved: Math.min(saved, seats), seats, bar: (steps + skills) / (seats + way.length + 1) };
  }
  function of(id) {
    const s = shown[id] ??= { version: -1, value: null };
    if (s.version === version) return s.value;
    const v = measure(id), was = s.value;
    s.version = version;
    return s.value = was && Object.keys(v).every(k => was[k] === v[k]) ? was : v;
  }

  /** The signs are whole sentences: their first words are enough, if they fit only one. */
  function heard(id, ids, o) {
    if (!o?.sign) return o;
    const all = signs(id, ids), fit = all.includes(o.sign) ? [o.sign] : all.filter(s => s.startsWith(o.sign));
    if (fit.length !== 1) console.error(`«${o.sign}» fits ${fit.length} mistakes of ${ids}, so nobody learns from it. There are: ${all.join(' | ')}`);
    return { ...o, sign: fit.length === 1 ? fit[0] : undefined };
  }
  /** The newest exam the player has a hand in, and how much of it he has written. */
  function paper(id, learn) {
    const all = Object.entries(courses[id].written ?? {}), exam = all.map(([, w]) => w.exam).sort().at(-1); if (!exam) return null;
    const e = learn && exams(id, learn).find(e => e.id === exam), points = all.filter(([award, w]) => w.exam === exam && save.course(id).awards[award]).reduce((n, [, w]) => n + w.points, 0);
    return { name: e?.name ?? '', points, today: Math.max(points, e?.share ?? 0) };
  }
  /** What the player has written of a past exam counts there in full, whatever he could do again alone (`written` in places.js). */
  function exams(id, learn) {
    const done = Object.entries(courses[id].written ?? {}).filter(([award]) => save.course(id).awards[award]).map(([, w]) => w);
    return [learn.readiness()].flat().filter(e => e?.id).map(e => done.filter(w => w.exam === e.id).reduce((e, w) => ({ ...e, share: Math.min(1, e.share + w.points * (1 - Math.min(...w.needs.map(learn.strength)))) }), e));
  }

  return {
    study, of, begun, late,
    mem: (id, place) => save.course(id).places[place] ??= {},
    seen: (id, scene) => !!save.course(id).seen[scene],
    saw(id, scene) { save.course(id).seen[scene] = true; kept(); },
    at: id => save.course(id).at,
    went(id, place) { if (save.course(id).at !== place) { save.course(id).at = place; kept(); } },
    doing: id => save.course(id).doing ?? null,
    does(id, place, text = null) { const c = save.course(id); if (c.doing?.place !== place || text && c.doing.text !== text) c.doing = { place, text }; },
    kept,
    touch() { for (const id in known) settle(id); version++; },

    won(id, ids, o) {
      if (late(id)) {
        wait(id, 'won', ids, o);
        if (!promised) tell({ kind: 'note', title: 'Θα μετρήσει μόλις γυρίσει το δίκτυο', text: 'Δεν χάνεται τίποτα.' });
        promised = true;
        return [];
      }
      const learn = learner(id);
      if (!learn) return [];
      const fresh = learn.won(ids, o);
      raise(id, o?.quiet); remember(id); kept();
      return fresh;
    },
    lost(id, ids, o) {
      if (late(id)) return wait(id, 'lost', ids, o);
      const learn = learner(id);
      if (!learn) return;
      learn.lost(ids, heard(id, ids, o)); remember(id); kept();
    },
    stuck(id, spot) { const gap = learner(id)?.stuck(spot) ?? null; if (gap) kept(); return gap; },
    note(id, name) {
      const { notes } = save.course(id);
      if (notes[name]) return;
      if (known[id] && !page(id, name)) return console.error(`No such skill: ${name}`);
      notes[name] = 1; kept();
      tell({ kind: 'note', title: page(id, name)?.name ?? '' });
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
      if (map) for (const s of Object.values(map.SKILLS)) for (const [name, p] of pages(id, s)) {
        if (!c.notes[name]) continue;
        const area = String(s.area ?? map.AREAS?.[s.unit] ?? map.UNITS?.[s.unit] ?? s.unit ?? '');
        if (!areas.has(area)) areas.set(area, []);
        const { name: title, simple, formal, symbols, asked, example } = p;
        areas.get(area).push({ id: name, name: title, simple, yes: example?.yes, no: example?.no, formal, symbols, asked, strength: learn.strength(s.id), fresh: c.notes[name] === 1 });
      }
      const written = Object.keys(c.notes).filter(k => c.notes[k]);
      if (!map && written.length) areas.set('Περιμένει το δίκτυο', written.map((k, i) => ({ id: k, name: `Σημείωση ${i + 1}`, simple: i ? '' : 'Τα λόγια της δεν κατέβηκαν ακόμα. Δεν χάθηκε τίποτα: έρχονται μόλις γυρίσει το δίκτυο.', strength: 0, fresh: c.notes[k] === 1 })));
      const first = (a, b) => c.saved[a] - c.saved[b];
      return {
        course: { code, name }, late: late(id), grade: learn?.grade() ?? (+c.last?.grade || c.best || 0), bar: of(id).bar, seats,
        saved: Object.keys(c.saved).filter(k => c.saved[k]).sort(first).map(k => ({ id: k, name: saved[k]?.name ?? k, line: saved[k]?.line })),
        awards: Object.entries(awards).filter(([k]) => c.awards[k] || (courses[id].now ?? [k]).includes(k)).map(([k, a]) => ({ id: k, name: a.name, text: a.text, got: c.awards[k] ?? null })),
        notes: [...areas].map(([area, items]) => ({ area, items })),
        exams: learn ? exams(id, learn) : [], paper: paper(id, learn)
      };
    },
    read(id) {
      const { notes } = save.course(id), fresh = Object.keys(notes).filter(k => notes[k] === 1);
      for (const k of fresh) notes[k] = 2;
      if (fresh.length) kept();
    }
  };
}

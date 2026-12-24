/* The twenty-two lanterns of the tower (docs/places/tower.md, 7). Each asks for one thing, and which one is LANTERNS in play.js. One whose station is
   not done yet has no question: it says where one learns it. A lantern with something nobody has shown on this road says first what it is, one sentence
   with each E. Then the question stands in the talk box with its answers. Right: the lantern burns and stays lit. Wrong: it says why, and the same
   question stays, or he walks away. A lit one gives another exercise. The exercises come from src/courses/k25/practice, checked there by src/theory.

     createLanterns(game, room, { tell, busy, helped }) → { spots, start(), update(who), goal, asking, exercise }
       tell(who, lines) → Promise      busy(): something else is going on      helped(i): he has answered number i       goal: what the goal line says meanwhile, or null */
import { LANTERN } from './lines.js';
import { LANTERNS, isOpen } from './play.js';

export function createLanterns(game, room, { tell, busy, helped }) {
  const { mem } = game, h = game.hero, P = room.points.lanterns;
  let asking = null, goal = null, ex = null;
  const times = i => mem.lanterns?.[i] ?? 0, away = i => Math.hypot(h.x - P[i].x, h.z - P[i].z) > 6;
  async function ask(i) {
    if (asking !== null || busy()) return;
    const l = LANTERNS[i], n = times(i), skill = l.skills[n % l.skills.length], spot = `lantern-${i + 1}`;
    if (!isOpen(mem, i)) return void tell(null, LANTERN.soon[l.after]);
    asking = i; goal = 'Διάβασε την πινακίδα του φαναριού';
    try {
      const [{ next, levels }, { skill: known }] = await Promise.all([import('../practice/index.js'), import('../skills/index.js')]);
      if (l.tells && !mem.shown?.[skill]) {
        const k = known(skill);
        if (k) await tell(null, [k.simple, k.example?.yes].filter(t => typeof t === 'string').flatMap(t => t.split(/(?<=[.;]) (?=[Α-ΩΆ-ΏA-Z«])/)));
        mem.shown = { ...mem.shown, [skill]: true }; game.keep();
      }
      ex = next({ region: 'tower', skill, level: l.red ? levels(skill) : Math.min(levels(skill), 1 + Math.floor(n / l.skills.length)), seed: n * 5 + i }); goal = 'Απάντησε στο φανάρι';
      for (let ok = false; !ok;) {
        if (ex.show?.text) game.panel(Object.assign(document.createElement('p'), { className: 'piece asks', textContent: ex.show.text }));
        const list = ex.answers.slice(0, 4), a = await game.scene('lantern', s => s.ask(null, ex.ask, [...list]), { free: true });
        game.panel(null);
        if (!(a >= 0)) return;
        ok = ex.check(list[a]); game.sound(ok ? 'yes' : 'no', P[i]);
        if (!ok) { game.lost([skill], { spot }); game.keep(); await tell(null, ex.why(list[a])); if (away(i)) return; continue; }
        mem.lanterns = { ...mem.lanterns, [i]: n + 1 }; game.keep(); room.lantern(i, true); game.sound('lit', P[i]); game.won([skill], { spot, hard: ex.hard, quiet: true });
        helped(i);
        await tell(null, ex.why(list[a]));
      }
    } finally { asking = null; goal = null; game.panel(null); }
  }
  return {
    get goal() { return goal; }, get asking() { return asking; }, get exercise() { return ex; }, ask,
    spots: P.map((p, i) => ({ id: `lantern-${i + 1}`, x: p.x, z: p.z, y: p.y, w: .4, d: .4, reach: 1.3, verb: 'Διάβασε', title: LANTERNS[i].red ? 'Δύσκολο φανάρι' : 'Φανάρι', when: () => asking === null && !busy(), do: () => { ask(i); } })),
    start() { asking = null; goal = null; P.forEach((_, i) => room.lantern(i, times(i) > 0)); }
  };
}

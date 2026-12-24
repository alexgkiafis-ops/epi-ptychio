/* The lanterns of the village that ask something (docs/places/village.md, 7). One that waits for a station that is not done yet has no question. The first time a
   skill comes that nobody has shown, its board says what it is, one sentence with each E. Then the question: what there is to look at is a drawing in the
   panel, the answers stand beside the talk box, and a word is typed. Right: it burns, and its wire falls. Wrong: it says why, and the same question stays.
   What is asked comes from src/courses/k25/practice, which checks it with src/theory.

     createLamps(game, room, { tell, mem, busy }) → { group, spots, start(), update(dt, time, who), goal }     goal: what the goal line says while one is asking, or null */
import * as THREE from 'three';
import { createDrawing } from '../../../ui/drawing.js';
import { button, row, word } from '../../../ui/pieces.js';
import { LAMP } from './village-lines.js';
import { LAMPS } from './village-play.js';

/* As in room.js, LAMPS. y: the ground there. The last four are those of the road: their own arrow (index.js) comes first. */
const AT = [[45.1, 1.49], [37.4, 1.49], [26.9, 9.7], [2.7, 11], [2.7, -8.4], [-10.6, 8.2], [-10.6, -11], [11.2, -40.4], [-9.2, 26.5], [15.4, -16], [13.4, -21.5], [11.4, -27], [9.4, -32]];
const NEW = ['sigma-star', 'cut-word', 'dfa-remainder', 'dfa-count-product', 'dfa-digits', 'hidden-palindrome', 'only-empty-solution'];
const DONE = { tolls: m => m.sheet, boat: m => m.sails, telegraph: m => m.wire, ribbons: m => m.ribbons };

export function createLamps(game, room, { tell, mem, busy }) {
  const h = game.hero, group = new THREE.Group(), glows = [];
  let asking = null, ex = null, goal = null, typed = '', view = null, answer = null;
  const lit = i => mem.lights?.[i] ?? 0, up = i => (i < 9 || mem.road?.[i - 9]) && !!DONE[LAMPS[i].after](mem), level = () => AT.every((_, i) => lit(i)) ? 3 : AT.some((_, i) => lit(i) > 1) ? 2 : 1;
  const glass = new THREE.BoxGeometry(.52, .6, .52);   /* a little larger than the glass of props.js */
  (room.lamps ?? []).forEach?.((l, i) => { if (AT[i] && l) AT[i] = [l.x ?? l[0], l.z ?? l[1], l.y ?? l[2]]; });
  AT.forEach(([x, z, floor], i) => {
    if (i > 8) return;   /* those have a glass of their own */
    const m = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ color: LAMPS[i].hard ? '#ff6a4a' : '#ffd21f' })); m.position.set(x, (floor ?? [4.2, 2.8][i] ?? 1) + 2.93 * 1.228, z); m.visible = false; group.add(m); glows[i] = m;
  });
  const card = machine => { const d = createDrawing({ states: machine.states, alphabet: machine.alphabet, pad: .2, may: machine.moves.map(([p, , q]) => [p, q]) }); d.paper(1); d.set({ start: machine.start, finals: machine.finals, moves: machine.moves.filter(m => !(machine.miss ?? []).some(([p, l]) => p === m[0] && l === m[1])) }); for (const [p, l] of machine.miss ?? []) d.stub(p, l); const box = document.createElement('div'); box.className = 'piece'; d.el.style.cssText = 'width:min(34rem,86vw);height:min(20rem,34vh)'; box.append(d.el); return box; };
  async function ask(i) {
    if (asking !== null || busy()) return;
    const { skills, hard } = LAMPS[i], times = lit(i), skill = skills[times % skills.length], spot = `lamp-${i}`;
    asking = i; goal = 'Διάβασε την πινακίδα του φαναριού';
    try {
      const [{ next, levels }, { skill: known }] = await Promise.all([import('../practice/index.js'), import('../skills/index.js')]);
      if (hard && !times) await tell(null, LAMP.hard);
      if (NEW.includes(skill) && !mem.met2?.[skill]) {
        const k = known(skill); await tell(null, [k.simple, k.example.yes, k.example.no].flatMap(t => t.split(/(?<=[.;]) (?=[Α-ΩΆ-ΏA-Z])/)));
        mem.met2 = { ...mem.met2, [skill]: true }; game.keep();
      }
      ex = next({ region: 'coast', skill, level: hard ? levels(skill) : Math.min(levels(skill), level()), seed: times * 7 + i }); goal = 'Απάντησε στο φανάρι';
      const shows = ex.show?.machine ? card(ex.show.machine) : ex.show?.text ? Object.assign(document.createElement('p'), { className: 'piece asks', textContent: ex.show.text }) : null, wide = ex.show?.word !== undefined && ex.show.machine ? word(ex.show.word, { name: 'Λέξη' }) : null;
      for (let ok = false; !ok;) {
        let a = null;
        if (ex.answers) {
          if (shows) game.panel(row(shows, ...wide ? [wide] : []));
          await game.scene('lamp', async s => { const list = ex.answers.slice(0, 4), n = await s.ask(null, ex.ask, [...list]); a = n >= 0 ? ex.answers[n] : null; }, { free: true });
        } else {
          typed = ''; view = word('', { at: null, name: 'Λέξη' }); const letters = [...new Set([...ex.show?.machine?.alphabet ?? ['a', 'b']])];
          const put = l => { typed += l; view.set(typed, null); game.sound(l); };
          const wait = new Promise(ok => { answer = ok; });
          game.panel(row(...shows ? [shows] : [], view, ...letters.map((l, k) => button(l, () => put(l), { key: `Digit${k + 1}` })), button('Σβήσε', () => { typed = ''; view.set('', null); }, { key: 'KeyX' }), button('Έτοιμη', () => answer?.(typed), { key: 'KeyT' })));
          tell(null, ex.ask); a = await wait; answer = null;
        }
        game.panel(null);
        if (a === null) return;
        ok = ex.check(a); game.sound(ok ? 'yes' : 'no');
        const why = ex.why(a);
        if (!ok) { game.lost([skill], { spot }); game.keep(); await tell(null, why); if (Math.hypot(h.x - AT[i][0], h.z - AT[i][1]) > 6) return; continue; }
        mem.lights = { ...mem.lights, [i]: times + 1 }; game.keep(); glow(i); game.won([skill], { spot, hard: ex.hard, quiet: true });
        await tell(null, [why, ...times ? [] : [LAMP.good]].flat());
      }
    } finally { asking = null; goal = null; answer = null; game.panel(null); }
  }
  const glow = i => { if (glows[i]) glows[i].visible = lit(i) > 0; };
  return {
    group, get goal() { return goal && { text: goal, at: null }; }, get asking() { return asking; }, get exercise() { return ex; },
    spots: AT.map(([x, z], i) => ({ id: `v-lamp-${i}`, x, z, w: .4, d: .4, reach: 1.3, verb: 'Διάβασε', title: LAMPS[i].hard ? 'Δύσκολο φανάρι' : 'Φανάρι', when: () => up(i) && asking === null && !busy(), do: () => ask(i) })),
    start() { asking = null; goal = null; AT.forEach((_, i) => glow(i)); },
    update(dt, time, who) { if (answer && Math.hypot(who.x - AT[asking][0], who.z - AT[asking][1]) > 7) answer(null); for (const m of glows) if (m?.visible) m.scale.setScalar(1 + .025 * Math.sin(time * 4)); }
  };
}

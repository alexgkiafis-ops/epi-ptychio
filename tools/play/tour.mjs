/* Uses everything there is in a place, once, and answers every question. For any place, before you write a script of your own:
   it finds what cannot be reached, what says nothing, and what throws.
     tools/turn.sh node tools/play.mjs tools/play/tour.mjs /tmp/tour --place=k25 [--answer=2] */
const MOST = 45;   /* words in a row (docs/rules.md) */

export default async p => {
  const place = p.options.place ?? 'yard', answer = +(p.options.answer ?? 1), done = new Set(), missed = new Map();
  await p.begin();
  if (place !== 'yard') await p.travel(place);

  /** Reads and answers until it is over, and counts how much there was to read between two answers. */
  async function talk() {
    for (let turns = 0; turns < 20; turns++) {
      const said = await p.read(), words = [...said, said.ask].filter(Boolean).map(l => l.text).join(' ').split(/\s+/).filter(Boolean).length;
      if (words > MOST) p.ok('short enough', false, `${words} words in a row`);
      if (!said.ask) return;
      await p.choose(Math.min(answer, said.ask.options.length));
    }
    p.ok('the talk ends', false, '20 questions and still going');
  }

  await talk();                                     /* whatever begins by itself */
  await p.shot('start');
  let now = await p.state();
  console.log(now);
  /* What could not be reached is tried again after everything else: a lever may have opened the way in the meantime. */
  let worked = false;
  const pick = () => {
    const all = [...now.near, ...now.far].filter(o => !o.off && !done.has(o.id)), first = all.find(o => !missed.has(o.id));
    if (first || !worked) return first;
    worked = false; missed.clear();
    return all[0];
  };
  for (let next; next = pick(); now = await p.state()) {
    try { await p.use(next.id); } catch (e) { missed.set(next.id, e.message); continue; }
    done.add(next.id); worked = true;
    await p.wait(1.2);
    await p.shot(next.id.replace(/\W/g, '-'));
    await talk();
    const { place: where, panel } = await p.state();
    /* Somebody who stands at a door or at a machine cannot walk on. Coming in again puts that away. */
    if (where !== place || panel || await p.run('!!game.hero.frozen')) { await p.travel(place); await talk(); }
  }
  for (const [id, why] of missed) p.ok(id, false, why);
  p.ok(`${done.size} spots`, done.size > 0, [...done].join(' '));
  console.log(now);
};

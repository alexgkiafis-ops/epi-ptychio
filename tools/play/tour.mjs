/* Uses everything there is in a place, once, and answers every question. For any place, before you write a script of your own:
   it finds what cannot be reached, what says nothing, and what throws.
     tools/turn.sh node tools/play.mjs tools/play/tour.mjs /tmp/tour --place=k25 [--answer=2] */
const MOST = 45;   /* words in a row (docs/rules.md) */

export default async p => {
  const place = p.options.place ?? 'yard', answer = +(p.options.answer ?? 1), done = new Set();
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
  for (let next; next = [...now.near, ...now.far].find(o => !o.off && !done.has(o.id)); now = await p.state()) {
    done.add(next.id);
    try { await p.use(next.id); } catch (e) { p.ok(next.id, false, e.message); continue; }
    await p.wait(1.2);
    await p.shot(next.id.replace(/\W/g, '-'));
    await talk();
    if ((await p.state()).place !== place) await p.travel(place);
  }
  p.ok(`${done.size} spots`, done.size > 0, [...done].join(' '));
  console.log(now);
};

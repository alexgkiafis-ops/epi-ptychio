/* What a place remembers has to be there after closing the page, and after moving to another computer with a file.
     tools/turn.sh node tools/play.mjs tools/play/progress.mjs /tmp/progress [--place=k25] */
import { join } from 'node:path';
import { readFile } from 'node:fs/promises';

/* What the page writes down as it closes, such as the grade for the start screen, comes on top. Nothing may be missing or different. */
const still = (a, b) => a && typeof a === 'object' ? !!b && Object.keys(a).every(k => still(a[k], b[k])) : a === b;
const read = async file => JSON.parse(await readFile(file, 'utf8')).courses;

export default async p => {
  const place = p.options.place ?? 'k25', folder = p.folder;
  await p.travel(place);
  /* Play here until something has been learned or opened. Copy your own steps in. This is only what every place has. */
  const first = (await p.state()).near[0];
  if (first) { await p.use(first.id); await p.read(); }
  await p.save('before.json');

  await p.reload();                                 /* closes the page and comes back */
  await p.travel(place);
  await p.save('after.json');
  const before = await read(join(folder, 'before.json')), after = await read(join(folder, 'after.json'));
  p.ok('it is all there after a reload', still(before, after));

  await p.load(join(folder, 'before.json'));        /* as on a new computer: only what is in the file */
  await p.travel(place);
  console.log(await p.state());
  await p.shot('back-again');
};

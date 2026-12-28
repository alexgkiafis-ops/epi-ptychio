/* Publishes dist/ as the new version of the game, together with the files of the versions before it.
     node tools/release.mjs [dist] [--with=<an old dist>]… [--dry] [--the-user-said="…"]

   Whoever has the game open while a new version comes out goes on asking for the files of his own version: Vite names a file after what is in
   it. If those are gone, the next door does not open («Η πόρτα κόλλησε», 24/12/2026). So every version carries the files of all versions of the
   last DAYS days. dist/versions.json says which they are, newest first: [{ at: ms, files: ['assets/…'] }]. It is read from the site itself, so
   any computer can publish. --with adds a version that is only on this disk. --dry prepares the folder and publishes nothing.
   What it has published or fetched once stays on the SHELF of this computer, so that it does not ask the site for 1,700 files every time. */
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { blocks } from './review.mjs';

const SITE = 'https://epi-ptychio.vercel.app', DAYS = 5, MOST = 80, args = process.argv.slice(2);
const SHELF = resolve(import.meta.dirname, '../node_modules/.cache/epi-ptychio-versions');
const dist = resolve(args.find(a => !a.startsWith('--')) ?? 'dist'), dry = args.includes('--dry'), more = args.filter(a => a.startsWith('--with=')).map(a => resolve(a.slice(7)));
const fail = why => { console.error(`NOT PUBLISHED: ${why}`); process.exit(1); };
/* What players have found and nobody has closed stops it here (page 42 of the user's notebook). Only the user goes past it, and in their own words: --the-user-said="publish it" */
const why = blocks(), word = args.find(a => a.startsWith('--the-user-said='))?.slice(16).trim();
if (why && !word && !dry) fail(why); if (why) console.log(`${why}${word ? `\nThe user said: «${word}»` : ''}`);
const get = path => fetch(`${SITE}/${path}?${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
/** One file of the site. It cuts some connections off when it is asked for very many files, so whoever gets no answer asks again.
    fresh: it has only just been uploaded, and may not be known everywhere for some seconds. Then «not found» is asked again too. */
async function file(path, method = 'GET', fresh = false) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`${SITE}/${path}`, { method, cache: 'no-store', signal: AbortSignal.timeout(20000) }).catch(() => null);
    if (r?.ok) return r;
    if (r?.status === 404 && !fresh) return null;
    await new Promise(go => setTimeout(go, 400 * 2 ** i));
  }
  return null;
}
const assets = async folder => (await readdir(join(folder, 'assets'))).map(f => `assets/${f}`).sort();
/** The same for many, four at a time. */
async function each(list, what) { const rest = [...list]; await Promise.all(Array.from({ length: 4 }, async () => { while (rest.length) await what(rest.shift()); })); }

const files = await assets(dist).catch(() => fail(`${dist} has no assets. First: npx vite build`)), have = new Set(files), at = Date.now();
const answer = await get('versions.json').catch(e => fail(`the site does not answer (${e.message})`));
if (!answer.ok && answer.status !== 404) fail(`the site answers ${answer.status}`);
const old = answer.ok ? await answer.json() : [];

for (const folder of more) {
  const its = await assets(folder).catch(() => fail(`${folder} is no built version`));
  old.push({ at: Math.round((await stat(join(folder, 'index.html'))).mtimeMs), files: its });
  for (const f of its) if (!have.has(f)) { await copyFile(join(folder, f), join(dist, f)); have.add(f); }
}
const seen = new Set([files.join()]);
const kept = old.sort((a, b) => b.at - a.at).filter(v => { const key = [...v.files].sort().join(); return at - v.at < DAYS * 864e5 && !seen.has(key) && seen.add(key); }).slice(0, MOST - 1), lost = [];
await each([...new Set(kept.flatMap(v => v.files))].filter(f => !have.has(f)), async f => {
  if (!/^assets\/[\w.-]+$/.test(f)) return lost.push(f);
  await mkdir(dirname(join(dist, f)), { recursive: true });
  if (await copyFile(join(SHELF, f), join(dist, f)).then(() => true, () => false)) return have.add(f);
  const r = await file(f);
  if (!r || r.headers.get('content-type')?.includes('text/html')) return lost.push(f);
  await writeFile(join(dist, f), Buffer.from(await r.arrayBuffer())); have.add(f);
});
const versions = [{ at, files }, ...kept.map(v => ({ at: v.at, files: v.files.filter(f => have.has(f)) }))];
await writeFile(join(dist, 'versions.json'), JSON.stringify(versions));
console.log(`${versions.length} versions, ${have.size} files (${files.length} of the new one)${lost.length ? `. Not found any more: ${lost.join(', ')}` : ''}`);
/* On the shelf: just what the versions of now need. A whole file or none, also when somebody stops this in the middle. */
await mkdir(join(SHELF, 'assets'), { recursive: true });
const shelved = new Set(await assets(SHELF));
await each([...have].filter(f => !shelved.has(f)), async f => { await copyFile(join(dist, f), join(SHELF, 'fresh-' + f.slice(7))); await rename(join(SHELF, 'fresh-' + f.slice(7)), join(SHELF, f)); });
await each([...shelved].filter(f => !have.has(f)), f => unlink(join(SHELF, f)));
if (dry) process.exit(0);

const r = spawnSync('npx', ['vercel', 'deploy', dist, '--prod', '--yes', '--project', 'epi-ptychio', '--scope', 'papertrail4'], { encoding: 'utf8', timeout: 600000 });
if (r.status !== 0) fail(`vercel: ${(r.stderr || r.error?.message || '').trim().split('\n').slice(-3).join(' ')}`);
/* What counts is what a player gets: the new version, and every file of every version. */
let live = false;
for (let i = 0; i < 20 && !live; i++) { live = (await get('versions.json').then(a => a.ok ? a.json() : [], () => []))[0]?.at === at; if (!live) await new Promise(go => setTimeout(go, 1500)); }
if (!live) fail('it was uploaded, but the site still gives the version before it. Look again in a minute');
const missing = [];
await each([...have], async f => { if (!await file(f, 'HEAD', true)) missing.push(f); });
/* After some 2,500 files the site gave no answer for four that had been there all along (28/12/2026). So whatever is missing is asked for once more: alone, and after a rest. */
if (missing.length) { await new Promise(go => setTimeout(go, 30000)); for (const f of missing.splice(0)) if (!await file(f, 'HEAD', true)) missing.push(f); }
if (missing.length) fail(`it is live, but these files are missing: ${missing.join(', ')}`);
console.log(`Live: ${SITE}, with every file of ${versions.length} versions`);

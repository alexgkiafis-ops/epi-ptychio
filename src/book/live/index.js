/* Brings the pieces of a chapter to life. On a page that scrolls each one comes shortly before it is seen: a phone does not build forty questions at once. In the open book of
   the game all of them come at once (whole), because a piece that comes alive later is not as high as it was printed, and every page after it would change under the reader.
   Whatever does not come (no network) stays as it was printed, and that can be read.
     enliven(article, pieces, { id, keep, sound, whole }) → { key(e) → did a piece take it, remove(), ready }      ready: a promise, kept when all of them are there (whole) */
import { langNamed } from './named.js';

const AHEAD = '1100px 0px';
export function enliven(article, pieces, { id, keep, sound = () => {}, whole = false }) {
  const all = [], waiting = new Set(); let gone = false;
  async function make(e) {
    const key = e.dataset.live, data = pieces[key];
    if (!data || gone) return;
    try {
      let part;
      if (data.ask) {
        const [{ ask }, named] = await Promise.all([import('./ask.js'), langNamed(data.language, id)]); if (gone) return;
        part = ask(e, data, { sound, named, get: p => keep.text(p, id, key), put: (p, t) => keep.write(p, id, key, t), solved: () => keep.solved(id, key), solve: how => keep.solve(id, key, how) });
      } else { const run = await import('./run.js'); if (gone) return; part = run[data.kind]?.(e, data, { sound }); }
      if (part) all.push(part);
      e.setAttribute('data-alive', '');
    } catch (x) { console.error(x); }
  }
  const each = [...article.querySelectorAll('[data-live]')];
  if (whole) return { ready: Promise.all(each.map(make)), key: e => all.some(p => p.key?.(e)), remove() { gone = true; for (const p of all) p.remove?.(); } };
  const watch = new IntersectionObserver(list => { for (const x of list) if (x.isIntersecting && waiting.delete(x.target)) { watch.unobserve(x.target); make(x.target); } }, { rootMargin: AHEAD });
  for (const e of each) { waiting.add(e); watch.observe(e); }
  return { ready: Promise.resolve(), key: e => all.some(p => p.key?.(e)), remove() { gone = true; watch.disconnect(); for (const p of all) p.remove?.(); } };
}

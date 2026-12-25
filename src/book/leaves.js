/* The leaves of the open book (held.js): every chapter is cut into pages once and for all, on a sheet of one size (node tools/book.mjs leaves), so that page 377 is page 377 on every
   screen. The idea and the rule are Codex's (leaves.js, paginate.cjs and the head of reader.js in the prototype).
   A page number holds for one edition only. What is saved is an address: the chapter, the section, and the how-manieth block of that section the leaf begins with.

     blocksOf(article) → the pieces that are never cut: what stands in the article, and in place of a plain <section id> what stands in that
     lift(html, pieces) → { article, blocks, pieces }        a chapter, ready to be put on leaves. Only on the page
     fragment(chapter, start, end) → an article with those blocks, inside copies of the sections they came from
     bind(chapters, LEAVES) → { pages, total, first, pageOf, pageAt, addressOf, own, of }
       chapters     [{ id, number, part, … }…] in order. Each of them gets first and last, its pages. LEAVES: leaves.json, { id: { cuts, starts, anchors } } in numbers of blocks
       pages[n]     null (there is no page 0), { type: 'title' }, { type: 'contents' }, { c, section, start, end }: section is the one that is named under it, or { type: 'review', c }
       pageOf(c, anchor)        the page of anything with an id
       pageAt(address) → n      'title', 'contents', 'automata', 'automata#run', 'automata#run/3', 'automata#/end' (its review). 0: there is no such place. An address of an older edition
                                leads to the leaf where that block lies now, and one of the old book ('automata#run/3.2+1') to its section
       addressOf(n)             the other way round
       first    the page on which each part begins
       own(n) → the sections that have something on that page         of(c, section) → its pages */
import { parse } from './keep.js';

export const blocksOf = article => [...article.children].flatMap(e => e.matches('section[id]:not([class])') && e.firstElementChild ? [...e.children] : [e]);
export function lift(html, pieces) {
  const template = document.createElement('template'); template.innerHTML = html.trim();
  const article = template.content.firstElementChild;
  return { article, blocks: blocksOf(article), pieces };
}
/** Keeps the article and the sections round a set of blocks, because the look of the book asks for them. */
export function fragment({ article, blocks }, start, end) {
  const root = article.cloneNode(false); let parent, target;
  for (const block of blocks.slice(start, end)) {
    if (block.parentElement !== parent) {
      parent = block.parentElement; target = parent === article ? root : parent.cloneNode(false);
      if (target !== root) { if (block !== parent.firstElementChild) target.removeAttribute('id'); root.append(target); }
    }
    target.append(block.cloneNode(true));
  }
  return root;
}

const NONE = { cuts: [0, 0], starts: {}, anchors: {} };   /* a chapter that was written after the pages were counted: all of it on one leaf, until they are counted again */
export function bind(chapters, LEAVES) {
  const pages = [null, { type: 'title' }, { type: 'contents' }], of = new Map(chapters.map(c => [c, Object.hasOwn(LEAVES, c.id) ? LEAVES[c.id] : NONE]));
  for (const c of chapters) {
    const { cuts, starts } = of.get(c), all = Object.entries(starts); let section = '';
    c.first = pages.length;
    for (let j = 0; j < cuts.length - 1; j++) {
      const last = j === cuts.length - 2;   /* it takes whatever is left: while we write a chapter it grows before it is counted again */
      section = all.findLast(([, b]) => b >= cuts[j] && (last || b < cuts[j + 1]))?.[0] ?? section;
      pages.push({ c, section, start: cuts[j], end: last ? Infinity : cuts[j + 1] });
    }
    /* A chapter always opens on the left. An unmatched leaf becomes a review page. */
    if (pages.length % 2 === 0) pages.push({ type: 'review', c });
    c.last = pages.length - 1;
  }
  const by = new Map(chapters.map(c => [c.id, c]));
  /** Which section a block stands in, and from which block on: the last that has begun. */
  const inside = (c, block) => Object.entries(of.get(c).starts).findLast(([, b]) => b <= block) ?? ['', 0];
  const pageOf = (c, anchor) => c.first + (Object.hasOwn(of.get(c).anchors, anchor ?? '') ? of.get(c).anchors[anchor] : 0);
  function pageAt(address) {
    const { id, at, spot } = parse(address), c = by.get(id);
    if (!c) return Math.max(0, ['title', 'contents'].indexOf(id) + 1);
    if (spot === 'end') return c.last;
    const { cuts, starts } = of.get(c);
    if (at && !Object.hasOwn(starts, at)) return pageOf(c, at);
    const block = (at ? starts[at] : 0) + (/^\d+$/.test(spot) ? +spot : 0);
    return c.first + Math.max(0, cuts.slice(0, -1).findLastIndex(b => b <= block));
  }
  function addressOf(n) {
    const { type, c, start } = pages[n];
    if (!c) return type;
    if (type) return `${c.id}#/end`;
    const [section, from] = inside(c, start), k = start - from;
    return `${c.id}${section || k ? '#' : ''}${encodeURIComponent(section)}${k ? `/${k}` : ''}`;
  }
  /** Where a section goes on: from its first block to the first of the next one. */
  const spans = c => Object.entries(of.get(c).starts).map(([id, from], i, all) => ({ id, from, to: all[i + 1]?.[1] ?? Infinity }));
  const own = n => { const { c, type, start, end } = pages[n]; return c && !type ? spans(c).filter(s => s.from < end && s.to > start).map(s => s.id) : []; };
  const ofSection = (c, id) => { const s = spans(c).find(s => s.id === id), all = []; if (s) for (let n = c.first; n <= c.last; n++) if (!pages[n].type && s.from < pages[n].end && s.to > pages[n].start) all.push(n); return all; };
  return { pages, total: pages.length - 1, first: chapters.length ? [...new Set(chapters.map(c => c.part))].map(p => chapters.find(c => c.part === p).first) : [], pageOf, pageAt, addressOf, own, of: ofSection };
}

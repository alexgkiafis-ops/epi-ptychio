/* On the pages of the book of the course the rules of the game end. Both call things .title, .note, .label or .ask, and «#ui button» is stronger than anything the book says. So
   before it is shown every rule of the game that is on the page gets «but not on the pages of the book» behind it. That weighs nothing (:where), so between the rules of the game
   nothing changes. What comes later, with a place or with a sheet of the exam, gets it at the next opening. A browser that does not know the sign leaves the rule as it was.
   The pages are whatever is inside .vivlio-in (src/ui/folio.js puts it round them). The open book itself, its cover and its tabs, is a thing of the game and outside.

     fence()                      all style sheets of the page, without those of the book (.vivlio) and of the open book that holds it (.folio)
     fenced('.a, .b::before')     → the same selectors, each with it, in front of ::before. No page needed */
const OUT = ':not(:where(.vivlio-in *))', done = new WeakSet();

export function fenced(text) {
  let deep = 0, end = -1, out = '', from = 0;   /* end: where the name of a part of an element begins, such as ::before */
  const close = to => { const at = end < 0 ? to : end; out += text.slice(from, at) + OUT + text.slice(at, to); end = -1; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') deep++; else if (c === ')' || c === ']') deep--;
    if (deep) continue;
    if (c === ',') { close(i); out += ','; from = i + 1; } else if (c === ':' && end < 0 && /^:(:|before\b|after\b|first-l)/.test(text.slice(i, i + 9))) end = i;
  }
  close(text.length);
  return out;
}

function rules(list) {
  for (const r of list) {
    if (!r.selectorText) { if (r.cssRules) rules(r.cssRules); }   /* @media and the like */
    else if (!/\.vivlio|\.folio/.test(r.selectorText)) r.selectorText = fenced(r.selectorText);
  }
}
export function fence() {
  for (const s of document.styleSheets) {
    if (done.has(s)) continue;
    done.add(s);
    try { rules(s.cssRules); } catch (e) { console.warn('The book cannot keep the rules of this sheet out:', s.href, e.message); }
  }
}

/* Mathematics as HTML, so that it is sharp at any size and looks the same on every machine. Everything the player reads
   goes through here: talk, answers, labels over the 3D, the pieces of the panel and the notebook. Style: play.css, «Mathematics».

     maths(text) → HTML    everything is escaped, so any text is safe to pass
     plain(text) → words   the same for a screen reader: 'q_0 ∈ F' → 'q 0 ανήκει στο F'
     signs(text) → [{ c, lift?: 'sub' | 'sup', bar?: [n], head? }]   one for each sign on the page (speech.js types them one by one)
     glyph(c) → HTML | null   the picture of a sign that is drawn here and not left to whatever font the machine has
     glued(signs) → [n]       for each sign 0, or the number of its word when that word has a drawn sign in it: a line must
                              not end in the middle of ▷⊔w, and a browser would end it beside a picture

   What you may write, as in the slides and in material/:
     q_0  q_12  L_{perm}  q₀      below the line: one sign, a whole number, or whatever is inside { }
     a^n  a^{n+1}  w^R  aⁿ  wᴿ    above the line, the same way. a^nb^n is aⁿbⁿ
     L̅  (a sign and U+0305)       a bar over it, the complement. Over more than one sign: ¯{L_1 ∪ L_2}
                                  A bar over a bar is the complement of a complement, and both are drawn: ¯{L̅_1 ∪ L̅_2}
     a̲  (a sign and U+0332)       a line under it: the cell where the head is
     ⟨M⟩  ⟨⟨M⟩⟩  ≪M≫  ▷  ⊔        drawn
   A _ or ^ with a space after it, or with nothing before it, is only itself. */

const UP = Object.fromEntries([...'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱᴿᵏᵐʲᵖ'].map((c, i) => [c, '0123456789+−=()niRkmjp'[i]]));
const DOWN = Object.fromEntries([...'₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ'].map((c, i) => [c, '0123456789+−=()aeoxhklmnpstijruv'[i]]));
const TWICE = { '≪': '⟨', '≫': '⟩', '⟪': '⟨', '⟫': '⟩' };
const OVER = '\u0305\u0304', UNDER = '\u0332';

export function signs(text) {
  const s = [...String(text ?? '')], out = [];
  let bars = 0;   /* every bar has a number, and a sign knows which stand over it, the highest first */
  const under = bar => [...bar, ++bars];
  /** The sign at i with the marks that ride on it. Returns where the next one starts. */
  const one = (i, lift, bar) => {
    let c = s[i++], head = false, own = false;
    for (; i < s.length && (OVER + UNDER).includes(s[i]); i++) if (s[i] === UNDER) head = true; else own = true;
    if (own) bar = under(bar);
    if (c in UP || c in DOWN) { lift ??= c in UP ? 'sup' : 'sub'; c = UP[c] ?? DOWN[c]; }
    for (const k of c in TWICE ? [TWICE[c], TWICE[c]] : [c]) out.push({ c: k, ...(lift && { lift }), ...(bar.length && { bar }), ...(head && { head }) });
    return i;
  };
  const read = (i, close, lift, bar) => {
    while (i < s.length) {
      const c = s[i];
      if (c === close) return i + 1;
      const arg = (c === '_' || c === '^') && i + 1 < s.length && !/\s/.test(s[i + 1]) && out.length && !/\s/.test(out.at(-1).c);
      if (arg || (c === '¯' || c === '‾') && s[i + 1] === '{') {
        const l = arg ? lift ?? (c === '_' ? 'sub' : 'sup') : lift, b = arg ? bar : under(bar);
        if (s[++i] === '{') i = read(i + 1, '}', l, b);
        else if (/\d/.test(s[i])) while (/\d/.test(s[i] ?? '')) i = one(i, l, b);
        else i = one(i, l, b);
      } else if (c === '{' && close) { out.push({ c, ...(lift && { lift }), ...(bar.length && { bar }) }); i = read(i + 1, '}', lift, bar); out.push({ c: '}', ...(lift && { lift }), ...(bar.length && { bar }) }); }
      else i = one(i, lift, bar);
    }
    return i;
  };
  read(0, null, null, []);
  return out;
}

/* Four signs of the course are drawn, because a phone may not have them, and where it does they come from another font
   with another weight. Each is a picture 20 high whose lines are as thick as the letters beside it, with a name for a screen reader. */
const draw = (name, w, d) => `<svg class="m-g" viewBox="0 0 ${w} 20" role="img" aria-label="${name}"><path d="${d}"/></svg>`;
const DRAWN = { '⟨': draw('αριστερή γωνία', 7, 'M5.6 1.5 1.8 10l3.8 8.5'), '⟩': draw('δεξιά γωνία', 7, 'M1.4 1.5 5.2 10l-3.8 8.5'),
  '▷': draw('αρχή της ταινίας', 13, 'M2 4.2 11.2 10 2 15.8z'), '⊔': draw('κενό', 13, 'M2 5.5V16h9V5.5') };
export const glyph = c => DRAWN[c] ?? null;

export function glued(all) {
  const out = Array(all.length).fill(0);
  let from = 0, n = 0;
  for (let i = 0; i <= all.length; i++) {
    if (i < all.length && !/\s/.test(all[i].c)) continue;
    if (i - from > 1 && all.slice(from, i).some(t => t.c in DRAWN)) out.fill(++n, from, i);
    from = i + 1;
  }
  return out;
}

const SAFE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const safe = text => String(text ?? '').replace(/[&<>"']/g, c => SAFE[c]);
/** How a sign is wrapped, outermost first. speech.js builds the same wrappers as elements. What comes after a # is not written:
    it is the number of the bar, so that two bars side by side do not become one. */
const over = k => t => t.bar?.[k] && `u class="m-bar"#${t.bar[k]}`;
export const WRAPS = [over(0), over(1), over(2), t => t.lift, t => t.head && 'u class="m-head"'];

export function maths(text) {
  const all = signs(text), glue = glued(all), open = [];   /* open: the tags open now, outermost first, '' where a level has none */
  let out = '', word = 0;
  const shut = to => { while (open.length > to) { const tag = open.pop(); if (tag) out += `</${tag.split(' ')[0]}>`; } };
  all.forEach((t, i) => {
    if (glue[i] !== word) { shut(0); out += (word ? '</span>' : '') + (glue[i] ? '<span class="m-w">' : ''); word = glue[i]; }
    const want = WRAPS.map(f => f(t) || '');
    let same = 0;
    while (same < open.length && open[same] === want[same]) same++;
    shut(same);
    for (let k = same; k < want.length; k++) { open.push(want[k]); if (want[k]) out += `<${want[k].split('#')[0]}>`; }
    out += DRAWN[t.c] ?? SAFE[t.c] ?? t.c;
  });
  shut(0);
  return out + (word ? '</span>' : '');
}

const SAY = { '∈': ' ανήκει στο ', '∉': ' δεν ανήκει στο ', '∪': ' ένωση ', '∩': ' τομή ', '⊆': ' υποσύνολο του ', '∅': ' το κενό σύνολο ', '→': ' βέλος ', '←': ' αριστερά ',
  '⇒': ' παράγει ', '⊢': ' δίνει ', '◦': ' παράθεση ', '∘': ' παράθεση ', '▷': ' αρχή της ταινίας ', '⊔': ' κενό ', '≥': ' τουλάχιστον ', '≤': ' το πολύ ', '≠': ' διάφορο του ',
  '×': ' επί ', '−': ' πλην ', '∖': ' χωρίς ', '′': ' τόνος ', '⟩': ' ' };
const RAISED = { '*': 'αστέρι', 'R': 'ανάποδα', '+': 'συν' };

export function plain(text) {
  const all = signs(text);
  let out = '';
  all.forEach((t, i) => {
    const was = all[i - 1] ?? {}, next = all[i + 1] ?? {};
    const fresh = (t.bar ?? []).filter(n => !was.bar?.includes(n)).length;
    if (fresh) out += ' συμπλήρωμα του ' + 'συμπληρώματος του '.repeat(fresh - 1);
    if (t.lift && t.lift !== was.lift) out += t.lift === 'sub' ? ' ' : RAISED[t.c] && next.lift !== 'sup' ? ' ' : ' στην ';
    if (t.c === '⟨') out += was.c === '⟨' ? '' : next.c === '⟨' ? ' κωδικοποίηση του ' : ' ζεύγος ';
    else out += t.lift === 'sup' && was.lift !== 'sup' && next.lift !== 'sup' && RAISED[t.c] || (SAY[t.c] ?? t.c);
    if (t.head) out += ' όπου είναι η κεφαλή ';
    if (t.lift && t.lift !== next.lift) out += ' ';
  });
  return out.replace(/\s+/g, ' ').replace(/ ([,.;:!»)])/g, '$1').trim();
}

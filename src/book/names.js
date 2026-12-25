/* Small things about words and names that everybody in the book needs, here and on the page. No page, nothing else is loaded for them.
     signOf(name) → 'q_0' for q0, as maths.js writes it          idOf(name) → q0 for q_0, as it is known inside
     tell(word) → ε for nothing         unword(text) → '' for ε, and without spaces         letters('a, b') → ['a', 'b'], also from «a b» and {a, b}
     brief([{ text }…]) → are all of them so short that two can stand beside each other
     slug(term) → its place in the glossary         raised('y^2') → 'y²', for where no HTML can stand */
export const signOf = name => String(name).replace(/([A-Za-zα-ωΑ-Ω])_?(\d+)/g, '$1_$2').replace(/,(?=\S)/g, ', ');
export const idOf = name => String(name ?? '').replace(/[\s_]/g, '').replace(/[₀-₉]/g, c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c));
export const tell = w => w === '' ? 'ε' : w;
export const unword = t => { const s = String(t ?? '').trim(); return s === 'ε' ? '' : s.replace(/\s+/g, ''); };
export const letters = text => { const t = String(text ?? '').trim().replace(/^\{|\}$/g, ''); return t ? [...new Set(/[\s,]/.test(t) && t.length > 1 ? t.split(/[\s,]+/).filter(Boolean) : [...t])] : []; };
export const brief = list => list.length > 2 && list.every(x => [...x.text.replace(/[`*]/g, '')].length <= 16);
export const slug = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
export const raised = t => String(t).replace(/\^\{?([0-9ni]+)\}?/g, (_, u) => [...u].map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? { n: 'ⁿ', i: 'ⁱ' }[c]).join('')).replace(/_\{?(\d+)\}?/g, (_, u) => [...u].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''));

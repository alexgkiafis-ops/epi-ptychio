/* Each row goes from shadow to highlight. The three accents of a coat are
   chosen to go with it, even when the neck catches a different light. */
const coats = [
  ['#3f4a60', '#58657d', '#74829b', '#8f9db4', '#abb8c9', '#ccd6de'], // slate
  ['#604137', '#83574a', '#a5735a', '#c08e70', '#dcac8e', '#f4d8ba'], // cinnamon
  ['#65616b', '#99959a', '#c2bdb8', '#dedad0', '#f2eee0', '#fffbed'], // pearl
  ['#252736', '#343947', '#494e60', '#616779', '#81889b', '#acb5c3'], // charcoal
  ['#49415a', '#645b77', '#877c99', '#a399b4', '#bfb6cf', '#dfd9e8'], // lilac
  ['#41474c', '#616668', '#878783', '#aaa99d', '#cbc7b5', '#eae2ca']  // ash
];
const necks = [
  ['#2c5f5a', '#3b8a74', '#58b08a', '#574a86', '#7c5aa6', '#a27cc0'],
  ['#294660', '#376b88', '#65a3b6', '#623d60', '#975775', '#bf8398'],
  ['#285958', '#357b79', '#62aaa0', '#3a506d', '#546c91', '#86a3bd']
];
// Tie shadow, cloth, highlight, stripe, then the three shades of the shoes.
const accents = [
  ['#a81f16', '#d8321f', '#f25a3c', '#ffd24a', '#8f170f', '#c42a1a', '#e8472c'],
  ['#1e3958', '#264f80', '#467ab1', '#f9cc77', '#192d4a', '#254775', '#3e6894'],
  ['#6c1d39', '#a72c50', '#d45370', '#ffd398', '#59172f', '#932144', '#ba4261'],
  ['#14453f', '#126c63', '#309588', '#ffdf91', '#103d39', '#175953', '#288678']
];
const matches = [[0, 1, 2], [1, 3, 0], [2, 1, 3], [0, 2, 3], [1, 2, 3], [3, 0, 1]];
export const STYLES = coats.length * necks.length * matches[0].length;
const valid = n => Number.isInteger(n) && n >= 0 && n < STYLES;

export function plumage(style = 0) {
  const n = valid(style) ? style : 0, coat = n % coats.length, rest = Math.floor(n / coats.length);
  const accent = matches[coat][Math.floor(rest / necks.length)];
  return { coat: coats[coat], neck: necks[rest % necks.length], accent: accents[accent] };
}

/* A style is three choices: the feathers, the shimmer of the neck, and the tie with the shoes. Which ties there are depends on the feathers. The menu lets him change them (src/ui). */
export const choices = style => { const n = valid(style) ? style : 0, rest = Math.floor(n / coats.length); return { coat: n % coats.length, neck: rest % necks.length, tie: Math.floor(rest / necks.length) }; };
export const styleOf = ({ coat, neck, tie }) => coat + coats.length * (neck + necks.length * tie);
/** What there is to choose from with these feathers, each as [shadow, middle, light], to be shown in the menu. */
export const swatches = coat => ({ coats: coats.map(c => [c[1], c[3], c[5]]), necks: necks.map(c => [c[1], c[2], c[4]]), ties: matches[coat].map(a => [accents[a][0], accents[a][1], accents[a][3]]) });

const KEY = 'study-project/pigeon';
/** He has chosen: this browser keeps it. */
export function keepStyle(style, store = () => globalThis.localStorage) { try { if (valid(style)) store().setItem(KEY, String(style)); } catch { /* only for this visit */ } }
export function playerStyle(store = () => globalThis.localStorage, random = Math.random) {
  try {
    const storage = store(), raw = storage.getItem(KEY), style = Number(raw);
    if (valid(style) && raw === String(style)) return style;
    const next = Math.floor(random() * STYLES);
    storage.setItem(KEY, String(next));
    return next;
  } catch { return 0; } // The classic pigeon when storage is disabled.
}

/* A wrong name must never pass in silence: whoever builds a place seldom sees the game, but the play tool prints every warning.
     miss(what, name, names) → false   one console.warn for each wrong name, once: «No pose «dance». There is: idle walk run …»
     once(text, key)                   anything else that went wrong for somebody, said the first time. key: what counts as the same
     colour(c) → c                     the same for a colour that is not written '#d8321f'. It comes back as a pink nobody would choose */
const told = new Set();
function tell(text, key = text) { if (!told.has(key)) { told.add(key); console.warn(text); } }
export const once = tell;

export function miss(what, name, names) {
  tell(`No ${what} «${String(name)}». There is: ${names.join(' ')}`);
  return false;
}

export function colour(c) {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  tell(`No colour «${String(c)}». Colours are written like '#d8321f'`);
  return '#ff3ec8';
}

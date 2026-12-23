/* A wrong name must never pass in silence: whoever builds a place seldom sees the game, but the play tool prints every warning.
     miss(what, name, names) → false   one console.warn for each wrong name, once: «No pose «dance». There is: idle walk run …»
     colour(c) → c                     the same for a colour that is not written '#d8321f'. It comes back as a pink nobody would choose */
const told = new Set();
function tell(text) { if (!told.has(text)) { told.add(text); console.warn(text); } }

export function miss(what, name, names) {
  tell(`No ${what} «${String(name)}». There is: ${names.join(' ')}`);
  return false;
}

export function colour(c) {
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  tell(`No colour «${String(c)}». Colours are written like '#d8321f'`);
  return '#ff3ec8';
}

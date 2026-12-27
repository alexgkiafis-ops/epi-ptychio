/* A passage is still an array for the speakers, the book and the script tests. Its names travel with the lines for story.js.
   A rewrite can move, drop or add a line without giving an old debt to a different line.
   A thought of two sentences has the same name twice: crane, 'crane.2'. The picture, the action and the rules of a name hold for both. */
export function named(parts) {
  return Object.defineProperty(Object.values(parts), 'parts', { value: parts });
}
export const nameOf = key => key.split('.')[0];
/** All that is said under one name, as tell() takes it. */
export const under = (lines, name) => Object.entries(lines.parts).filter(([k]) => nameOf(k) === name).map(([, l]) => l);

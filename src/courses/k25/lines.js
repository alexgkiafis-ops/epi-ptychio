/* A passage is still an array for the speakers, the book and the script tests. Its names travel with the lines for story.js.
   A rewrite can move, drop or add a line without giving an old debt to a different line. */
export function named(parts) {
  return Object.defineProperty(Object.values(parts), 'parts', { value: parts });
}

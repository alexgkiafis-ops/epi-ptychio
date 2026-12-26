/* Every place that brings its own sounds. Each file is a download of its own, for the worker and only when somebody goes there. */
const all = import.meta.env.DEV ? import.meta.glob('../courses/*/demo/sounds.js') : {};   /* not in the built game, see src/game/dev.js */
export const PLACES = { ...import.meta.glob(['../courses/**/sounds.js', '../trials/**/sounds.js', '!../courses/*/demo/*']), ...all };

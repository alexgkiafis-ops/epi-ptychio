/* The name on the start screen. Provisional: the story is still open (docs/vision.md). */
export const TITLE = 'ΕΠΙ ΠΤΥΧΙΩ';

/** Poses per second for every character. The user picked 16 in demos/stop-motion.html. */
export const POSES = 16;

/** The pigeon was modelled 2.4 units tall. In the yard it is a 1.7 m student. */
export const PIGEON_SCALE = .72;

/** Where the game hears of the others who play (src/online/line.js, online/room.js). */
export const ONLINE = 'wss://online.epi-ptychio.workers.dev/v1';

/** About how many lines the 3D is drawn at before it is scaled up by a whole number (docs/tech.md, «Όρια απόδοσης»).
    «Κανονική» is as sharp as the best one and only simpler far away (the user, 26/12/2026: «doesnt need to be so blury near you, only far away … I feel like a person who lost his glasses»: it was 360 lines, 310 in his window).
    The coarse picture is «Πρόχειρη», for whoever has no graphics card. Which of them on «auto»: src/engine/pace.js. */
export const LINES = { every: 1080, sharp: 540, normal: 540, low: 360 };   /* every: each pixel of the screen up to about 1260 of them, for whoever has a graphics card (linesOf() of src/main.js) */

/** From the middle of the on-screen stick to its rim, in CSS pixels. */
export const STICK = 52;

/* The name on the start screen. Provisional: the story is still open (docs/vision.md). */
export const TITLE = 'ΕΠΙ ΠΤΥΧΙΩ';

/** Poses per second for every character. The user picked 16 in demos/stop-motion.html. */
export const POSES = 16;

/** The pigeon was modelled 2.4 units tall. In the yard it is a 1.7 m student. */
export const PIGEON_SCALE = .72;

/** Where the game hears of the others who play (src/online/line.js, online/room.js). */
export const ONLINE = 'wss://online.epi-ptychio.workers.dev/v1';

/** About how many lines the 3D is drawn at before it is scaled up by a whole number (docs/tech.md, «Όρια απόδοσης»).
    Which of them on «auto»: src/engine/pace.js. */
export const LINES = { sharp: 540, normal: 360, low: 270 };

/** From the middle of the on-screen stick to its rim, in CSS pixels. */
export const STICK = 52;

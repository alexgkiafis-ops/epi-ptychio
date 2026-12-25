/* The controls drawn as keys, the ones a thumb presses on a phone, and the small pictures of the interface. */

/** A picture from rows of characters: '.' is empty, any other character is a square in the colour given for it (or the text's own).
    Each colour is one shape, so a colour you can see through shows no seams between its squares. */
export function pixels(rows, colours = {}) {
  const paths = {};
  rows.forEach((row, y) => { for (const m of row.matchAll(/([^.])\1*/g)) paths[m[1]] = (paths[m[1]] ?? '') + `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; });
  return `<svg class="pic" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${
    Object.entries(paths).map(([c, d]) => `<path fill="${colours[c] ?? 'currentColor'}" d="${d}"/>`).join('')}</svg>`;
}

const HORN = ['....#', '...##', '#####', '#####', '#####', '#####', '...##', '....#'];
export const LOUD = pixels(HORN.map((r, y) => r + ['......', '...#..', '.#..#.', '..#.#.', '..#.#.', '.#..#.', '...#..', '......'][y]));
export const QUIET = pixels(HORN.map((r, y) => r + ['......', '.x..x.', '.x..x.', '..xx..', '..xx..', '.x..x.', '.x..x.', '......'][y]), { x: '#e23a24' });
/** What was said in the story: a page of a script, each line with the mark of who says it. No speech bubble: that is the sign of the chat (FLOCK), and the two must never be taken for each other. */
export const SAID = pixels(['cccccccc..', 'ccccccccc.', 'crckkkkccc', 'cccccccccc', 'crckkkkkkc', 'cccccccccc', 'crckkkkccc', 'cccccccccc', 'crckkkkkkc', 'cccccccccc'], { c: '#fff2cf', k: '#1c1208', r: '#e23a24' });
/** The book of the course: red cloth, a ring of gold, the pages at its foot. */
export const TOME = pixels(['.kkkkkkkkkk', 'kdrrrrrrrrk', 'kdrrryyrrrk', 'kdrryrryrrk', 'kdrryrryrrk', 'kdrrryyrrrk', 'kdrrrrrrrrk', 'kdrrrrrrrrk', 'kdkkkkkkkkk', 'kdccccccck.', '.kkkkkkkkk.'], { k: '#1c1208', d: '#9f241d', r: '#d23a2e', y: '#ffc42b', c: '#fff2cf' });
/** The others who play, and where one talks to them: a pigeon, as each of them is one, that says something. Beside it stands how many they are. */
export const FLOCK = pixels(['.......ccc....bbbbbbb.', '......ccccc..bbbbbbbbb', '......cckccy.bbkbkbkbb', '......cccc...bbbbbbbbb', '..cccccccc....bbbbbbb.', '.cdddccrcc....bb......', 'cddddccrc.....b.......', '.cccccccc.............', '....c.c...............', '...yy.yy..............'],
  { c: '#fff2cf', d: '#cdb98f', k: '#1c1208', y: '#ffc42b', r: '#e23a24', b: '#ffc42b' });
/** What is written leaves, the field is put away, and a name can be written anew. */
export const SEND = pixels(['...#..', '...##.', '######', '######', '...##.', '...#..']);
export const SHUT = pixels(['#...#', '.#.#.', '..#..', '.#.#.', '#...#']);
export const PEN = pixels(['......yy.', '.....yyyy', '....yyyy.', '...yyyy..', '..yyyy...', '.cyyy....', '.ccy.....', 'ccc......'], { y: '#ffc42b', c: '#fff2cf' });
const MOUSE = pixels(['.#######.', '#...#...#', '#...y...#', '#...y...#', '#...#...#', '#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '.#######.'], { y: '#ffc42b' });

/* ---------- What a thumb presses ---------- */
/* Round, like the buttons of an arcade cabinet, and in the colours of a key: k ink, y the yellow face, u its darker side,
   c cream, f ink you can see the yard through. */
const PAINT = { k: '#1c1208', y: '#ffc42b', u: '#b9860c', c: '#fff2cf', f: 'rgba(28,18,8,.5)' };

/** A round picture, n squares across. paint(r, x, y) gives the character for the square at x, y from the middle, r squares away from it. */
const round = (n, paint) => Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, i) => {
  const x = i + .5 - n / 2, y = j + .5 - n / 2;
  return paint(Math.hypot(x, y), x, y);
}).join(''));
/** The same picture standing on its own side, `deep` squares thick, as a button looks from a little above. */
const raised = (rows, deep = 1) => [...rows, ...Array(deep).fill('')].map((_, j) => [...rows[0]].map((_, i) => {
  const top = rows[j]?.[i] ?? '.', under = rows[j - deep]?.[i] ?? '.';
  return top !== '.' ? top : under === '.' || under === 'k' ? under : 'u';
}).join(''));
/** An arrow pointing up, 2 × h squares tall and as wide: is the square at x, y part of it? */
const arrow = (x, y, h) => Math.abs(y) < h && Math.abs(x) < (y < 0 ? y + h + 1 : h / 3);
/** One of the four small marks round the stick: a across, b towards the rim. */
const mark = (a, b) => b > 11 && b < 13 && Math.abs(a) < 13.5 - b;

const cap = (r, x, y) => r > 10 ? '.' : r > 9 ? 'k' : arrow(x, y, 5) ? 'k' : 'y';
/** The jump button in two pieces, so that the face can go down onto its side. */
export const JUMP = `<i class="side">${pixels(round(20, r => r > 10 ? '.' : r > 9 ? 'k' : 'u'), PAINT)}</i><i class="face">${pixels(round(20, cap), PAINT)}</i>`;
/** The stick: where it rests, and the knob that follows the thumb. The knob's reach (STICK in src/config.js) is 13 of the 34 squares. */
export const BASE = pixels(round(34, (r, x, y) => r > 17 ? '.' : r > 16 ? 'k' : r > 15 || mark(x, -y) || mark(x, y) || mark(y, -x) || mark(y, x) ? 'c' : 'f'), PAINT);
export const KNOB = pixels(raised(round(14, r => r > 7 ? '.' : r > 6 ? 'k' : 'y'), 2), PAINT);
export const HALT = pixels(Array(7).fill('##.##'));

/* The same things small, for the list of controls, and a hand for what has no button: all 14 squares tall. */
const SMALL = {
  stick: pixels(round(14, r => r > 7 ? '.' : r > 5.9 ? 'c' : r < 2.9 ? 'y' : '.'), PAINT),
  jump: pixels(raised(round(12, (r, x, y) => r > 6 ? '.' : arrow(x, y, 3) ? 'k' : 'y'), 2), PAINT)
};
const HAND = ['...##......', '...##......', '...##......', '...##......', '...##.##...', '...##.##.##', '##.##.##.##', '##.########', '###########', '###########', '.##########', '..########.', '..########.'];
/* Dragging: the hand between two arrows. Tapping: a spark on the fingertip. */
const DRAG = pixels(['', ...HAND].map((row, y) => { const k = 2 - Math.abs(y - 6), l = k < 0 ? '...' : '.'.repeat(2 - k) + 'y'.repeat(k + 1); return `${l}..${row.padEnd(11, '.')}..${[...l].reverse().join('')}`; }), PAINT);
const TAP = pixels(['y..yy..y...', '.y.yy.y....', '...........', ...HAND.slice(2)], PAINT);

const key = (name, wide) => `<kbd${wide ? ' class="wide"' : ''}>${name}</kbd>`;
const pad = (label, keys) => `<span class="pad" role="img" aria-label="${label}">${keys.join('')}</span>`;
const to = way => `<kbd class="to ${way}"></kbd>`;
const shown = (label, picture) => `<span role="img" aria-label="${label}">${picture}</span>`;

/** What each key does, and next to it the same for fingers: style.css shows the list that fits the player's hands.
    Keys are read by position (src/engine/input.js), so the letters are the ones printed on the keyboard. own: only once he has it, and never on the start screen (bookcard.css). */
export const KEYS = `<ul class="keys" aria-label="Χειρισμός">
  <li>${pad('W, A, S, D', ['W', 'A', 'S', 'D'].map(k => key(k)))}<span>Κίνηση. Δύο φορές το ίδιο: τρέχεις</span></li>
  <li>${shown('Ποντίκι', MOUSE)}<em>ή</em>${pad('βέλη', ['up', 'left', 'down', 'right'].map(to))}<span>Κάμερα</span></li>
  <li>${key('Space', true)}<span>Άλμα</span></li>
  <li>${key('E')}<span>Άνοιγμα, ομιλία</span></li>
  <li class="own">${key('B')}<span>Το βιβλίο</span></li>
  <li>${key('Esc')}<span>Παύση</span></li>
  <li>${key('M')}<span>Σίγαση</span></li>
</ul>
<ul class="keys thumbs" aria-label="Χειρισμός">
  <li>${shown('Ο μοχλός, κάτω αριστερά', SMALL.stick)}<span>Κίνηση. Πάτα τον δύο φορές: τρέχεις</span></li>
  <li>${shown('Σύρε το δάχτυλο στην εικόνα', DRAG)}<span>Κάμερα</span></li>
  <li>${shown('Το κουμπί, κάτω δεξιά', SMALL.jump)}<span>Άλμα</span></li>
  <li>${shown('Άγγιξε την εικόνα', TAP)}<span>Άνοιγμα, ομιλία</span></li>
  <li class="own">${shown('Το κόκκινο βιβλίο, πάνω δεξιά', TOME)}<span>Το βιβλίο</span></li>
</ul>`;

/* Which page of the book explains what he has in front of him: from a station of the game to a chapter. Only the table, no page and no game (test/book-game.test.js).

     STATIONS        'place/station' → the file of the chapter without .md. '14-closure#complement' would be one section of it, and where there is no such section the chapter opens at its top
     page(station)   → what open() of index.js takes: 'automata'. '' for no station, or one that is not in the table: then the book opens where he was
     around(place, area) → the station for what he has before him: the place of the game, and in it the machine he stands at (area of its probe). B opens the book there
     BY_ITSELF       the stations that offer their page without being asked, by what the place says when they are done: game.won(…, { spot }). attach() of ingame.js does it.
                     Every other place says tellPage(game, station) itself */
export const STATIONS = {
  /* Before any machine: what the exam is and how this book is read, and in the class what a machine is */
  'yard': '01-exam',
  'class': '08-automata',

  /* The village: the gate that is a drawing on the ground, the words he walked there, the arrow that is missing, the machine that is all his, and June's question on paper */
  'coast/gate': '08-automata',
  'coast/gate-words': '03-words',
  'coast/lighthouse': '08-automata',
  'coast/tolls': '09-states',
  'coast/tolls-sheet': '19-question-1',

  /* The plain: the train comes in, the question on the tape and its four lines, the train goes out backwards, the switch, the silo that no automaton can count, and the three sheets */
  'plain/signal-in': '09-states',
  'plain/telegraph': '11-expressions',
  'plain/line-ba': '11-expressions',
  'plain/line-union': '11-expressions',
  'plain/line-star': '11-expressions',
  'plain/line-group': '11-expressions',
  'plain/lena-sheet': '09-states',
  'plain/signal-out': '15-rewiring',
  'plain/marina-sheet': '15-rewiring',
  'plain/switch': '14-closure',
  'plain/silo': '16-nonregular',
  'plain/tasos-letter': '16-nonregular',
  'plain/tasos-sheet': '17-pumping'
};
export const page = station => Object.hasOwn(STATIONS, station ?? '') ? STATIONS[station].replace(/^\d+-/, '') : '';

const AROUND = { yard: 'yard', k25: 'class', 'k25/coast': 'coast/gate', 'k25/coast/light': 'coast/lighthouse', 'k25/coast/tolls': 'coast/tolls', 'k25/plain': 'plain/signal-in',
  'k25/plain/wire': 'plain/telegraph', 'k25/plain/exit': 'plain/signal-out', 'k25/plain/switch': 'plain/switch', 'k25/plain/silo': 'plain/silo', 'k25/plain/leave': 'plain/silo' };
export const around = (place, area) => AROUND[`${place}/${area}`] ?? AROUND[place] ?? '';

export const BY_ITSELF = { 'k25/coast/turnstile': 'coast/gate', 'k25/coast/tolls': 'coast/tolls' };

/* The machines of docs/places/plateau.md, 2, for the test place and for test/land-plateau.test.js. The place itself has its own in plateau/play.js. */
export const LOG = { symbols: ['a', 'b'], states: ['turn', 'first', 'wipedA', 'go', 'last', 'wipedB', 'yes', 'no'], start: 'turn', halts: ['yes', 'no'],
  names: { turn: 'Γύρνα', first: 'Πρώτο', wipedA: 'Έσβησα a', go: 'Πήγαινε', last: 'Τελευταίο', wipedB: 'Έσβησα b' }, moves: [
    ['turn', 'a', 'turn', '←'], ['turn', 'b', 'turn', '←'], ['turn', '⊔', 'first', '→'], ['first', 'a', 'wipedA', '⊔'], ['first', 'b', 'no', 'b'], ['first', '⊔', 'yes', '⊔'], ['wipedA', '⊔', 'go', '→'],
    ['go', 'a', 'go', '→'], ['go', 'b', 'go', '→'], ['last', 'a', 'no', 'a'], ['last', 'b', 'wipedB', '⊔'], ['last', '⊔', 'no', '⊔'], ['wipedB', '⊔', 'turn', '←']] };
export const PLATES = { lines: [['go', '⊔']], plates: [['last', '→'], ['last', '←'], ['last', '⊔']], lies: null };
export const LIGHTS = { symbols: ['a', 'b'], states: ['s', 'seek', 'yes', 'no'], start: 's', halts: ['yes', 'no'], names: { s: 'Αρχή', seek: 'Ψάχνω' }, moves: [['s', '⊔', 'seek', '→'], ['seek', 'a', 'yes', 'a'], ['seek', 'b', 'seek', '→']] };
export const SEEK = { lines: [['seek', '⊔']], plates: [['seek', '→'], ['no', '⊔'], ['yes', '⊔']], lies: 0 };
export const GATE = [
  { symbols: ['a', 'b'], states: ['s', 'q', 'yes'], start: 's', halts: ['yes'], names: { s: 'Αρχή', q: 'Ψάχνω' }, moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'yes', 'a'], ['q', 'b', 'q', '→'], ['q', '⊔', 'q', '→']] },
  { symbols: ['a', 'b'], states: ['s', 'q', 'b', 'yes'], start: 's', halts: ['yes'], names: { s: 'Αρχή', q: 'Ψάχνω', b: 'Είδα b' }, moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', 'b', 'b', '→'], ['q', '⊔', 'q', '→'], ['b', 'a', 'q', '→'], ['b', 'b', 'yes', 'b'], ['b', '⊔', 'q', '→']] }];
export const WALL = { words: ['', 'a', 'b', 'aa', 'ab'], rows: [{ n: 0, name: 'λέει ΝΑΙ σε όλες', bits: '11111' }, { n: 1, name: 'δεν λέει ΝΑΙ σε καμία', bits: '00000' }, { n: 2, name: 'έχει a', bits: '01011' }, { n: 3, name: 'τελειώνει σε b', bits: '00101' }, { n: 4, name: 'άρτιο μήκος', bits: '10011' }] };

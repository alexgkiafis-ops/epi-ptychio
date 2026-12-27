/* The players' words reach the user and the builder whole (tools/review.mjs; page 42 of the user's notebook). Open points do not fail here: they block the release. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blocks, missing, reviews, unfiled } from '../tools/review.mjs';

test('every review in docs/reviews is numbered whole: no line of a player is missing, none is invented, and nothing is closed by us', () => {
  const list = reviews(); assert.ok(list.length);
  for (const r of list) assert.deepEqual(r.faults, [], r.name);
});

test('a line that is left out of the numbering, a quote that nobody wrote and a jump in the numbers are all found', () => {
  const text = 'Κέρδισα αντιγράφοντας.\n\n- Πουθενά δεν έγραφε ότι οι κύκλοι είναι η μηχανή.\n- Θα συνέχιζα.\n', a = { n: 1, quote: 'Κέρδισα αντιγράφοντας.', says: '' }, b = { n: 2, quote: '- Πουθενά δεν έγραφε ότι οι κύκλοι είναι η μηχανή.', says: '' };
  assert.deepEqual(missing(text, { points: [a, b], rest: ['- Θα συνέχιζα.'] }), []);
  assert.deepEqual(missing(text, { points: [a], rest: ['- Θα συνέχιζα.'] }), ['nobody has numbered: - Πουθενά δεν έγραφε ότι οι κύκλοι είναι η μηχανή.']);
  assert.match(missing(text, { points: [a, { ...b, quote: 'Τα κατάλαβα όλα.' }], rest: [b.quote, '- Θα συνέχιζα.'] })[0], /never written/); assert.match(missing(text, { points: [{ ...a, n: 2 }, b], rest: ['- Θα συνέχιζα.'] })[0], /number 2/);
});

test('a point is open until the user or a beginner closes it in their own words. What we changed, and what an agent says, leaves it open, and then nothing is released', () => {
  const folder = mkdtempSync(join(tmpdir(), 'review-')), put = (f, o) => writeFileSync(join(folder, f), typeof o === 'string' ? o : JSON.stringify(o));
  put('duel.md', 'Πουθενά.\n'); put('duel.json', { points: [{ n: 1, quote: 'Πουθενά.', says: 'δεν λέει τι βλέπω' }], rest: [] });
  for (const [state, open, faults] of [[{}, 1, 0], [{ 1: { changed: 'το λέει πρώτα' } }, 1, 0], [{ 1: { closed: 'εντάξει', by: 'agent' } }, 1, 1], [{ 1: { closed: '', by: 'user' } }, 1, 1], [{ 1: { closed: 'βλέπω μια μηχανή και κερδίζω αν κάνει λάθος', by: 'beginner' } }, 0, 0], [{ 2: { changed: 'x' } }, 1, 1]]) {
    put('state.json', { duel: state }); const list = reviews(folder); assert.deepEqual([list[0].open.length, list[0].faults.length], [open, faults], JSON.stringify(state)); assert.equal(!!blocks(list, []), !!(open || faults));
  }
  put('state.json', { station: {} }); assert.match(reviews(folder).at(-1).faults[0], /gone/);
  put('state.json', {}); put('new.md', 'Χάθηκα.\n'); assert.deepEqual(reviews(folder).find(r => r.name === 'new').faults, ['nobody has numbered it']);
  assert.match(readFileSync(new URL('../tools/release.mjs', import.meta.url), 'utf8'), /blocks\(\)/, 'the release asks');
});

test('a player whose words were never put into the folder is found from the raw records, and stops the release', () => {
  const folder = mkdtempSync(join(tmpdir(), 'review-')), records = mkdtempSync(join(tmpdir(), 'records-')), at = join(records, 'one/subagents/workflows/w'); mkdirSync(at, { recursive: true });
  const say = (role, content) => JSON.stringify({ message: { role, content } }), hand = words => say('assistant', [{ type: 'tool_use', name: 'SubagentHandback', input: { message: words } }]);
  const asked = say('user', "Παίζεις με ένα χειριστήριο: curl -s http://127.0.0.1:4405/ --data 'hold w 800; wait 500'");
  writeFileSync(join(at, 'agent-1.jsonl'), [asked, hand('Κέρδισα.\n\n- Πουθενά δεν έγραφε τι βλέπω.')].join('\n')); writeFileSync(join(at, 'agent-2.jsonl'), [say('user', 'Γράψε μια ατάκα.'), hand('Έτοιμη.')].join('\n')); writeFileSync(join(at, 'agent-3.jsonl'), asked);
  assert.deepEqual(unfiled(folder, records, 0).map(l => l.says), ['Κέρδισα. - Πουθενά δεν έγραφε τι βλέπω.'], 'only who has played and has finished'); assert.match(blocks([], unfiled(folder, records, 0)), /1 players/);
  /* A summary is not enough: his words, whole. */
  writeFileSync(join(folder, 'duel.md'), 'Κέρδισα.'); assert.equal(unfiled(folder, records, 0).length, 1); writeFileSync(join(folder, 'duel.md'), 'Κέρδισα.\n\n- Πουθενά δεν έγραφε τι βλέπω.\n'); assert.deepEqual(unfiled(folder, records, 0), []);
  /* The builder who looks at his own work is no player, and only with a reason. */
  writeFileSync(join(at, 'agent-4.jsonl'), [asked, hand('Το έφτιαξα.')].join('\n')); const put = why => { writeFileSync(join(folder, 'aside.json'), JSON.stringify([{ file: 'agent-4.jsonl', why }])); return unfiled(folder, records, 0).length; }; assert.deepEqual([put(''), put('ο builder')], [1, 0]);
  assert.deepEqual(unfiled(folder, join(records, 'none'), 0), [], 'on a computer without records there is nothing to look through');
});

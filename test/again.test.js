import test from 'node:test';
import assert from 'node:assert/strict';
import { again } from '../src/trials/again.js';

test('the second time he says something else, later something shorter or nothing, and a new visit begins at the beginning', () => {
  const two = ['Κόλλησε το φανάρι.', 'Θα μου το φτιάξεις;'], said = again([['Ωχ, κάηκαν!', ['Ωχ, πάλι κάηκαν.', '']], [two, ['Πάλι κόλλησε.', 'Κόλλησε.']]]);
  assert.deepEqual([1, 2, 3, 4].map(() => said('Ωχ, κάηκαν!')), ['Ωχ, κάηκαν!', 'Ωχ, πάλι κάηκαν.', '', '']);
  assert.equal(said(two), two); assert.equal(said(two), 'Πάλι κόλλησε.'); assert.equal(said([...two]), 'Κόλλησε.', 'the same words, whichever list holds them');
  assert.equal(said('Κάτι άλλο.'), 'Κάτι άλλο.'); assert.equal(said('Κάτι άλλο.'), 'Κάτι άλλο.', 'what is not in the table stays as it is');
  said.clear(); assert.equal(said('Ωχ, κάηκαν!'), 'Ωχ, κάηκαν!');
});

/* «Όποιος μιλάει φαίνεται»: και ό,τι δεν πιάνει ο ώμος του παίκτη, μια πινακίδα ή ένα στέγαστρο, κρύβει ένα πρόσωπο. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { gather } from '../src/engine/sight.js';
import { free } from '../src/engine/shot.js';

const board = (x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .6, .1), new THREE.MeshBasicMaterial(o)); m.position.set(x, y, z); return m; };
const look = (scene, skip) => { scene.updateMatrixWorld(true); return gather(scene, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -4 }, skip); };

test('a board that no foot can feel hides what is behind it, and only that', () => {
  const scene = new THREE.Scene(); scene.add(board(0, 1.4, -2));
  const blocks = look(scene);
  assert.equal(blocks.count, 12);
  assert.equal(blocks(0, 1.4, 3, 0, 1.4, -4), true); assert.equal(blocks(0, 2.6, 3, 0, 2.6, -4), false, 'over it'); assert.equal(blocks(0, 1.4, 3, 0, 1.4, -1), false, 'before it');
  assert.equal(blocks(0, 1.4, 3, 0, 1.4, -2.2, .45), false, 'the end of the way belongs to the one looked at');
  assert.equal(free({ solids: [], blocks }, 0, 1.4, 3, 0, 1.4, -4), false); assert.equal(free({ solids: [] }, 0, 1.4, 3, 0, 1.4, -4), true, 'without it nobody knows of the board');
});

test('what is seen through, is not there, belongs to the speaker or is far away hides nothing. Many of one kind, turned, each count', () => {
  const scene = new THREE.Scene(), man = board(0, 1.4, -3), gone = board(0, 1.4, -2); gone.visible = false;
  scene.add(board(0, 1.4, -2, { transparent: true }), board(0, 1.4, -2, { alphaTest: .5 }), man, gone, board(0, 1.4, -40));
  assert.equal(look(scene, [man]).count, 0);
  const country = new THREE.Group(); country.name = 'country'; country.add(board(0, 1.4, -2)); scene.add(country); assert.equal(look(scene, [man]).count, 0, 'the far country is drawn before all else');
  const many = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(), 2), m = new THREE.Matrix4(), group = new THREE.Group();
  many.setMatrixAt(0, m.makeTranslation(-1, 1.4, -2)); many.setMatrixAt(1, m.makeRotationY(Math.PI).setPosition(1, 1.4, -2));
  group.position.x = 1; group.add(many); const other = new THREE.Scene(); other.add(group);
  const blocks = look(other);
  assert.equal(blocks.count, 4); assert.equal(blocks(0, 1.4, 3, 0, 1.4, -4), true, 'moved with its group'); assert.equal(blocks(2, 1.4, 3, 2, 1.4, -4), false, 'its back is not drawn'); assert.equal(blocks(2, 1.4, -4, 2, 1.4, 3), true, 'and from the other side it is');
});

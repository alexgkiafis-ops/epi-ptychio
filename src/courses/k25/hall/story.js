/* The last leaf of the notebook: the player's own story of the course, after he has passed the exam (docs/places/hall.md, 7, moment 6). Only what he has
   really done, out of what is kept.
     tale(course) → [lines]    course: save.course('k25')
     leaf(points)              the corrected sheet with its red mark, to show to somebody: for hero.carry()
     story(course, close) → element for game.panel(), with a button that closes it */
import * as THREE from 'three';
import { sheet } from '../../../engine/paint.js';
import { BOOKS } from '../books/list.js';
import { SEATS } from '../class/seats.js';
import { button } from '../../../ui/pieces.js';

const count = o => Object.values(o ?? {}).filter(Boolean).length, comma = n => String(n).replace('.', ',');
const many = (n, one, more) => n === 1 ? one : more.replace('#', n);
export function tale({ places = {}, saved = {} } = {}) {
  const best = Math.max(0, ...(places['k25/hall']?.done ?? []).filter(d => d.exam).map(d => d.points)), woke = Math.min(SEATS.length, count(saved));
  const lamps = ['coast', 'plain', 'mountain', 'plateau'].reduce((n, r) => n + count(places[`k25/${r}`]?.road), 0) + count(places['k25/tower']?.lanterns), books = Object.keys(places['k25/land']?.books ?? {}).filter(b => BOOKS[b]).length;
  return [
    `Πέρασα τη Θεωρία Υπολογισμού με ${comma(best)} στα 100.`,
    woke ? many(woke, 'Ένας συμφοιτητής μου ξύπνησε χάρη σε μένα.', `${woke === SEATS.length ? 'Και οι #' : '#'} συμφοιτητές μου ξύπνησαν χάρη σε μένα.`) : '',
    lamps ? many(lamps, 'Στους δρόμους του Ναιοχίου άναψα ένα φανάρι.', 'Στους δρόμους του Ναιοχίου άναψα # φανάρια.') : '',
    books ? many(books, 'Βρήκα ένα από τα βιβλία της γιαγιάς.', `Βρήκα ${books === Object.keys(BOOKS).length ? 'και τα' : ''} # βιβλία της γιαγιάς.`.replace('  ', ' ')) : '',
    'Και στην ερώτηση του πίνακα απάντησα ΔΕΝ ΓΝΩΡΙΖΩ.'
  ].filter(Boolean);
}
export function leaf(points) {
  const c = sheet(96, 132), g = c.getContext('2d'); g.scale(2, 2);
  g.fillStyle = '#f7f0dc'; g.fillRect(0, 0, 48, 66); g.fillStyle = '#8f8778'; for (let y = 24; y < 60; y += 5) g.fillRect(5, y, 38 - y % 3 * 5, 1.4);
  g.strokeStyle = g.fillStyle = '#c22a1a'; g.lineWidth = 2; g.beginPath(); g.arc(33, 13, 11, 0, Math.PI * 2); g.stroke(); g.font = '700 13px Handjet, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(comma(points), 33, 14);
  const map = new THREE.CanvasTexture(c); map.magFilter = THREE.NearestFilter; map.colorSpace = THREE.SRGBColorSpace;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(.52, .72), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, fog: false })), o = new THREE.Group();
  paper.position.y = .36; paper.rotation.x = -.12; o.add(paper);
  return o;
}
export function story(course, close) {
  const e = document.createElement('div');
  e.className = 'piece';
  e.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;gap:.5rem;max-width:34rem;padding:1.1rem 1.5rem 1.2rem;background:#f0e3bd;color:#2a2018;border:.19rem solid var(--ink);text-align:left;font:600 1.12rem/1.4 Commissioner,system-ui,sans-serif';
  const title = Object.assign(document.createElement('b'), { textContent: 'Η ιστορία μου στην Κ25' }); title.style.cssText = 'font:700 1.7rem/1.1 var(--big)';
  const shut = button('Κλείσε το τετράδιο', close, { key: 'KeyF' }); shut.style.color = 'var(--cream)'; shut.style.marginTop = '.35rem';
  e.append(title, ...tale(course).map(t => Object.assign(document.createElement('span'), { textContent: t })), shut);
  return e;
}

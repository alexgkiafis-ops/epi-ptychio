/* The telescope that stands wherever there is something far to look at: a tube of brass in an iron fork, on a post with a foot of stone. One looks through
   the thin end, which is towards +x and a little higher; the wide end looks along −x. Its feet are at y 0, and the tube lies in the fork at LIES.
     scope(P, S, brass)   its parts. P(shape, tint, line) and S(shape, tint, line): how the place makes a part of plain colour and one that wears its sheet,
                          brass: where the brass is on that sheet. Every place has its own sheet, so the place says it */
import { block, loft, placed, pose } from '../../../engine/shapes.js';
import { wear } from '../../../world/kit.js';

const IRON = '#4b3a4c', RING = '#8f5526', STONE = '#e9d5c4', GLASS = '#c4e6ea', LIES = 1.37, DOWN = .1;

export function scope(P, S, brass, sides = 9) {
  const lies = pose(0, LIES, 0, 0, 1, 0, Math.PI / 2 + DOWN), along = rings => placed(loft(rings, sides), lies);
  const bar = (x, y0, y1, z0, z1) => block(-x, x, y0, y1, z0, z1, { size: 0 }), knob = z => placed(loft([[0, .05], [.03, .04]], 6), pose(0, LIES, z, 0, 1, Math.sign(z) * Math.PI / 2));
  return [
    P(loft([[0, .34], [.09, .34], [.13, .3]], Math.min(8, sides), true), STONE),
    P(loft([[.13, .17], [.17, .17], [.23, .085], [1, .06]], Math.min(8, sides)), IRON), P(loft([[1, .095], [1.06, .095]], Math.min(8, sides)), RING, false),
    P(bar(.05, 1.06, 1.12, -.165, .165), IRON), P(bar(.05, 1.12, LIES + .07, -.165, -.12), IRON), P(bar(.05, 1.12, LIES + .07, .12, .165), IRON), P(knob(.165), RING, false), P(knob(-.165), RING, false),
    S(wear(along([[-.42, .055], [-.14, .055]]), brass), '#ffffff', false), S(wear(along([[-.16, .085], [.36, .095]]), brass)),
    P(along([[-.5, .05], [-.45, .07], [-.4, .07]]), IRON), P(along([[-.18, .098], [-.12, .098]]), RING, false), P(along([[.34, .108], [.5, .12]]), RING), P(along([[.501, .1], [.506, .1]]), GLASS, false)
  ];
}

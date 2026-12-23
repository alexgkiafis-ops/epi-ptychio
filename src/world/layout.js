/* The yard as plain data: the one source of truth for what you see and what you bump into.
   x → east, z → south, y → up, metres. The real yard is about 25 × 20 (docs/department.md);
   here it is 1.2 times that, because a camera behind the player needs the room.
   Order of the features on each side comes from the panorama. */
import { box, circle, poly, turned } from '../engine/physics.js';

export const WEST = -15, EAST = 15, NORTH = -12, SOUTH = 12;

/** Storey height, and where the walls end: three storeys on W, N, S and two on E. */
export const STOREY = 3.2, ROOF = 9.6, ROOF_EAST = 6.4;

/* ---------- Openings ---------- */

/** Covered passage to the street. The graffiti is on its south wall. */
export const PASSAGE = { z0: 3.4, z1: 7.2, x0: -22, top: 2.9 };

/** The deep white canopy over the passage and the office door, between two pillars. Nobody reaches it, but the camera must not sit inside it. */
export const CANOPY = { z0: 3.2, z1: 11.6, out: 1, y0: 2.9, y1: 3.75 };

/** Arcade under the east wing. South of it the yard continues east under the open sky. */
export const STOA = { z0: -1.8, z1: 3.9, x1: 40, top: 3 };
export const BEAM = .3;

/* ---------- Doors ---------- */

/** x, z: middle of the threshold on the wall. face: the side the door looks at. */
export const DOORS = [
  { id: 'k08', x: -10.6, z: NORTH, face: 'S', w: 1.7, h: 2.4, kind: 'double' },
  { id: 'k04', x: -6.2, z: NORTH, face: 'S', w: 1.9, h: 2.4, kind: 'double' },
  { id: 'k25', x: 5, z: NORTH, face: 'S', w: 1.9, h: 2.4, kind: 'double', open: true },
  { id: 'k17', x: 11.9, z: NORTH, face: 'S', w: 1.3, h: 2.4, kind: 'single' },
  { id: 'k16', x: EAST, z: -10.6, face: 'W', w: 1.2, h: 2.4, kind: 'barred' },
  { id: 'k22', x: 9.9, z: SOUTH, face: 'N', w: 1.8, h: 2.4, kind: 'double' },
  { id: 'k24', x: 6.9, z: SOUTH, face: 'N', w: 1.8, h: 2.4, kind: 'double' },
  { id: 'k29', x: -3.6, z: SOUTH, face: 'N', w: 1.8, h: 2.4, kind: 'barred' },
  { id: 'k01', x: WEST, z: 1.4, face: 'E', w: .95, h: 2.4, kind: 'single' },
  { id: 'k06', x: WEST, z: 0, face: 'E', w: .95, h: 2.4, kind: 'single' },
  { id: 'office', x: WEST, z: 9.8, face: 'E', w: 2.4, h: 2.7, kind: 'glass' }
];
export const door = id => DOORS.find(d => d.id === id);

/** Unit vector a door looks along. */
export const facing = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

/* ---------- Things on the ground ---------- */

export const KERB = .34, PAVEMENT = .14;

/** Raised beds. The pigeon can jump up on them. */
export const PLANTERS = [
  { id: 'west', points: [[WEST, NORTH], [-12.2, NORTH], [-12.2, -1.6], [-12.9, -.95], [WEST, -.95]] },
  { id: 'northeast', points: [[7.8, -9.4], [8.7, -10.2], [13.3, -10.2], [13.3, -7.1], [12.5, -6.3], [8.6, -6.3], [7.8, -7.1]] },
  { id: 'middle', points: [[7.8, 3.2], [6.2, 8.2], [-1.6, 8.2], [-.5, 3.2]] },
  { id: 'southeast', points: [[10.7, 3.3], [15, 4.5], [15, 8], [9.5, 8.2]] }
];

/** kind: conifer (tall, dark), pruned (cut back, two bare trunks), round (small, clipped), bushy, shrub (no trunk). */
export const TREES = [
  { kind: 'conifer', x: 13.1, z: 6.6, r: .42, h: 10.5 },
  { kind: 'pruned', x: 5.3, z: 6, r: .32, h: 6.2 },
  { kind: 'pruned', x: 1, z: 5.8, r: .34, h: 6.6 },
  { kind: 'round', x: -13.6, z: -2.6, r: .14, h: 2.9 },
  { kind: 'round', x: -13.5, z: -5.9, r: .14, h: 3.1 },
  { kind: 'round', x: -13.6, z: -9.2, r: .14, h: 3 },
  { kind: 'bushy', x: 11, z: -8.2, r: .17, h: 3.7 },
  { kind: 'bushy', x: 12.4, z: -8.9, r: .16, h: 3.5 },
  { kind: 'shrub', x: 9, z: -8.3, r: .5, h: 1.3 }
];

/** Metal drain across the yard, from the passage to the arcade. */
export const DRAIN = { x0: WEST, x1: 10.4, z: 2.7, w: .42 };

/** Size of a van, unless it gives its own w, d, h. */
export const VAN = { w: 1.95, d: 4.9, h: 2 };
/** angle 0 looks south, like rotation.y in three.js. */
export const VANS = [
  { id: 'driver', x: -16.7, z: 5.3, angle: Math.PI / 2 - .3, look: 'navy' },
  { id: 'parked', x: -3.6, z: -5.6, angle: Math.PI - .75, look: 'silver', w: 1.78, d: 4.3, h: 1.84 }
];

/** A moped squeezed into the gap beside the van, so nobody else can be. angle as above. */
export const MOPED = { x: -15.85, z: 3.98, angle: Math.PI / 2 - .16 };

/** Pillars that stick out of the walls. */
export const PILLAR_DEPTH = .25;
export const PILLARS = [
  ...[[-15, -14.4], [-8.6, -7.9], [-.4, .3], [8.7, 9.4], [14.4, 15]].map(([a, b]) => ({ side: 'N', a, b })),
  ...[[-12, -11.5], [-5.2, -4.5], [2.5, 3.2], [11.6, 12]].map(([a, b]) => ({ side: 'W', a, b })),
  ...[[8, 8.7], [-1.2, -.4], [-10.2, -9.3], [-15, -14.6]].map(([a, b]) => ({ side: 'S', a, b }))
];

/** Free-standing pillars of the arcade: [x, z], .7 m square. */
export const STOA_PILLARS = [[15.4, 3.5], [20, 3.5], [24.6, 3.5], [29.2, 3.5], [33.8, 3.5]];

export const SIGNS = [{ x: -8.9, z: -8.9 }, { x: -1.6, z: -8.9 }, { x: 2.6, z: -8.9 }];
export const BINS = [{ x: 14.5, z: -2.3, look: 'orange' }, { x: -14.3, z: 11.2, look: 'orange' }, { x: 7.4, z: -11.45, look: 'stone' }];
export const BOLLARDS = [{ x: 14.5, z: -.1 }, { x: 14.5, z: 2.4 }, { x: 9.3, z: 9.7 }];

/** Air conditioners on the east wall: z range, y range. */
export const COOLERS = [[-5.9, -4.9, .5, 1.1], [-4.4, -3.2, .45, 1.35], [-4.2, -3.2, 1.6, 2.3], [-3.1, -2.2, 2.35, 2.95]];

export const NOTICE_BOARDS = { x0: .3, x1: 5.3, y0: .95, y1: 2.1 };

/* ---------- The two ways out, and why you cannot take them ---------- */

/** The mopped floor, all the way down the arcade. Standing on it slides you back west. */
export const WET = { x0: 16.6, x1: STOA.x1, z0: STOA.z0, z1: STOA.z1, push: [-1, 0] };
export const CLEANER = { x: 19.4, z: .9 };
/** Yellow signs where the dry floor ends. turn: radians away from facing the yard.
    Both stand wholly on the wet floor: a sign is something to jump on, and from the top of one a jump goes higher. */
export const WET_SIGNS = [{ x: 17.12, z: -.15, turn: .22 }, { x: 17.12, z: 2.3, turn: -.3 }];
/** Orange seats on a beam along the arcade's north wall, .55 m each. gone: the shell that is missing. */
export const SEATS = { z: STOA.z0, d: .62, h: .84, rows: [{ x0: 17.3, x1: 19.5, gone: 2 }, { x0: 20, x1: 22.2 }] };

/* ---------- The desks of K25, stacked across the way east ---------- */

/** How many times the pile gets lower before the way is open: once for every desk that goes back to the class. */
export const STEPS = 12;
/** A desk for two and its chair, as desks.js builds them. up: how far a chair's feet stand above the top it lies on, upside down. */
export const DESK = { w: 1.2, d: .45, h: .76 }, CHAIR = { w: .4, h: .85, up: .465 };

/** Eighteen desks in three storeys, from the second pillar of the arcade to the south wall, and the chairs that go with them.
    It is a stack, so only what has nothing on it can leave: the top storey desk by desk (steps 1 to 5), then the middle one
    (6 to 11). The bottom row closes the whole way by itself, with chairs upside down on every desk, as when a floor is
    mopped: their feet are 1.22 m up, and a jump with a step reaches .88. It leaves last, all of it at once (step 12).
    pieces: [{ goes, what, x, y, z, turn, tip, lean, on }]. goes: the step that takes it away. what: a name in furniture().
    on: the height of what it rests on, which for a thing that lies upside down is not its own y.
    blocks: [{ goes, x0, x1, z0, z1, y0, y1 }], what you bump into: as wide, as low and as tall as what is really there. */
export const PILE = (() => {
  const X = 19.3, Z0 = STOA_PILLARS[1][1] + .38, { w: W, d: D, h: H } = DESK, UP = CHAIR.up, SIDE = Math.PI / 2, PITCH = W + .005;
  const pieces = [], blocks = [];
  let seed = 1998;
  const j = k => ((seed = seed * 16807 % 2147483647) / 2147483647 - .5) * k;
  const put = (goes, what, x, y, z, turn = 0, tip = 0, lean = 0, on = y) => pieces.push({ goes, what, x, y, z, turn, tip, lean, on });
  /** A chair upside down on a top at height y. Its back hangs over the edge that `turn` looks away from. */
  const up = (goes, x, y, z, turn) => put(goes, 'chair', x - .06 * Math.sin(turn), y + UP, z - .06 * Math.cos(turn), turn + j(.22), j(.06), Math.PI + j(.06), y);
  const block = (goes, x0, x1, z0, z1, y0, y1) => blocks.push({ goes, x0, x1, z0, z1, y0, y1 });
  /* The backs of the bottom row hang towards the yard, where they say «chairs» from far away. Higher up most hang
     on the far side, so that you can read what is written on the desks. */
  const far = [-1, -1, 1, -1, -1, -1, 1, -1, -1, 1, -1, -1];
  const row = (goes, x, y, z, n, backs) => { for (const s of [-1, 1]) up(goes, x, y, z + s * .3, (backs ?? far[(n * 2 + (s > 0)) % far.length]) * SIDE); };

  /* The bottom row. By the pillar one desk stands across, with its front to the arcade… */
  const zn = Z0 + D / 2, first = Z0 + D + .02 + W / 2, at = i => first + i * PITCH;
  put(STEPS, 'desk', X + .02, 0, zn, Math.PI + .03);
  up(STEPS, X - .3, H, zn, 0); up(STEPS, X + .31, H, zn, Math.PI);
  block(STEPS, X - W / 2 - .02, X + W / 2 + .04, Z0, Z0 + D + .12, 0, H + UP);
  /* …six stand end to end, and by the wall what did not fit anywhere: a stack of chairs. */
  for (let i = 0; i < 6; i++) {
    put(STEPS, i === 3 ? 'carved' : 'bare', X + j(.03), 0, at(i), SIDE + Math.PI + j(.03));
    row(STEPS, X, H, at(i), i, i === 3 ? -1 : 1);
  }
  for (let i = 0; i < 3; i++) put(STEPS, 'chair', X + .02 + j(.04), i * .31, SOUTH - .225, -SIDE + j(.2));
  block(STEPS, X - .33, X + .29, Z0 + D, SOUTH, 0, H + UP);
  block(STEPS, X - .25, X + .27, SOUTH - .46, SOUTH, 0, CHAIR.h + .62);

  /* The middle storey: a desk on every desk, astride the chairs, with chairs of its own. */
  for (let i = 0; i < 6; i++) {
    const goes = 6 + i;
    put(goes, i === 1 || i === 4 ? 'desk' : 'bare', X + j(.04), H, at(i) + j(.02), SIDE + (i === 4 ? 0 : Math.PI) + j(.05));
    row(goes, X, H * 2, at(i), i + 3);
    block(goes, X - .33, X + .29, at(i) - W / 2, at(i) + W / 2, H + UP, H * 2 + UP);
  }

  /* The top storey: five more, each over the place where two meet, like bricks. No two the same way. */
  for (let i = 0; i < 5; i++) {
    const goes = 1 + i, z = at(i) + PITCH / 2, ground = H * 2, lie = ground + UP;
    let top, wide = .33;
    if (i === 1) {
      /* on its back, on the feet of the chairs under it, with a chair sitting in it as in a basket */
      put(goes, 'bare', X + j(.04), lie + H, z, SIDE + .09, j(.03), Math.PI + j(.03), lie);
      put(goes, 'chair', X + .03, lie + .05, z - .1, -SIDE - .4);
      top = lie + .05 + CHAIR.h;
    } else if (i === 3) {
      /* the same, but across, so that both ends hang in the air */
      put(goes, 'desk', X + .05, lie + H, z, .16, j(.03), Math.PI + .02, lie);
      put(goes, 'chair', X - .12, lie + .05, z, 2.2);
      top = lie + .05 + CHAIR.h; wide = W / 2 + .1;
    } else {
      put(goes, i === 2 ? 'desk' : 'bare', X + j(.04), ground, z, SIDE + Math.PI + (i - 2) * .05);
      if (i === 2) {
        /* in the middle, on top of everything, somebody's seat: to admire the work */
        put(goes, 'chair', X + .02, ground + H, z - .08, -SIDE + .35);
        up(goes, X, ground + H, z + .36, SIDE);
        top = ground + H + CHAIR.h;
      } else { row(goes, X, ground + H, z, i + 1); top = ground + H + UP; }
    }
    block(goes, X - wide, X + wide, z - W / 2, z + W / 2, lie, top);
  }
  return { x: X, x0: X - .33, x1: X + .29, z0: Z0, z1: SOUTH, low: H + UP, top: H * 3 + CHAIR.h, pieces, blocks };
})();

/** Where the pile stands, for whoever only needs to find it. */
export const DESKS = [{ x0: PILE.x0, x1: PILE.x1, z0: PILE.z0, z1: PILE.z1, h: PILE.top }];

/** Behind the desks: a small court, shut in by iron. A railing between two pillars of the arcade, and across the way
    a gate with two leaves between stone posts, for whatever the story puts on the other side (doors.js draws them).
    x: the line of the gate. z0, z1: its two leaves together. from, to: the whole line, railings included.
    bay: the railing along the arcade, between its second and third pillar. */
export const GATE = {
  x: STOA_PILLARS[2][0], z0: 6.4, z1: 9.5, h: 2.5, post: .46, from: STOA_PILLARS[2][1] + .35, to: SOUTH,
  bay: { x0: STOA_PILLARS[1][0] + .35, x1: STOA_PILLARS[2][0] - .35, z: STOA_PILLARS[1][1] + .12 }
};

/** Where Γιαγιά sits: on the kerb of the bed with the big trees, near its corner by the place where the game starts, with her
    legs over its west edge. yaw: where she faces, a little towards whoever starts. wool, bag: her basket on one side of her and the
    player's bag on the other, on the same kerb. The points are worked out from the corner of the bed, so they move with it. */
export const GRANNY = (() => {
  const [[bx, bz], [ax, az]] = PLANTERS.find(p => p.id === 'middle').points.slice(2), l = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / l, ez = (bz - az) / l;
  /* along: metres from the corner down the west edge. in: metres into the bed. */
  const on = (along, into) => ({ x: ax + ex * along + ez * into, z: az + ez * along - ex * into });
  return { ...on(.95, .27), yaw: Math.atan2(-ez, ex) - .2, r: .42, h: 1.3, wool: on(.28, .3), bag: on(1.62, .24) };
})();

/* ---------- Where you start ---------- */

/** From here you see the lit door of K25 on the left, the guard of the arcade ahead and Hymettus over the roofs.
    yaw: where the pigeon faces. look: where the camera looks when the game begins. */
export const SPAWN = { x: -4.6, z: 1.4, yaw: 1.45, look: 2.02 };

/* ---------- Collision ---------- */

/** How far the white bands, the sills and the door plates stand out from a wall. The camera stays .25 from the wall:
    close enough to rise above a pigeon that leans on it, far enough for the lens to clear the ledges up to 21:9. */
export const LEDGE = .12;
const wall = (x0, x1, z0, z1, y0 = 0, y1 = ROOF) => box(x0, x1, z0, z1, y0, y1, { tag: 'wall', keep: .05 });
const k25 = door('k25'), HALF = k25.w / 2;

export const solids = [
  /* Buildings. The K25 doorway is a real hole, one metre deep. */
  wall(-24, k25.x - HALF, NORTH - 4, NORTH), wall(k25.x + HALF, 44, NORTH - 4, NORTH),
  wall(k25.x - HALF, k25.x + HALF, NORTH - 4, NORTH - 1), wall(k25.x - HALF, k25.x + HALF, NORTH - 1, NORTH, k25.h),
  /* The camera does not back into that hole while you stand outside: it would see the door from behind. */
  box(k25.x - HALF, k25.x + HALF, NORTH - 1, NORTH, 0, k25.h, { tag: 'doorway', veil: true }),
  wall(WEST - 9, WEST, NORTH, PASSAGE.z0), wall(WEST - 9, WEST, PASSAGE.z1, SOUTH + 4),
  wall(WEST - 9, WEST, PASSAGE.z0, PASSAGE.z1, PASSAGE.top),
  box(WEST, WEST + CANOPY.out, CANOPY.z0, CANOPY.z1, CANOPY.y0, CANOPY.y1, { tag: 'canopy' }),
  wall(-24, 44, SOUTH, SOUTH + 4),
  wall(EAST, 44, NORTH, STOA.z0, 0, ROOF_EAST), wall(EAST, STOA.x1, STOA.z0, STOA.z1, STOA.top, ROOF_EAST),
  ...PILLARS.map(({ side, a, b }) => side === 'N' ? wall(a, b, NORTH, NORTH + PILLAR_DEPTH) : side === 'S' ? wall(a, b, SOUTH - PILLAR_DEPTH, SOUTH) : wall(WEST, WEST + PILLAR_DEPTH, a, b)),
  /* Two more pillars of the south building (buildings.js puts them there): one by the desks, and one behind the gate,
     where nobody walks but the camera can look back from. */
  ...[[16.6, 17.3], [25.2, 25.9]].map(([a, b]) => wall(a, b, SOUTH - PILLAR_DEPTH, SOUTH)),
  ...STOA_PILLARS.map(([x, z]) => box(x - .35, x + .35, z - .35, z + .35, 0, STOA.top, { tag: 'pillar' })),
  /* The beam at every pillar hangs so low that the camera could sit inside it. Nobody can touch it. */
  ...STOA_PILLARS.map(([x, z]) => box(x - .22, x + .22, STOA.z0, z, STOA.top - BEAM, STOA.top, { tag: 'beam' })),

  /* Ground you can stand on */
  box(-12.2, EAST, NORTH, -8.6, 0, PAVEMENT, { tag: 'pavement', surface: 'tile' }),
  /* The pavement runs on into the doorway of K25, so nobody steps down into it. */
  box(k25.x - HALF, k25.x + HALF, NORTH - 1, NORTH, 0, PAVEMENT, { tag: 'pavement', surface: 'tile' }),
  ...PLANTERS.map(p => poly(p.points, 0, KERB, { tag: 'planter', surface: 'soil', cam: false })),

  /* Things */
  ...TREES.map(t => circle(t.x, t.z, t.r, 0, t.kind === 'shrub' ? t.h : 3, { tag: 'tree', cam: false })),
  ...VANS.map(v => turned(v.x, v.z, v.w ?? VAN.w, v.d ?? VAN.d, v.angle, 0, v.h ?? VAN.h, { tag: 'van', barrier: v.id === 'driver' ? 'van' : undefined, note: v.id === 'parked' ? 'parked' : undefined })),
  poly([[WEST + .1, PASSAGE.z0], [WEST + .1, 4.72], [-17.2, 4.2], [-17.2, PASSAGE.z0]], 0, 1.2, { tag: 'moped', barrier: 'van', cam: false }),
  /* The far side of the van. Only something that got past the van could touch it. */
  box(-20.5, -19.5, PASSAGE.z0, PASSAGE.z1, 0, PASSAGE.top, { tag: 'backstop', cam: false }),
  ...SIGNS.map(s => circle(s.x, s.z, .07, 0, 2.6, { tag: 'sign', cam: false })),
  ...BINS.map(b => circle(b.x, b.z, .32, 0, .95, { tag: 'bin', cam: false })),
  circle(GRANNY.x, GRANNY.z, GRANNY.r, 0, GRANNY.h, { tag: 'granny', cam: false }),
  ...BOLLARDS.map(b => circle(b.x, b.z, .1, 0, 1, { tag: 'bollard', cam: false })),
  ...COOLERS.map(([a, b, y0, y1]) => box(EAST - .42, EAST, a, b, y0, y1, { tag: 'cooler', cam: false })),
  box(NOTICE_BOARDS.x0, NOTICE_BOARDS.x1, SOUTH - .12, SOUTH, NOTICE_BOARDS.y0, NOTICE_BOARDS.y1, { tag: 'board', cam: false }),

  /* Barriers */
  circle(CLEANER.x, CLEANER.z, .5, 0, 1.8, { tag: 'cleaner', barrier: 'cleaner', cam: false }),
  ...WET_SIGNS.map(s => circle(s.x, s.z, .2, 0, .7, { tag: 'wetsign', barrier: 'cleaner', cam: false })),
  ...SEATS.rows.map(r => box(r.x0, r.x1, SEATS.z, SEATS.z + SEATS.d, 0, SEATS.h, { tag: 'seat', cam: false })),
  /* Never reached: the wet floor sends you back long before. A backstop in case it does not. */
  box(STOA.x1 - 1, STOA.x1, STOA.z0, STOA.z1, 0, STOA.top, { tag: 'backstop', cam: false }),
  /* The iron round the court behind the desks. Nobody is near it until the desks have gone. */
  box(GATE.x - .1, GATE.x + .1, GATE.from, GATE.to, 0, GATE.h, { tag: 'gate', barrier: 'gate' }),
  box(GATE.bay.x0, GATE.bay.x1, GATE.bay.z - .1, GATE.bay.z + .1, 0, GATE.h, { tag: 'gate', barrier: 'gate' })
];
const FIXED = solids.length;
const stacked = step => PILE.blocks.filter(b => b.goes > step).map(b => box(b.x0, b.x1, b.z0, b.z1, b.y0, b.y1, { tag: 'desks', barrier: 'desks' }));
solids.push(...stacked(0));

/** What the feet are on, for footstep sounds. */
function surface(floor, x, z) {
  if (floor?.surface) return floor.surface;
  if (x > WET.x0 - .4 && z < WET.z1) return 'wet';
  if (Math.abs(z - DRAIN.z) < DRAIN.w / 2 + .1 && x > DRAIN.x0 && x < DRAIN.x1) return 'metal';
  return z > 8.4 || x > 10.8 ? 'tile' : 'stone';
}

/* South of the arcade the floor is dry: the film ends on the line of the pillars. */
const slide = (x, z) => x > WET.x0 && x < WET.x1 && z > WET.z0 - .5 && z < WET.z1 ? WET.push : null;

export const world = { solids, surface, slide };

/** How much of the class is back at its desks (0 to 1) → the step of the pile. A twelfth each, and the way opens only at 1. */
export const stepOf = share => share >= 1 ? STEPS : Math.max(0, Math.min(STEPS - 1, Math.floor((share || 0) * STEPS + 1e-6)));

/** The yard after `step` desks have gone back (0 to STEPS): takes their blocks out of the way. Returns the world. */
export function stack(step) {
  /* Only the desks: characters who stand in the yard are on this list too. */
  for (let i = solids.length; i--;) if (solids[i].tag === 'desks') solids.splice(i, 1);
  solids.push(...stacked(step));
  world.grid = null;
  return world;
}

/** Granny has left for the village: nothing solid is on the kerb any more. */
export function unseat() { const i = solids.findIndex(s => s.tag === 'granny'); if (i >= 0) { solids.splice(i, 1); world.grid = null; } }

/** The same yard at any step, without touching the one that is being played. For the tests. */
export const worldAt = step => ({ solids: [...solids.slice(0, FIXED), ...stacked(step)], surface, slide });

/** Is this a place where nobody should ever be? p: { x, y, z } of somebody's feet. Until the last step the way east ends
    at the desks, after it at the gate. In the arcade nobody gets past the second pillar: the floor brings them back. */
export function outside(p, step = 0) {
  const open = step >= STEPS;
  if (p.x < WEST || p.z > SOUTH || p.y < -.01 || p.y > 2) return true;
  if (p.z < NORTH) return p.z < NORTH - 1 || Math.abs(p.x - k25.x) > HALF;
  if (p.x <= EAST) return false;
  if (p.z < STOA.z0) return true;
  if (p.z < STOA.z1 - .35) return p.x > STOA_PILLARS[1][0] + .35;
  return p.x > (open ? GATE.x : PILE.x);
}

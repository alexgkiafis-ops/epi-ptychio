/* Where the two doors of the amphitheatre are in the yard (door.js draws them). Numbers only, so that the yard and the tests can ask.
     UPPER, LOWER    { x, z, h }: the middle of each threshold, on the south wall, and how high the door is
     back(door)      where one stands who has come out of 'up' or 'down': { x, z, yaw }, with the yard before him and room for the camera behind */
import { SOUTH } from '../../../world/layout.js';

export const UPPER = { x: 13.3, z: SOUTH, h: 2.4 }, LOWER = { x: 21.4, z: SOUTH, h: 2.4 };
export const back = door => door === 'down' ? { x: 20.6, z: 9.6, yaw: -Math.PI / 2 + .1 } : { x: 12.4, z: 10, yaw: -Math.PI / 2 - .12 };

/* Where tools/fps.mjs stands in each place: the heaviest standpoints that `node tools/fps.mjs --look <place>` has found there, and those one
   sees most. x, z, y in metres of the place (y: 0 if missing), yaw: where the camera looks, 0 south, 90 east, 180 north, 270 west, pitch: down.
   A place that is not here is measured where one arrives. The first of the yard is the ruler: everything else is said in multiples of it. */
export const RULER = { name: 'αρχή', x: -4.6, z: 1.4, yaw: 116, pitch: 9 };
export const VIEWS = {
  yard: [RULER, { name: 'θρανία και στοά', x: 9, z: 2, yaw: 90, pitch: 6 }, { name: 'όλη η αυλή από τη γωνία', x: -13, z: 10.5, yaw: 135, pitch: 6 }, { name: 'πόρτα της Κ25', x: 5, z: -4, yaw: 180, pitch: 6 }]
};
/* Where one goes on from there, for tools/fps.mjs --move. ride: the id of land/ride.js, else on foot. */
export const WAYS = {
  'k25/coast': [{ to: 'k25/plain' }], 'k25/plain': [{ to: 'k25/coast' }, { to: 'k25/mountain', ride: 'train' }], 'k25/mountain': [{ to: 'k25/plateau', ride: 'cable' }],
  'k25/plateau': [{ to: 'k25/tower' }], 'k25/tower': [{ to: 'k25/coast', ride: 'boat' }]
};

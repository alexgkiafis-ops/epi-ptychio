/* Behind the big clock, on the ledge where nobody has a reason to go: a notice of the authorities on the wall of the tower, and where its stamp should be an angry face. The words are the user's own
   (27/12/2026, «behind the clock on a wall leave an easter egg»). It is there for whoever has walked round the tower, and drawn only for him.
     createNotice(game) → { show(y) }     y: how high he stands */
export const NOTICE = 'Το να κάνεις vibe code\nένα παιχνίδι δεν συνάδει με\nτην ιδιότητα του φοιτητή ΕΚΠΑ.';
/* Over his head, so that he never stands before the words: on the ledge the lens is always right behind him. */
const W = 4.86, H = 1.44, INK = '#241729', RED = '#c22f27', PAPER = '#fff3d9', WALL = { x: 0, y: 39.72, z: -34.2 };

/** The angry face, as a stamp puts it on paper: one ink, a little askew. */
function face(p, x, y, r) {
  const turn = -.16, c = Math.cos(turn), s = Math.sin(turn), at = (u, v) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r], o = { line: r * .15, ink: RED };
  p.ring(x, y, r, { line: r * .13, ink: RED }); p.ring(x, y, r * .82, { line: r * .035, ink: RED });
  for (const k of [-1, 1]) { p.line([at(k * .56, -.44), at(k * .13, -.17)], o); const [a, b] = at(k * .33, .03); p.ring(a, b, r * .1, { line: r * .02, ink: RED, fill: RED }); }   /* brows that meet over the beak, and two hard little eyes */
  p.line([[-.42, .53], [-.27, .39], [-.09, .33], [.09, .33], [.27, .39], [.42, .53]].map(q => at(...q)), o);
}
export function createNotice(game) {
  const sign = game.writing({ at: WALL, face: Math.PI, w: W, h: H, fine: 120, ground: PAPER, same: 'notice behind the clock', draw(p) {
    p.box(.05, .05, W - .1, H - .1, { line: .05, ink: INK }); p.box(.13, .13, W - .26, H - .26, { line: .018, ink: INK });
    NOTICE.split('\n').forEach((l, i) => p.text(l, .3, .37 + i * .35, { size: .37, ink: INK, align: 'left', wide: 3.3 }));
    for (const [x, y] of [[.09, .09], [W - .09, .09], [.09, H - .09], [W - .09, H - .09]]) p.ring(x, y, .022, { line: .01, ink: INK, fill: '#e0a93c' });
    face(p, 4.17, H / 2, .46);
  } });
  let up = null;
  return { show(y) { const yes = y > 30; if (yes !== up) sign.show(up = yes); } };
}

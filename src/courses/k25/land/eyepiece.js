/* Looking through a telescope (scope.js is the thing of brass). It stands where it stands, and from there one looks through it: nobody flies anywhere. The picture gets
   narrower, so that what is far comes near, and round it is the dark of the tube. It turns to one thing after the other: the tube clicks, one sentence says what that is,
   and E goes on. Between two things it stands back a little, so that one sees where in the land it goes. First on the hill of the village (docs/feedback.md, 26), and the
   square of Ρολογάδες has the same one. A step away or a jump closes the tube even while it turns.
     createEyepiece(game, { rim, scope, side, blinks })
       rim(g, w, h, y, open)     paints the end of the tube on the canvas g, w × h dots: all of it but a circle of `open` dots round (w / 2, h · y). Every place has its own
       scope(there)              the telescope itself is not there while one looks through it, where the eye is inside it. Without: it stays
       side                      the round end on a phone on its side, as round() gives it. Without: SIDE, over the words, which lie along the bottom there (ui/play.css, data-framed)
       blinks                    he stands with the eye end between him and the place he looks from, and on the way there and back the lens would go through his head and whatever he
                                 carries. So the end of the tube closes, the lens is there at once, and it opens again. Without: the lens goes there
     .look(s, eye, sights, at)   inside a scene s. eye: from where one looks. at: where the tube clicks, the eye itself if nothing is said
                                 sights: [{ at: { x, y, z }, span: [under, over], text }] the thing goes from so many metres under that point to so many over it, and is
                                 brought as near as fits. text: what is thought then, or a function that says it
     .round()                    the round end of the tube: its middle, its radius, and from where to where nothing is written over it, in parts of the height of the picture
     .narrow(near, shut)         near: how many times nearer things are. shut: 0 the whole picture … 1 only what the tube leaves of it … 2 nothing but the dark
     .shut                       0 … 2, as it is now       .fit()   in update(): the window has changed while one looks */
import { pixel } from '../../../engine/ink.js';

const soft = k => k * k * (3 - 2 * k);
/* On a phone on its side the words are large, and their box begins at .775 of the height: the round end is smaller there and stands higher, between the dark line at the top and that box. */
const SIDE = { y: .44, r: .32, from: .142, to: .738 };
const CLOSE = .32, OPEN = .55;   /* seconds, for whoever blinks */
export function createEyepiece(game, { rim, scope = null, side = SIDE, blinks = false }) {
  const sight = { near: 1, shut: 0 }; let tube = null, width, height;
  /* With keys the words lie over its lower edge, and never over the thing. On a phone held upright they stand above it. */
  const round = () => { const { width: w, height: h } = game.view, r = Math.min(.37, .46 * w / h); return w > h && document.getElementById('ui').dataset.hands === 'touch' ? side : { y: .5, r, from: .5 - r * .93, to: Math.min(.77, .5 + r * .93) }; };
  function narrow(near, shut) {
    const { camera, width: w, height: h } = game.view;
    Object.assign(sight, { near, shut }); scope?.(shut < .35); camera.zoom = near; camera.updateProjectionMatrix(); pixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / h / near;   /* the black lines stay as thin as they are */
    if (!shut) return void tube?.remove();
    if (!tube) { tube = document.createElement('canvas'); tube.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;image-rendering:pixelated'; }
    const view = document.getElementById('view'), { y, r } = round();
    if (!tube.isConnected) view.after(tube);
    width = game.view.cssWidth; height = game.view.cssHeight; tube.width = w; tube.height = h; tube.style.width = view.style.width; tube.style.height = view.style.height;
    rim(tube.getContext('2d'), w, h, y, shut > 1 ? r * h * (2 - shut) : r * h + (Math.hypot(w, h) * .6 - r * h) * (1 - shut));
  }
  async function look(s, eye, sights, at = eye) {
    const { camera } = game.view;
    const turn = (zoom, shut) => { if (!s.left) narrow(zoom, shut); };
    s.picture?.(() => narrow(1, 0));
    try {
      for (const t of sights) {
        const p = t.at, [under, over] = t.span ?? [-8, 8], { from, to } = round(), was = { ...sight }, secs = was.shut ? 1.5 : 1;
        const up = over - (.5 - from) / (to - from) * (over - under), d = [p.x - eye.x, p.y + up - eye.y, p.z - eye.z], far = Math.hypot(...d), near = (to - from) * 2 * Math.tan(camera.fov * Math.PI / 360) * far / (over - under);
        game.sound('telescope', at);
        const dark = blinks && !was.shut; if (dark) await s.wait(CLOSE, k => turn(1, 2 * soft(k)));
        s.look({ from: eye, at: { x: eye.x + d[0] / far * 4, y: eye.y + d[1] / far * 4, z: eye.z + d[2] / far * 4 }, across: .5 }, { secs: dark ? 0 : secs });
        /* From one thing to the next it stands back a little, so that one sees where in the land it goes. */
        if (dark) await s.wait(OPEN, k => turn(near * (.5 + .5 * soft(k)), 2 - soft(k)));
        else await s.wait(secs, k => turn((was.near + (near - was.near) * soft(k)) * (1 - (was.shut ? .5 : 0) * Math.sin(Math.PI * k)), Math.max(was.shut, soft(k))));
        await s.say(null, typeof t.text === 'function' ? t.text() : t.text);
        if (s.left) return;
      }
      const { near } = sight;
      if (blinks) { await s.wait(CLOSE, k => turn(near * (1 - .5 * soft(k)), 1 + soft(k))); s.look(null, { secs: 0 }); return void await s.wait(OPEN, k => turn(1, 2 - 2 * soft(k))); }
      s.look(null, { secs: .8 }); await s.wait(.8, k => turn(near + (1 - near) * soft(k), 1 - soft(k)));
    } finally { narrow(1, 0); }
  }
  return { look, round, narrow, get shut() { return sight.shut; }, fit() { if (sight.shut && tube && (tube.width !== game.view.width || tube.height !== game.view.height || width !== game.view.cssWidth || height !== game.view.cssHeight)) narrow(sight.near, sight.shut); } };
}

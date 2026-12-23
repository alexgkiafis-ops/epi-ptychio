/* What touches the game: a keyboard with a mouse, or two thumbs on a phone. Both can do the same things.
     walk(right, ahead)    from now on, each −1 to 1, as the camera sees it        stop()
     turn(right, down, s)  the camera, in radians. s: what now() in page.js says
     jump()  act() (what E does)  choose(i)  key(code, secs)  press(what)  drag(what, to)
   what: a selector, a text that stands on the screen, or [x, y] in pixels.
   They are real events of the browser: whatever lies in front of a button is in the way here too, and then it says so. */
import { inspect } from 'node:util';
import { sleep } from '../../browser.mjs';

const DT = 1 / 60;
/** Something a player could not have done. The message is for whoever wrote the script. */
export class Stop extends Error {}

/** kit(name, …args): something of page.js. pass(secs): lets the game go on. */
export async function createHands({ page, phone, kit, pass }) {
  const [width, height] = await page.run('[innerWidth, innerHeight]'), x = Math.round(width / 2), y = Math.round(height / 2);

  async function find(what) {
    if (Array.isArray(what)) return { x: what[0], y: what[1], stage: true };
    const at = await kit('find', what);
    if (!at) throw new Stop(`there is nothing on the screen like ${inspect(what)}`);
    if (!at.free) throw new Stop(`${inspect(what)} cannot be pressed: ${at.over} lies over it`);
    if (!phone && !at.stage && (await kit('now')).locked) throw new Stop(`the game has caught the mouse, so a player cannot click on ${inspect(what)}. Is there a key for it?`);
    return at;
  }
  /* A key for as long as it takes to be noticed. */
  const tap = async (code, secs = DT * 2) => { await page.down(code); await pass(secs); await page.up(code); };

  if (!phone) {
    const down = new Set();
    return {
      async walk(right, ahead) {
        const a = Math.round(Math.atan2(right, ahead) / (Math.PI / 4)), want = new Set();   /* eight directions, no more */
        if (Math.abs(a) < 2) want.add('KeyW');
        if (Math.abs(a) > 2) want.add('KeyS');
        if (a > 0 && a < 4) want.add('KeyD');
        if (a < 0 && a > -4) want.add('KeyA');
        for (const k of down) if (!want.has(k)) { down.delete(k); await page.up(k); }
        for (const k of want) if (!down.has(k)) { down.add(k); await page.down(k); }
      },
      async stop() { for (const k of down) await page.up(k); down.clear(); },
      /* The game takes at most 160 pixels at a time. A caught mouse only moves, a free one drags. Letting go of a button that was
         never down puts the mouse back in the middle, and makes the browser hand over the move at once instead of with the next picture. */
      async turn(right, down, s) {
        if (s.locked && s.fresh) { await kit('centre'); await Promise.all([page.mouse('mouseMoved', x, y), page.mouse('mouseReleased', x, y)]); }
        const k = .0024 * s.turn, n = Math.max(1, Math.ceil(Math.max(Math.abs(right), Math.abs(down)) / k / 150)), dx = right / k / n, dy = down / k / n;
        for (let i = 0; i < n; i++) await Promise.all(s.locked ? [page.mouse('mouseMoved', x + dx, y + dy), page.mouse('mouseReleased', x, y)]
          : [page.mouse('mousePressed', x, y), page.mouse('mouseMoved', x + dx, y + dy, true), page.mouse('mouseReleased', x + dx, y + dy)]);
      },
      jump: () => tap('Space'), act: () => tap('KeyE'), choose: i => tap(`Digit${i + 1}`), key: tap,
      async press(what) {
        const at = await find(what);
        await Promise.all([page.mouse('mouseMoved', at.x, at.y), page.mouse('mousePressed', at.x, at.y), page.mouse('mouseReleased', at.x, at.y)]);
        await pass(DT * 2);
      },
      async drag(what, to) {
        const a = await find(what), b = await find(to);
        await page.mouse('mouseMoved', a.x, a.y); await page.mouse('mousePressed', a.x, a.y);
        for (let i = 1; i <= 8; i++) { await page.mouse('mouseMoved', a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8, true); await pass(DT); }
        await page.mouse('mouseReleased', b.x, b.y); await pass(DT * 2);
      }
    };
  }

  const { put, move, lift } = page.finger;
  let thumb = null;
  const press = async what => { const at = await find(what); await put(9, at.x, at.y); await lift(9); await pass(DT * 2); };
  const act = async () => press(await kit('talkable'));
  const buttons = { Space: () => press('button.jump'), Escape: () => press('button.halt'), KeyP: () => press('button.halt'), KeyE: act, Enter: act };
  return {
    async walk(right, ahead) {
      if (!thumb) {
        const at = await kit('stick');
        if (!at.free) throw new Stop(`a thumb cannot reach the stick: ${at.over} lies over it`);
        thumb = at; await put(1, at.x, at.y);
      }
      await move(1, thumb.x + right * 46, thumb.y - ahead * 46);
    },
    async stop() { if (thumb) { thumb = null; await lift(1); } },
    async turn(right, down, s) {
      const kx = .0068 * s.turn, ky = .0046 * s.turn, n = Math.max(1, Math.ceil(Math.max(Math.abs(right) / kx, Math.abs(down) / ky) / (width * .3)));
      const at = await kit('open', right > 0 ? .58 : .9, .35);
      if (!at) throw new Stop('a finger finds no free place on the picture to turn the camera from');
      for (let i = 0; i < n; i++) {
        await put(2, at.x, at.y);
        await move(2, at.x + 20, at.y);   /* there and back: too far to be a tap */
        await move(2, at.x + right / kx / n, at.y + down / ky / n);
        await lift(2);
      }
    },
    jump: buttons.Space, act, choose: i => press(`.ask button:nth-of-type(${i + 1})`), press,
    /** A phone has no keys. Whatever a key does must have a button, with the key written on it or known to everybody. */
    async key(code) {
      if (buttons[code]) return buttons[code]();
      const sign = code.replace(/^(Key|Digit)/, '');
      if (!await kit('keyed', sign)) throw new Stop(`a phone has no key ${sign}, and nothing on the screen can be pressed instead. If there is a button for it, p.click(…) presses it.`);
      await press(await kit('keyed', sign));
    },
    async drag(what, to) {
      const a = await find(what), b = await find(to);
      await put(9, a.x, a.y);
      for (let i = 1; i <= 8; i++) { await move(9, a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await pass(DT); }
      await lift(9); await pass(DT * 2);
    }
  };
}

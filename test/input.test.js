/* The keys and the caught mouse (src/engine/input.js). The two browsers differ in one thing that a player notices. Firefox keeps an Esc for itself while the page has the mouse, and lets the mouse go as the key comes UP,
   even if the page only caught it while the key was down. Chrome lets it go as the key goes DOWN. A mouse that got away means «pause», so whatever is shut with Esc must not catch the mouse before the key is up:
   «in firefox when I am in menu and I press esc menu closes and opens again immediately» (28/12/2026). The real Firefox does the same in tools/checks/firefox.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';

function page(kind = 'firefox') {
  const heard = { window: [], document: [], stage: [] }, on = where => ({ addEventListener: (type, f, o) => heard[where].push([type, f, !!(o?.capture ?? o)]), removeEventListener() {} });
  const tell = (where, type, e = {}) => { for (const wanted of [true, false]) for (const [t, f, capture] of [...heard[where]]) if (t === type && capture === wanted) f(e); };
  let locked = null, asked = false;
  const stage = { ...on('stage'), style: {}, matches: () => false, requestPointerLock() { asked = true; return Promise.resolve(); } };
  const free = () => { if (!locked) return; locked = null; tell('document', 'pointerlockchange'); };
  Object.assign(globalThis, on('window'), { matchMedia: () => ({ matches: false }), document: { ...on('document'), get pointerLockElement() { return locked; }, exitPointerLock: free } });
  /** The browser answers a moment later whether the page may have the mouse. */
  const moment = async () => { await Promise.resolve(); if (asked) { asked = false; if (!locked) { locked = stage; tell('document', 'pointerlockchange'); } } };
  const event = (code, more) => ({ code, key: code, target: stage, timeStamp: 0, preventDefault() {}, ...more });
  return {
    stage, tell, moment, get caught() { return !!locked; },
    async down(code, more) { const his = locked && code === 'Escape'; if (his && kind === 'chrome') free(); if (!his) tell('window', 'keydown', event(code, more)); await moment(); },
    async up(code) { const his = locked && code === 'Escape'; if (his && kind === 'firefox') free(); if (!his) tell('window', 'keyup', event(code)); await moment(); },
    async click() { const e = { pointerType: 'mouse', button: 0, clientX: 9, clientY: 9, timeStamp: 0, target: stage }; tell('window', 'pointerdown', e); tell('stage', 'pointerdown', e); await moment(); tell('window', 'pointerup', e); }
  };
}
/** The game as far as Esc is concerned: a menu, and a chat that needs the mouse free. */
async function game(kind) {
  const { createInput } = await import('../src/engine/input.js'), p = page(kind), g = { state: 'play', chat: false, menus: 0 };
  const pause = () => { if (g.state === 'play') { g.state = 'menu'; g.menus++; g.input.unlock(); } }, resume = () => { g.state = 'play'; g.input.lock(); };
  g.input = createInput(p.stage, {
    menu: pause, lost: pause, act() {}, hands() {}, jump() {}, mute() {},
    key(e) {
      if (g.chat) { if (e.code === 'Escape') { g.chat = false; g.input.free('chat', false); } return true; }
      if (g.state === 'menu' && (e.code === 'Escape' || e.code === 'KeyP')) { resume(); return true; }
    }
  }, () => g.state === 'play');
  g.input.lock(); await p.moment(); assert.ok(p.caught, 'he begins with the mouse caught');
  return Object.assign(g, { p, async press(code) { await p.down(code); await p.up(code); } });
}

test('Esc opens the menu and Esc shuts it, in both browsers, and the mouse is caught again once the key is up', async () => {
  for (const kind of ['firefox', 'chrome']) {
    const g = await game(kind); await g.press('Escape'); assert.deepEqual([g.state, g.p.caught], ['menu', false], kind);
    await g.p.down('Escape'); assert.deepEqual([g.state, g.p.caught], ['play', false], `${kind}: not while the key is down`);
    for (let i = 0; i < 5; i++) await g.p.down('Escape', { repeat: true }); assert.equal(g.state, 'play', `${kind}: however long he holds it`);
    await g.p.up('Escape'); assert.deepEqual([g.state, g.p.caught, g.menus], ['play', true, 1], `${kind}: and the menu does not come back`);
  }
});

test('whoever catches it while Esc is still down loses it in Firefox: so this page does what Firefox does', async () => {
  const g = await game('firefox'); await g.press('Escape'); await g.p.down('Escape'); g.p.stage.requestPointerLock(); await g.p.moment(); assert.ok(g.p.caught); await g.p.up('Escape'); assert.deepEqual([g.state, g.menus], ['menu', 2]);
});

test('Esc that shuts the chat brings no menu', async () => {
  const g = await game('firefox'); g.chat = true; g.input.free('chat', true); assert.ok(!g.p.caught);
  await g.p.down('Escape'); assert.ok(!g.p.caught); await g.p.up('Escape'); assert.deepEqual([g.state, g.chat, g.p.caught, g.menus], ['play', false, true, 0]);
  /* It opens again before he has let go of the key: the mouse stays free, and is caught when it shuts. */
  g.chat = true; g.input.free('chat', true); await g.p.down('Escape'); g.chat = true; g.input.free('chat', true); await g.p.up('Escape'); assert.ok(!g.p.caught); g.chat = false; g.input.free('chat', false); await g.p.moment(); assert.ok(g.p.caught);
});

test('a key that is no Esc and a press of the mouse catch it at once, also when the end of an Esc was never heard', async () => {
  const g = await game('firefox'); await g.press('Escape'); await g.p.down('KeyP'); assert.deepEqual([g.state, g.p.caught], ['play', true], 'P');
  for (const how of ['click', 'KeyP']) {
    const h = await game('firefox'); await h.press('Escape'); await h.p.down('Escape'); assert.ok(!h.p.caught);   /* …and nobody ever hears of its end */
    if (how === 'click') await h.p.click(); else { h.input.unlock(); h.state = 'menu'; await h.p.down(how); }
    assert.deepEqual([h.state, h.p.caught], ['play', true], how);
  }
});

test('nobody catches it any more once the menu is open again, or the window has gone', async () => {
  const g = await game('firefox'); await g.press('Escape'); await g.p.down('Escape'); g.input.unlock(); await g.p.up('Escape'); assert.ok(!g.p.caught, 'the game has let it go meanwhile');
  const h = await game('firefox'); await h.press('Escape'); await h.p.down('Escape'); h.p.tell('window', 'blur'); await h.p.up('Escape'); assert.ok(!h.p.caught, 'he is in another window');
});

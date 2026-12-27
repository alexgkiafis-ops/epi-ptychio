/* He plays on one of the small lines of the Κάμπος (land/rails.js) with his own feet, in the real place of kit/place.js.

     await plays(g, r, ...plan)      r: one of g.probe.S.wire.probe.yard, or five. Step by step:
       '>'      he comes to stand on the >, from wherever he was       'in'   the same at its end, from the side
       '1'      to that disc and once round it, with E. '0'…: from the left. He may come from either side        'u' 'd'   up or down at the fork before him
       'back'   one push back, held until he stands still again        'on'   the same to the right: to the end, a fork, or a disc where he is asked for a round
       'home'   E beside the end, as soon as it is offered             'read' E until nobody says anything
     rounds(word, disc)   ['0', '0'…] for so many */
import assert from 'node:assert/strict';

const DT = 1 / 30;
export async function plays(g, r, ...plan) {
  const held = async (x, z, until, most = 8) => { for (let t = 0; t < most; t += DT) { await g.push(x, z, DT); if (until()) return true; } return false; };
  const still = () => r.waiting || !!r.reading?.over && !r.on, at = o => r.where(o);
  for (const step of plan) {
    const h = g.hero;
    if (step === '>' || step === 'in') { const p = at(step === '>' ? { start: true } : { end: true }); g.stand(p.x, p.z, Math.PI); await g.run(.4); }
    else if (step === 'read') await g.read();
    else if (step === 'home') { assert.ok(await g.until(() => g.offered()?.endsWith('-home'), 12), 'E brings him home'); await g.act(); assert.ok(await g.until(() => r.waiting, 6)); }
    else if (step === 'u' || step === 'd') { assert.ok(r.waiting, 'he stands at a fork'); assert.ok(await held(0, step === 'u' ? -1 : 1, still)); await g.run(DT); }
    else if (step === 'on' || step === 'back') { const way = step === 'on' ? 1 : -1; assert.ok(await held(way, 0, still), `he comes to a stop: ${h.x}`); await g.run(DT); }
    else {
      const d = r.net.discs[step], p = at({ disc: d.path }), far = () => p.x - h.x; for (let k = 0; k < 9 && Math.abs(far()) > .7; k++) { await held(Math.sign(far()), 0, () => Math.abs(far()) < .7 || still()); await g.run(DT); }
      assert.ok(await g.until(() => g.offered() === r.spots[step].id, 2), `E at the disc, not ${g.offered()}`); for (let k = 0; k < 4 && !r.led; k++) { await g.act(); await g.until(() => r.led, .15); }   /* the first E may be for what somebody is saying */
      assert.ok(await g.until(() => !r.led && r.waiting, 12)); await g.run(DT);
    }
  }
}
export const rounds = (n, disc = 0) => Array(n).fill(String(disc));

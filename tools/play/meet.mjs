/* Where the pigeon and somebody else meet: he stands in grandma's only way off her bench on the hill, and in the way down; he walks into her and into Φανή and talks; and he
   stands on the pier when Φανή comes in with her boat, her shoes on its planks and clear of its nets, and leaps off it. Nobody treads on the spot, nobody is gone before his eyes, and no beak is in a face.
     tools/turn.sh node tools/play.mjs tools/play/meet.mjs <folder> [--part=bench,way,leap,faces] */
export default async p => {
  const { ok } = p, get = code => p.run(code), P = 'game.place.probe', parts = (p.options.part ?? 'bench,way,leap,faces').split(',');
  const rails = { 'locked a': true, 'locked b': true, 'open a': true, 'open b': true }, met = { seen: true, hill: 'told', met: true, pier: true, hands: 4, rails, letters: true, walked: 6, called: true };
  const coast = async m => { await get(`(async () => { const { save } = await import('/src/game/save.js'), m = save.course('k25').places['k25/coast'] ??= {}; for (const k in m) delete m[k]; Object.assign(m, ${JSON.stringify(m)}); save.keep(); })()`); await p.travel('yard'); await p.travel('k25/coast'); };
  const quiet = async () => { for (let i = 0; i < 12; i++) { await p.read(); await p.wait(.3); if (!await get(`${P}.talking`)) return; } };
  const she = n => get(`(a => ({ x: +a.x.toFixed(2), z: +a.z.toFixed(2), act: a.walking, far: +Math.hypot(a.x - game.hero.x, a.z - game.hero.z).toFixed(2) }))(${P}.${n})`);
  await p.begin(); await get(`import('/src/content/bag.js').then(m => m.takeBag(game))`);
  /** Wakes up, goes there, talks to her, and reads it to the end. → when the last line is over */
  const talk = async (x, z) => {
    await coast({}); await p.wait(6); await p.walk(0, 1, .15); await p.wait(.8); await p.go(x, z, { near: .15 }); await p.aim(80.72, 4.1); await p.wait(.2); await p.act(); await p.wait(.5); if (!await get(`${P}.talking`)) await p.use('granny');
    for (let i = 0; i < 60 && await get(`${P}.talking && game.mem.hill === 'new'`); i++) { await p.act(); await p.wait(.05); }
  };
  /** Follows her for so many seconds: the longest she stayed where she was, and the furthest she got within a tenth of one */
  const follow = async secs => { let was = await she('granny'), still = 0, rest = 0, leap = 0; for (let t = 0; t < secs; t += .1) { await p.wait(.1); const s = await she('granny'), d = Math.hypot(s.x - was.x, s.z - was.z); leap = Math.max(leap, d); still = d < .02 ? still + .1 : 0; rest = Math.max(rest, still); was = s; } return { ...was, rest: +rest.toFixed(1), leap: +leap.toFixed(2) }; };

  if (parts.includes('bench')) for (const [i, [x, z]] of [[79.65, 3.3], [79.75, 3.5], [80, 2.7], [80.3, 5.4]].entries()) {
    await talk(x, z); const s = await follow(5); if (i < 1) await p.shot('bench');
    ok(`he stands at ${x}, ${z}: she gets up and is on her way`, s.z < 1.2 && s.x > 77 && s.rest < 1.6 && s.leap < .6, JSON.stringify(s));
  }
  if (parts.includes('way')) {
    await talk(81.4, 1.7); await p.go(78.35, -5, { near: .15 }); await p.until(`${P}.granny.z < -2.5`, 14); await p.shot('ramp'); const s = await follow(8);
    ok('he stands in the middle of the first ramp: she goes round him', (s.z < -6 || s.x < 77) && s.rest < 1 && s.leap < .6, JSON.stringify(s));
  }
  /* before anything that needs the lighthouse bright: the boats come home once, and then they are there */
  if (parts.includes('leap')) {
    await coast({ ...met, at: { n: 1, text: 'light' } }); await p.wait(1); await quiet(); await p.warp(-24, -.6, 0); await get(`(() => { ${P}.room.lamp('high'); const h = ${P}.her; h.at = 'boat'; h.off = 0; ${P}.fani.pose('wave'); ${P}.fani.aboard(h.on); return 0; })()`);
    const shoes = () => get(`(f => { const b = ${P}.her.boat, V = b.position.constructor; b.updateMatrixWorld(true); f.model.root.updateMatrixWorld(true); const [l, r] = ['footL', 'footR'].map(n => b.worldToLocal(new V().setFromMatrixPosition(f.model.joints[n].matrixWorld)).y - f.model.measures.ankle), p = b.worldToLocal(new V(f.x, f.y, f.z)); return { off: ${P}.her.off, low: +Math.min(l, r).toFixed(3), nets: +Math.hypot(p.x + 1.65, p.z - .11).toFixed(2), seen: f.model.root.visible }; })(${P}.fani)`);
    let ride = 0, dry = 0, s = null; for (; ride < 60; ride++) { await p.wait(.5); s = await shoes(); if (s.off > 0) break; dry += +(s.seen && Math.abs(s.low - .682) < .03 && s.nets > 1); if (ride === 6) await p.shot('ride'); }
    ok('all the way in she stands on the planks of the boat, beside its nets', ride > 5 && dry === ride, `${dry} of ${ride} times, ${JSON.stringify(s)}`);
    let wet = 0, high = 0; for (let i = 0; i < 40 && await get(`${P}.her.at === 'boat'`); i++) { const o = await get(`({ ...${P}.her.on })`); if (o.z > 2.55 && o.z < 3.4) { wet++; high += +(o.y > .7 && o.ground === 0); if (wet === 2) await p.shot('leap'); } await p.wait(.03); }
    ok('over the water her shadow is on the water', wet > 2 && high === wet, `${high} of ${wet}`); ok('and she lands on the pier', await get(`${P}.her.at === 'quay' && Math.abs(${P}.fani.y - 1) < .05`));
  }
  if (parts.includes('faces')) {
    const into = async (who, least) => { const w = await get(`(a => ({ x: a.x, z: a.z, yaw: a.yaw }))(${P}.${who})`); await p.go(w.x + Math.sin(w.yaw) * 2, w.z + Math.cos(w.yaw) * 2, { near: .25 }); await p.aim(w.x, w.z); await p.walk(0, 1, .9); await p.wait(.2); const s = await she(who); ok(`he walks into ${who} and stands before the beak, not in it`, s.far > least && s.far < least + .1, `${s.far} m`); await p.act(); await p.wait(1); ok('  and from there he can talk', await get(`${P}.talking`)); await p.shot(`faces-${who}`); await quiet(); };
    await coast({ at: { n: 1, text: 'turnstile' }, seen: true, hill: 'told', heard: true }); await p.wait(1); await into('granny', 1.03);
    await coast({ ...met, lamp: true, at: { n: 1, text: 'tolls' } }); await p.wait(1.2); await quiet(); await into('fani', .86);
  }
};

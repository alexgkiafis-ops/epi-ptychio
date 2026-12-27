/* A play on the bare floor, with keys or one finger. Project the actual wood through the game's camera for every tap.
   STUDY_PLACES=3 STUDY_FAR=0 STUDY_CHROME=--no-sandbox tools/turn.sh node tools/play.mjs tools/play/station.mjs /tmp/train [--phone --size=390x844]
   --mess tries slips, guesses and repairs. --only=3 starts at its numbered block. --to=2 ends at the second win. */
export default async p => {
  const X = 24, Z = -12.5;
  await p.begin(); await p.travel('trials'); await p.read(); await p.warp(X,Z + 5.7,180); await p.wait(2);
  await p.until('game.place.probe.on === "station"',15);
  await p.run('window.toy = game.place.probe.all.find(t => t.line.id === "station").trial.probe,0');
  p.still = true;
  const read = () => p.run(() => [toy.part,toy.play.step,toy.pos(),toy.play.hand?.kind,game.spot?.id,toy.yard.all.map(v=>[v.kind,v.x,v.z]),toy.bubble]);
  const shot = async name => {
    console.log(name,await read()); await p.shot(name);
    if (p.phone && (name.endsWith('-arrow') || name === '06-lift' || name === '03-grip')) {
      p.ok('let go above E',await p.run(() => {
        const q = document.querySelector('[data-key="KeyQ"]')?.getBoundingClientRect();
        return q?.height > 0 && q.right <= innerWidth && q.top > 0 && q.bottom < innerHeight;
      }));
    }
  };
  const walk = async (k,t) => { await p.key('Key' + k,t); await p.wait(.2); };
  const spot = (x,z,y = .22) => p.run((x,z,y) => {
    const cam = game.view.camera, v = cam.position.clone().set(x,y,z).project(cam);
    return [Math.round((v.x + 1) * innerWidth / 2),Math.round((1 - v.y) * innerHeight / 2)];
  },X + x,Z + z,y);
  const tap = async (x,z,y,secs = .95) => { const xy = await spot(x,z,y); console.log('tap',xy); await p.click(xy); await p.wait(secs); };
  const messy = 'mess' in p.options;
  const pick = async i => {
    const z = 6.8 - i * .9;
    await p.go(X + 5.34,Z + z,{ near:.21 }); await p.wait(.2); await p.act(); await p.wait(1);
    p.ok('block ' + i,await p.run('toy.part') === i);
  };
  if (!p.options.only) {
    await p.wait(2); await shot('01-table');
    if (p.phone) { if (p.options.size === '390x844') await p.walk(1,0,1.8); else { await p.walk(1,0,.43); await p.walk(0,1,1.8); } await p.wait(1); } else { await walk('D',.43); await walk('W',1.8); }
    await shot('02-approach');
    if (p.phone) await tap(1.96,-3.6,.33,1.8); else await p.act();
    await shot('03-grip');
    if (messy) {
      if (p.phone) await tap(2,-1.4,0,.7); else await walk('S',.36);
      p.ok('before the knock the roof slips away',await p.run('!toy.play.hand'));
      await shot('a1-slip');
      if (p.phone) await tap(1.96,-3.6,.33,1.3); else { await walk('W',.45); await p.act(); }
    }
    if (p.phone) await tap(-5,-3.6,0,3.3); else await walk('A',3.3);
    await shot('04-corner'); await p.wait(2); await shot('05-shut');
    if (messy) {
      for (let n=0;n<3;n++) { if (p.phone) await tap(-5,-3.6,0,.3); else await walk('A',.15); }
      await shot('a2-knock'); await p.wait(19); await shot('a3-pull');
    }
    await p.act();
    if (p.phone) await tap(-3.04,-3.6); else { await walk('D',.18); await p.act(); }
    if (p.phone) await tap(-3,-1.7,0,1.3); else { await walk('S',.5); await p.wait(.6); }
    await shot('06-lift');
    if (messy) {
      await p.act(); await p.wait(1); await shot('a4-on-table');
      p.ok('one on the table',await p.run('toy.yard.all.some(v=>!v.rail)'));
      await pick(2);
    } else {
      if (p.phone) await tap(-.64,-3.6,0,1.9); else { await walk('D',.76); await walk('W',.2); await p.act(); await p.wait(.6); }
      await shot('07-coupled');
      if (p.phone) { await tap(-.64,-3.6); await tap(-4.4,-3.6,0,1.8); } else { await p.act(); await walk('A',1.59); }
      await shot('08-hopping'); await p.wait(.95); await shot('09-everyone');
      p.ok('four pegs on the platform',await p.run('toy.play.step === "won"'));
      if (p.options.to === '1') return;
      await p.wait(2.2); await shot('09b-box'); await p.until("toy.play.step === 'ready'",8);
    }
  } else await pick(Number(p.options.only));
  const until = (code,t=16) => p.until('toy.play.' + code,t);
  const feet = async () => {
    if (await p.run('toy.pos().z > .3')) { await p.go(X + 1.05,Z - .24,{ near:.3 }); await p.wait(1); }
    if (p.phone) await tap(1.05,-1.95,0,.1);
    else await p.go(X + 1.05,Z - 1.95,{ near:.21 });
    await until(`step === 'pass'`);
    p.ok('no train before the engine',await p.run('toy.yard.all.every(v=>!v.car.visible)'));
    await p.wait(.78);
  };
  const choose = async yes => {
    if (p.phone) await tap(yes ? 0 : 2.1,-1.95,.05,.27);
    else await walk(yes ? 'A':'D',.23);
    await until(`step === 'show'`);
  };
  if (p.options.only !== '3') {
    await shot('10-feet'); await feet(); await shot('11-window');
    if (messy) {
      await until('shown === 0');
      if (p.phone) await p.walk(0,-1,.37); else await walk('S',.37);
      await until("step === 'ready'"); await p.wait(1); await shot('b1-away');
      for (const yes of [true,false]) {
        await feet(); await until('shown === 1'); await choose(yes); await p.act();
        await until("step === 'line'"); await shot(yes ? 'b2-guess' : 'b3-wrong');
        await until("step === 'ready'"); await p.wait(1);
        p.ok('same round',await p.run('toy.play.round === 0'));
      }
      await pick(3);
    } else {
      for (const [i,name] of ['engine','coach','stones','stones-again','empty'].entries()) {
        await until('shown === ' + i); await p.wait(.2); await shot((i + 12) + '-' + name);
        p.ok('only one vehicle',await p.run('toy.yard.all.filter(v=>v.car.visible).length') === Number(i < 4));
      }
      await choose(true); await p.wait(1); await shot('17-green'); await until(`step === 'line'`); await shot('18-off');
      await until(`step === 'ready'`); await p.wait(1); await feet();
      for (let i=0;i<4;i++) { await until('shown === ' + i); await p.wait(.2); await shot((19+i) + '-second');
        p.ok('one at the second slit',await p.run('toy.yard.all.filter(v=>v.car.visible).length === 1'));
      }
      await choose(false); await p.wait(1); await shot('23-red'); await until(`step === 'line'`); await shot('24-behind');
      await until(`step === 'won'`); await shot('25-slit-won');

      if (p.options.to === '2') return;
      await p.wait(2);
    }
  }
  await until(`step === 'talk'`,12); await p.wait(4); await shot('26-memory'); await p.act(); await p.wait(4); await shot('26b-light'); await p.read();
  await until(`step === 'start'`,20); await p.wait(1); await shot('27-start');
  const disc = async i => {
    const pt = await p.run(i=>toy.play.D.where({ state:'p'+i }),i);
    if (p.phone) await tap(pt.x-X,pt.z-Z,.11,.4);
    else { await p.go(pt.x,pt.z,{ near:.28 }); await p.act(); }
  };
  const wait = async (step,w) => until('step === "' + step + '"' + (w === undefined ? '' : ' && toy.play.word === "' + w + '"'),45);
  const press = async () => { await p.act(); await p.wait(.12); };
  await disc(0); await wait('edit',''); await shot('28-alone'); await disc(0);
  await wait('lamp',''); await shot('29-double'); await press();
  if (messy) {
    await wait('stuck','κ'); await p.wait(1); await disc(0); await until('D.held !== null',6);
    await p.wait(.6); await p.key('KeyQ'); await p.wait(1.6); await shot('c1-let-go');
    await wait('stuck','κ'); await disc(0); await until('D.held !== null',6); await p.wait(.6); await disc(1);
    await wait('lamp','κ'); await shot('c2-wrong-red'); await wait('there','κ'); await shot('c3-passengers');
    await wait('edit','κ'); await p.wait(1); await shot('c4-repair'); await disc(1); await wait('lamp','κ'); await shot('c5-correct');
    return;
  }
  let n = 30;
  for (const [w,a,b] of [['κ',0,0],['κκπ',0,1],['πκκ',1,2],['πκκ',2,2],['κππ',1,1],['κπκπ',2,2]]) {
    await wait('stuck',w); await p.wait(.85); await shot(n++ + '-stuck-' + w);
    const left = await spot(2.4,-3.6,.24), right = await spot(3.12,-3.6,.24);
    p.ok('wagon at least 24 px long',right[0]-left[0] >= 24,JSON.stringify([left,right]));
    await disc(a); await until('D.held !== null',6); await p.wait(.46); await shot(n++ + '-arrow');
    await disc(b); await until('D.held === null',6);
    if (w === 'κκπ') { await wait('edit',w); await p.wait(.95); await shot(n++ + '-wrong-red'); await disc(1); }
    if (a !== 1 || b !== 2) {
      await wait('lamp',w); await shot(n++ + '-lamp-' + w); await press();
      if (w === 'κ') { await wait('lamp','κκ'); await shot(n++ + '-lamp-κκ'); }
    }
  }
  for (let k=0;k<4;k++) { await until('tour === ' + k + ' && toy.play.step === "lamp"',24); await shot(n++ + '-again-' + (k+1)); }
  await wait('won'); await p.wait(.8); await shot(n++ + '-all-nineteen');
  p.ok('all three circles and six arrows',await p.run('toy.play.D.laid.length === 3 && toy.play.D.machine.moves.length === 6'));
};

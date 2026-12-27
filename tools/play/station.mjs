/* A play on the bare floor, with keys or one finger. Project the actual wood through the game's camera for every tap.
   STUDY_PLACES=3 STUDY_FAR=0 STUDY_CHROME=--no-sandbox tools/turn.sh node tools/play.mjs tools/play/station.mjs /tmp/train [--phone --size=390x844]
   --mess tries slips, guesses and repairs. --only=3 starts at its numbered block. --to=2 ends at the second win. */
import { readFile } from 'node:fs/promises';

/* Check the actual screenshot. The model still knew about both rings when they disappeared under the floor.
   Look for ink along the outer rim and, after E, a second circle a little way inside. */
async function rings(p,file,double) {
  const count = await p.run(async data => {
    const im = new Image();
    im.src = 'data:image/png;base64,' + data; await im.decode();
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    canvas.width = im.width; canvas.height = im.height; ctx.drawImage(im,0,0);
    const cam = game.view.camera, v = cam.position.clone(), c = toy.play.D.where({ state:'p0' });
    function ink(r,a) {
      v.set(c.x + r * Math.cos(a),.08,c.z + r * Math.sin(a)).project(cam);
      const [red,green] = ctx.getImageData((v.x + 1) * im.width / 2,(1 - v.y) * im.height / 2,1,1).data;
      return red < 155 && green < 120;
    }
    const hits = r => Array.from({ length:64 },(_,i) => ink(r,i * Math.PI / 32)).filter(Boolean).length;
    return [1.01,.8].map(r => Math.max(...Array.from({ length:10 },(_,i) => hits(r + i * .017))));
  },(await readFile(file)).toString('base64'));
  p.ok('first circle underfoot',count[0] >= 35 && (!double || count[1] >= 32),JSON.stringify(count));
}
export default async p => {
  const X = 24, Z = -12.5;
  await p.begin(); await p.travel('trials'); await p.read(); await p.warp(X,Z + 5.7,180); await p.wait(2);
  await p.until('game.place.probe.on === "station"',15);
  await p.run('window.toy = game.place.probe.all.find(t => t.line.id === "station").trial.probe,0');
  p.still = true;
  const read = () => p.run(() => [toy.part,toy.play.step,toy.pos(),toy.play.hand?.kind,game.spot?.id,toy.yard.all.map(v=>[v.kind,v.x,v.z]),toy.bubble]);
  const shot = async name => {
    console.log(name,await read()); const file = await p.shot(name);
    if (name === '28-alone' || name === '30-stuck-κ') await rings(p,file,name !== '28-alone');
    const call = await p.run(() => {
      if (!toy.bubble) return;
      const maker = game.place.probe.maker, cam = game.view.camera, v = cam.position.clone().set(maker.x,maker.y + maker.tall,maker.z).project(cam);
      const span = [...document.querySelectorAll('.label.speech:not(.off)>span')].find(o => o.textContent === toy.bubble);
      if (!span) return { visible:false };
      const b = span.getBoundingClientRect(), x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2;
      const px = innerHeight / 2 * cam.projectionMatrix.elements[5] / cam.position.distanceTo(v.unproject(cam));
      const dy = span.parentElement.classList.contains('down') ? b.top - 8 : b.bottom + 8;
      return { visible:b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight,
        distance:Math.hypot((b.left + b.right) / 2 - x,dy - y) / px };
    });
    if (call) p.ok('call at maker ' + name,call.visible && call.distance <= .9,JSON.stringify(call));
    if (p.phone && (/^\d+-arrow$/.test(name) || name === 'c7-lift')) {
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
    const x = await p.run(n => game.place.spots.find(s => s.id === 'station-' + n).x,i);
    await p.go(x,Z + 4.3,{ near:.22 }); await p.wait(.25);
    await p.go(x,Z + 5.29,{ near:.1 }); await p.wait(.21); await p.use('station-' + i); await p.wait(1);
    p.ok('block ' + i,await p.run('toy.part') === i);
  };
  if (!p.options.only) {
    await p.until('!game.place.probe.maker.walking',14); await p.wait(.15); await shot('01-table');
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
    if (messy) {
      if (p.phone) await tap(.35,-3.6,0,1.3); else await walk('A',.6);
      await p.wait(2.6); await shot('a1-short'); p.ok('short push',await p.run('toy.bubble.includes("κι άλλο")'));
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
        await feet();
        if (!yes) { await until('shown === 4'); await p.act(); await until('shown === 0'); await shot('b2-replay'); }
        await choose(yes); if (yes) await p.act();
        await until("step === 'line'"); await shot(yes ? 'b2-guess' : 'b3-wrong');
        await until("step === 'ready'"); await p.wait(1);
        p.ok('same round',await p.run('toy.play.round === 0'));
      }
      await pick(3);
    } else {
      for (const [i,name] of ['engine','coach','stones','stones-again','empty'].entries()) {
        await until('shown === ' + i); await p.wait(.2); await shot((i + 12) + '-' + name);
        if (i === 3) {
          const px = await p.run(() => {
            const cam = game.view.camera, bead = toy.yard.tail;
            const proj = x => bead.localToWorld(cam.position.clone().set(.28 + x,.69,.14)).project(cam).x;
            return (proj(.069) - proj(-.069)) * innerWidth / 2;
          });
          console.log('red light px',px); p.ok('last wagon',px >= 6);
        }
        p.ok('only one vehicle',await p.run('toy.yard.all.filter(v=>v.car.visible).length') === Number(i < 4));
      }
      await choose(true); await p.wait(1); await shot('17-green'); await until(`step === 'line'`); await shot('18-off');
      await until(`step === 'ready'`); await p.wait(1); await feet();
      for (let i=0;i<4;i++) { await until('shown === ' + i); await p.wait(.2); await shot((19+i) + '-second');
        p.ok('one at the second slit',await p.run('toy.yard.all.filter(v=>v.car.visible).length === 1'));
      }
      await choose(false); await p.wait(1); await shot('23-red'); await until(`step === 'line'`); await shot('24-behind');
      for (const [j,yes] of [[2,false],[4,true]]) {
        await until("step === 'ready'"); await p.wait(1); await feet();
        for (let k=0;k<=j;k++) { await until('shown === ' + k); await p.wait(.16); await shot('24-' + j + '-' + k); }
        await choose(yes); await p.wait(1); await shot('24-' + j + '-in'); await until("step === 'line'"); await shot('24-' + j + '-line');
      }
      await until(`step === 'won'`); await shot('25-slit-won');

      if (p.options.to === '2') return;
      await p.wait(2);
    }
  }
  await until(`step === 'talk'`,12); await p.wait(4); await shot('26-memory'); if (!messy && !p.options.only) { await p.act(); await p.wait(4); await shot('26b-light'); } await p.read();
  await until(`step === 'start'`,20); await p.wait(1); await shot('27-start');
  const disc = async i => {
    const pt = await p.run(i=>toy.play.D.where({ state:'p'+i }),i);
    if (p.phone) await tap(pt.x-X,pt.z-Z,.11,.075);
    else { await p.go(pt.x,pt.z,{ near:.28 }); await p.act(); }
  };
  const wait = async (step,w) => until('step === "' + step + '"' + (w === undefined ? '' : ' && toy.play.word === "' + w + '"'),45);
  const press = async () => { await p.act(); await p.wait(.12); };
  await disc(0);
  if (!p.phone) { await p.down('KeyE'); await wait('edit',''); await p.wait(.9);
    p.ok('held E cannot change the ring',await p.run('!game.spot && !toy.play.D.finals.length')); await p.up('KeyE');
  } else await wait('edit','');
  await p.wait(.8); await shot('28-alone'); await disc(0);
  await wait('lamp',''); await shot('29-double');
  if (messy) {
    await wait('stuck','κ'); await p.wait(1); await disc(0); await until('D.held !== null',6);
    await p.wait(.6); await p.key('KeyQ'); await p.wait(1.6); await shot('c1-let-go');
    await wait('stuck','κ'); await disc(0); await until('D.held !== null',6); await p.wait(.6); await disc(1);
    await wait('lamp','κ'); await shot('c2-wrong-red'); await wait('there','κ'); await shot('c3-passengers');
    await wait('edit','κ'); await p.wait(1); await shot('c4-repair'); await disc(1); await wait('lamp','κ'); await shot('c5-correct');
    for (const [w,a,b] of [['κκ',1,0],['κκπ',0,0]]) {
      await wait('stuck',w); await p.wait(.85); await disc(a); await until('D.held !== null',6); await p.wait(.4);
      await disc(b); await until('D.held === null',6);
    }
    await wait('edit','πκκ'); await p.wait(.92); await shot('c6-red-arrow');
    const before = await p.run('toy.play.D.text()');
    await disc(0); await until('D.held !== null',6); await p.wait(.5); await shot('c7-lift');
    await p.key('KeyQ'); await p.wait(.6); await shot('c8-back');
    p.ok('Q restores the wrong turn',await p.run('toy.play.D.text()') === before);
    await disc(0); await until('D.held !== null',6); await p.wait(.4); await disc(2);
    await wait('stuck','πκκ'); await p.wait(.9); await shot('c9-onward');
    return;
  }
  let n = 30;
  for (const [w,a,b] of [['κ',0,0],['κκπ',0,1],['πκκ',1,2],['πκκ',2,2],['κππ',1,1],['κπκπ',2,2]]) {
    await wait('stuck',w); await p.wait(.85); await shot(n++ + '-stuck-' + w);
    const left = await spot(2.4,-3.6,.24), right = await spot(3.12,-3.6,.24);
    console.log('wagon px',right[0]-left[0]); p.ok('wagon at least 24 px long',right[0]-left[0] >= 24,JSON.stringify([left,right]));
    await disc(a); await until('D.held !== null',6); await p.wait(.46); await shot(n++ + '-arrow');
    await disc(b); await until('D.held === null',6);
    if (w === 'κκπ') { await wait('edit',w); await p.wait(.95); await shot(n++ + '-wrong-red'); await disc(1); }
    if (a !== 1 || b !== 2) {
      await wait('lamp',w); await shot(n++ + '-lamp-' + w); if (await p.run('game.spot?.id === "station-fast"')) await press();
      if (w === 'κ') { await wait('lamp','κκ'); await shot(n++ + '-lamp-κκ'); }
    }
  }
  for (let k=0;k<4;k++) { await until('tour === ' + k + ' && toy.play.step === "lamp"',24); await shot(n++ + '-again-' + (k+1)); }
  await wait('end'); await p.wait(.8); await shot(n++ + '-all-nineteen');
  await wait('open'); await p.wait(.5); await shot(n++ + '-opening');
  await wait('box'); await p.wait(.91); await shot(n++ + '-yours');
  const use = async (x,z) => {
    if (p.phone) await tap(x,z,.3,.2);
    else { await p.go(X + x,Z + z + .78,{ near:.18 }); await p.wait(.12); await p.act(); }
    await until("step !== 'box'",8);
  };
  for (const [x,label] of [[4.25,'stones'],[2.55,'people'],[2.64,'uncouple']]) {
    await use(x,x === 2.64 ? -3.6 : -1.9); await wait('box'); await shot(n++ + '-' + label);
    if (x === 4.25) continue;
    await use(1.84,-3.6); await wait('lamp'); await shot(n++ + '-show');
    await wait('box'); await p.wait(.8);
  }
  p.ok('all three circles and six arrows',await p.run('toy.play.D.laid.length === 3 && toy.play.D.machine.moves.length === 6'));
};

/* A play on the bare floor, with keys or one finger. Project the actual wood through the game's camera for every tap.
   STUDY_PLACES=3 STUDY_FAR=0 STUDY_CHROME=--no-sandbox tools/turn.sh node tools/play.mjs tools/play/station.mjs /tmp/train [--phone --size=390x844]
   --again makes the same mistakes three times. --mess tries slips, guesses and repairs. --aside visits the log and the backs of the boards.
   --only=3 starts at its numbered block. --to=2 ends at the second win, --to=light at the first flight.
   --bumper starts a push without E. */
import { AGAIN, CALL, SIGNS, TASK, TALLY } from '../../src/trials/station/words.js';
import { BOX, admits } from '../../src/trials/station/line.js';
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
    return [.87,.69].map(r => Math.max(...Array.from({ length:10 },(_,i) => hits(r + i * .017))));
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
    if (name.startsWith('count-')) {
      const n = Number(name.split('-')[1]), w = BOX[n-1], text = TALLY(n,BOX.length,w,admits(w));
      p.ok('nameplate ' + name,await p.run(text => [...document.querySelectorAll('.label.slate:not(.off)>span')].some(s => {
        const b = s.getBoundingClientRect();
        return b.left >= 0 && b.right <= innerWidth && s.textContent === text;
      }),text));
      if (n) p.ok('train matches the count',await p.run("toy.yard.all.map(v=>v.kind).join('')") === 'Ε'+w);
    }
    const layout = await p.run(() => {
      const shown = el => el && el.offsetHeight && getComputedStyle(el).visibility !== 'hidden';
      const root = document.querySelector('#ui'), task = root.querySelector('.goal .now p');
      const issues = [], talk = root.querySelector('.talk.on');
      const rows = el => Math.round((el.clientHeight - ['paddingTop','paddingBottom'].reduce((n,k) => n + parseFloat(getComputedStyle(el)[k]),0)) / parseFloat(getComputedStyle(el).lineHeight));
      for (const el of [task,talk,...root.querySelectorAll('.label.speech:not(.off)>span')]) if (shown(el)) {
        const b = el.getBoundingClientRect();
        if (b.left < -1 || b.right > innerWidth+1 || b.top < -1 || b.bottom > innerHeight+1) issues.push('cut '+el.className);
        if (el === task && rows(el) > 3) issues.push('task '+rows(el));
        if (el.tagName === 'SPAN') {
          if (talk || rows(el)>4) issues.push('label '+rows(el));
          for (const other of root.querySelectorAll('.goal .now,.prompt.on,.jump,.stick,.halt,.log')) if (shown(other)) {
            const c = other.getBoundingClientRect();
            if (c.right>b.left && c.left<b.right && c.top<b.bottom && c.bottom>b.top) issues.push('over '+other.className);
          }
        }
      }
      const signs = [...root.querySelectorAll('.label.slate.two:not(.off)>span')];
      if (toy.part === 3 && toy.play.D.group.visible) {
        if (signs.length !== toy.play.meaning.size) issues.push('missing sign');
        const key = root.querySelector('.label.slate.dark:not(.off)>span');
        if (key) signs.push(key); else issues.push('missing letter key');
      }
      const hand = root.querySelector('.hand button');
      if (shown(hand)) {
        const b = hand.getBoundingClientRect();
        for (const other of root.querySelectorAll('.prompt.on,.jump,.stick')) if (shown(other)) {
          const c = other.getBoundingClientRect();
          if (c.right>b.left && c.left<b.right && c.top<b.bottom && c.bottom>b.top) issues.push('button over '+other.className);
        }
      }
      const boxes = [];
      for (const sign of signs) {
        const b = sign.getBoundingClientRect();
        if (b.left < -1 || b.right > innerWidth + 1 || b.top < 0 || b.bottom > innerHeight || rows(sign) > 3) issues.push('cut sign ' + sign.textContent);
        for (const r of [...boxes,...[task,talk,...root.querySelectorAll('.prompt.on,.hand button')].filter(shown).map(el => el.getBoundingClientRect())])
          if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) issues.push('overlap ' + sign.textContent);
        boxes.push(b);
      }
      return issues;
    });
    p.ok('layout ' + name,!layout.length,layout.join(', '));
    const call = await p.run(() => {
      if (!toy.bubble) return;
      const maker = game.place.probe.maker, cam = game.view.camera, v = cam.position.clone().set(maker.x,maker.y + maker.tall,maker.z).project(cam);
      const span = [...document.querySelectorAll('.label.speech:not(.off)>span')].find(o => o.textContent === toy.bubble);
      if (!span) return { visible:false };
      const b = span.getBoundingClientRect(), x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2;
      const px = innerHeight / 2 * cam.projectionMatrix.elements[5] / cam.position.distanceTo(v.unproject(cam));
      const side = innerWidth > innerHeight && document.querySelector('#ui').dataset.station === 'rail';
      const dx = side ? b.left - 8 : b.left + parseFloat(getComputedStyle(span,'::after').left);
      const dy = side ? b.top + 10 : span.parentElement.classList.contains('down') ? b.top - 8 : b.bottom + 8;
      return { visible:b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight,
        distance:Math.hypot(dx - x,dy - y) / px };
    });
    if (call) p.ok('call at maker ' + name,call.visible && call.distance <= .9,JSON.stringify(call));
    if (p.phone && (/^\d+-arrow$/.test(name) || name === 'c7-lift')) {
      p.ok('let go beside E',await p.run(() => {
        const q = document.querySelector('[data-key="KeyQ"]')?.getBoundingClientRect();
        return q?.height > 0 && q.right <= innerWidth && q.top > 0 && q.bottom < innerHeight;
      }));
    }
  };
  /* E once for the letters, once for the next page. A clock cannot tell when a player has read a line. */
  const pages = async (name,lines) => {
    for (const [i,text] of [lines].flat().entries()) {
      await p.until('game.ui.saying',38);
      await p.wait(.22);
      if (await p.run('game.ui.typing')) await p.act();
      await p.wait(.2);
      const said = await p.run(() => document.querySelector('.talk.on .text')?.textContent);
      p.ok('maker page',said?.replaceAll('\u00a0',' ') === text,said);
      await shot(name + '-' + (i+1)); await p.act(); await p.wait(.06);
    }
  };
  const walk = async (k,t) => { await p.key('Key' + k,t); await p.wait(.2); };
  const spot = (x,z,y = .22) => p.run((x,z,y) => {
    const cam = game.view.camera, v = cam.position.clone().set(x,y,z).project(cam);
    return [Math.round((v.x + 1) * innerWidth / 2),Math.round((1 - v.y) * innerHeight / 2)];
  },X + x,Z + z,y);
  const tap = async (x,z,y,secs = .95) => { const xy = await spot(x,z,y); console.log('tap',xy); await p.click(xy); await p.wait(secs); };
  const messy = 'mess' in p.options, repeat = 'again' in p.options, later = new Map(AGAIN);
  const replies = first => [first,...later.get(first)];
  const pick = async i => {
    const x = await p.run(n => game.place.spots.find(s => s.id === 'station-' + n).x,i);
    await p.go(x,Z + 4.3,{ near:.22 }); await p.wait(.25);
    await p.go(x,Z + 5.29,{ near:.1 }); await p.wait(.21); await p.use('station-' + i); await p.wait(1);
    p.ok('block ' + i,await p.run('toy.part') === i);
  };
  await pages('01-table',CALL.hello); await p.wait(.6); await shot('01-push');
  if ('bumper' in p.options) {
    await p.go(X+5.25,Z-2.1,{ near:.15 }); await p.go(X+5.14,Z-3.6,{ near:.1 });
    await p.wait(.6); await shot('end-of-train');
    if (p.phone) await p.walk(0,1,1.8); else await walk('A',1.8);
    await p.wait(.3); await shot('pushing');
    p.ok('he takes the rear wagon and rolls it without E',await p.run('toy.play.hand === toy.yard.all.at(-1) && toy.yard.all[0].x < 1.4'));
    await p.wait(.65); await shot('short');
    p.ok('a short push gets an answer',await p.run('toy.bubble') === CALL.short);
    return;
  }
  if ('aside' in p.options) {
    await pick(2);
    for (const [i,text] of replies(CALL.behind).entries()) {
      await p.go(X-4.1,Z-2.2,{ near:.21 }); await p.go(X-4.1,Z-3.54,{ near:.12 });
      await p.wait(.4); await shot('behind-' + (i+1));
      p.ok('behind the slit',await p.run('toy.bubble') === text);
    }
    await p.go(X-4.1,Z-1.6,{ near:.2 }); await pick(3);
    await pages('26-memory',CALL.alone); await p.wait(2);
    await p.go(X+4.16,Z-2.83,{ near:.12 }); await p.wait(.24);
    for (const [i,text] of replies(CALL.mine).entries()) {
      await p.use('station-mine'); await p.wait(.4); await shot('mine-' + (i+1));
      p.ok('the maker assembles the trains',await p.run('toy.bubble') === text);
    }
    await p.key('KeyL'); await p.wait(.6);
    await p.shot('log');
    p.ok('both pages in L',await p.run(lines => lines.every(t => document.body.innerText.replaceAll('\u00a0',' ').includes(t)),CALL.hello));
    return;
  }
  if (!p.options.only) {
    if (p.phone) { if (['390x844','360x640'].includes(p.options.size)) await p.walk(1,0,1.8); else { await p.walk(1,0,.43); await p.walk(0,1,1.8); } await p.wait(1); } else { await walk('D',.43); await walk('W',1.8); }
    await shot('02-approach');
    if (!await p.run('!!toy.play.hand')) { if (p.phone) await tap(1.96,-3.6,.33,1.8); else await p.act(); }
    await shot('03-grip');
    if (messy) {
      if (p.phone) await tap(2,-1.4,0,.7); else await walk('S',.36);
      p.ok('before the knock the roof slips away',await p.run('!toy.play.hand'));
      await shot('a1-slip');
      if (p.phone) await tap(1.96,-3.6,.33,1.3); else { await walk('W',.45); if (!await p.run('!!toy.play.hand')) await p.act(); }
    }
    if (messy || repeat) for (const [i,text] of (repeat ? replies(CALL.short) : [CALL.short]).entries()) {
      if (p.phone) await tap(.35 - i * 1.2,-3.6,0,1.3); else await walk('A',.6);
      await p.until('!!toy.bubble',6); await p.wait(.15); await shot('a1-short-' + (i+1));
      p.ok('short push',await p.run('toy.bubble') === text);
    }
    if (p.phone) await tap(-5,-3.6,0,3.3); else await walk('A',3.3);
    await shot('04-corner'); await pages('05-shut',CALL.none);
    if (messy || repeat) for (const [i,lines] of (repeat ? replies(CALL.wide) : [CALL.wide]).entries()) {
      for (let n=0;n<3;n++) { if (p.phone) await tap(-5,-3.6,0,.3); else await walk('A',.15); }
      if (lines) await pages('a2-knock-' + (i+1),lines);
      else {
        await shot('a2-quiet');
        p.ok('no extra E after the knock',await p.run('!toy.speaking && game.spot?.id === "station-grip"') && (await p.state()).goal.text === TASK.swap);
      }
    }
    if (messy) { await p.wait(21); await shot('a3-pull'); }
    await p.act();
  }
  if (!p.options.only && !repeat) {
    if (p.phone) await tap(-3.04,-3.6); else { await walk('D',.18); await p.act(); }
    if (p.phone) await tap(-3,-1.7,0,1.3); else { await walk('S',.5); await p.wait(.6); }
    await shot('06-lift');
    if (messy) {
      await p.act(); await p.wait(1); await shot('a4-on-table');
      p.ok('one on the table',await p.run('toy.yard.all.some(v=>!v.rail)'));
      /* Leave the last coach on the wood while the front one goes to the platform. */
      await p.go(X-1.44,Z-2.84,{ near:.12 }); await p.wait(.2); await p.use('station-grip');
      if (p.phone) await tap(-1.44,-1.62,0,1.35); else { await walk('S',.5); await p.wait(.6); }
      await p.act(); await p.wait(.7); await shot('a5-outside');
      await p.go(X-2.24,Z-2.84,{ near:.12 }); await p.wait(.2); await p.use('station-grip');
      if (p.phone) await tap(-5,-3.6,0,2); else await walk('A',1.55);
      await pages('a6-one-coach',CALL.outside); await p.act(); await p.wait(.3);
      await p.go(X+.3,Z-2.28,{ near:.25 });
      await pick(2);
    } else {
      if (p.phone) await tap(-.32,-3.6,0,1.9);
      else { await walk('D',.87); await shot('06-off-rail'); await walk('W',.2); await shot('06-hooks'); await p.act(); await p.wait(.6); }
      await shot('07-coupled');
      p.ok('near enough for the hooks to pull it in',await p.run('toy.yard.row(toy.yard.all[1])?.length === 3'));
      if (p.phone) { await tap(-.64,-3.6); await tap(-4.4,-3.6,0,1.8); } else { await p.act(); await walk('A',1.59); }
      await shot('08-hopping'); await p.until('toy.speaking',6);
      p.ok('four pegs on the platform',await p.run('toy.play.step === "won"'));
      await pages('09-everyone',CALL.won);
      if (p.options.to === '1') return;
      await p.wait(.33); await shot('09b-box'); await p.until("toy.play.step === 'ready'",8);
    }
  } else await pick(repeat ? 2 : Number(p.options.only));
  const until = (code,t=16) => p.until('toy.play.' + code,t);
  const feet = async () => {
    if (await p.run('toy.pos().z > .3')) { await p.go(X + 1.05,Z - .24,{ near:.3 }); await p.wait(1); }
    if (p.phone) await tap(1.05,-1.95,0,.1);
    else await p.go(X + 1.05,Z - 1.95,{ near:.21 });
    await until("step === 'lesson' || toy.play.step === 'pass'");
    if (await p.run("toy.play.step === 'lesson'")) await pages('10-signal',CALL.light);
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
    if (repeat) {
      for (const [i,lines] of replies(CALL.early).entries()) {
        await until('shown === 0'); await choose(true);
        await pages('early-' + (i+1),lines);
        await until("step === 'ready'"); await p.wait(1);
        p.ok('same train after both pages',await p.run('toy.play.round === 0'));
        await feet();
      }
      await until('shown === 3'); await p.wait(.2); await shot('last-light');
      await choose(true); await pages('right',CALL.all);
      return;
    }
    if (messy) {
      await until('shown === 0');
      if (p.phone) await p.walk(0,-1,.37); else await walk('S',.37);
      await until("step === 'ready'"); await p.wait(1); await shot('b1-away');
      for (const yes of [true,false]) {
        await feet();
        if (!yes) { await until('shown === 4'); await p.act(); await until('shown === 0'); await shot('b2-replay'); }
        await choose(yes); if (yes) await p.act();
        await pages(yes ? 'b2-guess' : 'b3-wrong',yes ? CALL.early : CALL.why);
        await until("step === 'ready'"); await p.wait(1);
        p.ok('same round',await p.run('toy.play.round === 0'));
      }
      for (const [yes,n,line] of [[true,4,CALL.all],[false,1,CALL.guess],[true,3,CALL.who],[false,5,CALL.late]]) {
        await feet(); await until('shown === ' + n); await choose(yes);
        await pages('b4-' + n + '-' + yes,line); await until("step === 'ready'"); await p.wait(1);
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
      await choose(true); await p.wait(1); await shot('17-green'); await pages('18-off',CALL.all);
      await until(`step === 'ready'`); await p.wait(1); await feet();
      for (let i=0;i<4;i++) { await until('shown === ' + i); await p.wait(.2); await shot((19+i) + '-second');
        p.ok('one at the second slit',await p.run('toy.yard.all.filter(v=>v.car.visible).length === 1'));
      }
      await choose(false); await p.wait(1); await shot('23-red'); await pages('24-behind',CALL.quick);
      for (const [j,yes] of [[2,false],[4,true]]) {
        await until("step === 'ready'"); await p.wait(1); await feet();
        for (let k=0;k<=j;k++) { await until('shown === ' + k); await p.wait(.16); await shot('24-' + j + '-' + k); }
        await choose(yes); await p.wait(1); await shot('24-' + j + '-in'); await pages('24-' + j + '-line',later.get(yes ? CALL.all : CALL.quick)[0]);
      }
      await until(`step === 'won'`); await shot('25-slit-won');

      if (p.options.to === '2') return;
      await p.wait(2);
    }
  }
  await pages('26-memory',messy || p.options.only === '3' ? CALL.alone : [CALL.think,...CALL.draw]);
  await until(`step === 'start'`,20); await p.until('!game.place.probe.maker.walking',7); await p.wait(.2); await shot('27-start');
  const disc = async i => {
    const pt = await p.run(i=>toy.play.D.where({ state:'p'+i }),i);
    if (p.phone) await tap(pt.x-X,pt.z-Z,.11,.075);
    else { await p.go(pt.x,pt.z,{ near:.28 }); await p.act(); }
  };
  const wait = async (step,w) => until('step === "' + step + '"' + (w === undefined ? '' : ' && toy.play.word === "' + w + '"'),45);
  const press = async () => { await p.act(); await p.wait(.12); };
  const help = async (label,lines) => {
    await p.until('!toy.locked && !game.place.probe.maker.walking',8);
    await p.use('station-maker'); await pages(label,lines);
    await p.read(); await p.choose(2); await p.read(); await p.wait(.42);
  };
  if (messy) await help('help-start',CALL.begin);
  await disc(0);
  await until("step === 'fly'",8); await p.wait(.19); await shot('27-key');
  await p.wait(.16); await shot('27-light'); await p.wait(.12); await shot('27-sign');
  if (p.options.to === 'light') return;
  if (!p.phone) { await p.down('KeyE'); await wait('edit',''); await p.wait(.9);
    p.ok('held E cannot change the ring',await p.run('!game.spot && !toy.play.D.finals.length')); await p.up('KeyE');
  } else await wait('edit','');
  p.ok('no verdict before a train',await p.run('toy.signal === null'));
  await pages('27-why',CALL.setup); await p.wait(.8); await shot('28-alone');
  if (messy) await help('help-ring',CALL.ring);
  await disc(0);
  await wait('lamp',''); await shot('29-double');
  await wait('in',''); await p.wait(1.15); await shot('29-engine');
  await wait('there',''); await shot('29-arrived');
  await pages('29-lead',CALL.lead);
  const ring = async (label,id,double) => {
    await wait('pick'); await p.wait(.55); await shot(label);
    if (double) await disc(id); else await p.key('KeyQ');
    await until("step !== 'pick'",7);
  };
  if (messy) {
    const lift = async (w,a) => {
      await wait('stuck',w); await p.wait(.9); await disc(a); await until('D.held !== null',6); await p.wait(.5);
    };
    const lay = async n => { await disc(n); await until('D.held === null',8); await p.wait(.16); };
    await wait('stuck','κ'); await p.wait(1);
    await help('help-letter',CALL.without);
    await lift('κ',0); await help('help-held',later.get(CALL.circle)[0]);
    await p.key('KeyQ'); await p.wait(1.6); await shot('c1-let-go');
    await lift('κ',0); await lay(1); await pages('c2-same',CALL.twins);
    await p.wait(.6); await shot('c2-choice'); await disc(1);
    await ring('c2-kept',1,false);
    await wait('lamp','κ'); await shot('c2-wrong-red'); await wait('there','κ'); await pages('c3-passengers',CALL.red);
    await wait('edit','κ'); await p.wait(1); await shot('c4-repair'); await disc(1); await wait('lamp','κ'); await shot('c5-correct');
    await wait('there','κ'); await shot('c5-everyone');
    await lift('κκ',1); await lay(3); await pages('c5-more',later.get(CALL.twins)[0]); await disc(0);
    await wait('lamp','κκ'); await shot('c5-merged');
    p.ok('only the spare circle went away',await p.run("toy.play.D.laid.join() === 'p0,p1' && toy.play.D.machine.moves.some(a => a.join() === 'p1,κ,p0')"));
    await lift('κκπ',0); await lay(0);
    await wait('edit','κκπ'); await p.wait(.92); await shot('c6-red-arrow');
    await help('help-astray',later.get(CALL.circle)[1]);
    const before = await p.run('toy.play.D.text()');
    await disc(0); await until('D.held !== null',6); await p.wait(.5); await shot('c7-lift');
    await p.key('KeyQ'); await p.wait(.6); await shot('c8-back');
    p.ok('Q restores the wrong turn',await p.run('toy.play.D.text()') === before);
    await disc(0); await until('D.held !== null',6); await p.wait(.5); await lay(2);
    await ring('c8-right',2,true);
    await lift('πκκ',2); await lay(4); await ring('c9-green',4,true);
    await lift('πκκ',4); await lay(5); await wait('twins'); await p.wait(.5); await disc(5); await ring('c10-six',5,true);
    await pages('c10-wrong',CALL.green); await wait('edit'); await p.wait(.92); await shot('c10-repair'); await disc(5);
    await pages('c10-saved',CALL.saved); await pages('c10-shut',CALL.shut);
    await lift('κππ',1); await shot('c11-arrow'); await lay(3); await wait('twins'); await p.wait(.5); await disc(3);
    await ring('c11-six',3,true);
    await lift('κππ',3); await shot('c12-six-arrow');
    p.ok('six circles with their signs',await p.run('toy.play.meaning.size === 6'));
    return;
  }
  let n = 30;
  for (const [w,a,b] of [['κ',0,0],['κκπ',0,1],['πκκ',1,2],['πκκ',2,2],['κππ',1,1],['κπκπ',2,2]]) {
    await wait('stuck',w); await p.wait(.85); await shot(n++ + '-stuck-' + w);
    const left = await spot(2.4,-3.6,.24), right = await spot(3.12,-3.6,.24);
    /* Keep room for the second row of signs and both choices on the short phone. */
    const min = p.options.size === '360x640' ? 19 : 24;
    console.log('wagon px',right[0]-left[0]); p.ok('wagon at least '+min+' px long',right[0]-left[0] >= min,JSON.stringify([left,right]));
    await disc(a); await until('D.held !== null',6); await p.wait(.46); await shot(n++ + '-arrow');
    await disc(b); await until('D.held === null',6);
    if (a !== b) await ring(w === 'κκπ' ? '35-new' : '39-new',b,b === 1);
    if (a === 2 && b === 2 && w === 'πκκ') {
      await pages('40-saved',CALL.saved); await pages('40-shut',CALL.shut); continue;
    }
    if (w === 'κπκπ') await pages('47-shared',CALL.shared);
    if (a !== 1 || b !== 2) {
      await wait('lamp',w); await shot(n++ + '-lamp-' + w); if (w === 'κκπ') { await wait('in',w); await p.wait(1.1); await shot('37-going'); await wait('there',w); await shot('37-arrived'); }
      else if (await p.run('game.spot?.id === "station-fast"')) await press();
      if (w === 'κ') { await wait('lamp','κκ'); await shot(n++ + '-lamp-κκ'); }
    }
  }
  p.ok('the three signs',await p.run(lines => lines.every(t => [...document.querySelectorAll('.label.slate.two>span')].some(s => s.textContent === t)),SIGNS));
  await pages('48-four',CALL.four);
  for (let k=0;k<4;k++) {
    if (k === 3) {
      await pages('51-predict',CALL.predict); await p.wait(.5); await shot('51-signs');
      await disc(2); await pages('51-look',CALL.look); await disc(1);
    }
    await until('tour === ' + k + ' && toy.play.step === "lamp"',24); await shot(n++ + '-again-' + (k+1)); }
  await pages('51-front',CALL.front); await pages('52-box',CALL.check);
  for (const k of [1,6,9,16]) { await until('step === "count" && toy.play.count === '+k); await p.wait(.2); await shot('count-'+k); }
  await pages(n++ + '-all-nineteen',CALL.end);
  await wait('open'); await p.wait(.5); await shot(n++ + '-opening');
  await pages('54-yours',CALL.box); await wait('box'); await p.wait(.91); await shot(n++ + '-yours');
  const use = async (x,z) => {
    if (p.phone) await tap(x,z,.3,.2);
    else { await p.go(X + x,Z + z + .78,{ near:.18 }); await p.wait(.12); await p.act(); }
    await until("step !== 'box'",8);
  };
  for (const [x,label] of [[-3.55,'stones'],[-5.25,'people'],[2.64,'uncouple']]) {
    await use(x,x === 2.64 ? -3.6 : -2.6); await wait('box'); await shot(n++ + '-' + label);
    if (x === -3.55) continue;
    await use(1.84,-3.6); await wait('lamp'); await shot(n++ + '-show');
    p.ok('own train',await p.run('toy.play.word') === (label === 'people' ? 'πκ' : 'κ'));
    /* Whoever stands on the rails is asked to step back, and then it goes. */
    for (let k = 0; k < 8 && !await p.run("toy.play.step === 'there'"); k++) { if (await p.run("document.querySelector('.goal .now p')?.textContent") === TASK.aside) { await shot('aside-' + label); await p.go(X - 1,Z - 1.9,{ near:.4 }); } await p.wait(.4); }
    await wait('there'); await shot('own-' + label);
    await wait('box'); await p.wait(.8);
  }
  p.ok('all three circles and six arrows',await p.run('toy.play.D.laid.length === 3 && toy.play.D.machine.moves.length === 6'));
};

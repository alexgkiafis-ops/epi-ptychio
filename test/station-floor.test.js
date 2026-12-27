/* The wooden station on the actual test floor. Keep the motor, collisions, maker, keys and menu in the loop. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { createPlace } from '../src/trials/index.js';
import { TRIALS } from '../src/trials/list.js';
import { lay } from '../src/trials/look.js';
import { BOX, LANE, admits, centre, rows, wordOf } from '../src/trials/station/line.js';
import { createDiscs } from '../src/courses/k25/land/discs.js';
import { ENTRY } from '../src/courses/k25/land/floor-plain.js';
import { AGAIN, TASK, CALL, MENU, HAND } from '../src/trials/station/words.js';
import { answer } from '../src/trials/station/judge.js';
import { parade } from '../src/trials/station/reader.js';
import { speech } from '../src/trials/station/speech.js';
import { blockX, blockZ } from '../src/trials/station/wood.js';
import { Group } from 'three';

const trial = TRIALS.find(t => t.id === 'station'), { x:X,z:Z } = lay(0);
const later = new Map(AGAIN);

test('a silent turn leaves no page, no call in the log and no wait before the next train',() => {
  const heard = [], record = ({ text }) => { if (text) heard.push(text); };   /* an empty one only stops his voice */
  const game = { label:() => ({}),say:record,ui:{ wrote:record } };
  const voice = speech({ game,maker:{} },() => true);
  for (const [first,[second,last]] of AGAIN) {
    const calls = [CALL.short,CALL.again,CALL.empty,CALL.some,CALL.behind,CALL.mine].includes(first);
    for (const reply of [first,second,last,last]) {
      heard.length = 0;
      if (calls) {
        voice.call(first); assert.equal(voice.bubble,reply);
      } else {
        assert.equal(voice.tell(first),!!reply); assert.equal(voice.speaking,!!reply);
        while (voice.speaking) voice.update(0);
      }
      assert.deepEqual(heard,[reply].flat().filter(Boolean));
    }
  }
  voice.clear();
  assert.deepEqual(voice.pages(CALL.wide),CALL.wide);
  voice.tell(CALL.wide); assert.equal(heard.at(-1),'Πάλι σκάλωσαν οι πέτρες στη γωνία.');
  voice.update(0); assert.deepEqual(voice.pages(CALL.wide),[]);
});

async function visit(also = []) {
  let keys;
  const g = await enter({ createPlace:game => {
    game.keys = k => { keys = k; };
    if (also.length) {
      const write = game.writing;
      game.writing = o => { const w = write(o); for (const k of ['set','tint','draw','show']) w[k] = () => w; return w; };
    }
    return createPlace(game,{ trials:[trial,...also] });
  } },{ course:'campus',name:'trials',from:'yard' });
  assert.ok(await g.until(() => g.probe.all[0].trial,8)); await g.read();
  const t = g.probe.all[0].trial, p = t.probe;
  g.stand(X,Z + 5.8,Math.PI); await g.run(.5);
  assert.ok(await g.until(() => p.speaking,14));
  assert.equal(g.talking.text,CALL.hello[0]); await g.act(); await g.run(.1);
  assert.equal(g.talking.text,CALL.hello[1]); await g.read();
  const stand = async (x,z = LANE) => { g.stand(X + x,Z + z,Math.PI); await g.run(.15); };
  const push = async (x,z,t) => { await g.push(x,z,t); await g.run(.15); };
  return { g,p,t,stand,push,q:() => keys?.KeyQ(),keys:() => keys };
}

test('whoever walks straight to the little train hears him first, and until then nothing can be taken', async () => {
  const g = await enter({ createPlace:game => createPlace(game,{ trials:[trial] }) },{ course:'campus',name:'trials',from:'yard' });
  assert.ok(await g.until(() => g.probe.all[0].trial,8)); await g.read(); const p = g.probe.all[0].trial.probe, stood = p.yard.all.map(v => v.x);
  /* As fast as one can, and beside the last wagon before he has come. */
  g.stand(X + 5.14,Z - 3.6,-Math.PI / 2); await g.run(.1); let secs = 0;
  while (!p.speaking && secs < 9) { assert.equal(g.goal.text,TASK.first); assert.notEqual(g.offered(),'station-grip'); await g.push(-1,0,.1); secs += .1; if (!p.speaking) await g.act(); }
  assert.ok(secs < 7,`he speaks after ${secs.toFixed(1)} s`); assert.deepEqual(p.yard.all.map(v => v.x),stood); assert.ok(!p.play.hand);
  assert.equal(g.talking.text,CALL.hello[0]); await g.act(); await g.run(.1); assert.equal(g.talking.text,CALL.hello[1]); await g.read(); await g.run(.3);
  assert.equal(g.goal.text,TASK.push);
});

test('the first knock, a sideways walk, and the empty flatbed coupled behind both coaches', async () => {
  const { g,p,t,push } = await visit(), cars = p.yard.all;
  await push(1,0,.43); await push(0,-1,2);
  assert.equal(g.offered(),'station-grip'); await g.act(); assert.equal(p.play.hand?.kind,'Ε');
  await push(0,1,.4); assert.ok(!p.play.hand && cars[0].rail);
  await push(0,-1,.4); await g.act(); await push(-1,0,3.8); await g.run(2);
  assert.equal(p.play.step,'free'); assert.equal(cars[1].stones,false);
  assert.equal(g.talking.text,CALL.none); await g.read(); await g.act(); await push(1,0,.18); await g.act(); assert.equal(p.play.hand?.kind,'π');
  await push(0,1,.5); await g.run(.5); assert.ok(g.hero.carrying);
  await push(1,0,.78); await push(0,-1,.21); await g.act(); await g.run(.6);
  assert.deepEqual(rows(cars).map(wordOf),['Ε','κκπ']);
  await g.act(); await push(-1,0,1.42); await g.run(1);
  assert.ok(t.won()[0]); assert.equal(cars.filter(v => v.out).length,2);
});

test('four rounds, walking away and guessing the right answer before it is knowable', async () => {
  const { g,p,t,stand,push } = await visit();
  await stand(blockX(1),5.2); await g.act(); await g.run(1); assert.equal(p.part,2);
  const slit = p.play;
  await stand(0,-1.95); assert.equal(slit.step,'ready');
  await stand(1.05,-1.95); await g.run(6); assert.equal(slit.shown,-1); assert.equal(g.talking.text,CALL.light[0]);
  await g.act(); await g.run(6); assert.equal(g.talking.text,CALL.light[1]); assert.equal(slit.shown,-1);
  await g.act(); await g.run(6); assert.equal(g.talking.text,CALL.light[2]); assert.equal(slit.shown,-1);   /* what the red light means, before it is needed */
  assert.ok(!g.offered()); await g.act(); await g.run(1.42); assert.equal(slit.shown,0);
  await push(0,1,.28); assert.equal(slit.step,'ready'); assert.ok(p.yard.all.every(v => !v.car.visible));
  for (const [n,side,round,attempt = 1] of [
    [0,-1,0],[0,-1,0,2],[0,-1,0,3],[4,1,0],[4,-1,1],
    [1,1,1],[1,1,1,2],[1,1,1,3],[3,-1,1],[3,1,2],[2,1,3,2],[4,-1,4,2]
  ]) {
    await stand(1.05,-1.95);
    for (let j = 0; j <= n; j++) {
      assert.ok(await g.until(() => slit.shown === j,3)); assert.equal(p.yard.all.filter(v => v.car.visible).length,Number(j < p.yard.all.length));
    }
    await push(side,0,.2); assert.equal(slit.step,'show'); await g.run(1);
    assert.ok(await g.until(() => slit.step === 'line',14));
    const first = answer(slit.round,side < 0,n).line;
    const reply = [attempt === 1 ? first : later.get(first)[attempt - 2]].flat();
    for (const text of reply) {
      await g.run(4); assert.equal(g.talking.text,text); assert.equal(slit.step,'line'); assert.ok(!g.offered());
      await g.act(); await g.run(.1);
    }
    assert.ok(await g.until(() => ['ready','won'].includes(slit.step),14));
    assert.equal(slit.round,round); await g.run(.7);
  }
  assert.ok(t.won()[1]);
});

/* Three small trials of the unchanged drawing before it is put to work on a train. */
async function sample() {
  const { g } = await visit(), at = (x,z) => ({ x:24+x,z:-12.5+z });
  const places = ENTRY.places.map(({ id,x,y,loop }) => ({ id,x:24 + x * 1.1 / 1.4,y:-12.5 + 2.2 + y * 1.1 / 1.4,loop,name:' ',wide:0 }));
  const d = createDiscs(g.game,{ id:'sample',alphabet:['κ','π'],places,r:1.1,face:Math.PI,start:'p0' },{ passes:false,post:null,yours:{ start:true,finals:true },see:[at(-5.9,-3.6),at(6.1,-3.6)] });
  const parent = new Group(); parent.position.set(24,0,-12.5); parent.add(d.group); d.group.position.set(-24,0,12.5);
  const tick = () => d.update(.1,1,g.hero); tick();
  return { d,tick,parent };
}
test('world metres survive the translated group',async () => {
  const { d,parent } = await sample(); parent.updateMatrixWorld(true);
  assert.equal(d.group.matrixWorld.elements[12],0); assert.ok(Math.abs(d.where({ state:'p0' }).x - 19.67) < .01);
});
test('a chain and its loops use all six small plates',async () => {
  const { d,tick } = await sample(); d.put('start','p0');
  for (const [i,j] of [[0,1],[1,2],[2,5],[5,4],[4,3],[3,3]]) for (const l of 'κπ') {
    assert.ok(d.take('p'+i,l)); tick(); assert.ok(d.lay('p'+(l === 'κ' ? j : i))); tick();
  }
  assert.equal(d.laid.length,6); assert.equal(d.machine.moves.length,12);
});

test('matching signs can share a circle or stay apart, before either answer is tried',async () => {
  for (const merge of [true,false]) {
    const { g,p,stand } = await visit(); await stand(blockX(2),5.2); await g.act();
    const d = p.play, D = d.D;
    const wait = async step => assert.ok(await g.until(() => {
      if (g.game.ui.saying) g.game.ui.hush();
      return !p.locked && d.step === step;
    },30),step+' from '+d.step);
    await wait('start'); await stand(-4.1,1.54); await g.act();
    await wait('edit'); assert.equal(p.signal,null); await g.act();
    await wait('stuck'); assert.equal(g.goal.text,TASK.κ); await g.act();
    await stand(-.28,1.54); await g.act(); await wait('twins');
    assert.deepEqual(g.said.slice(-2).map(l => l[1]),CALL.twins);
    assert.deepEqual([...d.meaning.values()],[0,0]); assert.equal(p.signal,null);
    if (merge) await stand(-4.1,1.54);
    await g.act();
    if (!merge) {
      await wait('pick'); assert.equal(p.signal,null); assert.ok(g.panel);
      await g.act();
    }
    await wait('lamp'); assert.equal(p.signal,true);
    assert.deepEqual(D.laid,merge ? ['p0'] : ['p0','p1']);
    assert.deepEqual([...d.meaning.keys()],D.laid);
    assert.deepEqual(D.machine.moves,[['p0','κ',merge ? 'p0' : 'p1']]);
  }
});

test('from the pencil to the four trains with the real lantern and E spots',async () => {
  const { g,p,t,stand,q } = await visit(); await stand(blockX(2),5.2); await g.act();
  assert.equal(p.part,3); const d = p.play, D = d.D;
  /* Measure the most crowded loops with both letters in place. The name above
     or below that loop stays outside its two tiles and their ink. */
  for (let j=0;j<6;j++) {
    const id = 'p'+j, [loop] = D.plan.rails(['κ','π'].map(k => [id,k,id]));
    for (const tile of Object.values(loop.plates)) {
      const z = tile.y-Z, r = D.plan.size.plate/2;
      assert.ok(z-r > -.89 && z+r < 6.65);
    }
  }
  const wait = async (step,w) => {
    const ok = await g.until(() => { if (g.game.ui.saying) g.game.ui.hush(); return !p.locked && d.step === step && (w === undefined || d.word === w); },60);
    assert.ok(ok,JSON.stringify([step,w,d.step,d.word,D.machine,d.i,d.tour]));
  };
  const at = async id => { const p = D.where({ state:id }); g.stand(p.x,p.z,Math.PI); await g.run(.35); };
  const act = async () => { assert.ok(g.offered()); await g.act(); await g.run(.4); };
  assert.ok(!g.goal || g.goal.text === 'Άκου τον Δημιουργό' && !g.goal.at,'while he speaks there is no task, or the one to listen');
  assert.ok(await g.until(() => p.speaking && g.talking,12));
  assert.equal(g.talking.text,CALL.alone[0]); assert.equal(D.group.visible,false);
  await g.act(); assert.ok(await g.until(() => g.talking?.text === CALL.alone[1],10));
  assert.ok(!D.group.visible);
  for (const text of CALL.alone.slice(2,4)) { await g.act(); assert.ok(await g.until(() => g.talking?.text === text,5)); }
  assert.ok(D.group.visible && !D.start && !D.lit && !g.offered());
  await wait('start'); assert.deepEqual(d.talk(),[CALL.begin]); assert.equal(D.lit,null); await at('p0');
  let uniforms;
  D.group.traverse(o => { const u = o.material?.uniforms; if (u?.T && u.H && u.J) uniforms = u; });
  function rim(ring) {
    const pos = uniforms.T.value[0];
    assert.ok(pos.x - pos.w > -.04 && pos.z > .95,'the disc still stands above the table under his feet');
    assert.equal(uniforms.H.value[0].w,ring);
  }
  rim(0); await act(); await wait('edit',''); assert.equal(g.said.at(-1)[1],CALL.setup[1]); assert.equal(g.goal.text,TASK.firstRing);
  assert.equal(p.signal,null); assert.deepEqual(d.talk(),[CALL.ring]); assert.equal(D.lit,'p0'); await act();
  await wait('lamp',''); assert.equal(p.signal,true); assert.ok(d.green); assert.equal(p.bubble,'');
  for (const [w,a,b] of [['κ',0,0],['κκπ',0,1],['πκκ',1,2],['πκκ',2,2],['κππ',1,1],['κπκπ',2,2]]) {
    await wait('stuck',w); if (w === 'κ') { rim(1); assert.deepEqual(d.talk(),CALL.without); } await at('p'+a); await act(); assert.ok(D.held); await at('p'+b); await act();
    if (a !== b) {
      await wait('pick',w); assert.ok(g.panel); q(); await g.run(.15); assert.ok(!g.panel);
    }
    if (w === 'κκπ') {
      await wait('edit',w);
      const train = p.yard.all;
      assert.ok(!d.green && train.at(-1).stones && train.every(v => !v.out));
      await act(); assert.ok(d.green); await wait('there',w);
      assert.equal(p.yard.all,train);
      assert.ok(train[1].out && train[2].out && !train[3].stones);
    }
  }
  await wait('predict');
  assert.ok(!t.won()[2]); assert.ok(g.said.some(l => l[1] === CALL.shut));
  await at('p2'); await act(); assert.equal(g.talking.text,CALL.look); await g.read();
  assert.equal(d.step,'predict'); await at('p1'); await act();
  await wait('count'); assert.ok(g.said.some(l => l[1] === CALL.front));
  for (const [j,w] of BOX.entries()) {
    assert.ok(await g.until(() => d.count === j+1,3));
    assert.equal(wordOf(p.yard.all),'Ε'+w); assert.equal(p.signal,admits(w));
  }
  assert.ok(await g.until(() => d.step === 'end',2)); assert.ok(t.won()[2]); assert.equal(D.machine.moves.length,6);
  assert.equal(d.count,19); assert.deepEqual([...d.meaning.values()],[0,1,2]);
  assert.equal(g.talking.text,CALL.end[0]); await g.run(12); assert.equal(d.step,'end'); assert.ok(!t.goal() && !g.offered());
  await wait('box'); assert.deepEqual(g.said.slice(-3).map(l => l[1]),[...CALL.end,...CALL.box]); assert.equal(g.goal.text,TASK.box);
  const piece = async v => {
    await stand(centre(v),v.rail ? LANE : v.z + .8); assert.equal(g.offered(),'station-box');
    await g.act();
  };
  for (const w of BOX) {
    for (const c of w) { await piece(p.yard.all.find(v => !v.rail && v.kind === c)); await wait('box'); }
    const train = () => p.yard.row(p.yard.all[0]);
    assert.equal(wordOf(train()),'Ε' + w);
    assert.equal(p.yard.tail.parent,train().at(-1).car);
    await piece(train()[0]); assert.equal(g.offered(),'station-fast'); await g.act(); assert.ok(!g.offered());
    await wait('lamp',w); assert.equal(d.green,admits(w));
    await wait('box'); assert.equal(wordOf(train()),'Ε' + w);
    assert.ok(train().every(v => v.kind !== 'π' || v.stones));
    while (train().length > 1) { await piece(train()[1]); await wait('box'); }
  }
  await piece(p.yard.all[1]); await wait('box');
  const before = D.text();
  /* The least room on the table is below the sixth circle, when both letters turn back on themselves. */
  const [loop] = D.plan.rails(['κ','π'].map(k => ['p5',k,'p5']));
  for (const tile of Object.values(loop.plates)) assert.ok(tile.y - Z + D.plan.size.plate / 2 < blockZ - .25);
  for (const away of [false,true]) {
    assert.ok(D.take('p0','π')); assert.ok(g.panel);
    await stand(blockX(0),5.2); assert.ok(!g.offered());
    if (away) { await stand(8,0); assert.ok(D.group.visible); await stand(0,5); }
    else D.drop();
    assert.equal(D.text(),before); assert.ok(!g.panel);
  }
  await stand(blockX(0),5.2); await g.act(); assert.equal(p.part,1);
  await stand(blockX(2),5.2); await g.act(); await wait('box');
  assert.equal(wordOf(p.yard.row(p.yard.all[0])),'Εκ'); assert.equal(D.text(),before);
  await at('p0'); await act(); await wait('edit',''); assert.equal(d.green,false);
  await act(); await wait('box'); assert.equal(p.yard.row(p.yard.all[0]).length,1);
  assert.match(MENU.sub,/το σχέδιο σβήνεται/); g.leave(); g.place.restart(); assert.equal(D.machine.moves.length,0);
});

test('the chock, the corner, a hint and a piece on the table survive impatient hands',async () => {
  const { g,p,push,stand,q } = await visit(), cars = p.yard.all;
  await stand(centre(cars[1])); await g.act(); await push(1,0,1.3);
  assert.ok(Math.abs(cars[3].x + .72 - 6.1) < .001);
  await push(-1,.52,4.5); assert.equal(p.play.hand?.kind,'π'); await g.run(1.7);
  await g.read(); for (let i=0;i<2;i++) await push(-1,0,.2);
  assert.equal(g.talking.text,CALL.wide[0]); await g.read(); assert.equal(g.said.at(-1)[1],CALL.wide[1]);
  for (let i=0;i<3;i++) await push(-1,0,.2);
  assert.equal(g.talking.text,later.get(CALL.wide)[0]); await g.act();
  const count = g.said.length;
  for (let i=0;i<3;i++) await push(-1,0,.2);
  assert.equal(g.said.length,count); assert.equal(g.goal.text,TASK.swap); assert.equal(g.offered(),'station-grip');
  await g.run(19.6); assert.equal(p.bubble,'');
  await push(0,1,.62); await g.run(.5); assert.ok(g.hero.carrying);
  await push(0,1,.48); await g.act(); await g.run(.7);
  assert.ok(!g.hero.carrying && !cars[1].rail);
  await stand(centre(cars[1]),cars[1].z - .84); await g.act(); await g.run(.6); assert.ok(g.hero.carrying);
  await stand(-4.4); assert.ok(!q()); await g.act(); await g.run(.7);
  assert.ok(!g.hero.carrying && cars[1].x >= -3.40001);
});
test('from every edge, through the yard, and a fresh start by the menu',async () => {
  const { g,t,p,stand,keys } = await visit();
  const clear = () => {
    assert.equal(g.hero.speed,1); assert.ok(g.hero.jumps && !g.hero.carrying && !g.hero.frozen);
    assert.ok(!g.place.world.beforeDrive && !g.panel && !keys() && !g.cam.frame && !p.bubble);
  };
  const pick = async n => { await stand(blockX(n - 1),5.2); assert.equal(g.offered(),'station-'+n); await g.act(); assert.equal(p.part,n); };
  for (const n of [2,3,1,3,2,1]) {
    await pick(n);
    assert.equal(t.spots.filter(s => s.ground).length,1); assert.ok(g.goal.text);
  }
  for (const [x,z] of [[-8,0],[0,8],[0,-8],[8,0]]) {
    await stand(1.96); await g.act(); assert.equal(g.hero.speed,.45); await stand(x,z); clear();
    await stand(0,5); assert.ok(g.goal.text);
  }
  await pick(2); await g.run(.5); await stand(1.05,-1.95); await g.run(1.3); await g.read(); await g.run(2.6); assert.equal(p.play.shown,1);
  g.leave(); clear(); await g.back({ from:'yard' }); await g.read(); await stand(1.05,-1.95); await g.run(1.45); assert.equal(p.play.shown,0);
  await pick(3); assert.deepEqual(p.play.talk(),[]);
  assert.ok(await g.until(() => { if (g.game.ui.saying) g.game.ui.hush(); return p.play.step === 'start'; },18));
  const D = p.play.D;
  await stand(-4.1,1.54); await g.act(); await g.run(2.6); await g.read(); await g.act();
  assert.ok(await g.until(() => { if (g.game.ui.saying) g.game.ui.hush(); return p.play.step === 'stuck' && !p.locked; },15)); await g.run(.8); await g.act(); assert.ok(D.held && g.panel);
  g.leave(); clear(); assert.ok(!D.held);
  await g.back({ from:'yard' }); await g.read(); await stand(0,5); assert.ok(await g.until(() => p.play.step === 'stuck',5));
  assert.equal(p.play.word,'κ'); assert.deepEqual(D.finals,['p0']);
  g.leave(); g.place.restart(); await g.back(); assert.equal(p.part,1); assert.equal(p.play.step,'wait'); assert.equal(wordOf(p.yard.all),'Επκκ');
});

test('taking hold by pushing from the end, standing on the roof and stepping down to take it',async () => {
  const { g,p,push,stand } = await visit(), cars = p.yard.all;
  await stand(5.1,-3.6); await push(-1,0,1.3);
  assert.ok(cars[0].x < 1.6); assert.equal(p.play.hand,cars.at(-1)); await g.act();
  await stand(centre(cars[2]),-3.6); assert.ok(g.hero.y > .5);
  await g.act(); await g.run(3.2);
  assert.equal(p.play.hand,cars[2]); assert.ok(Math.abs(p.pos().z - LANE) < .08);
  await push(-1,0,3.5); await g.run(2); assert.equal(p.play.step,'free'); await g.read();
  await push(0,1,.48); await g.run(.5); assert.ok(g.hero.carrying);
  await stand(8,0); assert.ok(cars[2].rail && !g.hero.carrying && !g.panel);
  assert.ok(cars[2].x + .72 <= 6.1);
});

test('one coach off, all off in a broken train, then a whole train and another first game',async () => {
  const { g,p,t,push,stand } = await visit(), cars = p.yard.all;
  await stand(1.96); await g.act(); await push(-1,0,3.8); await g.run(2); await g.read(); await g.act();
  /* Arrange the hooks directly here. The first play goes through the same joins on foot. */
  for (const [order,off,said] of [['0213',1,CALL.some],['02',1,CALL.outside],['023',2,CALL.whole],['023',2,later.get(CALL.whole)[0]],['0231',2,CALL.won]]) {
    for (const [i,v] of cars.entries()) {
      const n = order.indexOf(String(i));
      Object.assign(v,{ x:n < 0 ? 2 : 1.6 + n * .8,z:n < 0 ? 0 : -3.6,rail:n >= 0,still:0,out:false,hop:0 });
    }
    await stand(1.96); await g.act(); await push(-1,0,4); await g.run(1);
    assert.equal(cars.filter(v => v.out).length,off,order); assert.equal(g.talking?.text || p.bubble,said);
    if (said === CALL.outside) assert.ok(p.play.outside === cars[3] && !cars[3].out && cars[3].car.visible);
    assert.equal(t.won()[0],order === '0231');
    if (g.talking) await g.read();
    if (!t.won()[0]) {
      await push(1,0,.7); await g.act(); assert.ok(!cars.some(v => v.out || v.hop));
    }
  }
  assert.ok(await g.until(() => p.part === 2 && p.play.step === 'ready',6)); await g.run(.8); await stand(blockX(0),5.2); await g.act();
  assert.equal(g.goal.text,TASK.push); assert.equal(wordOf(p.yard.all),'Επκκ');
  assert.equal(p.yard.all.filter(v => v.stones).length,1);
  await stand(1.96); await g.act(); await push(-1,0,3.8); await g.run(2); await g.read(); await g.act();
  assert.equal(p.yard.name(p.yard.all[1]),HAND.bare);
  for (const [i,v] of p.yard.all.entries()) v.x = 1.6 + '0231'.indexOf(String(i)) * .8;
  await stand(1.96); await g.act(); await push(-1,0,4); await g.run(3.2); await g.read();
  assert.equal(p.part,2);

});

test('the boards wait for him, the answer locks, the train waits for his feet and the maker keeps the toys',async () => {
  const { g,p,stand,push } = await visit();
  await stand(blockX(1),5.2); await g.act(); await stand(3,-2.61); const up = p.play.up;
  await g.run(.7); assert.equal(p.play.up,up);
  await stand(-4,-4.4); assert.match(p.bubble,/πίσω/); await g.run(.8);
  await stand(1.05,-1.95); await g.run(1.5); await g.read(); await push(-1,0,.2); await push(1,0,.49);
  assert.equal(p.play.step,'show');
  await stand(-1.25,-3.6); await g.run(2); assert.equal(g.goal.text,TASK.aside,'the train waits, and he is told what for'); const nose = p.yard.all[0].x;
  await g.run(.5); assert.equal(p.yard.all[0].x,nose);
  assert.match(p.bubble,/κουμπώνω/); await stand(centre(p.yard.all[0])); assert.equal(g.offered(),'station-fast');
  await g.act(); assert.ok(!g.offered());
  assert.ok(await g.until(() => p.play.step === 'line',10)); assert.equal(g.talking.text,CALL.early[0]);
});

test('the maker offers help and the way back in every game',async () => {
  const { g,p,stand } = await visit([TRIALS.find(t => t.id === 'duel')]), m = g.probe.maker;
  assert.ok(await g.until(() => g.probe.all[1].trial,8));
  assert.ok(!g.place.spots.some(s => s.id?.startsWith('duel')));
  for (const n of [1,2,3]) {
    if (n > 1) { await stand(blockX(n - 1),5.2); await g.act(); }
    assert.ok(await g.until(() => {
      if (g.game.ui.saying) g.game.ui.hush();
      return !m.walking && (n !== 3 || p.play.step === 'start');
    },20));
    const a = m.x - X, b = m.z - Z;
    await stand(a,b + (n === 1 ? .94 : -.94)); g.face(m); await g.run(.12);
    assert.equal(g.offered(),'station-maker');
    const before = g.said.length; await g.act(); await g.read();
    assert.deepEqual(g.said.slice(before,before + p.play.talk().length).map(row => row[1]),p.play.talk());
    assert.ok(g.asked); g.answer(0); await g.run(.35); assert.equal(g.game.log.at(-1),'yard');
  }
});

test('the box and the extra long trains unload as the rule says, then take all their passengers back',async () => {
  const { p } = await visit(), yard = p.yard;
  for (const w of [...BOX,...parade(BOX)]) {
    const train = yard.set(w), people = train.filter(v => v.kind === 'κ'), stone = train.filter(v => v.kind === 'π');
    yard.move(train[0],-12); yard.tick(.34);
    assert.ok(people.every(v => !v.hop) && stone.every(v => v.load.parent === v.car));
    for (let n = 0; n < 180; n++) yard.tick(1/30);
    assert.equal(yard.busy(),false);
    assert.equal(people.every(v => v.hop === 1),admits(w),w);
    for (const v of people) {
      assert.equal(v.out,v.hop === 1);
      assert.ok(v.pegs.every(o => v.out ? o.position.z < -.5 : o.position.z === 0));
    }
    assert.equal(new Set(stone.map(v=>v.heap)).size,stone.length);
    for (const v of stone) assert.ok(!v.stones && v.load.parent !== v.car && v.load.position.x === v.heap);
    yard.recall(train);
    for (let n = 0; n < 12; n++) yard.tick(1/30,1,false);
    assert.ok(people.every(v => !v.hop && v.pegs.every(o => o.position.z === 0)));
  }
});

test('stepping off during the lantern, the crane and the change of train keeps the drawing and starts the waiting train at the engine',async () => {
  const { g,p,stand,keys } = await visit();
  await stand(blockX(2),5.2); await g.act();
  const d = p.play, D = d.D;
  const wait = async (step,w) => assert.ok(await g.until(() => {
    if (g.game.ui.saying) g.game.ui.hush();
    return !p.locked && d.step === step && (w === undefined || d.word === w);
  },24),JSON.stringify([step,w,d.step,d.word]));
  /* Come in by a different edge each time. The old roll's promise must never finish the new one. */
  let i = 0;
  async function away(step,w) {
    if (step === 'talk') assert.ok(await g.until(() => d.step === step,15)); else await wait(step,w);
    const before = D.machine;
    const [x,z] = [[0,-8],[8,0],[0,8],[-8,0]][i++ % 4];
    await stand(x,z);
    assert.ok(!g.place.world.beforeDrive && !g.panel && !keys() && !g.cam.frame && !p.bubble);
    assert.equal(g.hero.speed,1); assert.ok(g.hero.jumps && !g.hero.carrying && !g.hero.frozen);
    await stand(-4.1,1.54);
    assert.deepEqual(D.machine,before);
    if (D.start) { assert.ok(['read','lamp','rolling','edit'].includes(d.step)); assert.equal(d.word,w); }
  }
  await away('talk',''); await away('start',''); await wait('start');
  await g.act(); await away('edit',''); await wait('edit',''); await g.act();
  await away('in',''); await away('there',''); await away('out','');
  await away('pack','κ'); await away('stuck','κ');
  await wait('stuck','κ'); await g.act(); await g.run(.75); await g.act();
  await away('rolling','κ'); await away('read-next','κ'); await away('set','κκ');
  await wait('stuck','κκπ'); await g.act(); await stand(-.28,1.54); await g.run(.5); await g.act();
  await wait('pick','κκπ'); await g.act();
  await wait('in','κκπ'); assert.ok(await g.until(() => p.yard.busy(),6)); await away('in','κκπ');
  await wait('stuck','πκκ'); assert.deepEqual(D.finals,['p0','p1']);
});

test('the first wrong arrow is the only repair, including at the rim, and Q restores the red arrow',async () => {
  const paper = { id:'paper',name:'paper',load:async () => ({ createTrial:({ game }) => ({
    papers:() => [{ open() { game.keys({ KeyQ:() => game.keys(null) }); } }]
  }) }) };
  const { g,p,stand,q } = await visit([paper]);
  await stand(blockX(2),5.2); await g.act();
  const d = p.play, D = d.D;
  const wait = async step => assert.ok(await g.until(() => {
    if (g.game.ui.saying) g.game.ui.hush();
    return d.step === step && !p.locked;
  },90),JSON.stringify([step,d.step,d.word]));
  await wait('start');
  D.load(JSON.stringify({ moves:[['p0','κ','p0'],['p0','π','p0']],finals:['p0'] }));
  D.put('start','p0'); await wait('edit');
  assert.equal(d.word,'κκπ'); assert.equal(g.goal.text,TASK.astray('π'));
  const before = D.text();
  await stand(-3.2,1.43); assert.equal(g.offered(),'station-p0-take');
  await g.act(); assert.equal(D.held.letter,'π'); assert.equal(g.goal.text,TASK.arrow);
  g.place.papers()[0].open(); q(); await g.run(.1); assert.ok(D.held);
  q(); await g.run(.1); assert.equal(D.text(),before); assert.equal(g.offered(),'station-p0-take');
  await g.act(); await stand(-.28,1.54); await g.act(); await wait('pick'); await g.act(); await wait('stuck');
  assert.equal(D.lit,'p1'); assert.equal(d.i,2);
});

test('each new short push gets one hint, and only a fresh start brings back the first hint',async () => {
  const { g,p,stand,push,keys } = await visit();
  await stand(1.96); await g.act(); assert.ok(!keys() && !g.panel);
  g.game.motor.body.vx = -.52; await g.run(2.6);
  assert.equal(p.yard.all[0].x,1.6); assert.equal(p.bubble,'');
  await push(-1,0,.7); await g.run(.6); assert.equal(p.bubble,CALL.short);
  await g.run(1 + .06 * CALL.short.length - .6); assert.equal(p.bubble,CALL.short);
  await g.run(.7); assert.equal(p.bubble,'');
  await push(-1,0,.2); await g.run(2.6); assert.equal(p.bubble,later.get(CALL.short)[0]);
  await stand(8,0); await stand(centre(p.yard.all[0])); await g.act();
  for (let i=0;i<2;i++) {
    await push(-1,0,.2); await g.run(2.6); assert.equal(p.bubble,'Σπρώχνε, έχει κι άλλο.');
    await g.run(3); assert.equal(p.bubble,'');
  }
  g.leave(); g.place.restart(); await g.back();
  assert.ok(await g.until(() => p.speaking,14)); await g.read();
  await stand(1.96); await g.act(); await push(-1,0,.4); await g.run(2.6); assert.equal(p.bubble,CALL.short);
});

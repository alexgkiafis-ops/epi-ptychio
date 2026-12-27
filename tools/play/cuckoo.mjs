/* The first errand, played with keys or with two thumbs. Start from the save of the driver, carrying his plate in both wings.
   --plate=0 or 3 for the whole walk before or after the station. --trip=trays|errors [--which=012] repeats each mistake three times.
   --tap chooses the arrows and discs by touching the drawing, including the last correction.
   --trip=leave [--by=step|menu|reload] can also take --which. restart, alone, forever and street each take their own walk.
   tools/turn.sh node tools/play.mjs tools/play/cuckoo.mjs errand/pictures-b/desk [--phone] [--size=390x844] */
import { before } from '../../src/courses/k25/plain/play.js';
import { BIRD } from '../../src/courses/k25/town/lines.js';
import { calls } from '../../src/courses/k25/town/play.js';

export default async function cuckoo(p, visiting = false) {
  const trip = visiting ? 'walk' : p.options.trip ?? 'walk', P = 'game.place.probe', b = P + '.bird', D = b + '.D', o = P + '.room.oven', town = 'k25/town';
  const shot = name => p.shot(name), go = (x, z) => p.go(x, z, { near: .26 });
  const until = async (s, n = 30) => {
    await p.run('play.pass(' + n + ', () => !!(' + s + '))'); await p.until(s, .2);
  }, yes = async (label, expr) => p.ok(label, await p.run(expr));
  const setup = async (mem = {}, plate = 2, bridge = true) => {
    const places = { 'k25/plain': plate ? before(plate === 3 ? 'leave' : 'hour') : {}, 'k25/land': { plate }, 'k25/coast': { bridge }, [town]: mem };
    await p.run(`import('/src/game/save.js').then(({save})=>{const here=save.course('k25').places;for (const [k,v] of Object.entries(${JSON.stringify(places)})) {const m=here[k]??={}; for(const key in m)delete m[key];Object.assign(m,v)} save.keep()})`);
    await p.travel(town);
  };
  const still = async () => { await p.wait(.45); await p.read(); await p.wait(.32); };
  const watch = async (expr, max = 90) => {
    for (let i = 0; i < max * 2; i++) {
      if (await p.run(expr)) return;
      if (await p.run('!!game.ui.saying')) await p.act();
      await p.wait(.3); await p.run('play.pass(4, () => !!(' + expr + ') || !!game.ui.waiting)');
    }
    await until(expr, 1);
  };
  const quiet = async () => { await watch('!' + b + '.task && !' + P + '.talking', 90); await p.wait(.5); };
  const ask = async i => { await watch(b + '.asking===' + i, 80); await p.wait(.65); };
  const reply = async y => { if (p.phone) await p.click(y ? 'ΝΑΙ, βγαίνει' : 'ΟΧΙ, μένει μέσα'); else await p.key(y ? 'KeyE' : 'KeyQ'); };
  /* Whoever only stands there has her begin the trays by herself. */
  const pull = async () => { await go(4.32, 20.52); if (!await p.run('!!' + b + '.task')) await p.use('cuckoo'); };
  const point = q => p.run(D + '.where(' + JSON.stringify(q) + ')');
  const step = async q => { const { x, z } = await point(q); await go(x, z); await p.wait(.42); };
  const circle = i => ({ state: 'p' + i }), arrow = i => ({ socket: ['p' + i, 'a'] });
  const use = async q => {
    if (!('tap' in p.options)) { await step(q); await p.act(); return; }
    const { x, z } = await point(q);
    const xy = await p.run(`(()=>{const c=game.view.camera,v=c.position.clone().set(${x},3.12,${z}).project(c);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]})()`);
    await p.click(xy); await p.wait(1.42);
  };
  const lay = async (i, j, name) => {
    await use(arrow(i)); await p.wait(.41); await yes('arrow in hand', D + '.held?.from==="p' + i + '"');
    if (name) { await shot(name + '-held'); await p.wait(1.15); }
    await use(circle(j)); await p.wait(.22);
    await watch('!' + b + '.design.rolling', 5); await p.wait(.76);
    await yes('arrow laid', D + '.machine.moves.some(([f,l,t])=>f==="p' + i + '" && t==="p' + j + '")');
    if (name) await shot(name);
  };
  const double = async i => { await use(circle(i)); await p.wait(.55); };
  const test = async () => { await p.key('KeyT'); await until(b + '.task==="trial"', 2); };
  const write = async () => {
    await until('!!' + P + '.story.paper'); await p.wait(.94); await shot('paper');
    let gap = 0;
    for (let i = 0; i < 80 && !await p.run('!!game.mem.sheets?.cuckoo'); i++) {
      const action = await p.run(`['[data-do="piece:0"]:not([disabled])', '[data-do=read]', '[data-do=next]'].find(q => document.querySelector('.exam-sheet ' + q)) ?? null`);
      if (action) {
        if (action.includes('piece:')) await shot('gap-' + ++gap);
        await p.click('.exam-sheet ' + action);
      }
      await p.wait(.6);
    }
    await yes('June 2015', '!!game.mem.sheets?.cuckoo'); await still(); await step(circle(1)); await shot('written');
  };
  if (!visiting) await p.begin();
  const drawn = { baker: 2, called: 5 };
  const machine = (to = [1,2,1], final = 2) => ({ ...drawn, cuckoo: { n: 1, text: JSON.stringify({
    up: to.slice(1).map((_, i) => 'p' + (i + 1)), moves: to.map((v, i) => ['p' + i, 'a', 'p' + v]), finals: final < 0 ? [] : ['p' + final]
  }) } });
  const hot = { ...machine(), sings: true };
  const again = async (...a) => { if (await p.run('game.name==="k25/town"')) await p.travel('yard'); await setup(...a); };
  const hurry = async () => { await p.wait(.2); await p.act(); };
  if (trip === 'restart') {
    await setup({ ...machine(), fails: { extra: 1 } }); await p.warp(-2.1, 22.4, 180); await p.wait(.6);
    await p.key('Escape'); await p.wait(.5); await p.click('[data-room=again]'); await p.wait(1.3);
    await until('game.mode==="play"'); await p.warp(-2.1, 22.4, 180); await p.wait(.55);
    await yes('back to the first circle with all five slips', 'game.mem.called===5 && !game.mem.fails && !game.mem.cuckoo && !' + D + '.machine.moves.length');
    await shot('again'); return;
  }
  if (trip === 'alone') {
    for (const [i,mem] of [{},{baker:2,called:1},machine(),hot,{...hot,took:true}].entries()) {
      await again(mem,0,false); await p.warp(4.32,20.52,180); await pull(); await p.wait(1);
      await yes('she has stayed on the other bank', '!'+P+'.granny.here && !'+b+'.task');
      if (!i) await shot('alone');
      await still(); p.ok('just a clack',p.heard.at(-1)?.text === BIRD.alone);
      await go(-2.1,22.4); await p.wait(.6);
      await yes('no machine, no task', '!'+b+'.design.open && !'+b+'.goal() && !document.querySelector(".panel [data-key=KeyT]")');
    }
    return;
  }
  if (trip === 'leave') {
    const { by='step', which='01234567' } = p.options;
    for (const i of [...which].map(Number)) {
      const mem = [{baker:1},{baker:2,called:0},{baker:2,called:3},machine(),machine(),hot,hot,{...hot,took:true}][i];
      await again(mem); p.still = i===3 || i===4;
      if (i<3) {
        await p.warp(4.32,20.52,180); await pull();
        if (i===0) await p.wait(1.6);
        else { const at = i===1?0:3; await ask(at); await reply(false); await ask(at+1); }
      } else if (i<5) {
        await p.warp(-2.1,22.4,180); await p.wait(.7);
        if (i===3) { await step(arrow(0)); await p.act(); await p.wait(.3); await yes('holding', '!!'+D+'.held'); }
        else { await test(); await p.wait(1.35); }
      } else if (i<7) {
        await p.warp(8.76,20.8,180); await p.wait(.6);
        if(i===6) { await p.use('buns'); await p.wait(.95); }
      } else {
        await p.warp(5.3,23.2,180); await p.wait(2.6); await p.use('granny'); await until('!!'+P+'.story.paper'); await p.wait(.94);
        for (let j = 0; j < 20 && !await p.run(`!!document.querySelector('.exam-sheet [data-do="piece:0"]')`); j++) {
          if(await p.run('!!document.querySelector(".exam-sheet [data-do=next]")')) await p.click('.exam-sheet [data-do=next]');
          await p.wait(.62);
        }
        await p.click('.exam-sheet [data-do="piece:0"]'); await p.wait(1);
        if(by==='step') { await p.click('.exam-sheet [data-do=later]'); await p.wait(1); }
      }
      if (by==='menu') {
        await p.key('Escape'); await p.wait(.5); await p.click('[data-room=leave]'); await p.wait(1);
        await until('game.name!=="k25/town" && game.mode==="play"', 10); await p.travel(town);
      } else if (by==='reload') { await p.reload(); await p.begin(); await p.travel(town); }
      else {
        p.still = true;
        if (i===5 || i===6) { await go(12.9,22); await go(21,22); }
        else { await go(0,24); await go(0,32); }
        await p.wait(.65);
        await yes('left on foot '+i,'Math.hypot(game.hero.x-7.65,game.hero.z-19.3)>12');
      }
      await yes('nothing held '+i, '!'+b+'.task && !'+D+'.held && !'+P+'.story.paper');
      const check=['game.mem.baker===1','game.mem.called===0','game.mem.called===3','game.mem.called===5 && !!game.mem.cuckoo','!game.mem.sings && !!game.mem.cuckoo','game.mem.sings','game.mem.sings && !game.mem.took','!!game.mem.drafts?.cuckoo && !game.mem.sheets?.cuckoo'];
      await yes('remembers '+i,check[i]);
      if (i===3) { await p.warp(-2.1,22.4,180); await p.wait(.6); await yes('old arrow returned', D+'.machine.moves.length===3'); }
      if (i===7) { await p.warp(5.3,23.2,180); await p.wait(2.6); await p.use('granny'); await until('!!'+P+'.story.paper'); await p.wait(1); await shot('resumed'); }
    }
    return;
  }
  if (trip === 'trays') {
    for (const i of [...(p.options.which || '01234')].map(Number)) {
      const first = i < 3 ? 0 : 3;
      await again({ baker: 2, called: first }, i === 0 ? 0 : 3);
      await p.warp(4.55,20.43,180); await pull();
      for (let n = 1; n <= 3; n++) {
        for (let j = first; j <= i; j++) { await ask(j); await reply(j === i ? !calls(j) : calls(j)); if (n !== 1 || i !== j) await hurry(); }
        await until(P + '.talking'); await p.wait(.65);
        if (n === 1) await shot('wrong-' + i);
        await still();
      }
      await ask(first); await shot('help-' + i);
      await yes('back to the same tray with one answer', 'game.mem.called===' + first + ' && document.querySelectorAll(".cuckoo-tray button").length===1');
      p.ok('grandma helps', p.heard.some(l => l.text?.includes('Έλα, θα το γράψουμε μαζί. Πάτα b, μετά')));
    }
    return;
  }
  if (trip === 'errors') {
    p.still = true;
    const cases = [['extra',[1,0],0,''],['extra',[1,2,1],1,'a'],['missing',[1,2,1],-1,'aa'],['same',[1,2,2],2,'aaa'],['start',[1,2,0],2,'aaaa'],['start',[0],-1,'aa'],['same',[1,1],-1,'aa']];
    for (const i of [...(p.options.which || '0123456')].map(Number)) {
      const [type, to, end, w] = cases[i];
      await again(machine(to, end)); await p.warp(-2.1,22.4,180); await p.wait(.74);
      for (let n = 1; n <= 3; n++) {
        await test(); await hurry();
        await until(P + '.talking', 55); await p.wait(.8);
        await yes('red ' + type + ' on ' + (w || 'ε'), 'game.mem.red?.word==="' + w + '" && game.mem.fails?.' + type + '===' + n);
        if (n === 1) await shot('wrong-' + i);
        await still(); await quiet();
      }
      await shot('help-' + i); await yes('just the repair', '!document.querySelector(".panel [data-key=KeyT]")');
      if (type === 'extra' || type === 'missing') await double(end < 0 ? 2 : end);
      else await lay(to.length - 1, to.length === 3 ? 1 : to.length);
      await yes('no red', '!game.mem.red');
    }
    return;
  }
  if (trip === 'street') {
    await setup({ ...hot, took: true, sheets: { cuckoo: true } }, 3);
    const actors = P + '.pop.actors', post = actors + '.post';
    await p.warp(0, 22.4, 180); p.still = true; await go(0, 26.1);
    await until(post + '.z<27 && ' + post + '.z>24', 180);
    await p.wait(.42); await shot('post'); await p.wait(2);
    await yes('he can stay on the third circle', D + '.over==="p2"');
    await go(4.95, 22.1); p.still = false; await go(7.14, 20.25); await p.look(180, 9);
    await p.wait(5); await shot('door'); await p.wait(23);
    await yes('still baking', o + '.state.counter==="gold"');
    /* The normal test warp looks for the lowest floor. These neighbours live on the roofs. */
    const above = async (x, y, z, yaw = Math.PI) => { await p.run(`game.warp(${x},${z},${yaw},.28,${y})`); await p.wait(.2); };
    await above(7.6, 8.5, 18.7, 0); await p.look(0, 30);
    if (p.phone) { await p.key('Space'); await p.walk(0, 1, .34); }
    else { await p.down('KeyW'); await p.key('Space'); await p.wait(.37); await p.up('KeyW'); }
    await until('game.hero.y < 8 && game.motor.body.vy > 0', 2); await p.wait(.22);
    await yes('the awning throws him up', 'game.hero.y > 6.1'); await shot('awning'); await p.wait(2);
    const see = async id => { await p.use(id); await p.wait(.17); await yes(id + ' has an answer', P + '.talking || !!game.ui.saying'); await still(); };
    await p.warp(7.3, 20.85, 180); await until(actors + '.baker.z>19.65 && '+actors+'.baker.x>6', 45);
    await see('baker'); await see('granny');
    await above(0, 3, 32.5);
    await until(post + '.z>30.8 && ' + post + '.z<31.6', 180); await p.act();
    await yes('even the postman', P + '.speaker==="post"'); await still();
    for (const [id,x,y,z] of [['master',11.1,14,-11.35], ['lad',-5.96,37,-16.3], ['gear',-24.8,14,-19.7],
      ['donkey',5.94,14,4.62], ['tortoise',7.4,14,4.62], ['boxes',7.05,8.5,7.53], ['wash',-17.24,8.5,.4]]) {
      await above(x,y,z); await see(id);
    }
    await above(-9.65,14,-4.55); await see('bear');
    for (const id of ['gold','grey']) {
      await above(8,8.5,15.46); const cat = actors + '.' + id;
      await until(cat + '.x>7.7 && ' + cat + '.x<8.3', 40); await p.act();
      await yes(id + ' answers', P + '.speaker==="'+id+'"'); await still();
    }
    return;
  }
  if (trip === 'forever') {
    await setup({ ...hot, took:true, sheets:{cuckoo:true} },3); await p.warp(4.6,20.48,180); await p.wait(.4);
    await p.run(`(()=>{const o=${o}, r={since:0,black:0,gold:0,pale:0,pulls:0}, original=o.put, pull=o.chain;window.round=r;
      o.chain=(...a)=>{r.pulls++;return pull(...a)};
      o.put=(key,t)=>{if(t==='black')r.black++;if(key==='counter'&&t==='gold')r.gold++;return original(key,t)};
      const step=o.update;o.update=(dt)=>{step(dt);const pale=${P}.pop.all.find(q=>q.id==='baker').carry===o.tools.pale;if(pale&&!r.show)r.pale++;r.show=pale;if(o.busy)r.since+=dt;else r.since=0;r.worst=Math.max(r.worst||0,r.since)}})()`);
    let seed = 7; for (let i=0;i<50;i++) {
      await p.wait(.27 + ((seed=seed*16807%2147483647)/2147483647)*4.9);
      if (await p.run('game.ui.saying')) await p.read();
      await p.act();
      if (i===6 || i===20 || i===49) await shot('pull-'+i);
    }
    await p.wait(4); await p.read(); const gold = await p.run('round.gold'); await p.wait(55);
    console.log(await p.run('round'));
    await yes('fifty pulls, no coal and gold again', 'round.pulls>=50 && !round.black && round.pale<=50 && round.worst<2 && round.gold>'+gold);
    await until('!'+o+'.busy', 5); await shot('gold'); return;
  }
  const plate = Number(p.options.plate ?? 2);
  if (!visiting) await setup(trip === 'walk' ? {} : trip === 'paper' ? hot : drawn, plate);
  if (trip !== 'paper') {
    if (!visiting) await p.warp(0, 22.1, 180);
    await p.wait(1.2);
    if (trip === 'walk') {
      if (!visiting) for (const [i, name] of ['welcome','burnt','closed'].entries()) {
        await watch('game.ui.saying && ' + P + '.speaker===' + JSON.stringify(BIRD.first[i][0])); await p.wait(2.4); await shot(name);
        if (i !== 2) await p.act();
      }
      await still(); await go(3.2, 22.3); await p.look(145, 8); await shot('bakery');
      await pull(); await p.wait(2.2); await shot('put');
      await until(o + '.state.pull>.025'); await shot('pull');
      await watch(o + '.state.smoke'); await p.wait(.62); await shot('smoke');
      for (let i = 0; i < 5; i++) {
        await ask(i); await shot('ask-' + i); await reply(calls(i));
        if (i === 1) { await until(o+'.tools.raw.rotation.y>1.1'); await shot('turn'); }
        if (i === 2) { await until(o + '.state.counter==="gold"'); await p.wait(.62); await shot('gold'); }
        if (i === 3) { await p.wait(.39); await shot('three'); }
      }
      await watch(P + '.shown===' + D); await p.wait(.96); await shot('design'); await still();
    }
    p.still = true;
    await step(circle(0)); await still(); await shot('start');
    for (const [i, j] of [[0, 1], [1, 2], [2, 2]]) await lay(i, j, 'arrow-' + i);
    await double(2); await shot('double'); await p.wait(1.65); await test();
    await until(o + '.state.out>.55'); await shot('bird'); await p.wait(.45); await shot('call');
    await until('!!game.mem.red', 50); await until(b + '.showingTray'); await p.wait(.38); await shot('white'); await until(P + '.talking'); await p.wait(.7); await shot('pale'); await still(); await quiet(); await shot('red');
    await lay(2, 1, 'back'); await test(); await hurry(); await until('!!game.mem.sings', 55); await p.wait(.67); await shot('warm'); await still(); await quiet();
    await go(4.95, 22.1); p.still = false;
  } else await p.warp(7, 22, 180);
  await go(8.8, 20.9); await p.use('buns'); await watch(P + '.speaker===null && ' + P + '.talking'); await p.wait(.53); await shot('parcel');
  await still(); await quiet(); await p.wait(2); await p.use('granny'); await write();
  p.still = false;
  await yes('the plate stays where it was', plate === 2 ? "game.hero.carrying?.name==='7:12'" : '!game.hero.carrying');
}

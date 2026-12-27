/* The complete worked game of docs/script-duel.md. Keys or fingers only, including a refusal and a loss on each board.
   --intro leaves during the third line, comes back and watches the first letter. --fast wins with the first word on six.
   --later plays through all six boards, keeping the pages where the theorem is named.
   --review follows the two walks on the same arrows, opens G and reads the first paper.
   --changes checks the full game and photographs its changed moments.
   --examples with --sizes photographs just the alternate paper examples. --fullrow starts with twelve tiles.
   --sizes wins with an offset power, then starts with one circle and wins by adding twice.
   The probe lets the clock stop on a particular step. It never gives a move. --pages photographs every page as well, --from=60 starts taking pictures at step 60.
     tools/turn.sh node tools/play.mjs tools/play/duel.mjs /tmp/duel --phone --size=390x844 */
import { readFileSync } from 'node:fs';
import { BANNER, BIG, CALL, KEYS, LINE, NO, STARTING as S, PAPERS, SPOTS, TASK } from '../../src/trials/duel/words.js';

const lines = readFileSync(new URL('../../docs/script-duel.md', import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('> Δ: ')).map(l => l.slice(6, -1));
const keys = { a: 'left', b: 'right', w: 'up', s: 'down', c: 'swap', e: 'big', q: 'rise' };
export default async p => {
  const key = async c => p.phone ? p.click('.duel-key.' + keys[c]) : p.key('Key' + (c === 'b' && await run("du.match.phase==='times'") ? 'D' : c.toUpperCase()));
  /* A hardware key can still arrive when its touch button has gone. */
  const hardware = async c => {
    for (const type of ['keyDown', 'keyUp']) await p.page.send('Input.dispatchKeyEvent', { type, code: 'Key' + c, key: c.toLowerCase(), windowsVirtualKeyCode: c.charCodeAt(0) });
    await p.wait(.04);
  };
  const go = () => key('e'), run = code => p.page.run(code);
  const until = async (test, t = 9) => {
    const ok = await run(`(async()=>{const ready=()=>${test};if(!ready())await play.pass(${t},ready);return ready()})()`);
    if (!ok) throw Error(test + ' at ' + JSON.stringify(await run('[du.beat,du.match.level,du.match.phase,du.match.word,du.bubble]')));
  };
  const beat = name => until("du.beat==='" + name + "'", 18), ready = async () => { await until('!du.busy', 16); await p.wait(.26); };
  let i = 0;
  async function shot(name, expected) {
    const label = String(++i).padStart(3, '0') + '-' + name;
    if (i < +(p.options.from ?? 1) && !p.options.retake?.split(',').includes(String(i))) return;
    /* The HUD measures the folded task on one frame and places the panel on the next. The game clock alone cannot advance layout. */
    if (p.phone) await run('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))');
    const s = await run(`(() => {
      const strip = document.querySelector('.duel'), buttons = [...document.querySelectorAll('.duel-key')].filter(b => getComputedStyle(b).visibility !== 'hidden' && b.offsetWidth);
      const box = b => b.getBoundingClientRect(), shown = du.floor.now;
      const bubble = document.querySelector('.duel-bubble'), talk = document.querySelector('.talk.on');
      const bad = buttons.filter(b => box(b).height < 55.9 || box(b).width < 55.9 || getComputedStyle(strip).visibility === 'visible' && box(b).top < box(strip).bottom && box(b).right > box(strip).left || box(b).left < 0 || box(b).right > innerWidth + 1);
      /* No button over another, whatever was open before. */
      const seen=buttons.filter(b=>getComputedStyle(b).visibility==='visible').map(b=>[b,box(b)]);
      for (const [i,[b,p]] of seen.entries()) if (seen.some(([,q],j)=>j<i && Math.min(p.right,q.right)-Math.max(p.left,q.left)>2 && Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>2)) bad.push(b);
      const flag=document.querySelector('.duel-flag'), caption=strip?.querySelector('.duel-caption');
      const visible=e=>e && e.offsetWidth && getComputedStyle(e).visibility==='visible';
      const camera=game.view.camera;
      const project=(x,y,z)=>camera.position.clone().set(x,y,z).project(camera);
      const invitation=document.querySelector('.duel-beside');
      if (visible(invitation) && innerWidth<innerHeight) {
        const {x,y,z}=game.hero;
        if (box(invitation).top < (1-project(x,y,z).y)*innerHeight/2) bad.push(invitation);
      }
      if (shown.intro && visible(talk)) {
        const overlaps=(a,b)=>a.top<b.bottom && a.bottom>b.top && a.left<b.right && a.right>b.left;
        const topic=strip.dataset.topic;
        const floor=(x,y,z)=>{const v=project(7+x,y,-12.5+z);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]};
        const area=(w,y,z,h,d)=>{
          const [left,bottom]=floor(-w,y,z), [right]=floor(w,y,z), [,top]=floor(0,y+h,z-d);
          return {left,right,top,bottom};
        };
        const lit={circles:area(1.2,.05,-.65,0,2),board:area(3.35,2.17,-4.9,1.86,0),
          row:area(4.56,.05,.66,0,1.32),keys:area(1.73,.04,3.13,0,.86)}[topic];
        for(const e of [talk,talk.querySelector('.who')]) {
          if (overlaps(box(e),box(strip)) || lit && overlaps(box(e),lit) || buttons.some(b=>overlaps(box(e),box(b))))bad.push(e);
        }
      }
      if (game.ui.aim.open && !du.page) {
        const card = document.querySelector('.goal .card');
        if (box(card).bottom > innerHeight || card.scrollWidth > card.clientWidth + 1) bad.push(card);
      }
      if (strip && !du.page) {
        const words = [bubble, talk];
        for(const e of words) if(visible(e)&&e.textContent && !e.closest('.off')) {
          const r=box(e);
          if(r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1)bad.push(e);
          if (e===bubble && buttons.some(b=>r.bottom>box(b).top && r.top<box(b).bottom && r.right>box(b).left && r.left<box(b).right))bad.push(e);
        }
      }
      if(strip && !du.page && shown.bar && strip.querySelectorAll('.duel-word i u').length !== 2)bad.push(strip);
      if(visible(strip) && shown.line && !du.page && !du.busy){
        if(!!visible(caption)===!!visible(flag))bad.push(strip);
        if(visible(caption) && (box(caption).left<box(strip).left || box(caption).right>box(strip).right))bad.push(caption);
      }
      if(strip && !du.page && !shown.power && (strip.innerText.includes('n =') || visible(document.querySelector('.duel-key.up'))))bad.push(strip);
      if(strip && !du.page && shown.machine.real && !shown.machine.at && strip.querySelector('.duel-label').textContent)bad.push(strip);
      if(strip && innerWidth<innerHeight && !du.page && !game.ui.aim.open && box(strip).bottom>345)bad.push(strip);
      if(!du.page && visible(flag) && shown.line && !du.busy){
        const row=du.floor.project(), edge=box(flag);
        if(!row || Math.abs(edge.right-(row.x+1)*innerWidth/2)>1.1)bad.push(flag);
        const top=(y,z)=>(1-camera.position.clone().set(7,y,-12.5+z).project(camera).y)*innerHeight/2;
        if(edge.bottom>top(.235,-.3) || edge.left<0)bad.push(flag);
        for(const pin of document.querySelectorAll('.duel-pin:not([hidden])')){
          const p=box(pin);
          if(edge.right>p.left && edge.left<p.right && edge.bottom>p.top && edge.top<p.bottom)bad.push(pin);
        }
      }
      return { bad:bad.map(b => [b.className,box(b).top,box(b).bottom,b.innerText]), width:strip && (strip.scrollWidth - strip.clientWidth), cover:visible(bubble) && box(bubble).top < box(strip).bottom && box(bubble).right > box(strip).left,
        line:talk?.querySelector('.text')?.textContent, topic:strip?.dataset.topic, say:du.bubble, task:document.querySelector('.goal .now p')?.textContent, phase:du.match.phase,
        level:shown.level,n:shown.n, at:shown.machine.at, tally:shown.tally, banner:shown.machine.banner?.text, frame:shown.frame, times:shown.times, page:du.page,
        word:shown.cells.filter(t=>!t.empty).map(t=>t.c).join(''), big:document.querySelector('.duel-key.big')?.getAttribute('aria-label') };
    })()`);
    p.ok(label + ' fits', !s.bad.length && s.width < 2 && !s.cover, JSON.stringify(s.bad) + ' overflow=' + s.width);
    for (const [k, v] of Object.entries(expected ?? {})) p.ok(label + ' ' + k, s[k] === v, String(s[k]));
    if ('middle' in p.options && !(i === 1 || i >= 45 && s.level === 1 || /^(paper-.-1|level-2-word|extra-a|too-many|retry|two|through-the-middle|before|middle-b|repeat-b|remove-b|two-circles|more-b|five-bracket|five-twice|parity|remove-all|stay|extra-b|balanced|level-6|all-a|unbalanced-cut|try-2-4-minus|equal)/.test(name))) return;
    if ('changes' in p.options && i > 47 && !/^(on-square|standing|resumed|aabb|one|wrong|same|unsaid|seven|first-lost|four-lost|equal|retry|try-2-4-(tries|written)|before-opens|first-his|saved|uneven|wrong-side|caught|odd|zero-even|empty-yes|balanced|lost-6|restart|replayed|again-5|again-6|stay|even|extra-a|level-6-opens|north-5|two-cases-0)/.test(name)) return;
    if ('survey' in p.options && !/^(demo-aab|ready-4|miss-6|loop-8|beat-8|erase-0|spring|wrong|after|bracket|first-lost|gift-6|four-lost|equal|extra-a|too-many|fewer|reason-2-2|middle-b|still-mirror|before-b|uneven|wrong-side|unchanged|caught|five-bracket|alternating-1|odd|zero-even|empty-yes|balanced|lost-6|restart|paper-1-4)$/.test(name)) return;
    if ('later' in p.options && !/^(paper-[1236]-1(-scroll-.*)?|language|resumed|restart)$/.test(name)) return;
    if ('examples' in p.options && !/^(beat-[468]|size-.-(start|change-.|admit-0)|size-.-paper-1-[234]|walk-.+-end|full-row-.+)$/.test(name)) return;
    if ('review' in p.options && !/^(intro-.+|ready-4|beat-[468]|ready-[68]|used|bare|wrong-kept|aabb|why-.|bracket|card|walk-.+|still-right|twice|first-lost|late-0|unsaid|one-more-.|power-a|power-both|bracket-4|plus-four|bracket-6|admits-.|sheet-1|paper-1-.+)$/.test(name)) return;
    if (!('quick' in p.options)) await p.shot(label + '.jpg');
  }
  async function line(text, name) {
    if (Array.isArray(text)) { for (const [j, t] of text.entries()) await line(t, name + '-' + j); return; }
    await beat('line'); await p.wait(.14);
    if (await run('game.ui.typing')) await go();
    await p.wait(.22);
    await shot(name, { task: TASK.hear, big: KEYS.go });
    p.ok('line ' + name, (await run('window.spoken.at(-1)')) === text, text);
    await go();
  }
  async function write(r) {
    for (const c of r) { await key(c.toLowerCase()); if (/[AB]/.test(c)) await key('w'); }
    await p.wait(.32);
  }
  async function answer(name, n, at, text, tally) {
    await beat('judge'); await p.wait(.18);
    await shot(name, { n, at, banner: BANNER[text], tally, frame: ['lost', 'no'].includes(text) ? 'out' : 'in' });
  }
  async function made(name, n, at, tally) {
    await ready(); await shot(name, { n, at, times: 1, big: '', banner: BANNER.kept, tally });
  }
  async function follow(text) {
    await beat('line'); await p.wait(.13);
    if (await run('game.ui.typing')) await go();
    const prefix = text === LINE.skip ? 'walk-minus-' : 'walk-plus-';
    const end = await run('du.match.show.machine.at');
    for (const [j, delay] of (text === LINE.skip ? [.46, .42] : [.46, .84, .72, .54, .33]).entries()) {
      await p.wait(delay); await shot(prefix + j, { line: text });
    }
    await until('!du.floor.now.machine.tracing');
    await shot(prefix + 'end', { at: end, line: text });
    await go(); await ready();
  }
  async function count(name, k, tally, frame = 'out') {
    await key(k ? 'b' : 'a'); if (await run('du.beat==="line"')) await follow(k ? LINE.twice : LINE.skip); await p.wait(.35);
    await shot(name, { times: k, frame, tally, big: BIG.give }); await go();
  }
  async function power(name, r, tally, n) {
    await write(r); await shot(name + '-word', { tally }); await go(); await beat('unfold'); await p.wait(.3); await shot(name + '-opens', { n });
  }
  async function paper(l, prefix = '') {
    await key('c'); await p.wait(.2); await shot(prefix + 'paper-' + l + '-1', { page: 1 });
    const last = l === 1 ? 8 : l === 4 || l === 5 ? 3 : 4;
    if ('pages' in p.options) for (let j = 1; j <= last; j++) {
      if (j > 1) {
        await go();
        await shot(prefix + 'paper-' + l + '-' + j, { page: j, big: j === last ? KEYS.close : KEYS.next });
      }
      const rest = `((b)=>b.scrollHeight - b.clientHeight - b.scrollTop)(document.querySelector('.duel-paper.notes section') ?? document.querySelector('.duel-paper'))`;
      if (p.phone && await run('innerHeight>innerWidth && ' + rest + '>1')) {
        for (let i=0; i<10 && await run(rest + '>1'); i++) {
          const [x, bottom, top] = await run(`((r)=>[r.x+r.width/2,r.bottom-18,r.top+14])((document.querySelector('.duel-paper.notes section') ?? document.querySelector('.duel-paper')).getBoundingClientRect())`);
          await p.drag([x, bottom], [x, top]); await p.wait(.45);
          await shot(prefix + 'paper-' + l + '-' + j + '-scroll-' + i);
        }
        p.ok('the paper scrolls to the end', await run(rest + '<2'));
      }
    }
    if ('pages' in p.options) await go(); else await key('q');
    p.ok('closed paper ' + l, (await run('du.page')) === 0);
  }
  async function others(l, n) {
    for (const j of l === 2 ? [n + 1] : []) {
      const prefix = 'try-' + l + '-' + j + '-';
      if (j === n + 1) await line('Κάτσε να βάλω άλλον έναν.', prefix + 'tries');
      await beat('grow'); await p.wait(.04); await shot(prefix + 'written', { n: j, task: TASK.wait, say: j === n + 1 ? '' : CALL.another });
      await p.wait(.13); await shot(prefix + 'circle', { n: j, big: KEYS.faster });
      await beat('unfold'); await p.wait(.32); await shot(prefix + 'unfold');
      await beat('back'); await p.wait(.18); await shot(prefix + 'loop');
      await beat('press'); await p.wait(.29); await shot(prefix + 'minus', { times: 0, frame: 'out' });
      await beat('send'); await p.wait(.29); await shot(prefix + 'send', { big: BIG.give });
      await beat('step'); await p.wait(.45); await shot(prefix + 'again');
      await beat('judge'); await shot(prefix + 'lost', { banner: BANNER.lost });
    }
    const why = l === 6 ? LINE.why[6]('AB') : LINE.why[l];
    for (const [j, text] of why.entries()) await line(text, 'reason-' + l + '-' + (j + 1));
    await ready(); await shot('sheet-' + l); await paper(l);
    if (l !== 6) await go();
  }

  if (p.phone && 'pixel' in p.options) await p.page.send('Emulation.setDeviceMetricsOverride', { width: +p.options.size.split('x')[0], height: +p.options.size.split('x')[1], mobile: true, deviceScaleFactor: 1 });
  await p.begin(); await p.travel('trials'); await p.read();
  await run(`(() => {
    window.du = game.place.probe.all[0].trial.probe; window.spoken = [];
    for (const k of ['say','wrote']) {const f=game.ui[k];game.ui[k]=function(o,...args){if(o.text)spoken.push(o.text);return f.call(this,o,...args)}}
  })()`);
  const intro = 'intro' in p.options;
  if (intro) {
    await p.go(7, -7.5, { near:.22 });
    if (p.phone) {
      const [x,y] = await run("((b)=>[b.x+b.width/2,b.y+b.height/2])(document.querySelector('.stick').getBoundingClientRect())");
      await p.page.finger.put(1,x,y); await p.page.finger.move(1,x,y-46);
    } else await p.down('KeyW');
    await p.wait(.16);
    await shot('footprints', { task:S.feet, say:S.invite, word:'' });
    if (p.phone) await p.page.finger.lift(1); else await p.up('KeyW');
  } else {
    await p.go(7, -8.05, { near: .25 }); await p.wait(1);
    await shot('footprints', { task: S.feet });
  }
  if ('faults' in p.options) {
    await p.wait(8); await shot('alone');
    await p.use('duel-maker'); await p.wait(.2); await shot('beside'); await p.read();
  }
  await p.go(7, -9.65, { near: .22 });
  /* What stands on the table while he says each of his first lines: the word, where the light is, what glows, and the machine's answer. */
  const STANDS = [['', 1, 'circles'], ['', 1, 'board'], ['', 1, 'circles'], ['', 1, 'row'], ['', 1, 'light'], ['a', 2, 'light'], ['ab', 4, 'light', 'first'], ['abb', 3, 'light', 'shortNo'], ['abb', 3, '', 'shortNo'], ['aa', 2, 'light'], ['aab', 4, '', 'lost']];
  for (const [j, text] of S.intro.entries()) {
    const here = () => until('du.seated && du.floor.now.intro===' + (j + 1) + ' && game.ui.saying');
    await here();
    if (intro && j === 3) {
      await p.wait(.2); await key('q'); await p.go(7, -8.05, { near:.22 });
      p.ok('interrupted', await run('!du.seated && !game.ui.saying && !document.querySelector(".duel-hands")'));
      await p.go(7, -9.65, { near:.22 }); await here();
    }
    await p.wait(.14); if (await run('game.ui.typing')) await go();
    await p.wait(.34);
    const [word, at, topic, k] = STANDS[j], waiting = { task:S.watch, word, n:4, at, big:KEYS.go, line:text, banner:k && BANNER[k] };
    await shot('intro-' + (j + 1), { ...waiting, topic });
    if (j === 4) p.ok('the triangle he names is on the strip', await run("document.querySelector('.duel-origin').getBoundingClientRect().width > 8"));
    if (j === 3) {
      await p.wait(1.2); await shot('intro-4-keys', { ...waiting, topic:'keys' });
      if (intro) { await key('a'); await key('b'); await p.wait(5); p.ok('still waiting', await run('du.floor.now.intro===4 && !du.floor.now.cells.length')); }
    }
    await go();
    if ('faults' in p.options && j > 4 && j < 10) { await key('b'); await go(); }   /* in a hurry while his hands are at work */
  }
  await until("du.opening?.scene==='turn'");
  const stage = name => until("du.opening?.scene==='" + name + "'", 16);
  if (intro) {
    await p.wait(.4); await shot('turn', { word:'', say:S.luck, task:S.turn(4) });
    await p.key('Escape'); await p.wait(.3); await p.click('[data-room=again]'); await p.wait(1.5);
    await until('game.mode==="play"'); await p.go(7, -9.65, { near:.22 });
    await until('du.seated && du.floor.now.intro===1 && game.ui.saying', 15);
    p.ok('menu brings the introduction back', await run('spoken.at(-1)') === S.intro[0]);
    return;
  }
  if ('faults' in p.options) {
    await shot('rushed', { word:'', say:S.luck, task:S.turn(4) });
    return;
  }
  if ('fast' in p.options) {
    await stage('turn');
    for (const [i, say] of [NO.empty, 'Πάτα a ή b.', ''].entries()) { await go(); await shot('nothing-' + i, { say }); }
    await write('a'.repeat(12)); await ready();
    for (const [i, say] of [NO.full, 'Δεν χωράει άλλο γράμμα.', ''].entries()) { await key('b'); await shot('full-' + i, { say }); }
    await go(); await p.wait(.3); await shot('dozen', { banner:BANNER.no });
    for (const [i, say] of [CALL.tried, 'Δώσε της μια άλλη.', ''].entries()) { await go(); await shot('repeat-' + i, { say }); }
    for (let k=0;k<12;k++) await key('s');
    await ready();
    for (const [n,w] of [[4,'aaab'],[6,'aaaaab']]) {
      await stage('turn'); await write(w); await ready(); await shot('first-' + n, { word:w });
      await go(); await stage('gold'); await p.wait(.4); await shot('win-' + n, { banner:BANNER.lost }); await go();
      if (n===4) {
        await stage('check'); await until('du.floor.now.cells.length===1'); await p.wait(.2); await shot('his-key');
        await key('q'); await p.wait(.6); await shot('left-check'); await p.act(); await until('du.seated');
        await until('!!du.floor.now.machine.banner'); await p.wait(.35); await shot('his-answer',{ banner:BANNER.kept });   /* aaab beats the six as well, so he tries aabb */
      }
    }
    await line(LINE.erase, 'skip'); await ready(); await shot('straight', { task: TASK.bare, n:3 });
    p.ok('no eight or third stroke', await run('du.floor.now.marks.you===2 && !spoken.includes(' + JSON.stringify(S.check[8]) + ')'));
    for (let k=0;k<3;k++) {
      if (!k) await write('ab');
      await go(); if (!k) await line(LINE.after, 'fresh'); await ready();
      await shot('short-' + k, { say:[CALL.short('ab',3),'Έτσι δεν με πιάνεις!', ''][k] });
    }
    return;
  }
  for (const n of [4,6,8]) {
    await stage('turn'); await p.wait(.24); await shot('ready-' + n, { task: S.turn(n), n });
    await go(); await shot('empty-' + n, { say: n === 4 ? NO.empty : n === 6 ? 'Πάτα a ή b.' : '' });
    if (n === 4) { await write('aab'); await ready(); await go(); await shot('copied', { word:'aab', say:S.mine }); for (let k = 0; k < 3; k++) await key('s'); await ready(); }   /* the word he has lost with himself is no win */
    await write('a'); await go(); await p.wait(.35); await shot('miss-' + n, { banner: BANNER.no });
    await ready(); await write('a'.repeat(n === 4 ? 2 : n / 2 - 1) + 'b'); await ready();
    if (n === 6) {
      await go(); await shot('used', { word:'aaab', say:S.used });
      if ('fullrow' in p.options) {
        await go(); await shot('full-row-used', { say: 'Αυτή τη νίκη τη μέτρησα ήδη.' });
        await go(); await shot('full-row-quiet', { say: '' });
      }
      await key('s'); await write('aab'); await ready();
    }
    await shot('loop-' + n);
    p.ok('forecast only on four', await run("document.querySelector('.duel-label').textContent") === (n === 4 ? S.caption(true) : ''));
    await go(); await stage('gold'); await p.wait(.44); await shot('beat-' + n, { banner: BANNER.lost, task:S.score(n / 2 - 1), say:n === 4 ? S.chalk : '' }); await go();
    if (n < 8) { await stage('paint'); await p.wait(.5); await shot('paint-' + n); await stage('check');
      for (const k of [1,2,n/2+1]) {
        await until('du.floor.now.cells.length===' + k); await p.wait(.2); await shot('key-' + n + '-' + k);
        p.ok('only his keys move', !await run("document.querySelector('.duel-key.playing')"));
      }
      await until("du.floor.now.machine.banner"); await p.wait(.17); await shot('check-' + n, { banner: n === 4 ? BANNER.kept : BANNER.no });
      await p.wait(1.1); await shot('return-' + n, { banner: n === 4 ? BANNER.kept : BANNER.no });
      await p.wait(.8); await shot('still-' + n, { banner: n === 4 ? BANNER.kept : BANNER.no }); }
  }
  if ('early' in p.options) return;
  await line(LINE.erase, 'erase'); await ready(); await shot('bare', { task: TASK.bare, at: 1 });
  if ('fullrow' in p.options) {
    await write('aaaaaabbbbbb'); await go();
    await line([LINE.limit, LINE.after, CALL.dare, LINE.tight], 'full-row-why');
    await ready(); await shot('full-row-remove', { task: TASK.remove });
    await key('b'); await shot('full-row-over', { say: NO.over });
    await key('a'); await follow(LINE.skip); await go();
    await line(LINE.late[0], 'full-row-both'); return;
  }
  if ('sizes' in p.options) {
    for (const [r, first, keys] of [['aAbB', 3, 'baa'], ['AAaBBb', 1, 'bb']]) {
      const prefix = 'size-' + first + '-';
      await write('aabb'); await go();
      if (first === 3) await line([LINE.limit, LINE.after, CALL.dare, LINE.keys], prefix + 'bare');
      await ready(); await shot(prefix + 'start');
      await key(first === 3 ? 'b' : 'a'); if (await run('du.beat==="line"')) await follow(first === 3 ? LINE.twice : LINE.skip); await go();
      if (first === 3) await line([...LINE.late, LINE.wipe], prefix + 'late');
      await ready(); await shot(prefix + 'write', { task: first === 3 ? TASK.wiped : TASK.write });
      await write('ab'); await go();
      await line(first === 3 ? LINE.gift : 'Πάλι δεν έκανε βόλτα το φως, οπότε δεν έχεις τι να αλλάξεις.', prefix + 'gift');
      await ready(); await write(r); await p.wait(.5); await shot(prefix + 'word'); await go();
      if (first === 3) {
        await beat('call'); await shot(prefix + 'growing'); await beat('step'); await shot(prefix + 'three', { say: CALL.stop(3) });
      }
      for (const [index, keyName] of [...keys].entries()) {
        const n = first + index;
        await ready(); await shot(prefix + 'bracket-' + n, { n, times:1 });
        await key(keyName); if (await run('du.beat==="line"')) await follow(keyName === 'b' ? LINE.twice : LINE.skip); await p.wait(.3); await shot(prefix + 'change-' + n, { task:TASK.submit(n), frame:'out' });
        await go(); await beat('judge'); await shot(prefix + 'gold-' + n, { banner:BANNER.lost });
      }
      await line(first === 3 ? [LINE.more(6), LINE.hundred, LINE.admit, LINE.terms] : LINE.more(3), prefix + 'admit');
      await ready(); await paper(1, prefix);
      if (first === 3) {
        await key('q'); await p.go(4.75, -7.65, { near:.16 }); await p.wait(.45); await p.act(); await until('du.seated'); await ready();
      }
    }
    return;
  }
  await go(); await shot('empty', { say: '' }); await write('aab'); await go();
  await beat('spring'); await p.wait(.12); await shot('spring', { task: TASK.paint });
  await answer('wrong-walk', 3, 2, 'no', 'a: 2 · b: 1');
  await line(LINE.after, 'after'); await ready(); await shot('wrong-kept', { task: TASK.accepted });
  await go(); await shot('wrong', { frame: 'out', say: NO.not(1, 'aab', { w: 'aab' }) });
  await go(); await shot('wrong-twice', { say: 'Η aab είναι λάθος, γιατί έχει 2 a και 1 b.' });
  await go(); await shot('wrong-quiet', { say: '' });
  await write('b'); await shot('aabb', { tally: 'a: 2 · b: 2', big: BIG.give }); await go();
  await beat('step'); await p.wait(.23); await shot('first-step'); await p.wait(.28); await shot('last-new');
  await line([LINE.limit, CALL.dare, LINE.keys], 'why');
  await made('bracket', 3, 2, 'a: 2 · b: 2');
  const card = () => p.phone ? p.click('.goal .now') : p.key('KeyG');
  /* The shared HUD lets the last line settle for 700 ms of quiet before switching back to the panel. */
  await p.wait(.85);
  await card(); await p.wait(.4);
  await shot('card');
  p.ok('the reason is on the card', await run('document.querySelector(".goal").innerText.includes(' + JSON.stringify(TASK.reason) + ')'));
  if (await run('game.ui.aim.open')) await card(); await p.wait(.3);
  /* Measure the projected rim and an ordinary tile at the same camera position. */
  const [ring, tile] = await run(`(() => {
    const camera=game.view.camera, y=(h,z)=>camera.position.clone().set(7,h,-12.5+z).project(camera).y*innerHeight/2;
    return [y(.052,-1.73-du.floor.radius)-y(.052,-1.73+du.floor.radius), y(.115,-.3)-y(.035,.3)];
  })()`);
  console.log('Projected heights in pixels', { ring, tile });
  p.ok('rings as tall as tiles', Math.abs(ring - tile) < 1);
  /* The count of one hides the big button. A phone with a keyboard still accepts E. */
  for (const [i, say] of [NO.one, 'Πάλι ίδια την άφησες τη λέξη.', ''].entries()) {
    await hardware('E');
    await shot('one-' + i, { say });
  }
  await shot('dare', { task: TASK.dare });
  await hardware('S');
  await shot('no-letter-here', { say: NO.count });
  await key('a'); await follow(LINE.skip); await shot('still-right', { task: TASK.good, times: 0, at: 2 });
  await key('a'); await shot('under', { say: NO.under });
  await key('b'); await shot('back-to-one', { times: 1, at: 2 });
  await count('out-ab', 0, 'a: 1 · b: 1', 'in'); await answer('still-valid', 3, 2, 'kept', 'a: 1 · b: 1'); await ready();
  await shot('same', { task: TASK.again, times: 1 });
  for (const [i, say] of ['Πάλι ίσα a και b έβγαλες, οπότε ίσα έμειναν.', ''].entries()) {
    await key('a'); await go(); await ready(); await shot('same-' + i, { say });
  }
  await count('twice', 2, 'ένα a μετά από b'); await answer('first-lost', 3, 2, 'lost', 'ένα a μετά από b');
  await line(LINE.late, 'late'); await line(LINE.wipe, 'wipe'); await beat('erase'); await shot('empty-floor');
  await ready(); await shot('unsaid', { n: null, task: TASK.wiped, say: CALL.write });
  await write('aaabbb'); await go(); await beat('step'); await shot('seven', { n: 7 });
  await answer('no-loop', 7, 7, 'kept', 'a: 3 · b: 3');
  await line(LINE.gift, 'one-more'); await ready(); await shot('power-ready', { word: '', task: TASK.grow.replace('ⁿ', 'n') });
  await key('w'); await shot('power-alone', { say: NO.alone });
  await write('aaaaaabbbbbb'); await go(); await beat('step'); await p.wait(1.38); await shot('thirteen', { n: 13 }); await line(CALL.use, 'use'); await ready();
  await write('a'); await shot('one-a'); await key('w'); await p.wait(.5); await shot('power-a');
  await key('w'); await shot('power-again', { say: 'Γράψε πρώτα a ή b.' });
  await write('b'); await shot('power-ab'); await go(); await shot('not-every-n', { frame: 'out', say: NO.not(1, 'Ab', { n:2, w:'aab' }) });
  await key('w'); await p.wait(2.4); await shot('power-both', { tally: '✓ για κάθε n · a: n · b: n' }); await go();
  for (let n = 1; n <= 4; n++) {
    await until("du.beat==='expand' && du.floor.now.n===" + n); await p.wait(.2);
    await shot('pair-' + n, { n, word: 'a'.repeat(n) + 'b'.repeat(n) });
  }
  await beat('call'); await shot('growing', { say: CALL.growth }); await beat('step'); await shot('stay-four', { say: CALL.stop(4) });
  for (const n of [4,5,6]) {
    if (n > 4) {
      if (n === 5) { await beat('call'); await shot('again', { say: CALL.add[0] }); }
      await beat('fold'); await p.wait(.25); await shot('fold-' + n, { say: n === 5 ? CALL.add[1] : CALL.another });
      await beat('expand'); await p.wait(.22); await shot('grow-' + n, { n });
      await beat('step'); await hardware('A'); await hardware('D');
    }
    await beat('spring'); await p.wait(.12); await shot('spring-' + n);
    await beat('back'); await p.wait(.16); await shot('return-' + n);
    await made('bracket-' + n, n, n - 1, `a: ${n} · b: ${n}`);
    p.ok('waits for the player on ' + n, await run('du.match.count===1 && du.floor.now.cue===' + JSON.stringify(n === 6 ? 'left' : 'both')));
    if (n === 5) {
      await key('q'); await p.wait(.4); await p.act(); await until('du.seated'); await ready(); await p.wait(.8);
      await shot('five-back', { n:null }); await go(); await beat('step'); await go(); await ready(); await shot('five-again', { n:5, times:1 });
    }
    if (n === 6) { await key('b'); await shot('full-six', { say: NO.over }); }
    if (n === 4) {
      await key('b'); await shot('plus-four', { at:3, task:TASK.submit(4) }); await key('a');
    }
    const tally = `a: ${n - 2} · b: ${n}`;
    await count('out-' + n, 0, tally); await answer('lost-' + n, n, n - 1, 'lost', tally);
  }
  await line([LINE.more(7), LINE.hundred, LINE.admit, LINE.terms], 'admits'); await ready(); await shot('sheet-1'); await paper(1); if ('review' in p.options) return; await go();

  await line(CALL.next, 'next'); await ready(); await shot('level-2'); await write('AB'); await go(); await shot('equal', { tally: '✗ a: n · b: n' }); await key('s'); await key('s');
  await power('level-2', 'AaB', '✓ για κάθε n · a: n + 1 · b: n', 3); await made('extra-a', 3, 3, 'a: 4 · b: 3');
  await count('six', 2, 'a: 6 · b: 3', 'in'); await answer('too-many', 3, 3, 'kept', 'a: 6 · b: 3'); await ready(); await shot('retry', { task: TASK.retry });
  await count('two', 0, 'a: 2 · b: 3'); await answer('fewer', 3, 3, 'lost', 'a: 2 · b: 3'); await others(2, 3);

  for (let j = 1; j <= 4; j++) { await until("du.beat==='lay' && du.floor.now.cells.length===" + j); await p.wait(.24); await shot('abba-' + j); }
  await line(CALL.intro, 'his'); await ready(); await shot('level-3'); await key('a'); await shot('first-his', { say: NO.first });
  await go(); await made('middle-b', 2, 2, 'ανάποδα: abba');
  await key('b'); await p.wait(.3); await shot('repeat-b', { task: TASK.still }); await key('a');
  await count('remove-b', 0, 'ανάποδα: aba', 'in'); await answer('still-mirror', 2, 2, 'kept', 'ανάποδα: aba');
  await line(LINE.opening, 'in-middle'); await line(CALL.yours, 'yours'); await ready(); await shot('another');
  await write('aBa'); await shot('through-the-middle'); await go(); await ready(); await key('a'); await key('b'); await key('b'); await p.wait(.3);
  await shot('both', { task: TASK.both }); await go(); await ready(); await shot('saved', { say: CALL.middle });
  await power('before', 'AbA', '✓ για κάθε n · ανάποδα το ίδιο', 3); await made('before-b', 3, 3, 'ανάποδα: aaabaaa');
  await count('short-left', 0, 'ανάποδα: aaaba'); await answer('uneven', 3, 3, 'lost', 'ανάποδα: aaaba'); await others(3, 3);

  await line(CALL.four, 'claim-four'); await ready(); await shot('level-4'); await write('ab'); await go(); await shot('wrong-side', { frame: 'out' });
  await write('ba'); await shot('seams', { tally: 'ab: 1 · ba: 1' }); await go(); await made('two-circles', 2, 2, 'ab: 1 · ba: 1');
  await count('more-b', 2, 'ab: 1 · ba: 1', 'in'); await answer('unchanged', 2, 2, 'kept', 'ab: 1 · ba: 1');
  await line(CALL.double('b'), 'double'); await line(LINE.change, 'prove'); await ready(); await shot('choose'); await key('c'); await p.wait(2.1); await shot('walk'); await ready();
  await shot('north', { task: TASK.wrong }); await write('ab'); await shot('wrong-allowed'); await go();
  await answer('caught', 2, 2, 'lost', 'ab: 1 · ba: 0'); await line(LINE.unmask, 'unmask');
  await line(CALL.real, 'real'); await beat('real'); await p.wait(.6); await shot('paint'); await ready(); await shot('five-circles', { n: 5 });
  await write('ab'); await go(); await answer('no', 5, 1, 'no', 'ab: 1 · ba: 0'); await ready(); await shot('one-left', { task: TASK.last });
  await write('abba'); await go(); await answer('yes', 5, 2, 'kept', 'ab: 1 · ba: 1'); await ready(); await shot('five-bracket');
  await count('five-twice', 2, 'ab: 1 · ba: 1', 'in'); await answer('five-still', 5, 2, 'kept', 'ab: 1 · ba: 1');
  await line(LINE.seams, 'alternating');
  await line(LINE.language, 'language');
  await line(CALL.end, 'end');
  await ready(); await paper(4); await go();
  await line(CALL.board, 'start-5'); await ready(); await shot('board-5'); await write('ab'); await go(); await shot('odd', { frame: 'out' });
  await key('s'); await write('a'); await go(); await made('parity', 2, 1, 'a: 2 · b: 0');
  await count('remove-all', 0, 'a: 0 · b: 0', 'in'); await answer('zero', 2, 1, 'kept', 'a: 0 · b: 0');
  await ready(); await shot('zero-even', { say: CALL.zero }); await ready();
  await write('b'); await go(); await made('stay', 2, 1, 'a: 0 · b: 1');
  await count('extra-b', 2, 'a: 0 · b: 2', 'in'); await answer('even', 2, 1, 'kept', 'a: 0 · b: 2');
  await line(LINE.offer, 'offer-parity'); await ready(); await key('c'); await ready(); await shot('north-5');
  await write('ab'); await go(); await answer('odd-no', 2, 2, 'no', 'a: 1 · b: 1'); await ready();
  await go(); await answer('empty-yes', 2, 1, 'kept', 'a: 0 · b: 0'); await line(LINE.even, 'two-cases');
  await line(CALL.even, 'even-won'); await ready(); await shot('won-5'); await paper(5); await go();
  await line(CALL.last, 'start-6'); await ready(); await shot('board-6'); await write('aab'); await go(); await shot('unequal', { frame: 'out' }); await key('s'); await key('s');
  await write('bAB'); await go(); await made('balanced', 2, 1, 'a: 3 · b: 3');
  await count('balanced-cut', 0, 'a: 2 · b: 2', 'in'); await answer('still-equal', 2, 1, 'kept', 'a: 2 · b: 2');
  await line(CALL.equalLoop, 'equal-loop'); await line(CALL.safe, 'safe'); await ready();
  await power('level-6', 'AB', '✓ για κάθε n · a: n · b: n', 4); await made('all-a', 4, 3, 'a: 4 · b: 4');
  await count('unbalanced-cut', 0, 'a: 2 · b: 4'); await answer('lost-6', 4, 3, 'lost', 'a: 2 · b: 4');
  await others(6, 4); await shot('finished', { big: BIG.again });
  const heard = await run('spoken'); let j = 0;
  for (const text of lines) {
    /* The worked example starts with a correct word and +. This player tries a wrong word and − first. */
    if ([LINE.after, LINE.skip, LINE.twice].includes(text)) { p.ok('heard ' + text, heard.includes(text)); continue; }
    const i = heard.indexOf(text, j); p.ok('heard ' + text, i >= 0); if (i >= 0) j = i + 1; }
  await p.key('Escape'); await p.wait(.2);
  const papers = await run(`[...document.querySelectorAll('.pause .paper-row .name')].map(e=>e.textContent)`);
  p.ok('six papers in the menu', papers.length === 6 && papers.every(name => name === PAPERS));
  if (!('quick' in p.options || 'changes' in p.options || 'middle' in p.options || 'later' in p.options)) await p.shot('menu.jpg');
  if (p.phone) await p.click('.pause .paper-row');
  else {
    for (let k = 0; k < 5 && !await run("document.activeElement.matches('.paper-row')"); k++) await p.key('ArrowDown');
    await p.key('Enter');
  }
  await until('du.page===1'); await shot('from-menu', { page: 1 }); await key('q');
  await shot('closed', { big: BIG.again }); await go(); await ready(); await shot('restart', { n: 4, task: TASK.bare });
  await write('aabb'); await go(); await beat('step'); await go(); await ready(); await key('a'); await p.wait(.32);
  const before = await run('JSON.stringify(du.floor.now)');
  await key('q'); await p.wait(.55); await shot('standing', { task: p.phone ? TASK.resumeTouch : TASK.resume, say: '' });
  await p.act(); await until('du.seated'); await ready(); await p.wait(.6); await shot('on-square', { times: 0 });
  await key('q'); await p.go(7, -8.05, { near: .2 }); await p.go(7, -9.65, { near: .22 });
  await until('du.seated'); await ready(); await p.wait(1); await shot('resumed', { times: 0 });
  p.ok('the whole round came back', before === await run('JSON.stringify(du.floor.now)'));
  await key('q'); await p.go(10.75, -7.65, { near: .16 }); await p.wait(.45); await shot('wipe-slab');
  p.ok('the open round is named', await run("game.spot?.id==='duel-level-5' && game.spot.verb===" + JSON.stringify(SPOTS.wipe)));
  await p.act(); await until('du.seated'); await line('Γράψε πάλι εσύ πρώτα.', 'again-5'); await ready(); await shot('slab-5', { level: 5, word: '' });
  await key('q'); await p.go(12.25, -7.65, { near: .16 }); await p.wait(.45); await shot('last-slab');
  await p.act(); await until('du.seated'); await line('Έλα, γράψε εσύ πρώτα.', 'again-6'); await ready(); await shot('slab-6', { level: 6, word: '' });
};

/* The nineteen trains of the wooden station, the couplings and the rule beyond the edge of the table. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOX, BUFFER, CORNER, END, admits, beside, known, lift, limit, put, rear, rest, roll, rows, seat, train } from '../src/trials/station/line.js';
import { answer, ROUNDS } from '../src/trials/station/judge.js';
import { readFileSync } from 'node:fs';
import { AGAIN, CALL, SIGNS, TASK, HAND, TALLY } from '../src/trials/station/words.js';
import { signs } from '../src/trials/station/signs.js';
import { differ } from '../src/theory/automata.js';
import { SCENE, parade, mind, astray, broken, lost, next, read } from '../src/trials/station/reader.js';

const expected = [
  ['', -5.9], ['κ', -5.9, 1], ['π', -4.2, 0, 0, 1], ['κκ', -5.9, 12], ['κπ', -5, 1, 0, 2], ['πκ', -4.2, 0, 2, 1], ['ππ', -4.2, 0, 0, 12],
  ['κκπ', -5.8, 12, 0, 3], ['κπκ', -5, 1, 3, 2], ['κππ', -5, 1, 0, 23], ['πκκ', -4.2, 0, 23, 1], ['πκπ', -4.2, 0, 2, 13], ['ππκ', -4.2, 0, 3, 12],
  ['κκππ', -5.8, 12, 0, 34], ['κπκπ', -5, 1, 3, 24], ['κππκ', -5, 1, 4, 23], ['πκκπ', -4.2, 0, 23, 14], ['πκπκ', -4.2, 0, 24, 13], ['ππκκ', -4.2, 0, 34, 12]
];
test('every word up to seven and every cell of the box', () => {
  const words = [''];
  for (const w of words) {
    if (w.length < 7) words.push(w + 'κ', w + 'π');
    assert.equal(admits(w), /^κ*π*$/.test(w));
  }
  assert.deepEqual(BOX, expected.map(r => r[0]));
  for (const [w, x, off = 0, shut = 0, loads = 0] of expected) {
    const cars = train(w), which = f => +cars.map((v, i) => f(v) ? i : '').join('');
    assert.ok(rear(cars) <= 5.52001);
    assert.equal(roll(cars, cars[0], -20).hit, loads ? 'corner' : 'buffer');
    assert.ok(Math.abs(cars[0].x - x) < .00001);
    assert.equal(rest(cars, .349).length, 0); assert.equal(which(v => v.out), 0);
    assert.equal(rest(cars, .002).length, 1); assert.equal(rest(cars, 1).length, 0);
    assert.deepEqual([which(v => v.out), which(v => v.kind === 'κ' && !v.out), which(v => v.stones), admits(w), known(w)], [off, shut, loads, !shut, shut ? +String(shut)[0] : Infinity], w);
    roll(cars, cars[0], .01); assert.equal(which(v => v.out), 0);
  }
});
test('a wagon just short of either coupling slides home, a deliberate space stays open',() => {
  const all = train('π',0), v = all[1];
  lift(v);
  for (const side of [-1,1]) {
    put(v,seat(all,v,side * 1.21));
    assert.equal(rows(all).length,1);
    lift(v);
    assert.equal(seat(all,v,side * 1.46),side * 1.46);
  }
});
test('hands rearranging the box cannot force an overlap or empty a moving coach', () => {
  let n = 703; const rand = () => (n = n * 16807 % 2147483647) / 2147483647, all = train('κππκ');
  for (let i = 0; i < 5000; i++) {
    const v = all[Math.floor(rand() * all.length)];
    if (rand() < .32) { lift(v); put(v, seat(all, v, rand() * 18 - 9)); }
    else roll(all, v, rand() * 15 - 7.5);
    rest(all, .4);
    let far = BUFFER - .1;
    for (const row of rows(all)) for (const o of row) {
      assert.ok(o.x >= limit(o) - .0001 && o.x >= far + .0799 && o.x + .72 <= END + .0001);
      far = o.x + .72;
      if (o.out) assert.ok(beside(o));
      if (o.kind === 'κ' && (row.some(p => p.kind === 'π' && p.x <= CORNER + .0001) || row[0].x <= BUFFER + .0001)) assert.equal(o.out, beside(o));
    }
  }
});

test('every time for either foot, including after the last wagon', () => {
  assert.equal(answer(1,false,3,true).line,CALL.late);
  assert.deepEqual(ROUNDS,['κππ','κπκπ','πκκπ','κκππ']);
  for (const [i,w] of ROUNDS.entries()) for (let n = -1; n <= w.length + 1; n++) for (const yes of [true,false]) {
    const no = [0,3,2,0][i], right = no ? !yes && n >= no : yes && n >= w.length;
    const line = no ? yes ? CALL.who : n < no ? CALL.guess : n >= w.length ? CALL.late : CALL.quick : !yes ? CALL.why : n < w.length ? CALL.early : CALL.all;
    assert.deepEqual(answer(i,yes,n),{ pass:right,line,next:i + Number(right) });
  }
});
test('four fresh trains even after repairs, the longest still fits between the buffers',() => {
  for (const seen of [SCENE,[...SCENE,'π','πκ'],BOX]) {
    const four = parade(seen);
    assert.equal(new Set(four).size,4);
    assert.ok(four.at(-1).length > Math.max(...ROUNDS.map(w => w.length)));
    for (const w of four) {
      assert.ok(!seen.includes(w) && !ROUNDS.includes(w));
      const cars = train(w);
      assert.ok(rear(cars) <= END + 1e-6);
      roll(cars,cars[0],-12); rest(cars,1);
      assert.equal(cars.every(v => v.kind !== 'κ' || v.out),admits(w));
    }
  }
});
test('first arrivals write the signs, a duplicate lights both once and a shortcut never relabels one',() => {
  const labels = [], game = { label(o) {
    const b = { ...o,set(t) { this.text = t; },look(t) { this.hot = t.includes('hot'); } };
    labels.push(b); return b;
  } };
  const board = signs(game,Array.from({ length:6 },(_,i) => ({ id:'p'+i,x:0 })),{ z:0 });
  board.show(true);
  assert.deepEqual(labels.filter(b => b.when()).map(b => b.text),[SIGNS[0]]);
  for (const [j,w] of ['κ','π','ππ','πκ','πκπ'].entries()) {
    board.add({ to:'p'+(j+1) },w); board.light(.1);
    assert.equal(labels[j+1].text,SIGNS[mind(w)]);
    const matches = labels.filter(b => b.text === SIGNS[mind(w)]);
    assert.ok(matches.every(b => b.hot === (matches.length > 1)));
    board.light(1.2); assert.ok(labels.every(b => !b.hot));
  }
  const m = { start:'p0',moves:[['p0','κ','p4']] };
  assert.deepEqual(astray(m,'κ',board.meaning),{ arrow:['p0','κ'],i:1 });
  board.remove('p4'); board.add({ from:'p0',letter:'κ',to:'p4' });
  assert.equal(astray(m,'κ',board.meaning),undefined);
  board.clear(); assert.deepEqual([...board.meaning],[['p0',0]]);
});

const machine = () => ({ alphabet:['κ','π'],states:['a','b','c'],start:'a',finals:['a','b'],moves:[
  ['a','κ','a'],['a','π','b'],['b','κ','c'],['c','κ','c'],['b','π','b'],['c','π','c']
] });
test('fifteen lamps and stops, and the same language even outside this box',() => {
  const good = machine(), m = { ...good,finals:[],moves:[] }, shown = [], lamps = [];
  for (const w of SCENE) {
    assert.equal(next(m,shown).word,w);
    for (;;) {
      const answer = read(m,w); lamps.push(answer);
      if (answer === admits(w)) break;
      if (answer === null) m.moves.push(good.moves[m.moves.length]);
      else m.finals.push(good.finals[m.finals.length]);
    }
    shown.push(w);
  }
  assert.deepEqual(lamps,[false,true,null,true,true,null,false,true,null,null,false,null,true,null,false]);
  assert.equal(next(m,shown).word,undefined);
  assert.equal(differ(m,{ alphabet:m.alphabet,states:['coaches','stones'],start:'coaches',finals:['coaches','stones'],moves:[['coaches','κ','coaches'],['coaches','π','stones'],['stones','π','stones']] }),null);
});
test('wrong arrows in the scene, extra circles, shortest failures and old trains that come back',() => {
  for (const [k,to,w,lights] of [[0,'d','κ',false],[1,'a','πκκ',true],[2,'a','πκκ',true],[2,'b','πκκ',true],[3,'b','πκκ',true],[5,'a','κπκπ',true]]) {
    const m = machine(); m.states.push('d'); m.moves[k][2] = to;
    assert.equal(read(m,w),lights); assert.equal(next(m,SCENE).word,SCENE.find(w => read(m,w) !== admits(w)));
  }
  for (const [i,w] of [[3,'πκκπ'],[4,'ππκ']]) {
    const m = machine(); m.states.push('d'); m.moves[i][2] = 'd';
    if (i === 4) m.finals.push('d');
    assert.equal(broken(m),w); assert.equal(read(m,w),null);
  }
  const m = machine(); m.finals.push('c'); assert.equal(broken(m),'πκ');
  m.finals.shift(); assert.deepEqual(next(m,SCENE),{ word:'',line:CALL.before });
  m.moves[1][2] = 'a'; assert.deepEqual(lost(m),['b','c']);
});
test('the first wrong turn takes precedence over changing a ring',() => {
  for (const [n,q,w,i] of [[1,'a','πκκ',1],[2,'b','πκκ',2],[5,'b','κπκπ',4],[0,'d','κ',0]]) {
    const m = machine(); m.moves[n][2] = q;
    assert.deepEqual(astray(m,w,new Map([['a',0],['b',1],['c',2]])),i ? { arrow:m.moves[n].slice(0,2),i } : undefined);
    assert.notEqual(read(m,w),admits(w));
    if (i) m.moves[n] = machine().moves[n]; else m.finals.push(q);
    assert.equal(read(m,w),admits(w));
  }
  for (const [w,finals] of [['κκπ',['a']],['πκ',['a','b','c']]]) assert.equal(astray({ ...machine(),finals },w,new Map([['a',0],['b',1],['c',2]])),undefined);
});
test('the station script contains both routes, each task and every page of the shorter replies',() => {
  const script = readFileSync(new URL('../docs/script-station.md',import.meta.url),'utf8');
  for (const text of [...Object.values(HAND),...BOX.map((w,i) => TALLY(i+1,BOX.length,w,admits(w))),...SIGNS,...Object.values(CALL).flat(),...AGAIN.flat(Infinity),...Object.values(TASK).flat(),TASK.astray('κ'),TASK.astray('π'),TASK.ring(true),TASK.ring(false)])
    if (typeof text === 'string') assert.ok(script.includes(text),text);
  const replies = new Map(AGAIN);
  assert.equal(replies.size,25);
  assert.deepEqual(AGAIN.filter(([, [,last]]) => !last).map(([first]) => first),[CALL.twins,CALL.look,CALL.wide,CALL.mine,CALL.another]);
  assert.deepEqual(replies.get(CALL.wide),['Πάλι σκάλωσαν οι πέτρες στη γωνία.','']);
  for (const pair of [CALL.early,CALL.guess]) for (const pages of replies.get(pair)) {
    assert.ok(Array.isArray(pages) && pages.length === 2 && pages.every(Boolean));
  }
  assert.notEqual(CALL.all,CALL.outside);
});

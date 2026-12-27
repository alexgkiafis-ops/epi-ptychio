/* The nineteen trains of the wooden station, the couplings and the rule beyond the edge of the table. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOX, BUFFER, CORNER, END, admits, beside, known, lift, limit, put, rear, rest, roll, rows, seat, train } from '../src/trials/station/line.js';
import { answer, ROUNDS } from '../src/trials/station/judge.js';
import { readFileSync } from 'node:fs';
import { AGAIN, CALL, TASK } from '../src/trials/station/words.js';
import { differ } from '../src/theory/automata.js';
import { SCENE, FOUR, astray, broken, lost, next, read } from '../src/trials/station/reader.js';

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
  assert.deepEqual(FOUR,['κππ','κπκπ','πκκπ','κκππ']);
  for (const [i,w] of ROUNDS.entries()) for (let n = -1; n <= w.length + 1; n++) for (const yes of [true,false]) {
    const no = [0,3,2,0][i], right = no ? !yes && n >= no : yes && n >= w.length;
    const line = no ? yes ? CALL.who : n < no ? CALL.guess : n > w.length ? CALL.late : CALL.quick : !yes ? CALL.why : n < w.length ? CALL.early : CALL.all;
    assert.deepEqual(answer(i,yes,n),{ pass:right,line,next:i + Number(right) });
  }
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
    assert.deepEqual(astray(m,w),i ? { arrow:m.moves[n].slice(0,2),i } : undefined);
    assert.notEqual(read(m,w),admits(w));
    if (i) m.moves[n] = machine().moves[n]; else m.finals.push(q);
    assert.equal(read(m,w),admits(w));
  }
  for (const [w,finals] of [['κκπ',['a']],['πκ',['a','b','c']]]) assert.equal(astray({ ...machine(),finals },w),undefined);
});
test('the station script contains both routes, each task and every page of the shorter replies',() => {
  const script = readFileSync(new URL('../docs/script-station.md',import.meta.url),'utf8');
  for (const text of [...Object.values(CALL).flat(),...AGAIN.flat(Infinity),...Object.values(TASK).flat(),TASK.astray('κ'),TASK.astray('π'),TASK.ring(true),TASK.ring(false)])
    if (typeof text === 'string') assert.ok(script.includes(text),text);
  const replies = new Map(AGAIN);
  assert.equal(replies.size,22);
  assert.deepEqual(AGAIN.filter(([, [,last]]) => !last).map(([first]) => first),[CALL.wide,CALL.mine,CALL.another]);
  assert.deepEqual(replies.get(CALL.wide),['Πάλι σκάλωσαν οι πέτρες στη γωνία.','']);
  for (const pair of [CALL.early,CALL.guess]) for (const pages of replies.get(pair)) {
    assert.ok(Array.isArray(pages) && pages.length === 2 && pages.every(Boolean));
  }
  assert.notEqual(CALL.all,CALL.outside);
});

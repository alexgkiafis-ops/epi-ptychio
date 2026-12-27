/* One voice at the table. A remark follows the maker while the hands work. When he needs an answer,
   the ordinary talk box owns E and keeps the table where it is until its last page is turned. */
import { Vector3 } from 'three';
import { again } from '../again.js';
import { AGAIN, CALL } from './words.js';

export function speech({ game,maker }, drawing) {
  const ui = document.getElementById('ui'), style = document.createElement('style'), eye = new Vector3();
  /* Keep the talk below the rails even when the pigeon stands at the foot of the table.
     On a narrow screen a task gets the whole strip below the log and menu buttons. */
  style.textContent = `
#ui[data-station][data-hands=keys]:not([data-asking]) .talk{top:auto;bottom:1.6rem;left:0;right:0;width:min(46rem,100% - 2rem)}
#ui[data-station=drawing][data-hands=keys] .panel:has([data-key=KeyQ]){top:auto;bottom:1.1rem;right:50%;padding:0 .4rem;justify-content:flex-end}
#ui[data-station=drawing][data-hands=keys]:has(.panel [data-key=KeyQ]) .dock{left:calc(50% + .4rem);justify-content:flex-start}
#ui[data-station][data-talk] :is(.jump,.stick){visibility:hidden}
#ui[data-station] .label.speech>span{max-width:min(19rem,60vw)}
#ui[data-station] .label.slate.hot>span{font:700 min(3.35vw,2.4vh)/1.2 var(--big);letter-spacing:0;white-space:pre;background:#392b2c;color:#fff0c8;padding:.15em .4em}
#ui[data-station] .label.slate.good>span{font-size:min(3.2vw,1rem);white-space:pre;background:#fff0c8;color:#392b2c;padding:.15em .4em}
#ui[data-station] .label.slate.dark>span{color:#392b2c;background:#ebbd89;padding:0 .2em;letter-spacing:0;font:700 min(3.35vw,2.26vh)/1.1 var(--big)}
#ui[data-station] .label.slate.two>span{box-sizing:border-box;width:9.55em;white-space:normal;text-wrap:balance;letter-spacing:0;
  padding:.11em .18em .18em;font:650 min(3.12vw,1.98vh)/1.04 Commissioner,system-ui,sans-serif;
  color:#342417;background:#fff0c8;border:1px solid #744324;box-shadow:0 1px #a36638}
#ui[data-station] .label.slate.two.good>span{background:#ffe5a0;border-color:#703e17}
#ui[data-station] .label.slate.two.hot>span{background:var(--yellow);border-color:#392b2c;box-shadow:0 0 .45em #fff7ab}
@media (orientation:landscape) and (min-height:485px){
  /* The view of the third part is nearer, and what is written on the table grows with it. */
  #ui[data-station=drawing] .label.slate.two>span{font-size:min(3.12vw,2.46vh)}
  #ui[data-station=drawing] .label.slate.dark>span{font-size:min(3.35vw,2.8vh)}
}
@media (orientation:landscape){
  #ui[data-station=drawing][data-hands]:not([data-asking]) .talk{display:block;left:1vw;right:auto;bottom:.8rem;margin:0;width:27vw}
  #ui[data-station=rail] .label.speech>span{transform:translate(.72rem,-.8rem);max-width:min(18rem,26vw)}
  #ui[data-station=rail] .label.speech>span::after{top:.42rem;left:-.3rem;transform:rotate(90deg)}
  #ui:is([data-station=slit],[data-station=left],[data-station=right])[data-hands]:not([data-asking]) .talk{display:block;left:1vw;right:auto;bottom:.8rem;margin:0;width:32vw}
  #ui[data-station=right][data-hands]:not([data-asking]) .talk{left:auto;right:1vw}
  #ui:is([data-station=slit],[data-station=left],[data-station=right])[data-hands=touch] .talk .who{margin-top:-1.6rem;margin-bottom:.3rem}
}
@media (orientation:landscape) and (max-height:484px){
  #ui:is([data-station=drawing],[data-station=rail]) .goal:not(.open){max-width:calc(50vw - var(--l))}
  #ui:is([data-station=drawing],[data-station=rail]) .goal .now>p{font-size:.98rem;padding:.2rem .4rem}
  #ui[data-station=drawing][data-hands=touch]:not([data-asking]) .talk{display:block;left:.5vw;right:auto;bottom:.8rem;margin:0;width:24vw}
  #ui[data-station=drawing][data-hands=touch] .talk .who{margin-top:-1.6rem;margin-bottom:.3rem}
}
@media (orientation:portrait){
  #ui[data-station] .label.speech>span{max-width:45vw;font-size:.95rem}
  #ui[data-station=wood] .label.speech>span{translate:-26% 0;padding-inline:.4rem}
  #ui[data-station=wood] .label.speech>span::after{left:76%}
  #ui[data-station=rail] .label.speech>span{max-width:57vw}
  #ui[data-station][data-hands=touch]:not([data-asking]) .talk{top:auto;bottom:var(--b)}
  #ui[data-station][data-hands=touch] .goal:not(.open){top:calc(var(--t) + 52px);right:var(--l);max-width:none}
  #ui[data-station][data-hands=touch] .goal:not(.open) .now>p{font-size:1rem;text-wrap:pretty;padding-inline:.46rem}
  #ui[data-station=drawing][data-hands=touch] .goal:not(.open){left:5px;right:5px}
  #ui[data-station=drawing][data-hands=touch] .goal:not(.open) .now>i{width:1.04rem}
  #ui[data-station=drawing][data-hands=touch] .goal:not(.open) .now>p{font-size:min(.94rem,3.07vw);padding-inline:.32rem;text-wrap:wrap}
  #ui[data-station=drawing][data-hands=touch] .hand{bottom:calc(var(--b) + var(--base) + 10px);left:var(--l);right:auto}
  #ui[data-station=drawing][data-hands=touch] .prompt b span{font-size:1.34rem;padding-inline:.46rem}
  #ui[data-station=drawing][data-hands=touch] .prompt{padding-left:.38rem;gap:.36rem}
  #ui[data-station=drawing][data-hands=touch] .hand .press{font-size:.95rem;padding-inline:.5rem}
}
@media (orientation:portrait) and (max-height:730px){
  #ui[data-station][data-hands=touch]{--base:110px;--b:max(8px,env(safe-area-inset-bottom))}
  #ui[data-station][data-hands=touch] .goal:not(.open){top:var(--t);left:5px;right:106px}
  #ui[data-station][data-hands=touch] .goal:not(.open) .now>p{font-size:.91rem;padding-inline:.32rem;text-wrap:wrap}
  #ui[data-station=drawing][data-hands=touch] .goal:not(.open) .now>p{padding-block:.16rem;line-height:1.13}
  #ui[data-station=drawing] .label.slate.two>span{width:9em;font-size:min(3vw,1.74vh);padding:.06em}
}`;

  const table = () => drawing() ? 'drawing' : 'wood';
  /* The same help can come from the toy or from walking up to the maker. Count it once per
     telling, before splitting it into pages. An empty answer never takes the player's keys. */
  const said = again(AGAIN), pages = lines => [said(lines)].flat().filter(Boolean);
  let bubble = '', left = 0, behind, page, words, point;
  const label = game.label({ text:'',look:'speech',through:true,far:60,when:() => !!bubble && !game.ui.saying,at:o => {
    o.x = maker.x; o.y = maker.y + maker.tall + .3; o.z = maker.z;
    eye.set(o.x,o.y,o.z).project(game.view.camera);
    /* On a phone the rail runs down the page. Put a hint on the other side of the maker
       from the pigeon pushing the engine, and keep the call at the boards clear of the task. */
    const tall = innerWidth < innerHeight, rail = ui.dataset.station === 'rail';
    const down = tall ? rail ? behind : game.hero.x < maker.x + .55 : !rail;
    label.look?.(down ? 'speech down' : 'speech');
    if (eye.y < -.76 || eye.y > .91 || Math.abs(eye.x) > .9) return null;
    if (down) eye.y -= tall && !rail ? .07 : .1;
    /* With the rails down the page, leave most of the call on his left so the engine stays in sight. */
    if (tall) eye.x = Math.max(rail ? -.38 : -.28,Math.min(.38,eye.x));
    Object.assign(o,eye.unproject(game.view.camera));
    return o;
  } });
  function call(line) {
    const was = bubble; bubble = line && said(line);
    behind = line === CALL.behind;
    if (style.parentNode) ui.dataset.station = bubble && (line === CALL.mine || behind) ? 'rail' : table();
    if (!bubble) { if (was) game.ui.wrote?.({ text:'' }); return; }
    left = 1 + .06 * bubble.length;
    label.set?.(bubble); game.ui.wrote?.({ who:maker.name,voice:maker.voice,mouth:maker.calls,text:bubble });
  }
  function advance() {
    if (page === words.length) {
      words = null; ui.dataset.station = table();
      if (point) { maker.pose('idle'); maker.look('hero'); point = null; }
      return;
    }
    point?.(words[page],page);
    game.say({ who:maker,text:words[page++] });
  }
  function tell(lines, show, side = '') {
    const reply = pages(lines);
    if (!reply.length) return false;
    call(''); ui.dataset.station = lines === CALL.light ? 'slit' : side || table();
    words = reply; point = show; page = 0; advance();
    return true;
  }
  return {
    label,call,tell,pages,clear:said.clear,get bubble() { return bubble; },get speaking() { return !!words; },
    enter() { document.head.append(style); ui.dataset.station = table(); },
    leave() { if (words) game.ui.hush(); words = point = null; call(''); delete ui.dataset.station; style.remove(); },
    update(dt) {
      if (bubble && (left -= dt) <= 0) call('');
      if (words && !game.ui.saying) advance();
      return !!words;
    }
  };
}

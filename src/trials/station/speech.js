/* One voice at the table. A remark follows the maker while the hands work. When he needs an answer,
   the ordinary talk box owns E and keeps the table where it is until its last page is turned. */
import { Vector3 } from 'three';
import { CALL } from './words.js';

export function speech({ game,maker }, drawing) {
  const ui = document.getElementById('ui'), style = document.createElement('style'), eye = new Vector3();
  /* Keep the talk below the rails even when the pigeon stands at the foot of the table.
     On a narrow screen a task gets the whole strip below the log and menu buttons. */
  style.textContent = `
#ui[data-station][data-hands=keys]:not([data-asking]) .talk{top:auto;bottom:1.6rem;left:0;right:0;width:min(46rem,100% - 2rem)}
#ui[data-station][data-talk] :is(.jump,.stick){visibility:hidden}
#ui[data-station] .label.speech>span{max-width:min(19rem,60vw)}
@media (orientation:landscape){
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
  #ui[data-station=rail] .label.speech>span{max-width:57vw}
  #ui[data-station][data-hands=touch]:not([data-asking]) .talk{top:auto;bottom:var(--b)}
  #ui[data-station][data-hands=touch] .goal:not(.open){top:calc(var(--t) + 52px);right:var(--l);max-width:none}
  #ui[data-station][data-hands=touch] .goal:not(.open) .now>p{font-size:1rem;text-wrap:pretty;padding-inline:.46rem}
}`;

  const table = () => drawing() ? 'drawing' : '';
  let bubble = '', left = 0, last, page, words, point;
  const label = game.label({ text:'',look:'speech',through:true,far:60,when:() => !!bubble && !game.ui.saying,at:o => {
    o.x = maker.x; o.y = maker.y + maker.tall + .3; o.z = maker.z;
    eye.set(o.x,o.y,o.z).project(game.view.camera);
    /* Above the rail the tail comes from his side. In portrait the rail runs down the page,
       so the call about the boards goes below him and the other calls go above. */
    const tall = innerWidth < innerHeight, rail = ui.dataset.station === 'rail';
    const down = tall ? bubble === CALL.behind : !rail;
    label.look?.(down ? 'speech down' : 'speech');
    if (eye.y < -.76 || eye.y > .91 || Math.abs(eye.x) > .9) return null;
    if (down) eye.y -= .1;
    if (tall) eye.x = Math.max(-.38,Math.min(.38,eye.x));
    Object.assign(o,eye.unproject(game.view.camera));
    return o;
  } });
  function call(text) {
    if (style.parentNode) ui.dataset.station = text === CALL.mine || text === CALL.behind ? 'rail' : table();
    bubble = text; left = 1 + .06 * text.length;
    if (text) { last = text; label.set?.(text); game.ui.wrote?.({ who:maker.name,voice:maker.voice,text }); }
  }
  function advance() {
    if (page === words.length) {
      words = null; ui.dataset.station = table();
      if (point) { maker.pose('idle'); maker.look('hero'); point = null; }
      return;
    }
    const text = words[page++];
    point?.(text);
    game.say({ who:maker,text });
  }
  function tell(lines, show, side = '') {
    call(''); ui.dataset.station = lines === CALL.light ? 'slit' : side || table();
    words = [lines].flat(); point = show; page = 0; advance();
  }
  return {
    label,call,tell,get last() { return last; },get bubble() { return bubble; },get speaking() { return !!words; },
    enter() { document.head.append(style); ui.dataset.station = table(); },
    leave() { if (words) game.ui.hush(); words = point = last = null; call(''); delete ui.dataset.station; style.remove(); },
    update(dt) {
      if (bubble && (left -= dt) <= 0) call('');
      if (words && !game.ui.saying) advance();
      return !!words;
    }
  };
}

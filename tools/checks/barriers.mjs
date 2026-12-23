/* «Αν επιμείνεις να περάσεις, ακούς μια ατάκα αντί να χτυπάς σε αόρατο τοίχο χωρίς εξήγηση.» And every door has its excuse. */
import { inspect } from '../report.mjs';

await inspect(async (page, ok) => {
  const push = await page.run(async () => {
    const { DESKS, EAST, STOA, VANS } = await import('/src/world/layout.js'), van = VANS.find(v => v.id === 'driver'), pile = DESKS[0], out = [];
    game.held = true;
    const line = () => document.getElementById('ui').textContent, middle = (STOA.z0 + STOA.z1) / 2;
    for (const [name, x, z, yaw] of [['van', van.x + 4, van.z, 270], ['desks', pile.x0 - 2.5, (pile.z0 + pile.z1) / 2, 90], ['slip', EAST - .5, .9, 90]]) {
      game.warp(x, z, yaw * Math.PI / 180); game.ui.hush(); game.about = null; game.log.length = 0;
      const lines = [];
      let far = x;
      for (let i = 0; i < 420; i++) {
        game.input.ahead = 1; game.step(1 / 60);
        far = yaw === 90 ? Math.max(far, game.motor.body.x) : Math.min(far, game.motor.body.x);
        if (game.ui.saying && game.about && !lines.length)   /* granny calls from her lamp meanwhile: that is about nothing */
          lines.push([game.about, +(i / 60).toFixed(1)]);
      }
      game.input.clear(); game.step(1 / 60, 90);
      out.push({ name, lines, far: +far.toFixed(2), end: +game.motor.body.x.toFixed(2), events: [...new Set(game.log.map(e => e.type + (e.barrier ? ' ' + e.barrier : '')))] });
    }
    return out;
  });
  const [van, desks, slip] = push, said = p => p.lines.length ? `«${p.lines[0][0]}» after ${p.lines[0][1]} s, got as far as x ${p.far}` : `nobody spoke, got as far as x ${p.far} (${p.events})`;
  ok('pushing against the van', van.lines[0]?.[0] === 'van' && van.lines[0][1] < 3, said(van));
  ok('pushing against the desks', desks.lines[0]?.[0] === 'desks' && desks.lines[0][1] < 3, said(desks));
  ok('walking on the wet floor', slip.events.includes('slip') && slip.lines[0]?.[0] === 'slip', `${said(slip)}, ended at ${slip.end}`);

  const doors = await page.run(async () => {
    const { DOORS } = await import('/src/world/layout.js'), { COURSES } = await import('/src/content/talk.js'), out = [];
    for (const d of DOORS) {
      const spot = game.spots.find(s => s.id === d.id), seen = [];
      if (d.open) { out.push([d.id, 'open']); continue; }
      for (let i = 0; i < COURSES[d.id].says.length; i++) { game.use(spot); if (game.ui.typing) game.ui.finish(); seen.push(document.getElementById('ui').textContent); }
      out.push([d.id, new Set(seen).size === COURSES[d.id].says.length && COURSES[d.id].says.every((s, i) => seen[i].includes(s)) ? 'speaks' : 'SILENT']);
    }
    game.ui.hush();
    return out;
  });
  ok('every locked door has its own excuses', doors.every(d => d[1] !== 'SILENT') && doors.filter(d => d[1] === 'open').length === 1, doors.map(d => d.join(' ')).join(', '));
}, { width: 640, height: 360 });

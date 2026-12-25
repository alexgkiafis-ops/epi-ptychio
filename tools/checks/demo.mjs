/* Everything docs/engine.md promises to a place, played on a computer and on a phone held upright: tools/play/demo.mjs on the test bench.
     node tools/checks/demo.mjs              both, one after the other          node tools/checks/demo.mjs phone     only one: tools/check.mjs plays them side by side */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../browser.mjs';

const SCREENS = { computer: ['on a computer'], phone: ['on a phone held upright', '--phone', '--size=390x844'] }, asked = process.argv.slice(2);
let bad = 0;
for (const [name, ...options] of (asked.length ? asked : Object.keys(SCREENS)).map(s => SCREENS[s])) {
  const folder = mkdtempSync(join(tmpdir(), 'demo-'));
  const { status, stdout, stderr } = spawnSync(process.execPath, ['tools/play.mjs', 'tools/play/demo.mjs', folder, ...options], { cwd: ROOT, encoding: 'utf8' });
  const lines = (stdout + stderr).split('\n'), good = lines.filter(l => /^ +ok /.test(l)).length;
  console.log(`${status ? 'FAIL ' : '  ok '} ${name}: ${good} things happened`);
  if (status) { bad++; const from = lines.findIndex(l => /^STOPPED/.test(l)); console.log(lines.filter(l => /^ +FAIL| ! /.test(l)).concat(from < 0 ? [] : lines.slice(from, from + 12)).join('\n') + `\n  pictures: ${folder}`); }
  else rmSync(folder, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);

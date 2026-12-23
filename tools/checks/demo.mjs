/* Everything docs/engine.md promises to a place, played on a computer and on a phone held upright: tools/play/demo.mjs on the test bench. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from '../browser.mjs';

let bad = 0;
for (const [name, ...options] of [['a computer'], ['a phone held upright', '--phone', '--size=390x844']]) {
  const folder = mkdtempSync(join(tmpdir(), 'demo-'));
  const { status, stdout, stderr } = spawnSync(process.execPath, ['tools/play.mjs', 'tools/play/demo.mjs', folder, ...options], { cwd: ROOT, encoding: 'utf8' });
  const lines = (stdout + stderr).split('\n'), good = lines.filter(l => /^ +ok /.test(l)).length;
  console.log(`${status ? 'FAIL ' : '  ok '} on ${name}: ${good} things happened`);
  if (status) { bad++; const from = lines.findIndex(l => /^STOPPED/.test(l)); console.log(lines.filter(l => /^ +FAIL| ! /.test(l)).concat(from < 0 ? [] : lines.slice(from, from + 12)).join('\n') + `\n  pictures: ${folder}`); }
  else rmSync(folder, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);

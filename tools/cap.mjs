/* cap.exe of this computer: built from cap.cs the first time, with the compiler that every Windows has. null where it is not Windows or cannot be built: then there is no limit.
     node tools/cap.mjs        prints where it is */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function cap() {
  if (process.platform !== 'win32') return null;
  const source = fileURLToPath(new URL('./cap.cs', import.meta.url)), version = createHash('sha1').update(readFileSync(source)).digest('hex').slice(0, 10);
  const folder = join(process.env.LOCALAPPDATA ?? tmpdir(), 'epi-ptychio'), exe = join(folder, `cap-${version}.exe`);
  if (existsSync(exe)) return exe;
  const compiler = join(process.env.SystemRoot ?? 'C:\\Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), fresh = join(folder, `cap-${version}-${process.pid}.exe`);
  try {
    mkdirSync(folder, { recursive: true });
    execFileSync(compiler, ['/nologo', '/optimize', `/out:${fresh}`, source], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    /* Many may build it at once. The first one stays. */
    if (existsSync(exe)) rmSync(fresh, { force: true }); else renameSync(fresh, exe);
  } catch (e) { rmSync(fresh, { force: true }); if (!existsSync(exe)) console.error(`cap.exe could not be built, so there is no limit on memory: ${e.stdout || e.message}`); }
  return existsSync(exe) ? exe : null;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const exe = cap(); if (exe) console.log(exe); else process.exit(1); }

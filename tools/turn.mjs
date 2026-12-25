/* turn.sh for Windows, which has no flock: a place is the name of a pipe. Only one process can hold it, and it is free again when that process ends, however it ends.
     node tools/turn.mjs [--alone] command arguments…
   Five places, two where the computer has less than 16 GB. EPI_PLACES=3 for another number: the same one for everybody on that computer. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { totalmem } from 'node:os';

const places = Number(process.env.EPI_PLACES) || (totalmem() < 15.5 * 2 ** 30 ? 2 : 5), sleep = ms => new Promise(r => setTimeout(r, ms));
const hold = n => new Promise(r => { const s = createServer(); s.once('error', () => r(null)); s.listen(`\\\\.\\pipe\\epi-ptychio-turn-${n}`, () => r(s)); });

const command = process.argv.slice(2), alone = command[0] === '--alone'; if (alone) command.shift();
if (!command.length) { console.error('tools/turn.sh [--alone] command arguments'); process.exit(125); }
/* Always in the same order, so that two who want to be alone do not wait for each other. */
if (alone) { for (let n = 1; n <= places; n++) while (!await hold(n)) await sleep(1000); }
else for (let mine = null; !mine;) { for (let n = 1; n <= places && !mine; n++) mine = await hold(n); if (!mine) await sleep(1000); }

const child = spawn(command[0], command.slice(1), { stdio: 'inherit' });
child.on('error', e => { console.error(e.message); process.exit(127); });
child.on('exit', code => process.exit(code ?? 1));
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(s, () => child.kill());

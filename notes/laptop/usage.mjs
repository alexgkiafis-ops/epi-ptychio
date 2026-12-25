import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const root = process.argv[2], cut = new Date(process.argv[3]).getTime(), names = {}, rows = [];
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else if (f.endsWith('.jsonl')) files.push(p); } })(root);
for (const p of files.filter(p => p.endsWith('journal.jsonl'))) for (const l of readFileSync(p, 'utf8').split('\n')) { try { const o = JSON.parse(l); if (o.agentId && o.label) names[o.agentId] = o.label; } catch {} }
for (const p of files) { if (p.endsWith('journal.jsonl')) continue;
  const seen = new Map();
  for (const l of readFileSync(p, 'utf8').split('\n')) { let o; try { o = JSON.parse(l); } catch { continue; } const u = o.message?.usage, id = o.message?.id; if (!u || !id) continue; seen.set(id, { t: new Date(o.timestamp).getTime(), m: o.message.model, u }); }
  const sum = { before: [0, 0, 0, 0, 0], after: [0, 0, 0, 0, 0] }; let model = '';
  for (const { t, m, u } of seen.values()) { const s = t < cut ? sum.before : sum.after; model = m; s[0]++; s[1] += u.input_tokens ?? 0; s[2] += u.cache_creation_input_tokens ?? 0; s[3] += u.cache_read_input_tokens ?? 0; s[4] += u.output_tokens ?? 0; }
  if (seen.size) { const id = p.match(/agent-([a-z0-9]+)/)?.[1]; rows.push([names[id] ?? (id ? id : 'main ' + p.split(/[\\/]/).pop().slice(0, 8)), model, sum]); }
}
const k = n => (n / 1000).toFixed(0) + 'k';
for (const part of ['before', 'after']) { const tot = [0, 0, 0, 0, 0]; console.log(`\n${part} ${process.argv[3]}: steps | new input | cache written | cache read | output`);
  for (const [n, m, s] of rows.sort((a, b) => b[2][part][3] - a[2][part][3])) { if (!s[part][0]) continue; s[part].forEach((v, i) => tot[i] += v); console.log(`${n.padEnd(18)} ${String(m).replace('claude-', '').padEnd(12)} ${String(s[part][0]).padStart(4)} | ${k(s[part][1])} | ${k(s[part][2])} | ${k(s[part][3])} | ${k(s[part][4])}`); }
  console.log(`TOTAL ${tot[0]} steps | ${k(tot[1])} | ${k(tot[2])} | ${k(tot[3])} | ${k(tot[4])}`); }

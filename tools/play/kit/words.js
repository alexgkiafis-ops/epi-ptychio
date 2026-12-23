/* What scripts print: talk and the state of the game as short text. */

/** Lines, questions and messages, one under the other. */
export const lines = list => list.map(n => n.kind === 'ask' ? `${n.who || 'question'}: ${n.text}\n${n.options.map((o, i) => `  ${i + 1}) ${o}`).join('\n')}`
  : n.kind === 'toast' ? `[${n.what ?? 'message'}] ${[n.title, n.text].filter(Boolean).join(': ')}` : n.kind === 'goal' ? `▶ ${n.text ?? '(no goal)'}` : `${n.who || '(thinks)'}: ${n.text}`).join('\n');

const tab = (text, by = 11) => String(text).replace(/\n/g, '\n' + ' '.repeat(by));

/** The state as somebody would tell it over the phone. */
export function picture(s) {
  const out = [`${s.place} · ${s.mode} · ${s.time} s · at ${s.at.x}, ${s.at.z}${s.at.y > .05 ? `, ${s.at.y} m up` : ''}, facing ${s.facing}°, camera ${s.camera.yaw}° and ${s.camera.pitch}° down${s.grounded ? '' : ' · in the air'}`];
  const row = (label, text) => { if (text) out.push(`  ${label.padEnd(9)}${tab(text)}`); };
  row('scene', [s.scenes.map(c => c.id + (c.free ? ' (walk on meanwhile)' : '')).join(', '), s.bars && (s.bars.skip ? 'black bars, seen before: p.skip() skips it' : 'black bars')].filter(Boolean).join(' · '));
  if (s.saying) row('says', `${lines([s.saying])}${s.saying.typing ? ' (still appearing)' : ''}`);
  if (s.asking) row('asks', lines([{ kind: 'ask', ...s.asking }]));
  if (s.goal !== undefined) row('goal', s.goal ? `${s.goal.text}${s.goal.mark === 'seen' ? ` (arrow at ${s.goal.x},${s.goal.y})` : s.goal.mark === 'edge' ? ` (arrow at the edge, ${s.goal.x},${s.goal.y})` : ''}` : '(none: the game asks for nothing)');
  row('prompt', s.prompt);
  row('panel', s.panel);
  row('labels', s.labels.map(l => `${l.text}${l.look === 'plain' ? '' : ` (${l.look})`} ${l.x},${l.y}`).join(' · '));
  row('messages', s.toasts.join('\n'));
  row('menu', s.menu);
  row('near', s.near.map(p => `${p.id} ${p.away} m`).join(' · '));
  row('others', s.far.map(p => `${p.id} ${p.away} m ${p.way}${p.off ? ' (not now)' : ''}`).join(' · '));
  row('sounds', Object.entries(s.sounds).map(([n, k]) => n + (k > 1 ? ` ×${k}` : '')).join(', '));
  if (s.memory) row('memory', JSON.stringify(s.memory));
  return out.join('\n');
}

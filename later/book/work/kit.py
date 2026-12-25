"""kit.py: for every chapter of the plan three briefs. NN.write.md (all a writer needs), NN.edit.md (for examiner and editor), NN.known.md (what the reader knows before this chapter)."""
import glob, json, os, re, sys
T = 'HOME/.claude/jobs/bdb68482/tmp'; P = T + '/book/plan-notes/parts'; O = T + '/book2/kit'; R = T + '/w/b2'
rd = lambda p: open(p, encoding='utf8').read()
voice, terms, lst, fmt = rd(P + '/p1-voice.md'), rd(P + '/p2-terms.md'), rd(P + '/p3-0-list.md'), rd(R + '/docs/book-format.md')
voice = voice[voice.index('# 1. The voice'):]
entries = {}
for f in sorted(glob.glob(P + '/p3-[A-Z]*.md') + glob.glob(P + '/p4-*.md')):
    for m in re.finditer(r'^## (\d\d-[a-z0-9-]+) · (.+?)\n(.*?)(?=^## |\Z)', rd(f), re.S | re.M): entries[m[1]] = (m[2].strip(), m[3].strip())
rows = []
for l in terms.split('\n'):
    c = [x.strip() for x in re.split(r'(?<!\\)\|', l.strip().strip('|'))]
    if len(c) >= 3 and re.fullmatch(r'\d\d', c[0]): rows.append(c)
def compact(upto=99): 
    by = {}
    for c in rows:
        if int(c[0]) < upto: by.setdefault(c[0], []).append(c[1] + (f' {c[2]}' if c[2] else ''))
    return '\n'.join(f'{k}: ' + ' · '.join(v) for k, v in sorted(by.items()))
order = sorted(set(re.findall(r'^\| (\d\d-[a-z0-9-]+) \|', lst, re.M)) | set(entries))
for i, (title, body) in entries.items():
    at = order.index(i) if i in order else 0; near = []
    for j in (order[at - 1] if at else None, order[at + 1] if at + 1 < len(order) else None):
        if j in entries: near.append(f'- {j} · {entries[j][0]}: ' + ' '.join(l for l in entries[j][1].split('\n') if l.startswith(('**After', '**First'))))
    plan = f'# The plan of chapter {i} · {title}\n\n{body}\n\n# Its neighbours\n\n' + '\n'.join(near)
    open(f'{O}/{i}.edit.md', 'w', encoding='utf8').write(f'{plan}\n\n{voice}\n\n# Signs and terms, by the chapter that introduces them (nobody may use one earlier)\n\n{compact()}\n\n{fmt}')
    open(f'{O}/{i}.known.md', 'w', encoding='utf8').write(f'# What you have read about before chapter {i} (you know it a little shakily)\n\n{compact(int(i[:2]))}\n')
    old = T + f'/book/kit/{i}.md'
    if os.path.exists(old): open(f'{O}/{i}.write.md', 'w', encoding='utf8').write(rd(old).replace(T + '/w/book', R))
print(len(entries), len(rows), 'terms'); 
for i in list(entries)[:3]: print(i, [os.path.getsize(f'{O}/{i}.{k}.md') // 1024 for k in ('write', 'edit', 'known')], 'KB')

"""kit.py [ids…]: for every chapter of the plan that is there one file with all that its writer needs. Also contents.txt for the checker."""
import json, os, re, sys, glob
B = '/home/alexturing/.claude/jobs/bdb68482/tmp/book'; R = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book'; P = B + '/plan-notes/parts'
rd = lambda p: open(p, encoding='utf8').read()
whole = os.path.exists(B + '/plan.md')
text = rd(B + '/plan.md') if whole else ''
voice, terms, lst = rd(P + '/p1-voice.md'), rd(P + '/p2-terms.md'), rd(P + '/p3-0-list.md')
entries = {}
for f in sorted(glob.glob(P + '/p3-[A-Z]*.md')):
    for m in re.finditer(r'^## (\d\d-[a-z0-9-]+) · (.+?)\n(.*?)(?=^## |\Z)', rd(f), re.S | re.M): entries[m[1]] = (m[2].strip(), m[3].strip())
if whole:   # the final plan wins over its parts
    for m in re.finditer(r'^#{2,3} (\d\d-[a-z0-9-]+) · (.+?)\n(.*?)(?=^#{1,3} (?!#)|\Z)', text, re.S | re.M):
        if len(m[3]) > 1500: entries[m[1]] = (m[2].strip(), m[3].strip())
skills = json.load(open(B + '/kit/skills.json', encoding='utf8'))
PART = {**{f'{i:02}': 'Πριν αρχίσεις' for i in range(1, 8)}, **{f'{i:02}': 'Θέμα 1' for i in range(8, 20)}, **{f'{i:02}': 'Θέμα 2' for i in range(20, 28)}, **{f'{i:02}': 'Θέμα 3' for i in range(28, 36)}, **{f'{i:02}': 'Θέμα 4' for i in range(36, 41)}, **{f'{i:02}': 'Στο τέλος' for i in range(41, 44)}}
titles = dict(re.findall(r'^\| (\d\d-[a-z0-9-]+) \| ([^|]+?) \|', lst, re.M)); titles.update({'41-mock-1': 'Πρώτο διαγώνισμα', '42-mock-2': 'Δεύτερο διαγώνισμα', '43-mock-3': 'Τρίτο διαγώνισμα'})
c = R + '/src/courses/k25/book/contents.txt'
if not os.path.exists(c): open(c, 'w', encoding='utf8').write(''.join(f'{k} | {PART[k[:2]]} | {titles[k]}\n' for k in sorted(titles)))
BANK = {'1': ['0', '4'], '2': ['0', '1a', '1b', '4'], '3': ['2a', '2b', '4'], '4': ['3a', '3b', '4'], '5': ['4', '3a']}
def skill(s):
    k = skills.get(s)
    if not k: return f'### {s}: not in the skill map\n'
    o = [f"### {s} · {k['name']}", f"needs: {', '.join(k['needs'])}", f"can: {k['can']}", f"simple: {k.get('simple', '')}"]
    if k.get('example'): o += [f"yes: {k['example'].get('yes')}", f"no: {k['example'].get('no')}"]
    o.append(f"formal: {k.get('formal', '')}")
    o += [f"sign {a}: {b}" for a, b in k.get('symbols', [])]
    o += [f"trap: {t['sign']} | why: {t['why']} | show: {t['show']}" for t in k.get('traps', [])]
    o.append(f"asked: {', '.join(k.get('asked', []))}")
    return '\n'.join(o) + '\n'
ids = [a for a in sys.argv[1:]] or sorted(entries); order = sorted(titles)
fmt = rd(R + '/docs/book-format.md')
for i in ids:
    title, body = entries[i]; at = order.index(i); src = re.search(r'\*\*From\.\*\*(.*)', body, re.S); src = src[1] if src else ''
    names = [s for s in skills if re.search(r'(?<![\w-])' + re.escape(s) + r'(?![\w-])', src)]
    vols = [v for v in re.findall(r'`([a-z]+)`', src) if os.path.exists(f'{R}/src/courses/k25/books/{v}.js')]
    near = []
    for j in (order[at - 1] if at else None, order[at + 1] if at + 1 < len(order) else None):
        if j in entries: t, b = entries[j]; near.append(f'### {j} · {t}\n' + '\n'.join(l for l in b.split('\n') if l.startswith(('**After', '**Before', '**First', '**Steps'))) )
    bank = [b for b in BANK[{'Πριν αρχίσεις': '1', 'Θέμα 1': '2', 'Θέμα 2': '3', 'Θέμα 3': '4', 'Θέμα 4': '5'}[PART[i[:2]]]]]
    out = f"""# KIT for chapter {i} · {title}

Everything you need is in this file. Order: 1 the plan of your chapter · 2 its neighbours · 3 the voice · 4 all chapters · 5 signs and terms in the order of the book · 6 the skills it covers (checked, our own words, with the mistakes that are made) · 7 pages that exist already · 8 the bank of problems · 9 the text format.

# 1. The plan of your chapter: {i} · {title}  (part: {PART[i[:2]]})

{body}

# 2. The chapters before and after

{chr(10).join(near)}

# 3. {voice[voice.index('# 1. The voice') + 5:] if '# 1. The voice' in voice else voice}

# 4. All chapters

{chr(10).join(f'- {k} · {titles[k]} ({PART[k[:2]]})' for k in order)}

# 5. {terms}

# 6. The skills this chapter covers

{chr(10).join(skill(s) for s in names) or 'none'}

# 7. Pages that exist already (small volumes; their code is JavaScript, take what is good, in the new format)

{chr(10).join(f'## {v}.js' + chr(10) + rd(f'{R}/src/courses/k25/books/{v}.js') for v in dict.fromkeys(vols)) or 'none'}

# 8. The bank of problems

Checked problems lie in {B}/bank/{{{','.join(bank)}}}.mjs, as far as they are finished (finished: its .check.mjs is there and green). List: node {B}/kit/bank.mjs list {' '.join(bank)} · one or more in full: node {B}/kit/bank.mjs show 0-07 1a-12. If a file is missing, use the problems of the plan and make your own.

# 9. The text format

{fmt}
"""
    open(f'{B}/kit/{i}.md', 'w', encoding='utf8').write(out); print(i, len(names), 'skills', vols, f'{len(out.encode()) // 1024} KB')

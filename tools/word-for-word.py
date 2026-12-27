# What every agent was asked and what it answered, and what was said in the main chat, word for word: nothing shortened and nothing explained. Pictures and tool output are left out.
# It exists because the main chat told the user that a beginning had been understood, when the tester had written that nowhere is it said what one is looking at (27/12/2026, row 116 of docs/feedback.md).
#   python3 tools/word-for-word.py <the .jsonl of the session> <a folder outside git, such as .claude/archive/<day>/for-codex>
import json,re,glob,os,sys,datetime
R,O=sys.argv[1].removesuffix('.jsonl'),sys.argv[2]
SINCE=''
def local(t): return (datetime.datetime.fromisoformat(t[:19])+datetime.timedelta(hours=2)).strftime('%Y-%m-%d %H:%M')
def lines(f):
    for l in open(f):
        try: yield json.loads(l)
        except Exception: pass
rows=[]
for f in sorted(glob.glob(R+'/subagents/**/*.jsonl',recursive=True)):
    if '/model-calls/' in f: continue
    asked=[];ans=[];texts=[]
    for o in lines(f):
        m=o.get('message') or {}; c=m.get('content'); t=o.get('timestamp','')
        if m.get('role')=='user':
            for x in ([{'type':'text','text':c}] if isinstance(c,str) else (c or [])):
                if isinstance(x,dict) and x.get('type')=='text' and x.get('text') and not x['text'].lstrip().startswith('<system-reminder>'): asked.append((t,x['text']))
        elif m.get('role')=='assistant':
            for x in (c or []):
                if not isinstance(x,dict): continue
                if x.get('type')=='text' and x['text'].strip(): texts.append((t,x['text']))
                if x.get('type')=='tool_use' and x.get('name') in ('SubagentHandback','StructuredOutput'):
                    i=x['input']; ans.append((t,i['message'] if isinstance(i.get('message'),str) and len(i)==1 else json.dumps(i,ensure_ascii=False,indent=1)))
    if not asked: continue
    if ans: a=ans[-1]
    elif texts: a=(texts[-1][0],'(It never handed in a report. This is the last thing it wrote.)\n\n'+texts[-1][1])
    else: a=(asked[-1][0],'(It wrote nothing.)')
    rows.append((a[0],f,asked,a[1]))
rows.sort(key=lambda r:r[0]); index=[]
os.makedirs(O+'/agents',exist_ok=True)
for n,(t,f,asked,a) in enumerate(rows,1):
    name=f"{n:03d}-{local(t).replace(' ','-').replace(':','')}.md"
    with open(f'{O}/agents/{name}','w') as w:
        w.write(f"Finished {local(t)}. Original: {f}\n\n===== WHAT IT WAS ASKED =====\n\n"+'\n\n---\n\n'.join(x for _,x in asked)+"\n\n===== WHAT IT ANSWERED =====\n\n"+a+'\n')
    index.append(f"{name}  finished {local(t)}  played with the controller: {'yes' if re.search(r'127\.0\.0\.1:\d+/.*--data',' '.join(x for _,x in asked),re.S) else 'no'}")
open(O+'/agents-index.txt','w').write('\n'.join(index)+'\n')
said=[];n=[0,0]
for o in lines(R+'.jsonl'):
    t=o.get('timestamp','')
    if not t or t[:16]<SINCE: continue
    if o.get('type')=='queue-operation':   # typed while Claude was working
        s=o.get('content') or ''
        if o.get('operation')=='enqueue' and isinstance(s,str) and s.strip() and not s.lstrip().startswith('<'): said.append((t,f'### {local(t)} USER (while Claude was working)\n\n{s.strip()}\n')); n[1]+=1
        continue
    m=o.get('message') or {}; c=m.get('content')
    if m.get('role')=='assistant':
        for x in (c or []):
            if isinstance(x,dict) and x.get('type')=='text' and x['text'].strip(): said.append((t,f"### {local(t)} CLAUDE\n\n{x['text']}\n")); n[0]+=1
    elif m.get('role')=='user':
        for x in ([{'type':'text','text':c}] if isinstance(c,str) else (c or [])):
            if not isinstance(x,dict) or x.get('type')!='text': continue
            s=re.sub(r'<system-reminder>.*?</system-reminder>','',x.get('text') or '',flags=re.S).strip()
            if not s or s.startswith('<') or 'NOT USER INPUT' in s or o.get('isMeta') or o.get('isCompactSummary') or s.startswith('This session is being continued') or 'bash-' in s[:40]: continue
            said.append((t,f"### {local(t)} USER\n\n{s}\n")); n[1]+=1
seen=set(); said=[x for x in said if not (x in seen or seen.add(x))]; said.sort(key=lambda x:x[0])
open(O+'/main-chat.md','w').write('Copied by a script, word for word, from '+R+'.jsonl. Left out: tool calls and their output, pictures, shell commands typed by the user, automatic system messages.\n\n'+'\n'.join(x for _,x in said))
print(len(rows),'agents;',n[0],'messages of Claude,',n[1],'of the user')

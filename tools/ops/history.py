"""Stream dated conversation text locally. Never persist raw text."""
import collections, json, pathlib, sys, re
def read(root):
    data, files = {}, {}
    for folder in sorted(root.glob('-Users-ez-novus')):
        for path in [folder,folder.with_name(folder.name+'-novusnyc')]:
            for f in sorted(path.glob('*.jsonl')):
                files[f.stem]=0
                for line in f.open():
                    x=json.loads(line)
                    role=x['type']
                    if role not in ('user','assistant') or x.get('isMeta') or x.get('isCompactSummary'):continue
                    c=x.get('message',{}).get('content','')
                    t=(c if isinstance(c,str) else '\n'.join(b['text'] for b in c if b.get('type')=='text')).strip()
                    if not t or t.startswith(('<local-command','<command-name','<task-notification','[Request interrupted')):continue
                    key=x['timestamp'],role,t
                    files[f.stem]+=1
                    data.setdefault(key,[]).append(f.stem)
    return sorted((*k,v) for k,v in data.items()),files
topics={'mail':'email|gmail|inbox|draft','chase':'follow.?up|nudge|check.?in','tracker':'tracker|spreadsheet|sheet|row [0-9]','match':'pair|match|intro|offer','portal':'backend|portal|supabase','drive':'drive|folder','correction':'wrong|mistake|undo|stop|never|frustrat','chat':'whatsapp|group chat'}
if __name__=='__main__':
    rows,files=read(pathlib.Path.home()/'.claude/projects')
    counts=collections.defaultdict(collections.Counter)
    dates={}
    for i in range(0,len(rows),200):
        for d,r,t,ids in rows[i:i+200]:
            f=ids[0]
            dates.setdefault(f,[d,d])[1]=d
            counts[f][r]+=1
            if r=='user':
                counts[f].update(k for k,p in topics.items() if re.search(p,t,re.I))
    print('# Conversation index (UTC)\n\n%d files, %d text turns, %d repeated records excluded. Counts are keyword hits by user turn, not tasks completed. Shared turns credited once to first file.\n'%(len(files),len(rows),sum(files.values())-len(rows)))
    print(sum(counts.values(),collections.Counter()))
    for f in sorted(files,key=lambda k:dates.get(k,['z'])):
        print('\n- '+f,'–'.join(d[:10] for d in dates.get(f,['no unique text'])),dict(counts[f]))
    print(sum(len(t) for d,r,t,s in rows),file=sys.stderr)

"""Private chronological request/reply audit. Emits only dates, IDs and fixed tags."""
import collections
import pathlib
import re
from history import read

TOPICS={
 'offers':r'\b(?:offer|match|pair|introduc)\w*',
 'outreach':r'counselor|school outreach|recruit|mass email|mail merge',
 'site':r'homepage|site|portal|backend|application form|supabase',
 'projects':r'project|overseer|assign|grant|finance|marketing',
 'scheduling':r'invite|appointment|follow.up|check.in|meeting|schedule|call',
 'mail':r'email|draft|inbox|gmail|bcc|\bcc\b',
 'files':r'drive|folder|ownership|archive|backup|spreadsheet',
 'roster':r'people|tracker|hours|member|volunteer',
 'chat':r'whatsapp|group chat',
 'correction':r'wrong|please stop|instead|don.t|never|mistake|why did',
 'commitment':r'promis|by (?:next|tomorrow|monday|friday)|within (?:a|one|two)|agreed to',
}
CUES={
 'reported action':r'\b(?:saved|drafted|scheduled|updated|moved|created|fixed|sent|verified|committed|deployed)\b',
 'open cue':r'\b(?:blocked|pending|unable|couldn.t|still need|waiting|not yet|failed|unverified)\b',
}
def tags(table,t):
    return [k for k,p in table.items() if re.search(p,t,re.I)]
def audit(rows):
    pending={}
    groups=[]
    for start in range(0,len(rows),100):
        for d,r,t,ids in rows[start:start+100]:
            if r=='user':
                group=[d,ids[0],tags(TOPICS,t),set(),0]
                groups.append(group)
                for sid in ids:
                    pending[sid]=group
            else:
                cues=tags(CUES,t)
                for g in {id(pending[i]):pending[i] for i in ids if i in pending}.values():
                    g[3].update(cues)
                    g[4]+=1
    return groups
if __name__=='__main__':
    rows,files=read(pathlib.Path.home()/'.claude/projects')
    groups=audit(rows)
    print('# Request and reply review by UTC time')
    print('\nEach user-channel turn is paired with following replies in the same file until the next request. Forks can share a response. Imported text and pasted quotes can trigger a tag. These are leads for review only. An action word is no proof of completion. Times and file prefixes locate the original without storing messages.\n')
    print(len(rows),'unique turns across',len(files),'files.',len(groups),'user turns.')
    print('\n|UTC|Session|User topic signals|Reply signals|Replies|\n|---|---|---|---|---|')
    for d,s,labels,cues,n in groups:
        print('|',d[:19], '|',s[:8], '|',', '.join(labels) or 'other','|',', '.join(sorted(cues)) or ('discussion' if n else 'no reply in file'),'|',n,'|')

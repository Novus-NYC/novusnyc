"""Private local exports only. Run from the overnight directory with openpyxl."""
from datetime import datetime
from pathlib import Path
from collections import Counter
from functools import reduce
import json, subprocess, sys, re
import openpyxl as xl
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

def add(book,title,rows,widths):
    s=book.create_sheet(title,0)
    for i,row in enumerate(rows):
        s.append(row)
        s.row_dimensions[i+1].height=30 if not i else 43
        for c in s[i+1]:
            if c.data_type=='f': c.data_type='s'
            c.font=Font(name='Arial',size=10,bold=not i,color='FFFFFF' if not i else '153646')
            c.fill=PatternFill('solid',fgColor='174555' if not i else ('EEF6F5' if i%2 else 'FFFFFF'))
            c.alignment=Alignment(wrap_text=True,vertical='center')
    for j,w in enumerate(widths,1):s.column_dimensions[get_column_letter(j)].width=w
    s.freeze_panes='B2'
    s.auto_filter.ref=s.dimensions
    s.sheet_view.showGridLines=False
    s.sheet_properties.tabColor='187F80'
    return s

def replay(tags):
    book=xl.load_workbook('source.xlsx')
    people=list(book['People'].values)[1:]
    events=[]
    expected=[]
    for i,tag in enumerate(tags):
        idx,=[j for j,p in enumerate(people) if p[3] and reduce(lambda h,c:((h^ord(c))*16777619)&0xffffffff,p[3].lower().strip(),2166136261)==tag]
        expected.append(idx)
        events.append(dict(id='sample-'+str(i+1),subject='Re: Are you still active with Novus?',date='Dec 2026',**{'from':people[idx][3]}))
    result=json.loads(subprocess.check_output(['node',str(Path(__file__).with_name('replay.cjs'))],input=json.dumps(dict(people=people,events=events),default=str).encode()))
    assert expected==result['matched']
    print(result['counts'],result['second'])
    review=[['Evidence','Member','Tracker status','Hours as exported','Decision']]
    for i in expected:
        p=people[i]
        review.append(['Pulse reply',p[0],p[11],str(p[13])[:10],'Availability recorded. Verify hours.' if isinstance(p[13],datetime) else 'Already recorded. No follow-up draft.'])
    add(book,'Replay',review,[20,26,20,22,48])
    issues=[['Member','Field','Displayed date','Review before any change']]
    for i,p in enumerate(people,2):
        if isinstance(p[13],datetime):
            issues.append([p[0],'Hours / week',p[13].date().isoformat(),'Check original reply. Enter confirmed range as plain text.'])
        elif not p[3] and p[0]:issues.append([p[0],'Email',None,'No automatic matching. Verify address directly.'])
    add(book,'Check data',issues,[26,22,20,52])
    actions=[['Business','Current state','Overseer','Recorded next step','Dec 12 check-in']]
    for p in list(book['Marketing Projects'].values)[1:]:
        if p[0]:actions.append([p[0],p[12],p[11],p[14],p[15]])
    add(book,'Weekend',actions,[30,23,18,55,28])
    book.active=0
    book.save('Tracker-review.xlsx')
    original=xl.load_workbook('source.xlsx')
    saved=xl.load_workbook('Tracker-review.xlsx')
    for s in original:
        assert list(s.values)==list(saved[s.title].values),s.title
    print('Original tabs verified',len(original.sheetnames),len(issues)-1,'flags')

def inventory(live,audit):
    b=xl.Workbook()
    b.active.title='Guide'
    b.active['A1']='Private inventory. Every action is on hold. Use original IDs only for historical reference.'
    b.active.column_dimensions['A'].width=110
    records=list(xl.load_workbook(live,data_only=True).active.values)[1:]
    counts=Counter(x[2] for x in records)
    add(b,'Owned search',[['Order','Proposed area','Name and type','Action','Same display label']]+[[i,a,n,h,counts[n]] for i,a,n,h in records],[11,24,72,14,20])
    auditrows=list(xl.load_workbook(audit,data_only=True).active.values)[1:]
    history=[['Original','Prior location','Original ID','Backup link','Disposition']]
    for name,path,ident,_,owner,role,archive,url,verified in auditrows:
        history.append([name,path,ident,url,'Keep separate. Recheck ownership and parent.'])
    add(b,'Recovery pairs',history,[45,48,38,63,35])
    b.active=0
    b.save('Drive-map.xlsx')
    saved=xl.load_workbook('Drive-map.xlsx')
    assert saved['Owned search'].max_row==len(records)+1 and saved['Recovery pairs'].max_row==len(history)
    print(len(records),len(auditrows),sum(bool(r[7]) for r in auditrows),sum(v>1 for v in counts.values()))
if __name__=='__main__':
    replay(list(map(int,sys.stdin.read().split())))
    inventory(*sys.argv[1:])

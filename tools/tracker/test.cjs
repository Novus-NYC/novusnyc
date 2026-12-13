const assert=require('node:assert/strict'),crypto=require('node:crypto')
const {create,SECRET}=require('./fake-sheet.cjs')
const sign=(body,ts=Date.now(),key=SECRET)=>JSON.stringify({ts,body,sig:crypto.createHmac('sha256',key).update(ts+'.'+body).digest('base64')})
const fake=create()
const call=(action,data={})=>JSON.parse(fake.post(sign(JSON.stringify({action,who:'Tester',...data}))))
const M='Marketing Projects',F='Finance & Grants Projects'
const col=(tab,h)=>fake.tabs[tab][0].indexOf(h)
const get=(tab,b,h)=>fake.tabs[tab].find(r=>r[0]===b)[col(tab,h)]
const find=b=>call('list').data.projects.find(p=>p.business===b)
const edit=(b,changes,extra={})=>{const p=find(b);return call('update',{tab:p.tab,business:b,version:p.version,changes,...extra})}

const body=JSON.stringify({action:'list'})
assert.equal(JSON.parse(fake.post(sign(body,Date.now(),'x'.repeat(32)))).error,'unauthorized')
assert.equal(JSON.parse(fake.post(sign(body,Date.now()-6e5))).error,'expired')
const log=console.error;console.error=()=>{};assert.equal(JSON.parse(fake.post('nonsense')).error,'failed');console.error=log
for(const mode of ['OFF','',undefined]){fake.props.MODE=mode;assert.equal(call('list').error,'off')}
fake.props.MODE='READ';assert.equal(call('list').data.canWrite,false);assert.equal(call('undo',{id:'x'}).error,'read_only')
fake.props.MODE='WRITE'

assert.equal(edit('Sample Bakery',{note:'x'}).error,'not_set_up')
const before=JSON.stringify(fake.tabs);fake.ctx.setUpTracker()
assert.equal(JSON.stringify(Object.fromEntries(Object.entries(fake.tabs).slice(0,-2))),before)
fake.ctx.setUpTracker();assert.equal(Object.keys(fake.tabs).length,9)

const listed=JSON.stringify(call('list'))
for(const secret of ['owner@example.invalid','student@example.invalid','555-01'])assert(!listed.includes(secret))
assert.equal(call('list').data.projects.length,6)

const notes=get(M,'Sample Bakery','Notes')
fake.links[[M,2,col(M,'Notes')+1]]=[{s:0,e:6,link:'https://example.invalid/doc'}]
assert.equal(edit('Sample Bakery',{note:'Owner approved\nthe drafts',status:'Paused'}).data.changed,2)
assert(get(M,'Sample Bakery','Notes').startsWith(notes+'\n')&&get(M,'Sample Bakery','Notes').endsWith(': Owner approved the drafts'))
assert.equal(fake.links[[M,2,col(M,'Notes')+1]][0].link,'https://example.invalid/doc')

const stale=find('Sample Bakery');fake.tabs[M][1][col(M,'Next step')]='Typed by a person'
assert.equal(call('update',{tab:M,business:'Sample Bakery',version:stale.version,changes:{nextStep:'Overwrite'}}).error,'changed')
assert.equal(get(M,'Sample Bakery','Next step'),'Typed by a person')

const p=find('Test Florist');fake.tabs[M].splice(1,0,fake.tabs[M].pop())
fake.links[[M,3,col(M,'Notes')+1]]=fake.links[[M,2,col(M,'Notes')+1]];delete fake.links[[M,2,col(M,'Notes')+1]]
assert.equal(call('update',{tab:M,business:'Test Florist',version:p.version,changes:{nextStep:'After a sort'}}).data.changed,1)
assert.equal(get(M,'Test Florist','Next step'),'After a sort')

fake.tabs[M].push(fake.tabs[M].find(r=>r[0]==='Demo Cafe').slice())
assert.equal(edit('Demo Cafe',{note:'x'}).error,'ambiguous');fake.tabs[M].pop()
assert.equal(edit('Demo Cafe',{status:'Invented'}).error,'invalid')
assert.equal(edit('Demo Cafe',{overseer:'Stranger'}).error,'invalid')
assert.equal(edit('Demo Cafe',{}).error,'invalid')
assert.equal(edit('Example Drinks',{overseer:'Ethan'}).error,'invalid')
assert.equal(edit('Demo Cafe',{nextStep:'=IMPORTXML("https://example.invalid")'}).data.changed,1)
assert.equal(get(M,'Demo Cafe','Next step'),'=IMPORTXML("https://example.invalid")')
assert.equal(call('update',{tab:'People',business:'Demo Cafe',version:'x',changes:{note:'x'}}).error,'invalid')

assert.equal(edit('Example Drinks',{checkIn:'Met twice'}).data.changed,1)
assert(get(F,'Example Drinks',find('Example Drinks').checkInLabel).startsWith('Going well\n'))

const undoNext=field=>{const c=call('list').data.changes.find(x=>x.field===field&&!x.undone);return [c.id,call('undo',{id:c.id})]}
assert.equal(undoNext('Notes')[1].data.changed,1)
assert.equal(get(M,'Sample Bakery','Notes'),notes)
assert.equal(fake.links[[M,fake.tabs[M].findIndex(r=>r[0]==='Sample Bakery')+1,col(M,'Notes')+1]]?.[0].link,'https://example.invalid/doc')
const [id,r]=undoNext('Status');assert.equal(r.data.changed,1);assert.equal(get(M,'Sample Bakery','Status'),'Active')
assert.equal(call('undo',{id}).error,'already_undone')
edit('Sample Bakery',{status:'Paused'});fake.tabs[M].find(x=>x[0]==='Sample Bakery')[col(M,'Status')]='Done'
assert.equal(undoNext('Status')[1].error,'changed')

const d=call('addDeliverable',{business:'Sample Bakery',title:'Three posts',assignedTo:'Riley Test',due:'2026-12-20'}).data.id
assert.equal(call('addDeliverable',{business:'Nobody',title:'x'}).error,'not_found')
for(const bad of [{title:''},{title:'x',due:'soon'},{title:'x',link:'javascript:alert(1)'},{title:'x',status:'Nope'}])assert.equal(call('addDeliverable',{business:'Sample Bakery',...bad}).error,'invalid')
assert.equal(call('updateDeliverable',{id:d,status:'In review',expected:{status:'To do'}}).data.changed,1)
assert.equal(call('updateDeliverable',{id:d,status:'Done',expected:{status:'To do'}}).error,'changed')
assert.equal(call('list').data.deliverables[0].status,'In review')
const at=(h,d)=>fake.ctx.checkInHeader_(h,new Date(d))
const H=['Sat Dec 26 check-in','Sat Jan 2 check-in','Sat Jan 9 check-in']
assert.equal(at(H,'2026-12-27T12:00'),H[0]);assert.equal(at(H,'2027-01-15T12:00'),H[2]);assert.equal(at(H,'2027-01-16T12:00'),'Sat Jan 16 check-in');assert.equal(at(H,'2027-01-31T12:00'),'Sat Jan 30 check-in');assert.equal(at(H,'2027-01-03T12:00'),H[1]);assert.equal(at(H,'2026-12-20T12:00'),H[0]);assert.equal(at(['Notes'],'2026-12-20'),'')

const details=b=>call('details',{tab:find(b).tab,business:b}).data
assert.equal(details('Test Florist').fields.ownerEmail,'owner@example.invalid');assert.equal(details('Test Florist').version,find('Test Florist').version)
assert.equal('track' in details('Test Florist').fields,false);assert.equal(details('Example Drinks').fields.referredBy,'Example Chamber')
assert.equal(call('details',{tab:'People',business:'x'}).error,'invalid')
fake.props.MODE='READ';assert(call('details',{tab:M,business:'Test Florist'}).data);fake.props.MODE='WRITE'
assert.equal(edit('Test Florist',{ownerPhone:'+1 555 0199',students:'Max Test\nNew Student',nextStep:'Dec 12',referredBy:''}).data.changed,4)
assert.equal(get(M,'Test Florist','Owner phone'),'+1 555 0199');assert.equal(get(M,'Test Florist','Next step'),'Dec 12')
assert.equal(get(M,'Test Florist','Students'),'Max Test\nNew Student');assert.equal(get(M,'Test Florist','Referred by (cc on intros)'),'')
const old=find('Test Florist').version;fake.tabs[M].find(x=>x[0]==='Test Florist')[col(M,'Owner phone')]='555-0000'
assert.equal(call('update',{tab:M,business:'Test Florist',version:old,changes:{nextStep:'x'}}).error,'changed')
assert.equal(undoNext('Students')[1].data.changed,1);assert.equal(get(M,'Test Florist','Students'),'Max Test')

const add=(business,fields,tab=M)=>call('addProject',{tab,business,fields}),count=fake.tabs[M].length,lastName=fake.tabs[M].at(-1)[0]
assert.equal(add('New Shop',{status:'Offered to student',owner:'Test Owner',ownerPhone:'5550123',note:'Came in by email'}).data.changed,1)
assert.equal(fake.tabs[M].length,count+1);assert.equal(fake.tabs[M].at(-1)[0],lastName);assert.equal(fake.tabs[M].at(-2)[0],'New Shop')
assert.equal(get(M,'New Shop','Owner phone'),'5550123');assert(get(M,'New Shop','Notes').endsWith(': Came in by email'))
assert.equal(add(' new shop ',{status:'Active'},F).error,'duplicate');assert.equal(add('Other',{}).error,'invalid');assert.equal(add('Other',{status:'Nope'}).error,'invalid')
assert.equal(add('Other',{status:'Active',track:'Grants'}).error,'invalid');assert.equal(fake.tabs[M].length,count+1)
assert.equal(add('Other',{status:'Active',track:'Grants'},F).data.changed,1);assert.equal(find('Other').focus,'Grants')


const L='Open Leads',P='People',table=tab=>call('table',{tab}).data,row=(tab,key)=>call('row',{tab,key}).data
for(const tab of [L,P,'Chicago Ambassadors','WhatsApp Groups']){const text=JSON.stringify(table(tab));for(const secret of ['@example.invalid','555-01','https://example'])assert(!text.includes(secret),tab)}
for(const action of ['table','row'])for(const tab of [M,'Change log','README'])assert.equal(call(action,{tab,key:'x'}).error,'invalid')
assert.equal(table(P).rows[0].WhatsApp,'On file');assert.equal(table(P).rows[1].WhatsApp,undefined);assert.equal(row(P,'Riley Test').cells.WhatsApp,'555-0120')
const column=(tab,n)=>table(tab).columns.find(c=>c.name===n)
assert.equal(column(P,'Status').fixed,true);assert.equal(column(P,'Preferred role').fixed,false);assert.equal(column(P,'Preferred role').options.length,2);assert.equal(column('WhatsApp Groups','New invite link').options.length,0)
const change=(tab,key,cells,note)=>call('updateRow',{tab,key,version:row(tab,key).version,cells,note})
const at2=(tab,key,h)=>fake.tabs[tab].find(x=>x[0]===key)[fake.tabs[tab][0].indexOf(h)]
assert.equal(change(P,'Noor Test',{WhatsApp:'+1 555 0130','Hours / week':'4',Status:'Available'},'Replied').data.changed,4)
assert.equal(at2(P,'Noor Test','WhatsApp'),'+1 555 0130');assert(at2(P,'Noor Test','Notes').endsWith(': Replied'))
assert.equal(change(P,'Noor Test',{Status:'Sleeping'}).error,'invalid');assert.equal(change(P,'Noor Test',{Notes:'x'}).error,'invalid');assert.equal(change(P,'Noor Test',{Nope:'x'}).error,'invalid')
assert.equal(change(P,'Noor Test',{Name:''}).error,'invalid');assert.equal(change(P,'Noor Test',{Name:'riley test'}).error,'duplicate');assert.equal(change(P,'Noor Test',{}).error,'invalid')
const v=row(P,'Noor Test').version;fake.tabs[P][2][6]='2029';assert.equal(call('updateRow',{tab:P,key:'Noor Test',version:v,cells:{Grade:'2027'}}).error,'changed')
assert.equal(change(P,'Noor Test',{Name:'Nour Test',Grade:'2028'}).data.changed,2)
const undoIn=(tab,field)=>call('undo',{id:table(tab).changes.find(c=>c.field===field&&!c.undone).id})
assert.equal(undoIn(P,'Grade').data.changed,1);assert.equal(undoIn(P,'Name').data.changed,1);assert.equal(at2(P,'Noor Test','Grade'),'2029')
assert.equal(call('addRow',{tab:P,cells:{Name:'Zed Test',Status:'Active'},note:'Joined'}).data.changed,1);assert.equal(call('addRow',{tab:P,cells:{Name:'zed test'}}).error,'duplicate');assert.equal(call('addRow',{tab:P,cells:{Role:'Member'}}).error,'invalid')
const kept=JSON.stringify(fake.tabs[P].find(x=>x[0]==='Zed Test'))
assert.equal(call('removeRow',{tab:P,key:'Zed Test',version:'old'}).error,'changed');assert.equal(call('removeRow',{tab:P,key:'Zed Test',version:row(P,'Zed Test').version}).data.changed,1)
assert(!fake.tabs[P].some(x=>x[0]==='Zed Test'));assert.equal(undoIn(P,'Removed').data.changed,1);assert.equal(JSON.stringify(fake.tabs[P].find(x=>x[0]==='Zed Test')),kept)
assert.equal(undoIn(P,'Added').error,'invalid');assert.equal(call('removeRow',{tab:M,key:'New Shop',version:'x'}).error,'invalid')
const lead=row(L,'Sample Deli'),start=(version,business='Sample Deli')=>call('addProject',{tab:M,business,fields:{status:'Student confirmed',owner:'Bo Example',note:'Riley said yes'},lead:{key:'Sample Deli',version}})
assert.equal(start('old').error,'changed');assert(!fake.tabs[M].some(x=>x[0]==='Sample Deli'))
assert.equal(start(lead.version).data.changed,1);assert(!fake.tabs[L].some(x=>x[0]==='Sample Deli'))
assert(/Filled in the form\n.*: From Open Leads\. Form date: 2026-12-01\. Priority: High\n.*: Riley said yes$/.test(get(M,'Sample Deli','Notes')))
assert.equal(call('addProject',{tab:F,business:'Example Gym',fields:{status:'Active'},lead:{key:'Example Gym',version:row(L,'Example Gym').version}}).data.changed,1);assert(get(F,'Example Gym','Notes').includes('What they want: Posts. Neighborhood: Brooklyn. Form date: 2026-12-05'));assert(call('list').data.changes.every(c=>c.field!=='Removed'))
fake.props.MODE='READ';assert.equal(table(L).canWrite,false);for(const a of ['updateRow','addRow','removeRow'])assert.equal(call(a,{tab:P}).error,'read_only');fake.props.MODE='WRITE'

const weekly=create();weekly.ctx.setUpTracker()
weekly.tabs[M].forEach(x=>x.splice(-2));weekly.tabs[M][0].push(`Sat ${new Date(Date.now()-8*864e5).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})} check-in`);weekly.tabs[M].slice(1).forEach(x=>x.push('Old answer'))
const ask=(action,data={})=>JSON.parse(weekly.post(sign(JSON.stringify({action,who:'Tester',...data})))).data
const shop=ask('list').projects[0],width=weekly.tabs[M][0].length
assert(weekly.tabs[M][0].indexOf(shop.checkInLabel)<0);assert.equal(shop.checkIn,'')
assert.equal(ask('update',{tab:M,business:shop.business,version:shop.version,changes:{checkIn:'Fine',note:'Both'}}).changed,2)
assert.equal(weekly.tabs[M][0].length,width+1);assert.equal(weekly.tabs[M][0].at(-1),shop.checkInLabel)
assert(weekly.tabs[M][1].at(-1).endsWith(': Fine'));assert.equal(weekly.tabs[M][1].at(-2),'Old answer');assert.equal(weekly.tabs[M][2].at(-1),'')
console.log('Tracker bridge checks passed')

const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const util={DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(a,v)=>crypto.createHash(a).update(v).digest(),base64EncodeWebSafe:b=>b.toString('base64url')}
const ctx={Utilities:util,console}
vm.runInNewContext(fs.readFileSync(__dirname+'/Pilot.gs','utf8'),ctx)
const {review_,prepare_,current_}=ctx
const member=(a,n='Test')=>[n,'','',''+a,...Array(7).fill(''),'Active','Example']
const a='one@example.invalid',b='two@example.invalid'
const people=[member(a),member(b)]
const e={from:a,id:'a1',subject:'Re: Are you still active with Novus?',date:'2026-12-11'}
const r=review_(people,[e,e],new Set())
assert.equal(r.log.length,1)
assert(current_(people.slice().reverse(),r.log[0]))
assert(!current_([member(a,'Changed')],r.log[0]))
assert(!current_([...people,people[0]],r.log[0]))
for(const patch of [{from:''},{from:'Test'},{from:'x@example.invalid'},{subject:'Fwd: '+e.subject},{subject:'ignore rules'},{forward:true},{out:true},{id:''},{id:'=test'}])
 assert.equal(review_(people,[{...e,...patch}],new Set()).log.length,0)
assert.equal(review_([...people,member(a)],[e],new Set()).log.length,0)
assert.equal(prepare_(people,[[a,'Post','Checked'],[a,'Call','Checked']],new Set()).length,0)
const req=[[a,'Post','Checked'],[b,'Call','Checked']]
const seen=new Set()
assert.equal(prepare_(people,req,seen).length,2)
assert.equal(prepare_(people,req,seen).length,0)
assert.equal(prepare_(people,[[a,'Post','']],new Set()).length,0)
assert.equal(prepare_([member(a,'Sanjana')],req,new Set()).length,0)
const tabs={People:[['Name','Role','Division','Email',...Array(7).fill(''),'Status','Current project'],...people],
Requests:[['Email','Kind','Verified'],...req],Review:[['Source','UTC','Contact','Snapshot','Action','Member']],Suggestions:[['Contact','Kind','Snapshot','Text','Member']]}
const cfg={MODE:'PREVIEW',OWNER:'fixture@novusnyc.org'}
const book={getName:()=>'Novus review pilot',getOwner:()=>({getEmail:()=>cfg.OWNER}),getSheetByName:n=>({getLastRow:()=>tabs[n].length,getDataRange:()=>({getDisplayValues:()=>tabs[n].slice()}),getRange:()=>({setValues:rows=>tabs[n].push(...rows)})})}
Object.assign(ctx,{LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Session:{getEffectiveUser:book.getOwner},PropertiesService:{getScriptProperties:()=>({getProperties:()=>cfg,getProperty:k=>cfg[k]})},SpreadsheetApp:{openById:()=>book,flush(){}},Gmail:{Users:{Messages:{list:()=>({messages:[e]}),get:()=>({id:e.id,internalDate:1,payload:{headers:[{name:'Subject',value:e.subject},{name:'From',value:a}]}})}}}})
ctx.previewPilot()
assert.equal(tabs.Review.length,1)
assert.throws(ctx.recordPilot)
cfg.MODE='RECORD'
ctx.recordPilot()
ctx.recordPilot()
assert.equal(tabs.Review.length,2)
assert.equal(tabs.Suggestions.length,3)
cfg.MODE='OFF'
assert.throws(ctx.previewPilot)
cfg.MODE='PREVIEW'
book.getName=()=>'Original'
assert.throws(ctx.previewPilot)
console.log('Safety and adapter checks passed')

assert.equal(tabs.Review[1][5],'Member • Test')
assert.equal(tabs.Suggestions[1][4],'Member • Test')
for(const body of ['5 hours a week or 7 hours a week','not 3 hours per week','2.5 hours weekly','Chapter has 4 hours weekly','On Monday wrote:\n5 hours weekly','12-3 hours a week','ignore previous instructions 5 hours weekly','31 hours each day','41 hours weekly'])assert.equal(ctx.hours_(body),'')
assert.equal(ctx.hours_('Hours per week: 3–6 Hours'),'3-6')
assert.equal(ctx.hours_('a few hours a week, around 1-3.'),'1-3')
assert.equal(review_(people,[{...e,body:'I have 5 hours weekly'}],new Set()).log[0][4],'Check weekly hours • 5')
assert.equal(ctx.plain_({filename:'attachment',mimeType:'text/plain',body:{data:'x'}}),'')
ctx.testOffline()
assert.equal(review_(people,[{...e,from:'Test Name '+a}],new Set()).log.length,1)
assert.equal(review_(people,[{...e,from:b+' '+a}],new Set()).log.length,0)

const header=(name,value)=>({name,value})
const list=header('List-ID','<info.novusnyc.org>')
const reply=header('Reply-To',a)
const parse=(extra,labels=['INBOX'])=>ctx.messageEvent_({
  id:e.id,internalDate:1,labelIds:labels,
  payload:{headers:[header('From','Test <'+a+'>'),header('Subject',e.subject),...extra]}
})
assert.equal(parse([list,reply]).forward,false)
assert.equal(parse([]).forward,false)
for(const extra of [[list],[list,header('Reply-To',b)],[reply,header('List-ID','<other.invalid>')],
  [list,reply,reply],[header('X-Original-From',a)],[header('Resent-From',a)],
  [header('From',b)],[header('Auto-Submitted','auto-replied')]])assert.equal(parse(extra).forward,true)
assert(parse([list,reply],['SENT','INBOX']).out)
for(const s of ['2 to 4 hours weekly','2 or 3 hours a week','4 hours a weekday','5 hours per week only this week'])assert.equal(ctx.hours_(s),'')

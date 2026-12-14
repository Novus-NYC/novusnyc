// Standalone private project. Only a new pilot copy may be configured.
function digest_(x) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(x)))
}
function address_(s) {
  const v=String(s).trim().toLowerCase()
  return /^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(v)?v:''
}
// Headers identify review candidates only. They do not establish identity or consent.
function messageEvent_(m){
  const h=name=>(m.payload.headers||[]).filter(x=>x.name.toLowerCase()===name).map(x=>x.value).join(';').trim()
  const mailbox=v=>address_(v.replace(/^[^<>@;]*<([^<>]+)>$/,'$1'))
  const from=mailbox(h('from'))
  const list=h('list-id').toLowerCase()
  const reply=h('reply-to')
  const alias=/@novusnyc[.]org$/.test(from)||/via info/i.test(h('from'))
  const held=alias||!from||!!h('x-original-from')||!!h('resent-from')||!!h('auto-submitted')||
    (list!==''&&list!=='<info.novusnyc.org>')||
    (!!list&&!reply)||(!!reply&&mailbox(reply)!==from)
  const labels=m.labelIds||[]
  return {
    body:held?'':plain_(m.payload),id:m.id,date:new Date(Number(m.internalDate)).toISOString(),
    from,subject:h('subject'),forward:held,
    out:labels.some(x=>['DRAFT','TRASH','SPAM','SENT'].includes(x))
  }
}
function review_(people,events,seen) {
  const log=[], counts={}
  for(const e of events){
    let reason=''
    const a=address_(e.from.replace(/^[^@<>,;]+\s+([^\s<>]+@[^\s<>]+)$/,'$1'))
    const matches=people.filter(p=>a&&address_(p[3])===a)
    if(!/^[a-z0-9_-]+$/i.test(e.id||'')||seen.has(e.id))reason='repeat'
    else if(e.subject.replace(/^(re:\s*)+/i,'').trim().toLowerCase()!=='are you still active with novus?'||e.forward||e.out)reason='excluded'
    else if(matches.length!==1)reason='unmatched'
    else {
      const row=matches[0]
      const hours=hours_(e.body)
      log.push([e.id,e.date,digest_(a),digest_(row),hours?'Check weekly hours • '+hours:'Review reply'])
      seen.add(e.id)
      reason='review'
    }
    counts[reason]=(counts[reason]||0)+1
  }
  return {log,counts}
}
function current_(people,event){
  const matches=people.filter(p=>address_(p[3])&&digest_(address_(p[3]))===event[2])
  return matches.length===1&&digest_(matches[0])===event[3]
}
function prepare_(people,requests,seen){
  const rows=[]
  for(const [to,kind,ok] of requests){
    const a=address_(to)
    const matches=people.filter(p=>a&&address_(p[3])===a)
    if(requests.filter(r=>address_(r[0])===a).length!==1||ok!=='Checked'||matches.length!==1||seen.has(digest_(a)))continue
    const p=matches[0]
    if(p[11]!=='Active'||!p[12]||!p[0]||/^sanjana\b/i.test(p[0].trim()))continue
    const question={
      Call:'How did the first call go? What did you agree to work on first, and when are you meeting again?',
      Post:'Who’s putting together the first post, and when can you share it with the owner for feedback?'
    }[kind]
    if(typeof question!=='string')continue
    const first=p[0].trim().split(/\s+/)[0]
    if(!/^[\p{L}’'-]+$/u.test(first))continue
    rows.push([digest_(a),kind,digest_(p),'Hi '+first+',\n\n'+question+'\n\nThanks,\nEthan'])
    seen.add(digest_(a))
  }
  return rows
}
function readable_(value){
  return 'Member • '+String(value).replace(/[\r\n\t]/g,' ').slice(0,100)
}
function previewPilot(){runPilot_(false)}
function recordPilot(){runPilot_(true)}
function runPilot_(write){
  const lock=LockService.getScriptLock()
  lock.waitLock(5000)
  try{
    const cfg=PropertiesService.getScriptProperties().getProperties()
    if(!['PREVIEW','RECORD'].includes(cfg.MODE)||(write&&cfg.MODE!=='RECORD'))throw Error('Off')
    const user=Session.getEffectiveUser().getEmail()
    if(!user||user!==cfg.OWNER||!user.endsWith('@novusnyc.org'))throw Error('Wrong account')
    const file=SpreadsheetApp.openById(cfg.COPY_ID)
    if(file.getName()!=='Novus review pilot'||file.getOwner().getEmail()!==user)throw Error('Wrong copy')
    function read(name,header){
      const tab=file.getSheetByName(name)
      if(!tab)throw Error('Missing '+name)
      const data=tab.getDataRange().getDisplayValues()
      const titles=data.shift()
      if(header.some((v,i)=>v&&titles[i]!==v))throw Error('Columns changed in '+name)
      return data
    }
    const roster=()=>read('People',['Name','Role','Division','Email',,,,,,,,'Status','Current project'])
    const people=roster()
    const events=[]
    let pageToken
    do{
      const page=Gmail.Users.Messages.list('me',{q:'newer_than:7d subject:"Are you still active with Novus" in:inbox -in:drafts',maxResults:100,pageToken})
      for(const item of page.messages||[]){
        const m=Gmail.Users.Messages.get('me',item.id,{format:'full'})
        events.push(messageEvent_(m))
      }
      pageToken=page.nextPageToken
    }while(pageToken)
    const review=read('Review',['Source','UTC','Contact','Snapshot','Action','Member'])
    const drafts=read('Suggestions',['Contact','Kind','Snapshot','Text','Member'])
    const requests=read('Requests',['Email','Kind','Verified'])
    const result=review_(people,events,new Set(review.map(x=>x[0])))
    const suggestions=prepare_(people,requests,new Set(drafts.map(x=>x[0])))
    const stale=review.concat(drafts.map(r=>['','',r[0],r[2]])).filter(r=>!current_(people,r)).length
    console.log(JSON.stringify({write,counts:result.counts,suggestions:suggestions.length,stale}))
    if(!write)return
    for(const row of result.log.concat(suggestions)){
      const contact=row.length===5?row[2]:row[0]
      const member=people.find(p=>address_(p[3])&&digest_(address_(p[3]))===contact)
      if(!member)throw Error('Unresolved contact')
      row.push(readable_(member[0]))
    }
    if(digest_(people)!==digest_(roster())||digest_(requests)!==digest_(read('Requests',['Email','Kind','Verified']))||PropertiesService.getScriptProperties().getProperty('MODE')!=='RECORD')throw Error('Inputs changed')
    for(const [name,rows,prior] of [['Review',result.log,review],['Suggestions',suggestions,drafts]]){
      const tab=file.getSheetByName(name)
      const header=name==='Review'?['Source','UTC','Contact','Snapshot','Action','Member']:['Contact','Kind','Snapshot','Text','Member']
      if(digest_(read(name,header))!==digest_(prior)||tab.getLastRow()!==prior.length+1)throw Error('Ledger changed')
      if(rows.length)tab.getRange(tab.getLastRow()+1,1,rows.length,rows[0].length).setValues(rows)
    }
    SpreadsheetApp.flush()
  }finally{lock.releaseLock()}
}

function hours_(text) {
  const t=String(text||'').split(/(?:^|\n)\s*(?:>|On .{0,400}wrote:|--\s*$)/im)[0].replace(/\s+/g,' ')
  if(/\b(?:or|to)\s+\d|\d\s*(?:or|to)\s*\d|\b(?:biweekly|fortnight|monthly|every other|only this week)\b/i.test(t))return ''
  if(/forwarded message|ignore (?:all|previous)|system prompt|chapter|members of|each weekday|each day|per day|weekends only/i.test(t))return ''
  const negative=/\b(?:not|unable|cannot|never|no longer|can['’]t|couldn['’]t)\b/i
  const found=[...t.matchAll(/\b(\d{1,2}(?:\s*[-–]\s*\d{1,2})?)\s*(?:hours|hrs)\s*(?:(?:a|per) week|weekly)\b|hours (?:a|per) week[,: ]+(?:around )?(\d{1,2}\s*[-–]\s*\d{1,2})/gi)]
  if(found.length!==1||negative.test(t.slice(0,found[0].index))||/[.\d–-]$/.test(t.slice(0,found[0].index))||/\b(?:instead|except|but not|no longer)\b/i.test(t.slice(found[0].index)))return ''
  const h=(found[0][1]||found[0][2]).replace(/\s/g,'').replace('–','-')
  const [a,b=a]=h.split('-').map(Number)
  return a>=1&&a<=b&&b<=40?h:''
}
function plain_(part){
  if(part.filename||part.mimeType==='message/rfc822')return ''
  if(part.mimeType==='text/plain'&&part.body?.data)
    return Utilities.newBlob(Utilities.base64DecodeWebSafe(part.body.data)).getDataAsString('UTF-8')
  return (part.parts||[]).map(plain_).filter(Boolean).join('\n')
}

// No mail, spreadsheet or property access.
function testOffline(){
  const cases=[['3-6 hours a week','3-6'],['not 3 hours a week',''],['chapter has 5 hours a week',''],['8–5 hours weekly',''],['4 hours per week','4']]
  for(const [body,expected] of cases)if(hours_(body)!==expected)throw Error('Hours test failed')
  console.log('Five offline examples passed')
}

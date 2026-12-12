// Standalone private project. Only a new pilot copy may be configured.
function digest_(x) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(x)))
}
function address_(s) {
  const v=String(s).trim().toLowerCase()
  return /^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(v)?v:''
}
function review_(people,events,seen) {
  const log=[], counts={}
  for(const e of events){
    let reason=''
    const a=address_(e.from)
    const matches=people.filter(p=>a&&address_(p[3])===a)
    if(!/^[a-z0-9_-]+$/i.test(e.id||'')||seen.has(e.id))reason='repeat'
    else if(e.subject.replace(/^(re:\s*)+/i,'').trim().toLowerCase()!=='are you still active with novus?'||e.forward||e.out)reason='excluded'
    else if(matches.length!==1)reason='unmatched'
    else {
      const row=matches[0]
      log.push([e.id,e.date,digest_(a),digest_(row),'Review reply'])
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
    if(ok!=='Checked'||matches.length!==1||seen.has(digest_(a)))continue
    const p=matches[0]
    if(p[11]!=='Active'||!p[12]||!p[0]||/^sanjana\b/i.test(p[0].trim()))continue
    const question={
      Call:'How did the first call go? Could you send me what you agreed on and when you’re meeting next?',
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
      const page=Gmail.Users.Messages.list('me',{q:'newer_than:7d subject:"Are you still active with Novus" -in:sent -in:drafts',maxResults:100,pageToken})
      for(const item of page.messages||[]){
        const m=Gmail.Users.Messages.get('me',item.id,{format:'metadata',metadataHeaders:['From','Subject','Resent-From','List-Id','Auto-Submitted']})
        const h=n=>m.payload.headers.filter(x=>x.name.toLowerCase()===n.toLowerCase()).map(x=>x.value).join(';')
        const from=h('From')
        events.push({id:m.id,date:new Date(Number(m.internalDate)).toISOString(),from:from.replace(/^[^<>@]*<([^<>]+)>$/,'$1'),subject:h('Subject'),forward:!!(h('Resent-From')||h('List-Id')||h('Auto-Submitted')),out:(m.labelIds||[]).some(x=>['SENT','DRAFT','TRASH','SPAM'].includes(x))})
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
      if(tab.getLastRow()!==prior.length+1)throw Error('Ledger changed')
      if(rows.length)tab.getRange(tab.getLastRow()+1,1,rows.length,rows[0].length).setValues(rows)
    }
    SpreadsheetApp.flush()
  }finally{lock.releaseLock()}
}

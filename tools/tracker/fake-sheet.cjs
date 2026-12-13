// Runs the unmodified Tracker.gs against an in-memory sheet with made-up rows.
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
const SECRET='local-fixture-secret-0123456789abcdef'
const day=n=>new Date(Date.now()+n*864e5)
const md=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'})
const iso=d=>d.toLocaleDateString('en-CA',{timeZone:'America/New_York'})
const statuses=['Offered to student','Student confirmed','Introduced','Owner not replying','Active','Paused','Done','Dropped']
function rich(text,runs){return {getText:()=>text,getRuns:()=>(runs.length?runs:[{s:0,e:text.length,link:null}]).map(r=>({getStartIndex:()=>r.s,getEndIndex:()=>r.e,getTextStyle:()=>null,getLinkUrl:()=>r.link}))}}
function create(){
  const C1=`Sat ${md(day(-1))} check-in`,C2=`Sat ${md(day(6))} check-in`
  const mk=['Business','What they want','Owner','Owner email','Owner phone','Neighborhood','Referred by (cc on intros)','Students','Student emails','Student WhatsApp','Project WhatsApp group','Overseer','Status','Notes','Next step',C1,C2]
  const fin=['Business','Track','Owner','Owner email','Owner phone','Referred by','Students','Student emails','Student WhatsApp','Status','Notes','Next step',C1,C2]
  const m=(b,w,o,s,ov,st,n,x,c='')=>[b,w,o,'owner@example.invalid','555-0100','Brooklyn','Example Chamber',s,'student@example.invalid','555-0101','',ov,st,n,x,c,'']
  const f=(b,t,o,s,st,n,x,c='')=>[b,t,o,'owner@example.invalid','555-0100','Example Chamber',s,'student@example.invalid','555-0101',st,n,x,c,'']
  const tabs={
    'Marketing Projects':[mk,
      m('Sample Bakery','Weekly posts and a menu redesign','Ana Example','Riley Test\nSam Test','Morgan','Active',`${md(day(-20))}: Introduced\n${md(day(-2))}: First call went well`,'Send three draft posts','Drafts on track'),
      m('Example Bike Shop','Marketing for lessons','Lee Example','Jo Test','Morgan','Owner not replying',`${md(day(-16))}: Emailed the owner`,'Call the owner'),
      m('Test Florist','Instagram setup','Kim Example','Max Test','Ethan','Introduced',`${md(day(-4))}: Introduced`,''),
      m('Demo Cafe','Short videos','Pat Example','','','Offered to student',`${md(day(-1))}: Offered to Drew`,'Wait for Drew')],
    'Finance & Grants Projects':[fin,
      f('Sample Therapy Group','Grants','Al Example','Noor Test\nVal Test','Introduced',`${md(day(-12))}: Introduced`,'Book the first call'),
      f('Example Drinks','Sales & finance','Om Example','Gia Test','Active',`${md(day(-3))}: Sent first analysis`,'Review pricing sheet','Going well')],
  }
  Object.assign(tabs,{
    'Open Leads':[['Business','What they want','Owner','Owner email','Owner phone','Neighborhood','Referred by','Form date','Priority','Student','Next step','Notes'],
      ['Sample Deli','A website','Bo Example','lead@example.invalid','555-0110','Queens','Example Chamber','2026-12-01','High','','Email the owner',`${md(day(-3))}: Filled in the form`],
      ['Example Gym','Posts','Cy Example','gym@example.invalid','555-0111','Brooklyn','','2026-12-05','Low','','','']],
    'People':[['Name','Role','Division','Email','WhatsApp','School','Grade','Status','Current project','Hours / week','Notes','Preferred role'],
      ['Riley Test','Member','Marketing','riley@example.invalid','555-0120','Example High','2027','Active','Sample Bakery','3','','Designer'],
      ['Noor Test','Member','Finance','noor@example.invalid','','Example High','2028','','','','','Designer, Content writer']],
    'Chicago Ambassadors':[['Name','Email','Division','School','Said yes','WhatsApp','Notes'],['Chi Test','chi@example.invalid','Tech','Example Prep','Yes','','']],
    'WhatsApp Groups':[['Group','Type','Who goes in','Old members','New invite link','Redo status'],['Sample group','Project','Riley Test','4','https://example.invalid/g','New group made']],
    'WhatsApp Numbers':[['Number','WhatsApp name','Matched to','Division','Groups','Notes'],['+1 555 0120','riley','Riley Test','Marketing','Sample group','']],
  })
  const lists={Priority:['High','Medium','Low'],'Said yes':['Yes','No'],'New invite link':['Yes','No'],'Preferred role':['Designer','Content writer']}
  const links={}
  const props={MODE:'WRITE',SHEET_ID:'fixture',SECRET}
  const rule=(h,name)=>{const l=h==='Status'?(name==='People'?['Active','Available','Inactive','Left Novus']:statuses):h==='Overseer'?['Ethan','Ellie','Morgan']:lists[h];return l?{getCriteriaValues:()=>[l,true]}:null}
  const sheetOf=name=>({
    getDataRange:()=>({getDisplayValues:()=>tabs[name].map(r=>r.map(v=>String(v)))}),
    getMaxRows:()=>1000,setFrozenRows(){},
    getLastRow:()=>tabs[name].length,
    insertRowBefore(r){tabs[name].splice(r-1,0,tabs[name][0].map(()=>''))},insertRowsAfter(){},deleteRow(r){tabs[name].splice(r-1,1)},
    insertColumnAfter(c){tabs[name].forEach(row=>row.splice(c,0,''))},
    getRange:(r,c,rn,cn)=>({
      setValues(v){v.forEach((x,i)=>{tabs[name][r-1+i]=x.map(store)});return this},setFontWeight(){return this},setNumberFormat(){return this},
      setValue(v){delete links[[name,r,c]];tabs[name][r-1][c-1]=store(v);return this},
      clearContent(){delete links[[name,r,c]];tabs[name][r-1][c-1]='';return this},
      getRichTextValue:()=>rich(String(tabs[name][r-1][c-1]),links[[name,r,c]]||[]),
      setRichTextValue(v){tabs[name][r-1][c-1]=store(v.text);links[[name,r,c]]=v.runs;return this},
      getDataValidation:()=>rule(tabs[name][0][c-1],name),getDataValidations:()=>[tabs[name][0].map(h=>rule(h,name))],
    }),
  })
  // A value is read the way Sheets reads typing, rich text included. One
  // leading apostrophe marks text and is dropped.
  const store=v=>{const s=String(v);if(s[0]==="'")return s.slice(1);if(s[0]==='=')return '#FORMULA!';if(/^(0|[1-9]\d{0,5}|\d{4}-\d\d-\d\d)$/.test(s))return s;if(/^([A-Z][a-z]{2} )?[\d+()-][\d ()-]*$/.test(s))return '#CONVERTED!';return s}
  const book={getUrl:()=>'https://docs.google.com/spreadsheets/d/fixture/edit',getSheetByName:n=>tabs[n]?sheetOf(n):null,getNumSheets:()=>Object.keys(tabs).length,insertSheet:n=>{tabs[n]=[[]];return sheetOf(n)}}
  const builder=()=>{const b={runs:[],setText(t){b.text=t;return b},setTextStyle(){return b},setLinkUrl(s,e,link){b.runs.push({s,e,link});return b},build:()=>({text:b.text,runs:b.runs})};return b}
  const ctx={console,
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]})},
    SpreadsheetApp:{openById:()=>book,flush(){},newRichTextValue:builder},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>({text})})},
    Utilities:{Charset:{UTF_8:'utf8'},DigestAlgorithm:{SHA_256:'sha256'},getUuid:()=>crypto.randomUUID(),
      base64Encode:b=>Buffer.from(b).toString('base64'),base64EncodeWebSafe:b=>Buffer.from(b).toString('base64url'),
      computeDigest:(a,t)=>crypto.createHash(a).update(t).digest(),computeHmacSha256Signature:(t,k)=>crypto.createHmac('sha256',k).update(t).digest(),
      formatDate:(d,z,f)=>f==='MMM d'?md(d):f==='EEE MMM d'?d.toLocaleDateString('en-US',{weekday:'short',timeZone:z})+' '+md(d):iso(d)+(f.includes('HH')?' '+d.toLocaleTimeString('en-GB',{timeZone:z,hour:'2-digit',minute:'2-digit'}):'')}}
  vm.runInNewContext(fs.readFileSync(__dirname+'/Tracker.gs','utf8'),ctx)
  const post=contents=>ctx.doPost({postData:{contents}}).text
  return {tabs,links,props,ctx,post}
}
module.exports={create,SECRET}
if(require.main===module){
  const fake=create();fake.ctx.setUpTracker()
  require('node:http').createServer((req,res)=>{let b='';req.on('data',d=>b+=d).on('end',()=>{res.setHeader('Content-Type','application/json');res.end(req.method==='POST'?fake.post(b):'{}')})}).listen(48322,'127.0.0.1',()=>console.log('fake tracker on 48322'))
}

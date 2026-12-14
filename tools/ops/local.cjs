// Runs the portal at http://localhost:3418 with made-up data and a fake sign-in.
// Every service it talks to is in this file or tools/tracker, on this machine.
// Sign in as owner@example.test or member@example.test with the password "local-test".
const http=require('node:http'),path=require('node:path'),{spawn}=require('node:child_process')
const root=path.join(__dirname,'../..'),PORT=3418,NEXT=3417,TRACKER=48322
const {create,SECRET}=require('../tracker/fake-sheet.cjs')
const person=(id,name,email,divisions,auth_role='member')=>({id,name,email,divisions,auth_role,role:auth_role==='owner'?'Board':'Member',status:'Active',school:'Example High',grade:'2027',skills:[],chapter_id:'ny',deleted_at:null,created_at:'2026-01-01T00:00:00Z',auth_uid:id})
const team=[person('u-owner','Local Owner','owner@example.test',['Tech'],'owner'),person('u-member','Local Member','member@example.test',['Marketing']),person('u-finance','Old Finance Row','finance@example.test',['Finance'])]
const pods=[['p1','Grants & Funding','ny-grants'],['p2','Social Media & Branding','ny-social']].map(([id,name,slug],i)=>({id,name,slug,chapter_id:'ny',track:'Marketing',serves:'clients',description:'',status:'Active',sort_order:i,default_meeting_hours:1,default_task_hours:1,calendar_url:''}))
const data={team,pods,chapters:[{id:'ny',name:'New York',slug:'new-york',city:'New York',state:'NY',status:'Active',site_url:'',sort_order:0}],
  businesses:[{id:'b1',name:'Sample Bakery',project_tracks:['Finance'],track_projects:{Finance:{}},tech_status:'Backlog',chapter_id:'ny',created_at:'2026-01-01T00:00:00Z'}]}
const user=m=>({id:m.id,aud:'authenticated',role:'authenticated',email:m.email,app_metadata:{auth_role:m.auth_role},user_metadata:{full_name:m.name,handbook_acknowledged_at:'2099-01-01T00:00:00Z'},created_at:m.created_at})
const jwt=m=>['{"alg":"none"}',JSON.stringify({sub:m.id,exp:4e9}),'x'].map(v=>Buffer.from(v).toString('base64url')).join('.')
const byToken=req=>{try{return team.find(m=>m.id===JSON.parse(Buffer.from((req.headers.authorization||'').split('.')[1],'base64url')).sub)}catch{return null}}
function supabase(req,res,url,body){
  const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Content-Range':'0-0/*'});res.end(JSON.stringify(value))}
  if(url.pathname==='/auth/v1/token'){
    const input=JSON.parse(body||'{}'),m=url.searchParams.get('grant_type')==='refresh_token'?team.find(x=>x.id===input.refresh_token):input.password==='local-test'&&team.find(x=>x.email===input.email)
    return m?send(200,{access_token:jwt(m),refresh_token:m.id,token_type:'bearer',expires_in:36e5,expires_at:4e9,user:user(m)}):send(400,{error:'invalid_grant',error_description:'Invalid login credentials'})
  }
  if(url.pathname==='/auth/v1/user'){const m=byToken(req);return m?send(200,user(m)):send(401,{})}
  if(url.pathname.startsWith('/auth/v1/'))return send(200,{})
  if(req.method!=='GET'&&req.method!=='HEAD')return send(403,{message:'The local fixture is read-only'})
  let rows=data[url.pathname.split('/').pop()]||[]
  const email=/email\.eq\.([^,)]+)/.exec(url.searchParams.get('or')||''),uid=url.searchParams.get('auth_uid')
  if(email)rows=rows.filter(r=>r.email===email[1]);if(uid)rows=rows.filter(r=>'eq.'+r.auth_uid===uid)
  if((req.headers.accept||'').includes('pgrst.object'))return rows[0]?send(200,rows[0]):send(406,{code:'PGRST116',details:'The result contains 0 rows',message:'no rows'})
  send(200,rows)
}
const proxy=(req,res,body)=>{const up=http.request({host:'127.0.0.1',port:NEXT,path:req.url,method:req.method,headers:req.headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)});up.on('error',()=>{res.writeHead(503);res.end('Starting, reload in a moment')});up.end(body)}
http.createServer((req,res)=>{const chunks=[];req.on('data',c=>chunks.push(c)).on('end',()=>{const body=Buffer.concat(chunks),url=new URL(req.url,'http://x');/^\/(auth|rest|storage)\/v1\//.test(url.pathname)?supabase(req,res,url,body.toString()):proxy(req,res,body)})}).listen(PORT,()=>console.log('portal on http://localhost:'+PORT))
const tracker=create();tracker.ctx.setUpTracker()
http.createServer((req,res)=>{let b='';req.on('data',d=>b+=d).on('end',()=>{res.setHeader('Content-Type','application/json');res.end(tracker.post(b))})}).listen(TRACKER,'127.0.0.1')
const local=`http://localhost:${PORT}`
const child=spawn(path.join(root,'node_modules/.bin/next'),['dev','-H','127.0.0.1','-p',String(NEXT)],{cwd:root,stdio:'inherit',env:{PATH:process.env.PATH,HOME:process.env.HOME,NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_URL:local,NEXT_PUBLIC_SUPABASE_ANON_KEY:'fixture',SUPABASE_SERVICE_ROLE_KEY:'fixture',TRACKER_API_URL:process.env.NO_TRACKER?'':`http://127.0.0.1:${TRACKER}`,TRACKER_API_SECRET:SECRET}})
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{child.kill();process.exit()})
child.on('exit',code=>process.exit(code??0))

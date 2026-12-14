// Replays every migration on an in-memory Postgres with made-up rows, then checks two_tracks.
// Run from a folder where @electric-sql/pglite is installed: node migrations.mjs <path to supabase/migrations>

import { PGlite } from '@electric-sql/pglite'
import fs from 'node:fs'
const dir=process.argv[2]
const db=new PGlite()
await db.exec(`create role anon; create role authenticated; create role service_role; create role supabase_auth_admin; create role supabase_admin;
create schema auth; create schema storage; create schema extensions; create publication supabase_realtime;
create table auth.users(id uuid primary key default gen_random_uuid(), email text, raw_app_meta_data jsonb, raw_user_meta_data jsonb, created_at timestamptz, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
create function auth.role() returns text language sql stable as $$ select 'service_role'::text $$;
create function auth.email() returns text language sql stable as $$ select ''::text $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,metadata jsonb);
create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;`)
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()
let fail=0
for(const f of files){
  if(f.includes('two_tracks')) break
  if(f.startsWith('20260519000002')) await db.exec('create unique index on email_templates(key)')
  try{ await db.exec(fs.readFileSync(dir+'/'+f,'utf8')) }catch(e){ fail++; console.log('FAIL',f,String(e.message).slice(0,140)); try{await db.exec('rollback')}catch{} }
}
console.log(files.length,'files,',fail,'failed')
const q=async s=>(await db.query(s)).rows
console.log('triggers',(await q(`select tgrelid::regclass::text t from pg_trigger where tgname='department_pause'`)).map(r=>r.t).join())
await db.exec(`alter table team disable trigger user; alter table businesses disable trigger user; alter table assignments disable trigger user;
insert into team(id,name,divisions,skills) values ('t1','A','{Finance}','{}'),('t2','B','{Finance,Marketing}',null),('t3','C','{Tech,Finance}','{Finance}'),('t4','D','{Other}','{}'),('t5','E',null,null),('t6','F','{Marketing}','{Canva}');
insert into businesses(id,name,project_tracks,track_projects) values ('b1','One','{Finance}','{"Finance":{"notes":"f"}}'),('b2','Two','{Marketing,Finance}','{"Marketing":{"notes":"m"},"Finance":{"notes":"f"}}'),('b3','Three','{Tech}','{"Tech":{"notes":"t"}}'),('b4','Four',null,null);
insert into assignments(id,title,type,track) values ('a1','x','Task','Finance'),('a2','y','Task','Marketing');
alter table team enable trigger user; alter table businesses enable trigger user; alter table assignments enable trigger user;`)
await db.exec(`create or replace function auth.role() returns text language sql stable as $$ select null::text $$`)
const sql=fs.readFileSync(dir+'/20261212230000_two_tracks.sql','utf8')
for(const run of [1,2]){ try{ await db.exec(sql); console.log('run',run,'ok') }catch(e){console.log('MIGRATION FAILED',e.message); process.exit(1)} }
console.table(await q(`select id,divisions::text,skills::text from team where id like 't_' order by id`))
console.table(await q(`select id,project_tracks::text,track_projects::text from businesses where id like 'b_' order by id`))
console.table(await q(`select id,track from assignments where id like 'a_' order by id`))
console.table(await q(`select table_name,row_id,before::text from two_tracks_backup order by 1,2`))
for(const s of [`update team set divisions='{Finance}' where id='t4'`,`update team set name='Z' where id='t6'`,`update businesses set project_tracks='{Finance}' where id='b3'`])
  try{ await db.exec(s); console.log('ALLOWED',s) }catch(e){ console.log('blocked:',e.message.slice(0,90)) }
console.log('pause triggers enabled:',(await q(`select count(*)::int n from pg_trigger where tgname='department_pause' and tgenabled='O'`))[0].n)

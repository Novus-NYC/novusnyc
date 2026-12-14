// Preload only for the offline build, in a process with an empty environment.
if(process.env.NEXT_PUBLIC_SUPABASE_URL!=='http://127.0.0.1:48321')throw Error('Expected fixture')
globalThis.fetch=async (input,init)=>{
 const url=new URL(input.url||input)
 if(url.origin!==process.env.NEXT_PUBLIC_SUPABASE_URL||!url.pathname.startsWith('/rest/v1/')||!['HEAD','GET'].includes(init?.method||input.method||'GET'))throw Error('Non-fixture request')
 console.log('fixture',url.pathname)
 return new Response('[]',{headers:{'Content-Type':'application/json','Content-Range':'*/0'}})
}

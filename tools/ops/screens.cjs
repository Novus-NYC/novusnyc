const fs=require('node:fs'),assert=require('node:assert/strict')
const routes=JSON.parse(fs.readFileSync('.next/routes-manifest.json','utf8'))
assert(routes.redirects.some(r=>r.source==='/partnerships'&&r.destination==='/partners'))
for(const name of ['index','about','join','apply','partners','services','privacy','showcase','members']){
 const body=fs.readFileSync('.next/server/app/'+name+'.html','utf8')
 assert(body.includes('<html')&&body.includes('</html>')&&body.includes('<title>')&&!body.includes('NEXT_HTTP_ERROR_FALLBACK;500'),name)
 const links=[...body.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>m[1])
 if(name==='index')for(const link of ['/apply','/join','/showcase','/partners'])assert(links.includes(link),link)
 console.log(name,links.length,'anchors')
}

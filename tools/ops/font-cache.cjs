// Offline build only. Point NOVUS_CACHE at a previous Next build directory.
const fs=require('node:fs')
const root=process.env.NOVUS_CACHE
const css=fs.readFileSync(root+'/static/css/app/layout.css','utf8')
module.exports=new Proxy({}, {get(_,url){
 if(typeof url!=='string'||!url.startsWith('https:'))return
 const family=new URL(url).searchParams.get('family').split(':')[0]
 const faces=css.match(/@font-face\s*\{[^}]+\}/g).filter(x=>x.includes("'"+family+"'")&&x.includes('/_next/static/media/'))
 if(!faces.length&&family==='Sora')return "/* latin */\n@font-face {\n  font-family: 'Sora';\n  font-weight: 700;\n  src: url("+process.cwd()+"/public/fonts/Sora-Bold-Latin.woff2) format('woff2');\n}"
 if(!faces.length)throw Error('No cached '+family)
 return faces.map(x=>(x.includes('.p.woff2')?'/* latin */\n':'/* other */\n')+x.replace('/_next/',root+'/')).join('\n')
}})

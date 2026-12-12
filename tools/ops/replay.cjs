const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
const ctx={Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(a,v)=>crypto.createHash(a).update(v).digest(),base64EncodeWebSafe:b=>b.toString('base64url')}}
vm.runInNewContext(fs.readFileSync(__dirname+'/Pilot.gs','utf8'),ctx)
const {people,events}=JSON.parse(fs.readFileSync(0,'utf8'))
const seen=new Set()
const result=ctx.review_(people,events,seen)
const second=ctx.review_(people.slice().reverse(),events,seen)
if(second.log.length)throw Error('Reprocessed')
console.log(JSON.stringify({...result,matched:result.log.map(e=>people.findIndex(r=>ctx.current_([r],e))),second:second.counts}))

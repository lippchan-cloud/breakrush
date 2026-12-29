import {readdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:4179/'
async function check(path,agent='Mozilla/5.0'){
 const res=await fetch(base+path,{signal:AbortSignal.timeout(40000),headers:{'user-agent':agent}})
 assert.equal(res.status,200,path)
 const local=await readFile(join('public',path||'index.html'))
 const online=Buffer.from(await res.arrayBuffer())
 assert.ok(local.equals(online),path+' differs')
}
const paths=[]
for(const f of await readdir('public',{recursive:true,withFileTypes:true})){
 if(f.isFile())paths.push(join(f.parentPath,f.name).slice(7))
}
for(let i=0;i<paths.length;i+=5)await Promise.all(paths.slice(i,i+5).map(path=>check(path)))
for(const agent of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1','Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36'])await check('',agent)
console.log(paths.length+' published files identical, mobile entry points passed.')

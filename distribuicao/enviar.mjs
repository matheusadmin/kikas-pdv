import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import pacote from './pacote.json' with {type:'json'}
const {versao,sha256}=pacote
const root='https://vgurnufocevnrqlwxiyr.supabase.co/functions/v1/'
const url=root+'publicar'
const data=readFileSync('Kikas-Setup-'+versao+'.exe')
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(hash(data),sha256)
const id=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL)
id.searchParams.set('audience',url)
const r=await fetch(id,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}})
assert.ok(r.ok)
const {value}=await r.json()
console.log('::add-mask::'+value)
async function publicar(etapa,body='{}',extra={}){
 const resp=await fetch(url,{method:'POST',redirect:'error',headers:{'X-Publicador':value,'X-Etapa':etapa,'Content-Type':'application/octet-stream',...extra},body})
 const d=await resp.json().catch(()=>({}))
 if(!resp.ok)throw Error(etapa+' '+resp.status+' '+String(d.erro||d.code||'').slice(0,70))
 return d
}
const recusa=await fetch(root+'entrega',{method:'POST',body:'{}'})
console.log('Acesso sem autorização',recusa.status)
assert.equal(recusa.status,403)
const {publica}=await publicar('preparar')
assert.equal(publica,'MCowBQYDK2VwAyEA1QqMvvj1uepVb5x7b4ds9DixmKJpyKfw-tIdwDAeRGc')
const partes=[]
for(let start=0;start<data.length;start+=4194304){
 const b=data.subarray(start,start+4194304),s=hash(b)
 await publicar('bloco',b,{'X-Hash':sha256,'X-Indice':String(partes.length),'X-Parte':s})
 partes.push([b.length,s])
}
console.log('Partes enviadas',partes.length)
console.log(await publicar('publicar',JSON.stringify({versao,sha256,tamanho:data.length,partes})))

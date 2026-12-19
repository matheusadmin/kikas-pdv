import {entrega} from './entrega.mjs'
import {createHash,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const chave=randomBytes(32).toString('hex')
const autorizacao=createHash('sha256').update(chave).digest('hex')
let chamadas=0, falha=false
const m={sha256:'a'.repeat(64),partes:[[1,'a'],[2,'b']]}
const bucket={
 async download(path){
  chamadas++
  assert.equal(path,'piloto/manifesto.json')
  return {data:new Blob([JSON.stringify(m)])}
 },
 async createSignedUrls(paths,ttl){
  assert.equal(ttl,600)
  assert.deepEqual(paths,[0,1].map(i=>'piloto/'+m.sha256+'/'+i))
  if(falha)throw Error('detalhe restrito')
  return {data:paths.map((path,i)=>({path,signedUrl:'https://teste.invalid/'+i})).reverse()}
 }
}
const fn=entrega({bucket,autorizacao:async h=>h===autorizacao})
const enviar=(valor,method='POST')=>fn(new Request('https://teste.invalid/?path=privado',{method,headers:{'X-Kikas-Acesso':valor}}))
assert.equal((await enviar(chave,'GET')).status,405)
assert.equal((await enviar('')).status,403)
assert.equal((await enviar('0'.repeat(64))).status,403)
assert.equal(chamadas,0)
const r=await enviar(chave)
assert.equal(r.status,200)
assert.deepEqual(await r.json(),{manifesto:m,links:['https://teste.invalid/0','https://teste.invalid/1']})
falha=true
const e=await enviar(chave)
assert.equal(e.status,503)
assert.equal(await e.text(),'{}')
console.log('OK acesso restrito, ordem, caminhos fixos, validade e falha fechada com Storage simulado')

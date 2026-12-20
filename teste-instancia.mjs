import assert from 'node:assert/strict'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {adquirirInstancia} from './instancia.mjs'

async function portaLivre(){
 const s=createServer().listen(0,'127.0.0.1')
 await once(s,'listening')
 const porta=s.address().port
 await new Promise((resolve,reject)=>s.close(e=>e?reject(e):resolve()))
 return porta
}

const porta=await portaLivre()
let mostradas=0
const primeira=await adquirirInstancia(porta,()=>mostradas++)
assert.equal(primeira.dono,true)
const segunda=await adquirirInstancia(porta,()=>{})
assert.equal(segunda.dono,false)
assert.equal(mostradas,1)
await segunda.fechar()
await primeira.fechar()

const concorrente=await portaLivre()
const [a,b]=await Promise.all([
 adquirirInstancia(concorrente,()=>{}),
 adquirirInstancia(concorrente,()=>{})
])
assert.equal([a,b].filter(x=>x.dono).length,1)
assert.equal([a,b].filter(x=>!x.dono).length,1)
await Promise.all([a.fechar(),b.fechar()])

const retomada=await adquirirInstancia(porta,()=>{})
assert.equal(retomada.dono,true)
await retomada.fechar()
console.log('OK mutex loopback, foco da instância existente, corrida simultânea e liberação após encerramento')

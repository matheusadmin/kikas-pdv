import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
const dir=mkdtempSync(join(tmpdir(),'kikas-'))
Object.assign(process.env,{KIKAS_HOME:dir,KIKAS_PGPORT:'55474',KIKAS_PORT:'47104'})
const {run,sql}=await import('./db.ts')
const origin='http://127.0.0.1:47104'
let cookie='',child
async function post(path,p={},expected=200){
 const r=await fetch(origin+'/'+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(p)})
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 const data=await r.json()
 assert.equal(r.status,expected,JSON.stringify(data))
 return data
}
async function start(){
 child=spawn(process.execPath,['server.ts'],{stdio:['ignore','pipe','inherit']})
 for(let i=0;i<300;i++){
  if(child.exitCode!==null)throw Error('Falha ao iniciar')
  if(child.stdout.readableLength)return
  await wait(100)
 }
 throw Error('Inicialização demorada')
}
async function stop(){
 if(child?.exitCode===null){const end=once(child,'exit');child.kill();await end}
 await run('pg_ctl',['-D',join(dir,'base'),'-m','fast','-w','stop'])
}
const save=(acao,p,status)=>post('salvar',{acao,chave:crypto.randomUUID(),motivo:'',...p},status)
try{
 await start()
 const a=crypto.randomUUID(),b=crypto.randomUUID()
 await post('estado',{},401)
 await post('configurar',{a,b})
 await post('entrar',{nome:'Matheus',senha:a})
 const {turno}=await save('abrir',{valor:10000,anterior:0})
 await save('abrir',{valor:0,anterior:0},409)
 const venda={turno,versao:0,itens:[{id:2,q:1}],total:600,valor:1000,chave:crypto.randomUUID()}
 await save('venda',{...venda,total:1},409)
 const [r,s]=await Promise.all([save('venda',venda),save('venda',venda)])
 assert.deepEqual(r,s)
 await save('venda',{...venda,valor:900},409)
 await save('sangria',{turno,versao:0,valor:100,motivo:'teste'},409)
 await save('sangria',{turno,versao:1,valor:500,motivo:'teste'})
 await save('reforço',{turno,versao:2,valor:500,motivo:'teste'})
 assert.equal((await post('estado')).turnos[0].saldo,10600)
 await save('fechar',{turno,versao:3,valor:10500,manter:10000},409)
 await save('fechar',{turno,versao:3,valor:10600,manter:10000})
 await save('conferir',{turno,motivo:'ok'},409)
 await stop()
 await start()
 await post('estado',{},401)
 await post('entrar',{nome:'Proprietária',senha:b})
 await save('conferir',{turno,motivo:'ok'})
 await save('abrir',{anterior:turno,valor:10000},409)
 assert.equal((await post('detalhe',{id:turno})).length,3)
 const file=join(dir,'teste.dump')
 await run('pg_dump',['-w','-Fc','-f',file,'postgres'])
 await run('createdb',['-w','copia'])
 await run('pg_restore',['-w','-e','-d','copia',file])
 const check='select row_to_json(r) from resumo r;'
 assert.equal(await run('psql',['-X','-w','-qAt','-d','copia'],check),await sql(check))
 console.log('OK • perfis, turno, concorrência, movimentos, divergência, reinício e restauração')
}finally{
 await stop()
 rmSync(dir,{recursive:true,force:true})
}

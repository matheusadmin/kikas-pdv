import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {connect} from 'node:net'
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
 const limite=Date.now()+30000
 let ultimoErro
 while(Date.now()<limite){
  if(child.exitCode!==null)throw Error('Servidor encerrou durante a inicialização (código '+child.exitCode+').')
  try{
   const resposta=await fetch(origin+'/estado',{method:'POST',headers:{origin,'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(1500)})
   if(resposta.status===401)return
   if(resposta.status!==503){
    const detalhe=await resposta.text().catch(()=>'')
    throw Error('Resposta inesperada durante a inicialização: HTTP '+resposta.status+' '+detalhe)
   }
   ultimoErro='Servidor ainda inicializando (HTTP 503).'
  }catch(error){
   if(error instanceof Error&&error.message.startsWith('Resposta inesperada'))throw error
   ultimoErro=error instanceof Error?error.message:String(error)
  }
  await wait(100)
 }
 throw Error('Tempo esgotado aguardando o servidor ficar pronto: '+(ultimoErro||'sem resposta HTTP')+'.')
}
async function portaPostgresAtiva(){
 return new Promise(resolve=>{
  const socket=connect({host:'127.0.0.1',port:55474})
  let terminou=false
  const concluir=ativo=>{if(terminou)return;terminou=true;socket.destroy();resolve(ativo)}
  socket.setTimeout(1000)
  socket.once('connect',()=>concluir(true))
  socket.once('error',()=>concluir(false))
  socket.once('timeout',()=>concluir(false))
 })
}
async function stop(){
 if(child?.exitCode===null){const end=once(child,'exit');child.kill();await end}
 const base=join(dir,'base')
 if(!existsSync(base)){
  if(await portaPostgresAtiva())throw Error('PostgreSQL ainda responde na porta 55474, mas o diretório temporário do banco desapareceu; limpeza cancelada.')
  return
 }
 try{
  const ativo=await run('pg_ctl',['status','-D',base]).then(()=>true,error=>{
   if(error.status===3)return false
   throw error
  })
  if(ativo)await run('pg_ctl',['-D',base,'-m','fast','-w','stop'])
 }catch(error){
  const pidFile=join(base,'postmaster.pid')
  if(existsSync(pidFile)){
   const linhas=readFileSync(pidFile,'utf8').split(/\r?\n/)
   console.error('DIAGNÓSTICO PostgreSQL: postmaster.pid',JSON.stringify({
    pid:linhas[0],diretorio:linhas[1],inicio:linhas[2],porta:linhas[3],estado:linhas[7]
   }))
  }
  const log=join(dir,'servidor.log')
  if(existsSync(log))console.error('DIAGNÓSTICO PostgreSQL servidor.log\n'+readFileSync(log,'utf8').split(/\r?\n/).slice(-60).join('\n'))
  throw error
 }
 if(await portaPostgresAtiva())throw Error('PostgreSQL continua respondendo na porta 55474 após pg_ctl stop; diretório temporário não será removido.')
}
const save=(acao,p,status)=>post('salvar',{acao,chave:crypto.randomUUID(),motivo:'',...p},status)
try{
 await start()
 const a=crypto.randomUUID(),b=crypto.randomUUID()
 await post('estado',{},401)
 await post('configurar',{a,b})
 assert.equal(await sql(`SELECT bool_and(p.prosecdef AND NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE a.grantee=0 AND a.privilege_type='EXECUTE')) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('kikas_salt','kikas_validar');`),'t')
 await post('entrar',{nome:'Matheus',senha:'senha-incorreta'},409)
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
 const pedir=(acao,obj,status)=>post('pedido',{chave:crypto.randomUUID(),turno,acao,...obj},status)
 const dados={canal:'Delivery',nome:'Teste',telefone:'44900000000',endereco:'',taxa:200,mesa:'',nota:'sem cebola',itens:[{id:1,q:1},{id:5,q:1},{id:6,q:1},{id:7,q:1}]}
 const novo={lugar:1,revisao:null,dados,chave:crypto.randomUUID()}
 await pedir('guardar',novo)
 await pedir('guardar',{...novo,chave:crypto.randomUUID()},409)
 await pedir('confirmar',{lugar:1,revisao:novo.chave,dados,total:9300},409)
 const fechar=()=>save('fechar',{turno,versao:3,valor:10600,manter:10000},409)
 await fechar()
 await stop();await start();await post('entrar',{nome:'Matheus',senha:a})
 assert.deepEqual((await post('fila')).ras[0].dados,dados)
 let versao=3,saldo=10600
 for(const [canal,lugar,endereco] of [['Delivery',1,'Rua A'],['Delivery',2,'Rua B'],['Salão',2,''],['Retirada',1,''],['Balcão',3,'']]){
  const d={...dados,canal,endereco,taxa:endereco?200:0,mesa:canal==='Salão'?'12':''}
  const chave=crypto.randomUUID(), total=9100+d.taxa
  await pedir('guardar',{lugar,revisao:versao===3?novo.chave:null,dados:d,chave})
  const conf={lugar,revisao:chave,dados:d,total,chave:crypto.randomUUID()}
  await pedir('confirmar',{...conf,total:1},409)
  const [r1,r2]=await Promise.all([pedir('confirmar',conf),pedir('confirmar',conf)])
  assert.deepEqual(r1,r2)
  const f=await post('fila')
  assert.equal(f.ras.length,0)
  const prep=f.prep.filter(x=>x.pedido===r1.pedido)
  assert.equal(new Set(prep.map(x=>x.setor)).size,4)
  assert.equal((await post('estado')).turnos[0].saldo,saldo)
  const recibo={id:r1.pedido,valor:total,versao,chave:crypto.randomUUID()}
  await pedir('receber',{...recibo,valor:1},409)
  if(versao===3)await fechar()
  const mov=await pedir('receber',recibo)
  assert.deepEqual(await pedir('receber',recibo),mov)
  await pedir('receber',{...recibo,chave:crypto.randomUUID()},409)
  saldo+=total;versao++
  await save('fechar',{turno,versao,valor:saldo,manter:10000},409)
  for(const {id} of prep)await pedir('pronto',{id})
 }
 assert.deepEqual((await post('cliente',{telefone:dados.telefone})).enderecos,['Rua A','Rua B'])
 assert.equal((await post('estado')).turnos[0].saldo,saldo)
 await save('fechar',{turno,versao,valor:saldo,manter:10000})

 await save('conferir',{turno,motivo:'ok'},409)
 await stop()
 await start()
 await post('estado',{},401)
 await post('entrar',{nome:'Proprietária',senha:b})
 await post('fila')
 await save('conferir',{turno,motivo:'ok'})
 await save('abrir',{anterior:turno,valor:10000},409)
 assert.equal((await post('detalhe',{id:turno})).length,8)
 const backup=spawn(process.execPath,['backup.ts'],{stdio:'inherit'})
 const [backupCode]=await once(backup,'exit')
 assert.equal(backupCode,0)
 assert.equal(await run('pg_ctl',['status','-D',join(dir,'base')]).then(()=> 'up',()=> 'down'),'up')
 const file=join(dir,'teste.dump')
 await run('pg_dump',['-w','-Fc','-f',file,'postgres'])
 await run('createdb',['-w','copia'])
 await run('pg_restore',['-w','-e','-d','copia',file])
 const check='select row_to_json(r) from resumo r;'
 assert.equal(await run('psql',['-X','-w','-qAt','-d','copia'],check),await sql(check))
 console.log('OK • quatro canais, endereços, preparos, perfis, turno, concorrência, movimentos, divergência, reinício e restauração')
}finally{
 await stop()
 rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:500})
}

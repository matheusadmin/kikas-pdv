import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {setTimeout as esperar} from 'node:timers/promises'
import {appendFileSync} from 'node:fs'
import {adquirirInstancia} from './instancia.mjs'

const dir=dirname(fileURLToPath(import.meta.url))
const pasta=join(process.env.LOCALAPPDATA,'KikasPiloto')
Object.assign(process.env,{KIKAS_INTERNO:'1',KIKAS_INSTALADO:'1',KIKAS_HOME:join(pasta,'dados'),
 KIKAS_PG:join(dir,'pgsql','bin'),KIKAS_PGPORT:'55473',KIKAS_PORT:'47103'})
const modo=process.argv[2]
let instancia
let janela
let mostrarPendente=false
const mostrar=()=>{
 if(janela?.stdin.writable)janela.stdin.write('mostrar\n')
 else mostrarPendente=true
}
try{
 if(modo==='atualizar'){
  const {atualizar}=await import('./atualizar.mjs')
  await atualizar(pasta,process.argv[3])
 }else if(['instalar','backup','remover'].includes(modo)){
  const {manter}=await import('./manutencao.mjs')
  await manter(modo)
 }else if(modo==='abrir'){
  process.on('kikas-mostrar',mostrar)
  instancia=await adquirirInstancia(Number(process.env.KIKAS_LOCK_PORT||47102),()=>process.emit('kikas-mostrar'))
  if(instancia.dono){
   process.env.KIKAS_JANELA='1'
   const caixa=await import('./server.ts')
   for(let i=0;i<240&&!caixa.iniciado()&&!process.exitCode;i++)await esperar(250)
   if(!caixa.iniciado())throw Error('INICIO')
   const {canal}=await import('./canal.mjs')
   const updates=canal(pasta)
   caixa.registrarCanal(updates)
   void updates.consultar()
   janela=spawn(join(dir,'kikas-janela.exe'),[],{cwd:dir,stdio:['pipe','ignore','ignore']})
   janela.stdin.on('error',()=>{})
   if(mostrarPendente)mostrar()
   process.on('kikas-modo',painel=>janela.stdin.write(painel?'painel\n':'login\n'))
   process.on('kikas-tela',()=>janela.stdin.write('tela\n'))
   process.on('kikas-fechar',()=>janela.stdin.end('fechar\n'))
   let resultado
   try{
    resultado=await new Promise((resolve,reject)=>{
     janela.once('error',reject)
     janela.once('exit',resolve)
    })
   }finally{updates.parar();await caixa.encerrar()}
   if(resultado!==0||!caixa.janelaPronta)throw Error('WEBVIEW2')
   if(caixa.instalador){
    const setup=spawn(caixa.instalador,[],{detached:true,stdio:'ignore',cwd:dirname(caixa.instalador)})
    await new Promise((ok,erro)=>{setup.once('spawn',ok);setup.once('error',erro)})
    setup.unref()
   }
  }
 }else throw Error('MODO')
}catch(e){
 appendFileSync(join(pasta,'instalacao.log'),new Date().toISOString()+' '+modo+' '+String(e.message).split('\n')[0].slice(0,200)+'\n')
 process.exitCode=e.message==='WEBVIEW2'?25:e.message==='EM_USO'?21:e.message==='TURNO_ABERTO'?22:e.message==='SEM_CHAVE'?24:e.message==='INSTANCIA_OCUPADA'?26:23
}finally{
 process.off('kikas-mostrar',mostrar)
 if(instancia?.dono)await instancia.fechar()
}

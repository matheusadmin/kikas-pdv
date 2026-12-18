import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {setTimeout as esperar} from 'node:timers/promises'
import {appendFileSync} from 'node:fs'
const dir=dirname(fileURLToPath(import.meta.url))
const pasta=join(process.env.LOCALAPPDATA,'KikasPiloto')
Object.assign(process.env,{KIKAS_INTERNO:'1',KIKAS_INSTALADO:'1',KIKAS_HOME:join(pasta,'dados'),
 KIKAS_PG:join(dir,'pgsql','bin'),KIKAS_PGPORT:'55473',KIKAS_PORT:'47103'})
const modo=process.argv[2]
try{
 if(modo==='atualizar'){
  const {atualizar}=await import('./atualizar.mjs')
  await atualizar(pasta,process.argv[3])
 }else if(['instalar','backup','remover'].includes(modo)){
  const {manter}=await import('./manutencao.mjs')
  await manter(modo)
 }else if(modo==='abrir'){
  const url='http://127.0.0.1:47103/'
  const disponivel=async()=>{
   try{
    const r=await fetch(url+'inicio',{method:'POST',headers:{origin:url.slice(0,-1),'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(1500)})
    return r.ok&&(await r.json()).instalado===true
   }catch{return false}
  }
  if(!await disponivel()){
   await import('./server.ts')
   for(let i=0;i<60&&!process.exitCode;i++){await esperar(400);if(await disponivel())break}
   if(!await disponivel())throw Error('INICIO')
  }
  spawn(join(process.env.SystemRoot,'explorer.exe'),[url],{windowsHide:true,stdio:'ignore'}).unref()
 }else throw Error('MODO')
}catch(e){
 appendFileSync(join(pasta,'instalacao.log'),new Date().toISOString()+' '+modo+' '+String(e.message).split('\n')[0].slice(0,200)+'\n')
 process.exit(e.message==='EM_USO'?21:e.message==='TURNO_ABERTO'?22:e.message==='SEM_CHAVE'?24:23)
}

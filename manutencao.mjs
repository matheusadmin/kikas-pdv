import {join,dirname} from 'node:path'
import {existsSync,cpSync,mkdirSync,renameSync,readFileSync,writeFileSync,readdirSync,lstatSync} from 'node:fs'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {root,run,sql,db} from './db.ts'
import {createHash} from 'node:crypto'

const base=join(root,'base'),pasta=dirname(root)
const parar=()=>run('pg_ctl',['-D',base,'-m','fast','-w','stop'])
const selo=dir=>{
 const h=createHash('sha256')
 function incluir(rel){
  const path=join(dir,rel),st=lstatSync(path)
  if(st.isSymbolicLink())throw Error('Link inesperado')
  h.update(JSON.stringify([rel,st.isDirectory()?null:st.size]))
  if(st.isDirectory())for(const n of readdirSync(path).sort())incluir(join(rel,n))
  else h.update(readFileSync(path))
 }
 incluir('acesso');incluir('base')
 return h.digest('hex')
}
export async function manter(modo){
 const lock=createServer(c=>c.destroy())
 lock.listen(Number(process.env.KIKAS_PORT||47103),'127.0.0.1')
 try{await once(lock,'listening')}catch{throw Error('EM_USO')}
 const anterior=existsSync(join(base,'PG_VERSION'))
 let ativo=false,copia='',trocou=false
 try{
  if(!anterior&&existsSync(root)&&readdirSync(root).length)throw Error('BASE_INCOMPLETA')
  if(!anterior&&modo!=='instalar')return
  if(anterior){
   await db(false);ativo=true
   const aberta=await sql("select count(*) from turno where fechado is null;")
   if(aberta!=='0'&&modo!=='backup')throw Error('TURNO_ABERTO')
   await parar();ativo=false
   if(modo==='remover')return
   const destino=join(pasta,'copias')
   mkdirSync(destino,{recursive:true,mode:0o700})
   copia=join(destino,'Kikas-'+Date.now())
   mkdirSync(copia,{mode:0o700})
   for(const n of ['base','acesso'])cpSync(join(root,n),join(copia,n),{recursive:true,errorOnExist:true,force:false})
   const hash=selo(root)
   if(hash!==selo(copia))throw Error('COPIA_INVALIDA')
   writeFileSync(join(copia,'verificacao.txt'),hash+'\n')
   if(modo==='backup')return copia
   trocou=true
  }
  await db(false);ativo=true
  await sql(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
  if(await sql('select count(*) from produto;')!=='7')throw Error('CATALOGO')
  await sql('select count(*) from resumo;')
  await parar();ativo=false
  return copia
 }catch(e){
  if(ativo)await parar()
  if(trocou||!anterior&&existsSync(root)){
   renameSync(root,join(pasta,'falha-'+Date.now()))
   if(trocou){
    const recuperada=copia+'-recuperada'
    cpSync(copia,recuperada,{recursive:true})
    if(selo(recuperada)!==selo(copia))throw Error('RECUPERACAO')
    renameSync(recuperada,root)
   }
  }
  throw e
 }finally{lock.close()}
}

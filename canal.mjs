import {randomBytes,createHash,createPublicKey,verify} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {mkdir,rename,rm,mkdtemp} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Readable} from 'node:stream'
import pkg from './package.json' with {type:'json'}


const numero=v=>v.split('.').reduce((a,b)=>a*10000+Number(b),0)
const exigir=ok=>{if(!ok)throw Error('INVALIDA')}
const limite=400000000
const formato=/^(?:0|[1-9]\d{0,3})(?:\.(?:0|[1-9]\d{0,3})){2}$/
export function mensagem(m){
 return Buffer.from(JSON.stringify(['Kikas-Windows-x64-piloto-v1',m.versao,m.tamanho,m.sha256,m.partes]))
}
export function verificar(m,publica){
 try{
  exigir(formato.test(m.versao)&&typeof m.versao==='string'&&typeof m.sha256==='string'&&/^[a-f0-9]{64}$/.test(m.sha256))
  exigir(Number.isSafeInteger(m.tamanho)&&m.tamanho>0&&m.tamanho<=limite)
  exigir(Array.isArray(m.partes)&&m.partes.length>0&&m.partes.length<=128)
  let total=0
  for(const parte of m.partes){
   exigir(Array.isArray(parte)&&parte.length===2&&Number.isSafeInteger(parte[0])&&parte[0]>0&&parte[0]<=48*1024**2)
   exigir(typeof parte[1]==='string'&&/^[a-f0-9]{64}$/.test(parte[1]))
   total+=parte[0]
  }
  exigir(total===m.tamanho)
  const key=createPublicKey({key:Buffer.from(publica,'base64url'),format:'der',type:'spki'})
  exigir(key.asymmetricKeyType==='ed25519'&&verify(null,mensagem(m),key,Buffer.from(m.assinatura,'base64')))
 }catch{throw Error('INVALIDA')}
}
function config(pasta){
 const arquivo=join(pasta,'canal-local')
 const convite=join(pasta,'Kikas.ativar')
 const codigo=existsSync(convite)?readFileSync(convite,'utf8').trim():null
 if(!existsSync(arquivo)){
  if(!codigo||!/^[a-f0-9]{64}$/.test(codigo))throw Error('CONFIG')
  writeFileSync(arquivo,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
 }
 const acesso=readFileSync(arquivo,'utf8').trim()
 if(!/^[a-f0-9]{64}$/.test(acesso))throw Error('CONFIG')
 return {
  url:'https://vgurnufocevnrqlwxiyr.supabase.co/functions/v1/entrega',
  publica:'MCowBQYDK2VwAyEA1QqMvvj1uepVb5x7b4ds9DixmKJpyKfw-tIdwDAeRGc',acesso,codigo,
  registrado(){if(codigo)try{unlinkSync(convite)}catch{}}
 }
}
async function consultarFonte(c,signal){
 const url=new URL(c.url)
 exigir(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash)
 const r=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),
  headers:{'Content-Type':'application/json','X-Kikas-Acesso':c.acesso,...(c.codigo?{'X-Kikas-Convite':c.codigo}:{})},body:'{}'})
 if(r.status===401||r.status===403)throw Error('ACESSO')
 if(!r.ok)throw Error('REDE')
 let n=0
 const chunks=[]
 for await(const bytes of r.body){
  n+=bytes.length
  exigir(n<=131072)
  chunks.push(bytes)
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}
async function* baixar(m,links,origem,signal,progresso,requisitar){
 exigir(Array.isArray(links)&&links.length===m.partes.length)
 const timeout=AbortSignal.any([signal,AbortSignal.timeout(300000)])
 let recebidos=0
 for(const [i,[tamanho,digest]] of m.partes.entries()){
  const url=new URL(links[i])
  exigir(url.protocol==='https:'&&url.origin===origem&&!url.username&&!url.password&&!url.hash)
  const r=await requisitar(url,{redirect:'error',signal:timeout})
  if(!r.ok)throw Error('REDE')
  const hash=createHash('sha256')
  let n=0
  for await(const parte of r.body){
   n+=parte.length
   exigir(n<=tamanho)
   hash.update(parte)
   recebidos+=parte.length
   progresso(recebidos)
   yield parte
  }
  exigir(n===tamanho&&hash.digest('hex')===digest)
 }
}
async function confere(path,hash,tamanho){
 const h=createHash('sha256')
 let total=0
 for await(const parte of createReadStream(path)){
  total+=parte.length
  if(total>tamanho)return false
  h.update(parte)
 }
 if(total!==tamanho)return false
 return h.digest('hex')===hash
}
export function canal(pasta,{configurar=config,consultarFonteRemota=consultarFonte,requisitar=fetch}={}){
 const dir=join(pasta,'atualizacoes')
 let estado={fase:'consultando'},pacote,ativo,instalando=false
 const status=()=>({...estado})
 async function consultar(){
  if(ativo||instalando||pacote)return status()
  ativo=new AbortController()
  estado={fase:'consultando'}
  let parcial
  try{
   const c=configurar(pasta)
   const {manifesto:m,links}=await consultarFonteRemota(c,ativo.signal)
   verificar(m,c.publica)
   c.registrado?.()
   if(numero(m.versao)<=numero(pkg.version)){estado={fase:'atual'};return status()}
   const nome='Kikas-Setup-'+m.versao+'.exe',tamanho=m.tamanho
   estado={fase:'baixando',versao:m.versao,percentual:0}
   await mkdir(dir,{recursive:true})
   const destino=join(dir,nome)
   if(!existsSync(destino)||!await confere(destino,m.sha256,tamanho)){
    parcial=join(dir,crypto.randomUUID()+'.part')
    await pipeline(Readable.from(baixar(m,links,new URL(c.url).origin,ativo.signal,n=>{
     exigir(n<=tamanho)
     estado.percentual=Math.min(99,Math.floor(n*100/tamanho))
    },requisitar)),createWriteStream(parcial,{flags:'wx'}))
    exigir(await confere(parcial,m.sha256,tamanho))
    await rename(parcial,destino)
   }
   pacote={nome,destino,tamanho,hash:m.sha256}
   estado={fase:'pronta',versao:m.versao}
  }catch(e){estado={fase:e.message==='CONFIG'?'config':e.message==='ACESSO'?'acesso':e.message==='INVALIDA'?'invalida':'indisponivel'}}
  finally{if(parcial)await rm(parcial,{force:true}).catch(()=>{});ativo=null}
  return status()
 }
 async function preparar(){
  exigir(pacote&&!instalando)
  instalando=true
  const p=pacote
  let temp
  try{
   temp=await mkdtemp(join(tmpdir(),'Kikas-'))
   const exe=join(temp,p.nome)
   await pipeline(createReadStream(p.destino),createWriteStream(exe,{flags:'wx'}))
   exigir(await confere(exe,p.hash,p.tamanho))
   return exe
  }catch(e){
   if(temp)await rm(temp,{force:true,recursive:true}).catch(()=>{})
   pacote=null;estado={fase:'invalida'};instalando=false;throw e
  }
 }
 return {status,consultar,preparar,parar:()=>ativo?.abort()}
}

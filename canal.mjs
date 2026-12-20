import {spawn} from 'node:child_process'
import {createHash,createPublicKey,verify} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync} from 'node:fs'
import {Readable} from 'node:stream'
import {mkdir,rename,rm,mkdtemp} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import pkg from './package.json' with {type:'json'}

const repo='matheusadmin/kikas-pdv'
const numero=v=>v.split('.').reduce((a,b)=>a*10000+Number(b),0)
const exigir=ok=>{if(!ok)throw Error('INVALIDA')}
const prefixo='Kikas win64 '
export function verificar(m,run,jobs){
 exigir(run.id===m.run&&run.path==='.github/workflows/validar-windows.yml'&&run.event==='push'&&
  run.head_branch==='main'&&run.conclusion==='success'&&run.repository?.full_name===repo&&
  run.head_sha===m.commit)
 const job=jobs.find(j=>j.name.startsWith(prefixo)&&j.conclusion==='success'&&j.run_id===run.id)
 exigir(job&&jobs.some(j=>j.name==='piloto'&&j.conclusion==='success'&&j.run_id===run.id))
 const key=createPublicKey({key:Buffer.from(job.name.slice(prefixo.length),'base64url'),format:'der',type:'spki'})
 exigir(key.asymmetricKeyType==='ed25519'&&/^[a-f0-9]{64}$/.test(m.sha256)&&
  verify(null,Buffer.from(['Kikas-Piloto-win64',m.versao,m.sha256,m.run,m.commit,''].join('\n')),key,Buffer.from(m.assinatura,'base64')))
}
const api='https://api.github.com/repos/'+repo
const cabecalho={Accept:'application/vnd.github+json','User-Agent':'Kikas-Piloto','X-GitHub-Api-Version':'2022-11-28'}
async function github(rota,signal,arquivo,progresso){
 const url=rota.startsWith('http')?rota:api+'/'+rota
 const r=await fetch(url,{
  signal:AbortSignal.any([signal,AbortSignal.timeout(arquivo?240000:20000)]),
  headers:arquivo?{...cabecalho,Accept:'application/octet-stream'}:cabecalho,
  redirect:'follow'
 })
 if(!r.ok)throw Error('REDE')
 let n=0
 const limite=arquivo?400000000:2000000
 const fluxo=new ReadableStream({
  async start(c){
   const leitor=r.body.getReader()
   for(;;){
    const {done,value}=await leitor.read()
    if(done)break
    n+=value.length
    exigir(n<=limite)
    progresso?.(n)
    c.enqueue(value)
   }
   c.close()
  }
 })
 if(arquivo){await pipeline(Readable.fromWeb(fluxo),createWriteStream(arquivo,{flags:'wx'}));return null}
 const partes=[]
 for await(const parte of Readable.fromWeb(fluxo))partes.push(parte)
 return JSON.parse(Buffer.concat(partes).toString('utf8'))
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
export function canal(pasta,api=github){
 const dir=join(pasta,'atualizacoes')
 let estado={fase:'consultando'},pacote,ativo,instalando=false
 const status=()=>({...estado})
 async function consultar(){
  if(ativo||instalando||pacote)return status()
  ativo=new AbortController()
  const get=(r,f,progresso)=>api(r,ativo.signal,f,progresso)
  estado={fase:'consultando'}
  let parcial
  try{
   const lista=await get('releases?per_page=30')
   const candidatas=lista.filter(r=>!r.draft&&r.prerelease&&/^v\d{1,4}\.\d{1,4}\.\d{1,4}-piloto\.1$/.test(r.tag_name))
    .map(r=>({v:r.tag_name.slice(1,-9),assets:r.assets})).sort((a,b)=>numero(b.v)-numero(a.v))
   const r=candidatas[0]
   if(!r||numero(r.v)<=numero(pkg.version)){estado={fase:'atual'};return status()}
   const asset=(name,max)=>{
    const a=r.assets.find(a=>a.name===name)
    exigir(a&&Number.isSafeInteger(a.id)&&a.size>0&&a.size<=max&&a.state==='uploaded')
    return 'releases/assets/'+a.id
   }
   const m=await get(asset('kikas.json',4096))
   exigir(m.versao===r.v&&Number.isSafeInteger(m.run))
   const rota='actions/runs/'+m.run
   const run=await get(rota)
   verificar(m,run,(await get(rota+'/jobs')).jobs)
   const nome='Kikas-Setup-'+r.v+'.exe',url=asset(nome,400000000)
   const tamanho=r.assets.find(a=>a.name===nome).size
   exigir(Number.isSafeInteger(tamanho))
   estado={fase:'baixando',versao:r.v,percentual:0}
   await mkdir(dir,{recursive:true})
   const destino=join(dir,nome)
   if(!existsSync(destino)||!await confere(destino,m.sha256,tamanho)){
    parcial=join(dir,crypto.randomUUID()+'.part')
    await get(url,parcial,n=>{
     exigir(n<=tamanho)
     estado.percentual=Math.min(99,Math.floor(n*100/tamanho))
    })
    exigir(await confere(parcial,m.sha256,tamanho))
    await rename(parcial,destino)
   }
   pacote={nome,destino,tamanho,hash:m.sha256}
   estado={fase:'pronta',versao:r.v}
  }catch(e){estado={fase:e.message==='CLI'?'cli':e.message==='INVALIDA'?'invalida':'indisponivel'}}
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

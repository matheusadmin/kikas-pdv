import {createClient} from 'npm:@supabase/supabase-js@2'
import {jwtVerify,createRemoteJWKSet} from 'npm:jose@6'
import {Buffer} from 'node:buffer'
const root=Deno.env.get('SUPABASE_URL')!
const segredo=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const db=createClient(root,segredo,{auth:{persistSession:false,autoRefreshToken:false}})
const emissor='https://token.actions.githubusercontent.com'
const jwks=createRemoteJWKSet(new URL(emissor+'/.well-known/jwks'))
const bucket='kikas-versoes',arquivos=db.storage.from(bucket)
const ok=(v:unknown)=>{if(!v)throw Error('invalido')}
const responder=(d:object,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}})
const etapas=['preparar','bloco','publicar','teste']
const formato=/^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})$/
const hash=/^[a-f0-9]{64}$/
const numero=(v:string)=>v.split('.').reduce((a,b)=>a*10000+Number(b),0)
const sha=async(b:Uint8Array)=>Buffer.from(await crypto.subtle.digest('SHA-256',b)).toString('hex')
Deno.serve(async req=>{
 if(req.method!=='POST')return responder({},405)
 const etapa=req.headers.get('x-etapa')||''
 if(!etapas.includes(etapa))return responder({},400)
 try{
  const {payload:p}=await jwtVerify(req.headers.get('x-publicador')||'',jwks,{issuer:emissor,audience:root+'/functions/v1/publicar',algorithms:['RS256'],requiredClaims:['exp','iat'],maxTokenAge:300})
  ok(p.repository_id==='1501844284'&&p.repository==='matheusadmin/kikas-pdv'&&p.repository_visibility==='private'&&p.event_name==='push')
  ok(p.ref==='refs/heads/melhoria/canal-direto'&&p.workflow_ref==='matheusadmin/kikas-pdv/.github/workflows/distribuir.yml@'+p.ref)
 }catch{return responder({erro:'identidade'},403)}
 let passo=etapa
 try{
  if(etapa==='teste'){
   const resumo=req.headers.get('x-teste')
   const r=await db.rpc('kikas_teste',{resumo})
   ok(r.data===true)
   return responder({ok:true})
  }
  if(etapa==='preparar'){
   passo='bucket'
   const b=await db.storage.getBucket(bucket)
   if(!b.data){const cr=await db.storage.createBucket(bucket,{public:false,fileSizeLimit:5242880});ok(!cr.error)}
   else ok(!b.data.public)
   passo='chave'
   const k=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']) as CryptoKeyPair
   const pub=Buffer.from(await crypto.subtle.exportKey('spki',k.publicKey)).toString('base64url')
   const key=Buffer.from(await crypto.subtle.exportKey('pkcs8',k.privateKey)).toString('base64')
   const r=await db.rpc('kikas_preparar',{pub,segredo:key})
   ok(!r.error&&r.data)
   return responder({publica:r.data})
  }
  if(etapa==='bloco'){
   const soma=req.headers.get('x-hash')||'',i=Number(req.headers.get('x-indice'))
   ok(hash.test(soma)&&Number.isInteger(i)&&i>=0&&i<96)
   const data=new Uint8Array(await req.arrayBuffer())
   ok(data.length>0&&data.length<=4194304&&await sha(data)===req.headers.get('x-parte'))
   const path='piloto/'+soma+'/'+i
   const res=await arquivos.upload(path,data,{upsert:false,contentType:'application/octet-stream'})
   if(res.error){
    const atual=await arquivos.download(path)
    ok(atual.data&&await sha(new Uint8Array(await atual.data!.arrayBuffer()))===req.headers.get('x-parte'))
   }
   return responder({ok:true})
  }
  const {versao,tamanho,sha256,partes}=await req.json()
  ok(formato.test(versao)&&hash.test(sha256)&&Array.isArray(partes)&&partes.length>0&&partes.length<=96)
  passo='conferencia'
  let total=0
  const {createHash}=await import('node:crypto')
  const h=createHash('sha256')
  for(let i=0;i<partes.length;i++){
   const r=await arquivos.download('piloto/'+sha256+'/'+i)
   ok(r.data)
   const bytes=new Uint8Array(await r.data!.arrayBuffer())
   ok(bytes.length===partes[i][0]&&await sha(bytes)===partes[i][1])
   h.update(bytes);total+=bytes.length
  }
  ok(total===tamanho&&h.digest('hex')===sha256)
  const path='piloto/manifesto.json'
  const antigo=await arquivos.download(path)
  if(antigo.data){
   const m=JSON.parse(await antigo.data.text())
   ok(numero(versao)>numero(m.versao)||(m.versao===versao&&m.sha256===sha256))
  }
  passo='assinar'
  const r=await db.rpc('kikas_assinar')
  ok(!r.error&&r.data)
  const chave=await crypto.subtle.importKey('pkcs8',Buffer.from(r.data,'base64'),'Ed25519',false,['sign'])
  const msg=JSON.stringify(['Kikas-Windows-x64-piloto-v1',versao,tamanho,sha256,partes])
  const assinatura=Buffer.from(await crypto.subtle.sign('Ed25519',chave,new TextEncoder().encode(msg))).toString('base64')
  passo='manifesto'
  const pub=await arquivos.upload(path,JSON.stringify({versao,tamanho,sha256,partes,assinatura}),{upsert:!!antigo.data,contentType:'application/json',cacheControl:'0'})
  ok(!pub.error)
  return responder({versao,tamanho,sha256})
 }catch{return responder({erro:passo},500)}
})

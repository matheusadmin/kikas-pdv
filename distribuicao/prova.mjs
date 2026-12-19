import {createHash,randomBytes} from 'node:crypto'
import {writeFileSync,readFileSync,mkdtempSync,rmSync,existsSync,copyFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {strict as assert} from 'node:assert'
import pacote from './pacote.json' with {type:'json'}
const url='https://vgurnufocevnrqlwxiyr.supabase.co/functions/v1/publicar'
const temp=mkdtempSync(join(tmpdir(),'Kikas-direct-'))
const hash=b=>createHash('sha256').update(b).digest('hex')
const convite=randomBytes(32).toString('hex')
const id=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL)
id.searchParams.set('audience',url)
const r=await fetch(id,{headers:{Authorization:'Bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}})
assert.ok(r.ok)
const {value}=await r.json()
const emitir=await fetch(url,{method:'POST',redirect:'error',headers:{'X-Publicador':value,'X-Etapa':'teste','X-Teste':hash(convite)},body:'{}'})
assert.equal(emitir.status,200)
delete process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN
delete process.env.ACTIONS_ID_TOKEN_REQUEST_URL
delete process.env.GITHUB_TOKEN
delete process.env.GH_TOKEN
process.env.PATH=''
const raiz=join(temp,'Kikas.ativar')
try{
 writeFileSync(raiz,convite)
 copyFileSync('canal.mjs',join(temp,'canal.mjs'))
 writeFileSync(join(temp,'package.json'),'{"version":"0.2.2"}')
 const {canal}=await import(pathToFileURL(join(temp,'canal.mjs')).href)
 const c=canal(temp)
 const estado=await c.consultar()
 console.log('Consulta HTTPS no Windows',estado.fase,estado.versao)
 assert.equal(estado.fase,'pronta')
 assert.equal(estado.versao,pacote.versao)
 assert.ok(!existsSync(raiz))
 const exe=await c.preparar()
 try{assert.equal(hash(readFileSync(exe)),pacote.sha256)
 console.log('Download Supabase validado',pacote.sha256)
 if(process.env.KIKAS_INSTALAR){
  copyFileSync(exe,join(process.env.RUNNER_TEMP,'Kikas-Piloto.exe'))

 }}finally{rmSync(dirname(exe),{recursive:true})}
 writeFileSync(join(temp,'package.json'),'{"version":"'+pacote.versao+'"}')
 const segundo=mkdtempSync(join(temp,'outro-'))
 writeFileSync(join(segundo,'Kikas.ativar'),convite)
 assert.equal((await canal(segundo).consultar()).fase,'acesso')
 console.log('OK convite reutilizado recusado')
 const atual=await import('../canal.mjs')
 assert.equal((await atual.canal(temp).consultar()).fase,'atual')
 console.log('OK nova consulta autorizada sem convite')
 if(process.env.KIKAS_INSTALAR){
  const novo=randomBytes(32).toString('hex')
  const r2=await fetch(url,{method:'POST',redirect:'error',headers:{'X-Publicador':value,'X-Etapa':'teste','X-Teste':hash(novo)},body:'{}'})
  assert.equal(r2.status,200)
  writeFileSync(join(process.env.RUNNER_TEMP,'Kikas.ativar'),novo)
 }
}finally{rmSync(temp,{recursive:true,force:true})}

import {canal} from './canal.mjs'
import {generateKeyPairSync,sign,createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import assert from 'node:assert/strict'
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const key=publicKey.export({type:'spki',format:'der'}).toString('base64url')
const dir=mkdtempSync(join(tmpdir(),'kikas-test-'))
const hash=createHash('sha256').update('teste').digest('hex')
const commit='a'.repeat(40)
const assinatura=sign(null,Buffer.from(['Kikas-Piloto-win64','9000.0.1',hash,10,commit,''].join('\n')),privateKey).toString('base64')
let caso='',observar
async function api(r,s,f,progresso){
 if(caso==='offline')throw Error('REDE')
 if(r.startsWith('releases?'))return [{tag_name:caso==='antiga'?'v0.2.2-piloto.1':'v9000.0.1-piloto.1',prerelease:true,assets:['kikas.json','Kikas-Setup-9000.0.1.exe'].map((name,id)=>({name,id,size:caso==='truncado'?6:5,state:'uploaded'}))}]
 if(r==='releases/assets/0')return {versao:'9000.0.1',commit,run:10,sha256:hash,assinatura:caso==='falsa'?'AAAA':assinatura}
 if(r==='actions/runs/10')return {id:10,path:'.github/workflows/validar-windows.yml',head_branch:caso==='outra'?'dev':'main',event:'push',conclusion:'success',head_sha:commit,repository:{full_name:'matheusadmin/kikas-pdv',private:true}}
 if(r.endsWith('/jobs'))return {jobs:['piloto','Kikas win64 '+key].map(name=>({name,run_id:10,conclusion:'success'}))}
 assert.equal(r,'releases/assets/1')
 progresso(2)
 if(caso==='ok')assert.equal(observar().percentual,40)
 writeFileSync(f,caso==='adulterado'?'erro':'teste')
 if(caso==='queda')throw Error('REDE')
}
try{
 for(const [tipo,esperado] of Object.entries({offline:'indisponivel',antiga:'atual',falsa:'invalida',outra:'invalida',truncado:'invalida',adulterado:'invalida',queda:'indisponivel'})){
  caso=tipo
  const c=canal(dir,api)
  assert.equal((await c.consultar()).fase,esperado,tipo)
  await assert.rejects(c.preparar())
 }
 caso='ok'
 const c=canal(dir,api)
 observar=c.status
 assert.equal((await c.consultar()).fase,'pronta')
 writeFileSync(join(dir,'atualizacoes','Kikas-Setup-9000.0.1.exe'),'troca')
 await assert.rejects(c.preparar())
 await c.consultar()
 const exe=await c.preparar()
 assert.equal(readFileSync(exe,'utf8'),'teste')
 rmSync(dirname(exe),{recursive:true})
 console.log('OK canal simulado, assinatura, origem, versão, queda, troca e recuperação')
}finally{rmSync(dir,{recursive:true})}

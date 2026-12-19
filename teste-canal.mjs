import {canal} from './canal.mjs'
import {empacotar} from './windows/partes.mjs'
import {generateKeyPairSync,createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,rmSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {createServer} from 'node:https'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const publica=publicKey.export({type:'spki',format:'der'}).toString('base64url')
const dir=mkdtempSync(join(tmpdir(),'kikas-test-'))
const origem=process.argv[2]||join(dir,'simulado')
if(!process.argv[2])writeFileSync(origem,'dois-blocos')
const dest=join(dir,'partes')
const m=await empacotar(origem,'9000.0.1',dest,privateKey,process.argv[2]?4194304:6)
let caso='',url='https://teste.invalid',servidor,downloads=0
const resposta=()=>({manifesto:{...m,...(caso==='falsa'?{versao:'9000.0.2'}:{})},links:m.partes.map((_,i)=>(caso==='externo'?'https://externo.invalid':url)+'/'+i)})
const configurar=()=>({url:url+'/manifesto',publica,acesso:'somente-teste'})
function parte(i){
 downloads++
 if(caso==='queda'&&i===1)throw Error('REDE')
 const b=readFileSync(join(dest,String(i)))
 if(caso==='adulterado')b[0]^=1
 return caso==='truncado'?b.subarray(1):b
}
try{
 let opcoes={configurar,consultarFonteRemota:async()=>resposta(),requisitar:async link=>new Response(parte(+link.pathname.slice(1)))}
 if(process.env.KIKAS_TESTE_CERT){
  servidor=createServer({key:readFileSync(process.env.KIKAS_TESTE_KEY),cert:readFileSync(process.env.KIKAS_TESTE_CERT)},(req,res)=>{
   if(req.url==='/manifesto'){
    if(req.headers['x-kikas-acesso']!=='somente-teste'||caso==='recusado'){res.writeHead(403);res.end();return}
    if(caso==='redirecionado'){res.writeHead(302,{location:url+'/0'});res.end();return}
    res.end(JSON.stringify(resposta()));return
   }
   assert.equal(req.headers['x-kikas-acesso'],undefined)
   try{res.end(parte(+req.url.slice(1)))}catch{res.destroy()}
  }).listen(0,'127.0.0.1')
  await once(servidor,'listening')
  url='https://127.0.0.1:'+servidor.address().port
  opcoes={configurar}
 }
 const falhas={falsa:'invalida',externo:'invalida',truncado:'invalida',adulterado:'invalida',queda:'indisponivel'}
 if(servidor)Object.assign(falhas,{recusado:'acesso',redirecionado:'indisponivel'})
 for(const [tipo,esperado] of Object.entries(falhas)){
  caso=tipo
  const c=canal(dir,opcoes)
  assert.equal((await c.consultar()).fase,esperado,tipo)
  await assert.rejects(c.preparar())
  if(['falsa','externo'].includes(tipo))assert.equal(downloads,0)
 }
 assert.equal(readdirSync(join(dir,'atualizacoes')).length,0)
 caso='ok'
 const c=canal(dir,opcoes)
 assert.equal((await c.consultar()).fase,'pronta')
 const antes=downloads
 assert.equal((await canal(dir,opcoes).consultar()).fase,'pronta')
 assert.equal(downloads,antes)
 writeFileSync(join(dir,'atualizacoes','Kikas-Setup-9000.0.1.exe'),'troca')
 await assert.rejects(c.preparar())
 await c.consultar()
 const exe=await c.preparar()
 assert.equal(createHash('sha256').update(readFileSync(exe)).digest('hex'),m.sha256)
 rmSync(dirname(exe),{recursive:true})
 console.log('OK',m.partes.length,'partes',m.tamanho,'bytes',m.sha256,Object.keys(falhas))
}finally{servidor?.close();rmSync(dir,{recursive:true,force:true})}

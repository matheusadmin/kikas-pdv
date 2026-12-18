import {verify,createHash,createPublicKey} from 'node:crypto'
import {createReadStream,readFileSync,statSync,existsSync,copyFileSync,mkdtempSync,constants} from 'node:fs'
import {dirname,join,isAbsolute} from 'node:path'
import {tmpdir} from 'node:os'
import {spawn} from 'node:child_process'

export async function validar(arquivo,publica,atual){
 if(!isAbsolute(arquivo)||statSync(arquivo).size>4096)throw Error('MANIFESTO')
 const {versao,sha256,assinatura}=JSON.parse(readFileSync(arquivo,'utf8'))
 if(typeof versao!=='string'||!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(versao)||typeof sha256!=='string'||!/^[a-f0-9]{64}$/.test(sha256))throw Error('FORMATO')
 const chave=createPublicKey(publica)
 if(chave.asymmetricKeyType!=='ed25519'||!verify(null,Buffer.from('Kikas-Piloto-win64\n'+versao+'\n'+sha256+'\n'),chave,Buffer.from(assinatura,'base64')))throw Error('ASSINATURA')
 const codigo=v=>v.split('.').reduce((a,b)=>a*10000+Number(b),0)
 if(codigo(versao)<=codigo(atual))throw Error('VERSAO')
 const nome='Kikas-Setup-'+versao+'.exe',origem=join(dirname(arquivo),nome)
 if(statSync(origem).size>400000000)throw Error('TAMANHO')
 const destino=join(mkdtempSync(join(tmpdir(),'Kikas-')),nome)
 copyFileSync(origem,destino,constants.COPYFILE_EXCL)
 const hash=createHash('sha256')
 for await(const parte of createReadStream(destino))hash.update(parte)
 if(hash.digest('hex')!==sha256)throw Error('INTEGRIDADE')
 return destino
}
export async function atualizar(pasta,arquivo){
 const chave=join(pasta,'chave-publica.pem')
 if(!existsSync(chave))throw Error('SEM_CHAVE')
 const atual=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8')).version
 const exe=await validar(arquivo,readFileSync(chave),atual)
 const p=spawn(exe,[],{detached:true,stdio:'ignore',cwd:dirname(exe)})
 p.unref()
}

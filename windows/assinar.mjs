import {generateKeyPairSync,sign,createHash} from 'node:crypto'
import {createReadStream,writeFileSync,appendFileSync} from 'node:fs'
import pkg from '../package.json' with {type:'json'}
const versao=pkg.version,run=Number(process.env.GITHUB_RUN_ID),commit=process.env.GITHUB_SHA
if(!Number.isSafeInteger(run)||!/^[a-f0-9]{40}$/.test(commit))throw Error('Execução inválida')
const h=createHash('sha256')
for await(const parte of createReadStream('Kikas-Setup-'+versao+'.exe'))h.update(parte)
const sha256=h.digest('hex')
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const assinatura=sign(null,Buffer.from(['Kikas-Piloto-win64',versao,sha256,run,commit,''].join('\n')),privateKey).toString('base64')
writeFileSync('kikas.json',JSON.stringify({versao,sha256,run,commit,assinatura}))
appendFileSync(process.env.GITHUB_OUTPUT,'publica='+publicKey.export({type:'spki',format:'der'}).toString('base64url')+'\n')

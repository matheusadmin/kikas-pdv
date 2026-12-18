import {generateKeyPairSync,sign,createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {validar} from './atualizar.mjs'
const pasta=mkdtempSync(join(tmpdir(),'kikas-teste-'))
const exe=join(pasta,'Kikas-Setup-0.2.2.exe'),manifesto=join(pasta,'kikas.json')
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const pem=publicKey.export({format:'pem',type:'spki'})
const sha256=createHash('sha256').update('teste').digest('hex')
const assinatura=sign(null,Buffer.from('Kikas-Piloto-win64\n0.2.2\n'+sha256+'\n'),privateKey).toString('base64')
writeFileSync(exe,'teste')
writeFileSync(manifesto,JSON.stringify({versao:'0.2.2',sha256,assinatura}))
const valido=await validar(manifesto,pem,'0.2.1')
rmSync(dirname(valido),{recursive:true})
await assert.rejects(validar(manifesto,pem,'0.2.2'),/VERSAO/)
writeFileSync(exe,'alterado')
await assert.rejects(validar(manifesto,pem,'0.2.1'),/INTEGRIDADE/)
writeFileSync(manifesto,JSON.stringify({versao:'0.2.3',sha256,assinatura}))
await assert.rejects(validar(manifesto,pem,'0.2.1'),/ASSINATURA/)
rmSync(pasta,{recursive:true})
console.log('OK assinatura de teste, pacote alterado, versão repetida e manifesto adulterado')

import {createHash,sign} from 'node:crypto'
import {open,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {mensagem} from '../canal.mjs'
export async function empacotar(arquivo,versao,destino,privada,limite=4*1024*1024){
 const hash=createHash('sha256')
 const partes=[]
 let tamanho=0
 await mkdir(destino,{recursive:true})
 const fd=await open(arquivo,'r')
 try{
  if((await fd.stat()).size>400000000)throw Error('Tamanho excedido')
  const bloco=Buffer.alloc(limite)
  while(true){
   const {bytesRead}=await fd.read(bloco)
   if(!bytesRead)break
   const bytes=bloco.subarray(0,bytesRead)
   tamanho+=bytesRead
   hash.update(bytes)
   partes.push([bytesRead,createHash('sha256').update(bytes).digest('hex')])
   await writeFile(join(destino,String(partes.length-1)),bytes,{flag:'wx'})
  }
 }finally{await fd.close()}
 if(!tamanho)throw Error('Pacote vazio')
 const m={versao,tamanho,sha256:hash.digest('hex'),partes}
 m.assinatura=sign(null,mensagem(m),privada).toString('base64')
 await writeFile(join(destino,'manifesto.json'),JSON.stringify(m),{flag:'wx'})
 return m
}

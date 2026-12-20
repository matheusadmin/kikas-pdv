import {createServer,connect} from 'node:net'

const SAUDACAO='KIKAS_INSTANCE_V1\n'

function avisar(port){
 return new Promise((resolve,reject)=>{
  const socket=connect({host:'127.0.0.1',port})
  let recebido='',confirmado=false
  const limite=setTimeout(()=>{socket.destroy();reject(Error('INSTANCIA_OCUPADA'))},1500)
  const falhar=()=>{clearTimeout(limite);socket.destroy();reject(Error('INSTANCIA_OCUPADA'))}
  socket.setEncoding('utf8')
  socket.once('error',falhar)
  socket.on('data',parte=>{
   recebido+=parte
   if(!confirmado&&recebido.includes(SAUDACAO)){
    confirmado=true
    socket.write('MOSTRAR\n')
   }
   if(confirmado&&recebido.includes('OK\n')){
    clearTimeout(limite)
    socket.end()
    resolve(false)
   }
  })
 })
}

/**
 * Reserva atomicamente uma porta loopback como mutex do processo.
 * O Windows libera a porta quando o processo termina, inclusive em encerramento abrupto.
 */
export async function adquirirInstancia(port=47102,aoMostrar=()=>{}){
 const servidor=createServer(socket=>{
  socket.setEncoding('utf8')
  socket.write(SAUDACAO)
  let dados=''
  socket.on('data',parte=>{
   dados+=parte
   if(dados.includes('MOSTRAR\n')){
    aoMostrar()
    socket.end('OK\n')
   }
  })
 })
 try{
  await new Promise((resolve,reject)=>{
   const erro=e=>{servidor.off('listening',escuta);reject(e)}
   const escuta=()=>{servidor.off('error',erro);resolve()}
   servidor.once('error',erro)
   servidor.once('listening',escuta)
   servidor.listen({host:'127.0.0.1',port,exclusive:true})
  })
  return {dono:true,porta:servidor.address().port,fechar:()=>new Promise(resolve=>servidor.close(()=>resolve()))}
 }catch(e){
  if(e.code!=='EADDRINUSE')throw e
  await avisar(port)
  return {dono:false,porta:port,fechar:async()=>{}}
 }
}

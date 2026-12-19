// Atende somente o canal de leitura do piloto. O cliente não escolhe caminhos.
import {createHash} from 'node:crypto'
export function entrega({bucket,autorizacao}){
 const responder=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
 return async req=>{
  if(req.method!=='POST')return responder(405)
  const chave=req.headers.get('x-kikas-acesso')||''
  const digest=createHash('sha256').update(chave).digest('hex')
  if(!/^[a-f0-9]{64}$/.test(chave)||!await autorizacao(digest))return responder(403)
  try{
   const {data,error}=await bucket.download('piloto/manifesto.json')
   if(error||!data||data.size>32768)return responder(503)
   const manifesto=JSON.parse(await data.text())
   if(!/^[a-f0-9]{64}$/.test(manifesto.sha256)||!Array.isArray(manifesto.partes)||manifesto.partes.length<1||manifesto.partes.length>128)return responder(503)
   const paths=manifesto.partes.map((_,i)=>'piloto/'+manifesto.sha256+'/'+i)
   const result=await bucket.createSignedUrls(paths,600)
   if(result.error||!result.data)return responder(503)
   const links=paths.map(path=>result.data.find(x=>x.path===path)?.signedUrl)
   if(links.some(x=>!x))return responder(503)
   return responder(200,{manifesto,links})
  }catch{return responder(503)}
 }
}

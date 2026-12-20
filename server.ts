import {createServer} from 'node:http'
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {db,sql,lit,run,root} from './db.ts'
const port=Number(process.env.KIKAS_PORT||47103),host='127.0.0.1:'+port
const files=new Map(['index.html','caixa.js','pedidos.js'].map(n=>['/'+n,readFileSync(new URL('public/'+n,import.meta.url))]))
const sessions=new Map<string,{nome:string,papel:string,exp:number}>()
let ready=false,failures:number[]=[]
const hash=(password:string,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(password,salt,32).toString('hex')
const textLit=(value:string)=>`(${lit(value)}#>>'{}')`
function requireOk(condition:unknown,msg='Revise os dados informados.'){if(!condition)throw Error('KIKAS '+msg)}
function validate(p:any){
 requireOk(typeof p.chave==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.chave))
 const num=(v:any)=>Number.isSafeInteger(v)&&v>=0&&v<=999999999
 requireOk(['venda','abrir','sangria','reforço','conferir','fechar'].includes(p.acao))
 requireOk(typeof p.motivo==='string'&&p.motivo.length<=160)
 requireOk(p.acao==='abrir'?num(p.anterior):num(p.turno))
 if(p.acao!=='conferir')requireOk(num(p.valor))
 if(!['abrir','conferir'].includes(p.acao))requireOk(num(p.versao))
 if(p.acao==='fechar')requireOk(num(p.manter))
 if(p.acao==='venda')requireOk(num(p.total)&&Array.isArray(p.itens)&&p.itens.length>0&&p.itens.length<=4&&p.itens.every((x:any)=>num(x.id)&&x.id>=1&&num(x.q))&&new Set(p.itens.map((x:any)=>x.id)).size===p.itens.length)
}
let fechar:Promise<void>|undefined
export function encerrar(){
 if(!fechar){
  ready=false
  fechar=new Promise<void>((resolve,reject)=>{
   for(const socket of semPedido)socket.destroy()
   server.close(async()=>{
    try{await run('pg_ctl',['-D',root+'/base','-m','fast','-w','stop']);resolve()}catch(e){reject(e)}
   })
  })
 }
 return fechar
}
export const iniciado=()=>ready
export let janelaPronta=false
export let instalador:string|undefined
let canal:any
export function registrarCanal(c:any){canal=c}
// Uma conexão especulativa do WebView2 pode ficar sem enviar a primeira requisição.
const semPedido=new Set<import('node:net').Socket>()
const server=createServer(async(req,res)=>{
 semPedido.delete(req.socket)
 const json=(x:any,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
 try{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; font-src data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 if(req.headers.host!==host)return json({},403)
 if(!ready)return json({erro:'Inicializando'},503)
 const path=req.url==='/'?'/index.html':req.url!
 if(files.has(path)){res.setHeader('Content-Type',path.endsWith('js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8');return res.end(files.get(path))}
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return json({},403)
 let raw='';req.setEncoding('utf8');for await(const buf of req){raw+=buf;if(raw.length>12000)return json({},413)}
 const p=JSON.parse(raw),sid=(req.headers.cookie||'').match(/(?:^|; )kikas=([a-f0-9]+)/)?.[1]||'',user=sessions.get(sid)
 const setup=async()=>await sql('SELECT count(*) FROM operador;')==='0'
 if(process.env.KIKAS_JANELA==='1'){
  if(path==='/tela'){process.emit('kikas-tela' as any);return json({ok:true})}
  if(path==='/mostrar'){process.emit('kikas-mostrar' as any);return json({ok:true})}
  if(path==='/janela-pronta'){
   ;(process.emit as unknown as (eventName:string,...args:unknown[])=>boolean)('kikas-modo',!!user&&user.exp>Date.now())
   janelaPronta=true
   return json({ok:true})
  }
 }
 if(path==='/inicio')return json({janelaPronta,nativa:process.env.KIKAS_JANELA==='1',instalado:process.env.KIKAS_INSTALADO==='1',novo:await setup(),nome:user&&user.exp>Date.now()?user.nome:null})
 if(path==='/configurar'){
 requireOk(await setup()&&[p.a,p.b].every(x=>typeof x==='string'&&x.length>=8&&x.length<=100)&&p.a!==p.b,'Use duas senhas diferentes de 8 a 100 caracteres.')
 await sql("INSERT INTO operador(nome,segredo,papel) VALUES ('Matheus','"+hash(p.a)+"','caixa'),('Proprietária','"+hash(p.b)+"','dono');")
 return json({ok:true})
 }
 if(path==='/entrar'){
 failures=failures.filter(n=>Date.now()-n<60000)
 requireOk(failures.length<8,'Aguarde um minuto antes de tentar novamente.')
 requireOk(typeof p.nome==='string'&&p.nome.length>0&&p.nome.length<=40&&typeof p.senha==='string'&&p.senha.length<=100)
 failures.push(Date.now())
 const linha=await sql(`SELECT segredo||'|'||papel FROM operador WHERE nome=${textLit(p.nome)} AND ativo;`)
 requireOk(linha!=='','Perfil ou senha incorreta.')
 const [original,papel]=linha.split('|')
 const check=hash(p.senha,original.split(':')[0])
 requireOk(original.length===check.length&&timingSafeEqual(Buffer.from(original),Buffer.from(check)),'Perfil ou senha incorreta.')
 failures=[];sessions.delete(sid)
 const token=randomBytes(32).toString('hex')
 sessions.set(token,{nome:p.nome,papel,exp:Date.now()+1800000});res.setHeader('Set-Cookie','kikas='+token+'; HttpOnly; SameSite=Strict; Path=/')
 return json({ok:true})
 }
 if(!user||user.exp<Date.now())return json({erro:'Entre novamente.'},401)
 user.exp=Date.now()+1800000
 if(canal&&['/versao','/consultar','/instalar'].includes(path)){
  requireOk(user.papel==='dono')
  if(path==='/versao')return json(canal.status())
  if(path==='/consultar'){void canal.consultar();return json(canal.status())}
  requireOk(canal.status().fase==='pronta'&&p.versao===canal.status().versao,'Consulte a atualização novamente.')
  requireOk(await sql('select count(*) from turno where fechado is null;')==='0','Feche o turno antes de atualizar.')
  try{instalador=await canal.preparar()}catch{return json({erro:'Falha ao verificar o instalador. Consulte novamente.'},409)}
  json({ok:true})
  void encerrar().catch(()=>{instalador=undefined;process.exitCode=1}).finally(()=>process.emit('kikas-fechar' as any))
  return
 }
 if(path==='/encerrar'&&process.env.KIKAS_INSTALADO==='1'){
  requireOk(user.papel==='dono')
  json({ok:true})
  void encerrar().catch(()=>{process.exitCode=1}).finally(()=>process.emit('kikas-fechar' as any))
  return
 }
 if(path==='/sair'){sessions.delete(sid);return json({ok:true})}
 if(path==='/estado')return json(JSON.parse(await sql(`SELECT json_build_object('nome',${textLit(user.nome)},'catalogo',(SELECT json_agg(p ORDER BY p.id) FROM produto p WHERE p.ativo),'turnos',(SELECT coalesce(json_agg(resumo ORDER BY id DESC),'[]') FROM resumo));`)))
 if(path==='/detalhe'){requireOk(Number.isSafeInteger(p.id));return json(JSON.parse(await sql(`SELECT coalesce(json_agg(movimento ORDER BY id DESC),'[]') FROM movimento WHERE turno=${p.id};`)))}
 if(path==='/fila'){
  return json(JSON.parse(await sql(`SELECT json_build_object(
  'ras',coalesce((SELECT json_agg(r ORDER BY lugar) FROM rascunho r WHERE turno=t.id),'[]'),
  'ped',coalesce((SELECT json_agg(p ORDER BY id) FROM pedido p WHERE turno=t.id),'[]'),
  'prep',coalesce((SELECT json_agg(a ORDER BY a.id) FROM preparo a JOIN pedido b ON b.id=a.pedido WHERE b.turno=t.id),'[]'),
  'turno',t.id) FROM turno t WHERE fechado IS NULL;`)||'null'))
 }
 if(path==='/cliente'){
  requireOk(typeof p.telefone==='string'&&/^[0-9]{10,11}$/.test(p.telefone))
  return json(JSON.parse(await sql("SELECT row_to_json(c) FROM cliente c WHERE telefone='"+p.telefone+"';")||'null'))
 }
 if(path==='/pedido'){
  const num=(n:any)=>Number.isSafeInteger(n)&&n>=0&&n<=999999999
  const uuid=(s:any)=>typeof s==='string'&&/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s)
  requireOk(uuid(p.chave)&&num(p.turno)&&['guardar','confirmar','descartar','pronto','receber'].includes(p.acao))
  if(['receber','pronto'].includes(p.acao)){
   requireOk(num(p.id))
   if(p.acao==='receber')requireOk(num(p.versao)&&num(p.valor))
  }else{
   requireOk([1,2,3].includes(p.lugar)&&(p.revisao===null||uuid(p.revisao)))
   if(p.acao!=='descartar'){
    const d=p.dados
    requireOk(d&&['nome','telefone','endereco','mesa','nota','canal'].every(k=>typeof d[k]==='string'&&d[k].length<=160&&d[k]===d[k].trim()))
    requireOk(['Balcão','Salão','Retirada','Delivery'].includes(d.canal)&&(p.lugar!==3||d.canal==='Balcão'))
    requireOk(Array.isArray(d.itens)&&d.itens.length<=7&&d.itens.every((x:any)=>num(x.id)&&x.id>=1&&num(x.q)&&x.q>=1&&x.q<=99)&&new Set(d.itens.map((x:any)=>x.id)).size===d.itens.length)
    if(p.acao==='confirmar'){
     requireOk(num(p.total)&&d.itens.length,'Adicione um produto.')
     requireOk(!d.telefone||(/^[0-9]{10,11}$/.test(d.telefone)&&d.nome),'Confira nome e telefone com DDD.')
     requireOk(d.canal==='Delivery'?d.endereco&&d.telefone&&d.nome&&[200,300,500].includes(d.taxa):d.taxa===0&&!d.endereco,'Confira endereço, telefone e taxa de entrega.')
     requireOk(d.canal==='Salão'?/^[1-9][0-9]?$/.test(d.mesa):!d.mesa,'Informe o número da mesa.')
     requireOk(d.canal!=='Retirada'||d.nome,'Informe o nome para retirada.')
    }else requireOk([0,200,300,500].includes(d.taxa))
   }
  }
  return json(JSON.parse(await sql(`SELECT atendimento(${textLit(user.nome)},${lit(p)});`)))
 }
 if(path==='/produto'){
  requireOk(user.papel==='dono')
  const texto=(v:unknown,max:number):v is string=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max
  requireOk(['criar','editar','ativar','desativar'].includes(p.acao))
  requireOk(Number.isSafeInteger(p.id)||p.acao==='criar')
  if(p.acao==='criar'){
   requireOk(texto(p.nome,80)&&Number.isSafeInteger(p.preco)&&p.preco>0&&texto(p.setor,40))
   return json(JSON.parse(await sql(`WITH novo AS (INSERT INTO produto(nome,preco,setor) VALUES(${textLit(p.nome.trim())},${p.preco},${textLit(p.setor.trim())}) RETURNING *) SELECT row_to_json(novo) FROM novo;`)))
  }
  if(p.acao==='editar'){
   requireOk(texto(p.nome,80)&&Number.isSafeInteger(p.preco)&&p.preco>0&&texto(p.setor,40))
   const r=await sql(`WITH up AS (UPDATE produto SET nome=${textLit(p.nome.trim())},preco=${p.preco},setor=${textLit(p.setor.trim())} WHERE id=${p.id} RETURNING *) SELECT row_to_json(up) FROM up;`)
   requireOk(r!=='','Produto inexistente.')
   return json(JSON.parse(r))
  }
  const r=await sql(`WITH up AS (UPDATE produto SET ativo=${p.acao==='ativar'} WHERE id=${p.id} RETURNING *) SELECT row_to_json(up) FROM up;`)
  requireOk(r!=='','Produto inexistente.')
  return json(JSON.parse(r))
 }
 if(path==='/operador'){
  requireOk(user.papel==='dono')
  requireOk(['listar','criar','senha','ativar','desativar'].includes(p.acao))
  if(p.acao==='listar')return json(JSON.parse(await sql("SELECT coalesce(json_agg(json_build_object('nome',nome,'papel',papel,'ativo',ativo) ORDER BY nome),'[]') FROM operador;")))
  requireOk(typeof p.nome==='string'&&p.nome.trim().length>0&&p.nome.trim().length<=40)
  const alvo=p.nome.trim()
  if(p.acao==='criar'){
   requireOk(typeof p.senha==='string'&&p.senha.length>=8&&p.senha.length<=100)
   requireOk(p.papel==='caixa'||p.papel==='dono')
   const r=await sql(`INSERT INTO operador(nome,segredo,papel) VALUES(${textLit(alvo)},${textLit(hash(p.senha))},${textLit(p.papel)}) ON CONFLICT DO NOTHING RETURNING nome;`)
   requireOk(r!=='','Já existe um perfil com esse nome.')
   return json({ok:true})
  }
  if(p.acao==='senha'){
   requireOk(typeof p.senha==='string'&&p.senha.length>=8&&p.senha.length<=100)
   const r=await sql(`UPDATE operador SET segredo=${textLit(hash(p.senha))} WHERE nome=${textLit(alvo)} RETURNING nome;`)
   requireOk(r!=='','Perfil inexistente.')
   return json({ok:true})
  }
  if(p.acao==='desativar'){
   requireOk(alvo!==user.nome,'Não desative o próprio perfil.')
   const r=await sql(`UPDATE operador SET ativo=false WHERE nome=${textLit(alvo)} RETURNING nome;`)
   requireOk(r!=='','Perfil inexistente.')
   return json({ok:true})
  }
  const r=await sql(`UPDATE operador SET ativo=true WHERE nome=${textLit(alvo)} RETURNING nome;`)
  requireOk(r!=='','Perfil inexistente.')
  return json({ok:true})
 }
 if(path==='/salvar'){validate(p);return json(JSON.parse(await sql(`SELECT aplicar(${textLit(user.nome)},${lit(p)});`)))}
 return json({},404)
 }catch(e:any){
 const msg=e.message.match(/KIKAS ([^\n]+)/)?.[1]
 return json({erro:msg||'Operação não confirmada. Verifique o histórico antes de repetir.'},msg?409:500)
 }
})
server.on('connection',socket=>{
 semPedido.add(socket)
 socket.once('close',()=>semPedido.delete(socket))
})
server.on('error',e=>{console.error(e.message);process.exitCode=1})
server.listen(port,'127.0.0.1',async()=>{
 try{await db(process.env.KIKAS_INSTALADO!=='1');ready=true;console.log('Kikas • treinamento local • http://'+host+'/')}catch(e:any){console.error(e.message);server.close();process.exitCode=1}
})

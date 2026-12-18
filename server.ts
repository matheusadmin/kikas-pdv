import {createServer} from 'node:http'
import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {db,sql,lit,run,root} from './db.ts'
const port=Number(process.env.KIKAS_PORT||47103),host='127.0.0.1:'+port
const files=new Map(['index.html','caixa.js'].map(n=>['/'+n,readFileSync(new URL('public/'+n,import.meta.url))]))
const sessions=new Map<string,{nome:string,exp:number}>()
let ready=false,failures:number[]=[]
const hash=(password:string,salt=randomBytes(16).toString('hex'))=>salt+':'+scryptSync(password,salt,32).toString('hex')
const who=['Matheus','Proprietária']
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
 if(p.acao==='venda')requireOk(num(p.total)&&Array.isArray(p.itens)&&p.itens.length>0&&p.itens.length<=4&&p.itens.every((x:any)=>num(x.id)&&num(x.q))&&new Set(p.itens.map((x:any)=>x.id)).size===p.itens.length)
}
const server=createServer(async(req,res)=>{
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
 if(path==='/inicio')return json({novo:await setup(),nome:user&&user.exp>Date.now()?user.nome:null})
 if(path==='/configurar'){
 requireOk(await setup()&&[p.a,p.b].every(x=>typeof x==='string'&&x.length>=8&&x.length<=100)&&p.a!==p.b,'Use duas senhas diferentes de 8 a 100 caracteres.')
 await sql("INSERT INTO operador VALUES ('Matheus','"+hash(p.a)+"'),('Proprietária','"+hash(p.b)+"');")
 return json({ok:true})
 }
 if(path==='/entrar'){
 failures=failures.filter(n=>Date.now()-n<60000)
 requireOk(failures.length<8,'Aguarde um minuto antes de tentar novamente.')
 requireOk(who.includes(p.nome)&&typeof p.senha==='string'&&p.senha.length<=100)
 failures.push(Date.now())
 const original=await sql("SELECT segredo FROM operador WHERE nome='"+p.nome+"';")
 const check=hash(p.senha,original.split(':')[0])
 requireOk(original.length===check.length&&timingSafeEqual(Buffer.from(original),Buffer.from(check)),'Perfil ou senha incorreta.')
 failures=[];sessions.delete(sid)
 const token=randomBytes(32).toString('hex')
 sessions.set(token,{nome:p.nome,exp:Date.now()+1800000});res.setHeader('Set-Cookie','kikas='+token+'; HttpOnly; SameSite=Strict; Path=/')
 return json({ok:true})
 }
 if(!user||user.exp<Date.now())return json({erro:'Entre novamente.'},401)
 user.exp=Date.now()+1800000
 if(path==='/sair'){sessions.delete(sid);return json({ok:true})}
 if(path==='/estado')return json(JSON.parse(await sql(`SELECT json_build_object('nome','${user.nome}'::text,'catalogo',(SELECT json_agg(produto ORDER BY id) FROM produto),'turnos',(SELECT coalesce(json_agg(resumo ORDER BY id DESC),'[]') FROM resumo));`)))
 if(path==='/detalhe'){requireOk(Number.isSafeInteger(p.id));return json(JSON.parse(await sql(`SELECT coalesce(json_agg(movimento ORDER BY id DESC),'[]') FROM movimento WHERE turno=${p.id};`)))}
 if(path==='/salvar'){validate(p);return json(JSON.parse(await sql(`SELECT aplicar('${user.nome}',${lit(p)});`)))}
 return json({},404)
 }catch(e:any){
 const msg=e.message.match(/KIKAS ([^\n]+)/)?.[1]
 return json({erro:msg||'Operação não confirmada. Verifique o histórico antes de repetir.'},msg?409:500)
 }
})
server.on('error',e=>{console.error(e.message);process.exitCode=1})
server.listen(port,'127.0.0.1',async()=>{
 try{await db();ready=true;console.log('Kikas • treinamento local • http://'+host+'/')}catch(e:any){console.error(e.message);server.close();process.exitCode=1}
})

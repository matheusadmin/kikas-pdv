import {spawn} from 'node:child_process'
import {rmSync,readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {homedir} from 'node:os'

const win=process.platform==='win32'
export const root=process.env.KIKAS_HOME||join(win?process.env.LOCALAPPDATA!:homedir(),'KikasPiloto','dados')
const port=process.env.KIKAS_PGPORT||'55473',data=join(root,'base'),conf=join(root,'acesso'),bin=process.env.KIKAS_PG|| (win?join(process.env.ProgramFiles!,'PostgreSQL','17','bin'):'/usr/lib/postgresql/17/bin')
const env={...Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PG/i.test(key))),PGPORT:port,PGHOST:'127.0.0.1',PGUSER:'kikas_local',PGDATABASE:'postgres',PGPASSFILE:conf,PGCLIENTENCODING:'UTF8',PGCONNECT_TIMEOUT:'4',LC_ALL:'C'}
export function run(name:string,args:string[],input=''):Promise<string>{
 return new Promise((resolve,reject)=>{
 const inicio=name==='pg_ctl'&&args.includes('start')
 if(process.env.KIKAS_TRACE==='1')console.log('Executando',name,args.find(x=>['start','stop','status'].includes(x))||'')
 const sub=spawn(join(bin,name+(win?'.exe':'')),args,{env,windowsHide:true,cwd:root,stdio:inicio?'ignore':'pipe',timeout:['initdb','pg_ctl'].includes(name)?120000:0})
 let out='',err=''
 sub.stdout?.setEncoding('utf8').on('data',s=>out+=s);sub.stderr?.setEncoding('utf8').on('data',s=>err+=s)
 sub.on('error',reject);sub.stdin?.on('error',()=>{});sub.stdin?.end(input)
 sub.on('close',code=>code===0?resolve(out.trim()):reject(Object.assign(new Error(err||out||name),{status:code})))
 })
}
export async function sql(s:string,database='postgres'):Promise<string>{
 if(process.env.KIKAS_INTERNO!=='1')return run('psql',['-X','-w','-qAt','-v','ON_ERROR_STOP=1'],s)
 const pg=(await import('pg')).default
 const password=readFileSync(conf,'utf8').trim().split(':').at(-1)
 if(!password)throw new Error('Credencial local do PostgreSQL inválida.')
 const client=new pg.Client({host:'127.0.0.1',port:Number(port),user:'kikas_local',database,
  password,ssl:false,connectionTimeoutMillis:5000})
 try{
  await client.connect()
  const result=await client.query({text:s,rowMode:'array'})
  const last: {rows:unknown[][]}|undefined=Array.isArray(result)
   ? result.at(-1) as {rows:unknown[][]}|undefined
   : result as {rows:unknown[][]}
  const firstRow:unknown[]|undefined=last?.rows[0]
  const firstValue:unknown=firstRow?.[0]
  if(firstValue==null)return ''
  return typeof firstValue==='object'?(JSON.stringify(firstValue)??''):String(firstValue)
 }finally{await client.end()}
}
export const lit=(x:unknown)=>"convert_from(decode('"+Buffer.from(JSON.stringify(x)).toString('base64')+"','base64'),'UTF8')::jsonb"
export async function db(migrate=true){
 mkdirSync(root,{recursive:true,mode:0o700})
 if(!existsSync(join(data,'PG_VERSION'))){
  const key=randomBytes(32).toString('hex')
  writeFileSync(conf,'127.0.0.1:'+port+':*:kikas_local:'+key+'\n',{mode:0o600,flag:'wx'})
  writeFileSync(join(root,'inicial'),key+'\n',{mode:0o600})
  try{await run('initdb',['-D',data,'--username=kikas_local','--auth=scram-sha-256','--encoding=UTF8','--locale=C','--pwfile='+join(root,'inicial')])}finally{rmSync(join(root,'inicial'),{force:true})}
 }
 const up=await run('pg_ctl',['status','-D',data]).then(()=>true,e=>{if(e.status===3)return false;throw e})
 if(!up)await run('pg_ctl',['-D',data,'-l',join(root,'servidor.log'),'-o',"-p "+port+" -h 127.0.0.1 -c shared_buffers=32MB -c max_connections=20"+(win?'':" -c unix_socket_directories=''"),'-w','start'])
 if(migrate)await sql(readFileSync(new URL('schema.sql',import.meta.url),'utf8'))
}

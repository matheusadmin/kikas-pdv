import {run,db,root} from './db.ts'
import {join} from 'node:path'
import {mkdirSync,readdirSync,unlinkSync,copyFileSync} from 'node:fs'

const pasta=join(root,'..','copias')
const manter=Number(process.env.KIKAS_COPIAS||14)
const externo=process.env.KIKAS_COPIA_EXTERNA

mkdirSync(pasta,{recursive:true,mode:0o700})
await db(false)
const destino=join(pasta,'Kikas-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dump')
try{
 await run('pg_dump',['-w','-Fc','-f',destino,'postgres'])
 await run('pg_restore',['-l',destino])
}finally{
 await run('pg_ctl',['-D',join(root,'base'),'-m','fast','-w','stop']).catch(()=>{})
}

const antigas=readdirSync(pasta).filter(n=>n.endsWith('.dump')).sort()
for(const nome of antigas.slice(0,Math.max(0,antigas.length-manter)))unlinkSync(join(pasta,nome))

if(externo){
 copyFileSync(destino,join(externo,`${process.pid}-`+destino.split(/[\\\\/]/).pop()!))
}
console.log('Cópia criada, verificada e rotacionada.',destino,'| mantidas:',Math.min(antigas.length,manter),'| externo:',externo?'sim':'não')

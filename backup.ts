import {run,db,root,sql} from './db.ts'
import {join} from 'node:path'
import {mkdirSync,readdirSync,unlinkSync,copyFileSync} from 'node:fs'

const base=join(root,'base')
const pasta=join(root,'..','copias')
const manter=Number(process.env.KIKAS_COPIAS||14)
const externo=process.env.KIKAS_COPIA_EXTERNA

mkdirSync(pasta,{recursive:true,mode:0o700})
const estavaAtivo=await run('pg_ctl',['status','-D',base]).then(()=>true,e=>{
 if(e.status===3)return false
 throw e
})
let iniciadoAqui=false
try{
 await db(false)
 iniciadoAqui=!estavaAtivo
 if(await sql("select count(*) from turno where fechado is null;")!=='0')throw Error('Turno aberto; feche o caixa antes da cópia.')
 const destino=join(pasta,'Kikas-'+new Date().toISOString().replace(/[:.]/g,'-')+'.dump')
 await run('pg_dump',['-w','-Fc','-f',destino,'postgres'])
 await run('pg_restore',['-l',destino])

 const antigas=readdirSync(pasta).filter(n=>n.endsWith('.dump')).sort()
 for(const nome of antigas.slice(0,Math.max(0,antigas.length-manter)))unlinkSync(join(pasta,nome))

 if(externo){
  copyFileSync(destino,join(externo,process.pid+'-'+destino.split(/[\\/]/).pop()!))
 }
 console.log('Cópia criada, verificada e rotacionada.',destino,'| mantidas:',Math.min(antigas.length,manter),'| externo:',externo?'sim':'não')
}finally{
 if(iniciadoAqui)await run('pg_ctl',['-D',base,'-m','fast','-w','stop'])
}

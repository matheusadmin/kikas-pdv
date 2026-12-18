import {run,root} from './db.ts'
import {join} from 'node:path'
const destino=join(process.argv[2]||root,'Kikas-'+Date.now()+'.dump')
await run('pg_dump',['-w','-Fc','-f',destino,'postgres'])
await run('pg_restore',['-l',destino])
console.log('Cópia criada. Proteja o arquivo e teste a restauração.',destino)

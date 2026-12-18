import {run,root} from './db.ts'
import {join} from 'node:path'
await run('pg_ctl',['-D',join(root,'base'),'-m','fast','-w','stop'])

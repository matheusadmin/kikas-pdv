import {createClient} from 'npm:@supabase/supabase-js@2'
import {entrega} from './entrega.mjs'
const segredo=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if(!segredo)throw Error('Servidor sem acesso ao Storage')
const db=createClient(Deno.env.get('SUPABASE_URL')!,segredo,{auth:{persistSession:false,autoRefreshToken:false}})
Deno.serve(entrega({bucket:db.storage.from('kikas-versoes'),autorizacao:async(resumo:string)=>{const r=await db.rpc('kikas_permitir',{resumo});return !r.error&&r.data===true}}))

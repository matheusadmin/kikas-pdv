import {createClient} from 'npm:@supabase/supabase-js@2'
import {entrega} from './entrega.mjs'
const segredo=JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default||Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
if(!segredo)throw Error('Servidor sem acesso ao Storage')
const db=createClient(Deno.env.get('SUPABASE_URL')!,segredo,{auth:{persistSession:false,autoRefreshToken:false}})
const ler=entrega({bucket:db.storage.from('kikas-versoes'),autorizacao:async(resumo:string)=>{const r=await db.rpc('kikas_permitir',{resumo});return !r.error&&r.data===true}})

Deno.serve(async req=>{
 const convite=req.headers.get('x-kikas-convite')
 if(!convite)return ler(req)
 const acesso=req.headers.get('x-kikas-acesso')||''
 if(req.method!=='POST'||!/^[a-f0-9]{64}$/.test(convite)||!/^[a-f0-9]{64}$/.test(acesso))return new Response(null,{status:403})
 const hash=async (s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')
 const r=await db.rpc('kikas_parear',{codigo:await hash(convite),dispositivo:await hash(acesso)})
 if(r.error)return new Response(null,{status:503})
 return ler(req)
})

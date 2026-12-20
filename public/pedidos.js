let fila,lugar=1,draft,dirty=false,agenda=[],pagando
const attr=s=>esc(s).replaceAll('"','&quot;')
const vazio=()=>({canal:lugar===3?'Balcão':'Delivery',nome:'',telefone:'',mesa:'',endereco:'',nota:'',taxa:lugar===3?0:200,itens:[]})
const slot=()=>fila.ras.find(x=>x.lugar===lugar)
function retomar(){
 draft=structuredClone(slot()?.dados||vazio());dirty=false;agenda=[]
}
const labelPedido=d=>esc(d.canal)+(d.mesa?' · Mesa '+esc(d.mesa):'')+(d.nome?' · '+esc(d.nome):'')
const inputK=(k,label)=>'<label>'+esc(label)+'<input maxlength="160" name="'+attr(k)+'" value="'+attr(draft[k])+'"></label>'
const selectK=(k,label,options)=>'<label>'+esc(label)+'<select name="'+attr(k)+'">'+options.map(([v,n])=>'<option value="'+attr(v)+'" '+(draft[k]===v?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'
const tituloAtendimento=i=>i===3?'Balcão rápido':'Atendimento '+i
function resumoAtendimento(d){
 const n=d.itens.reduce((s,x)=>s+x.q,0)
 return labelPedido(d)+(n?' · '+n+(n===1?' item':' itens'):'')
}
function menuAtendimentos(){
 return [1,2,3].map(i=>{
  const ativo=view===5&&lugar===i
  const salvo=fila?.turno===t.id?fila.ras.find(x=>x.lugar===i):null
  const d=ativo&&dirty?draft:salvo?.dados
  const resumo=d?resumoAtendimento(d):ativo?'Novo pedido':fila?.turno===t.id?'Livre':''
  return '<button type="button" data-a="'+esc('slot'+i)+'" class="posto '+esc(ativo?'on':'')+'" '+(ativo?'aria-current="page"':'')+'>'+
   '<span class="numero">'+(i===3?icon(5):'0'+i)+'</span><span>'+tituloAtendimento(i)+'<small>'+resumo+'</small></span></button>'
 }).join('')
}
function painel(){
 const d=draft,delivery=d.canal==='Delivery'
 const cadastro='<div id="cad">'+(lugar===3?'<b>Balcão</b>':selectK('canal','Canal',['Delivery','Balcão','Retirada','Salão'].map(x=>[x,x])))+
 (d.canal==='Salão'?inputK('mesa','Mesa'):'')+
 '<div class="kfields">'+inputK('telefone','Telefone com DDD')+btn('buscar','Buscar cliente')+'</div>'+inputK('nome','Cliente')+
 (delivery?(agenda.length?'<div class="kbuttons">'+agenda.map((x,i)=>btn('end'+i,esc(x))).join('')+'</div>':'')+inputK('endereco','Endereço completo e referência')+
 selectK('taxa','Entrega',[[200,'São Jorge · R$ 2'],[300,'Intermediária · R$ 3'],[500,'Esperança Nova · R$ 5']]):'')+inputK('nota','Observações de preparo')+'</div>'
 let soma=d.itens.length?d.taxa:0
 const carrinho=d.itens.map(x=>{
  const c=state.catalogo.find(y=>y.id===x.id);soma+=x.q*c.preco
  return row(esc(c.nome)+'<small>'+br(c.preco*x.q)+'</small>','<div class="row">'+btn('sub'+x.id,'−','mini')+x.q+btn('add'+x.id,'+','mini')+'</div>')
 }).join('')
 const produtos=state.catalogo.map(x=>btn('add'+x.id,
  icon(({Bar:11,Fritadeira:10,Chapa:9,Pizzaria:8})[x.setor]??2)+
  '<span>'+esc(x.nome)+'<small>'+br(x.preco)+'</small></span>')).join('')
 const quantidade=d.itens.reduce((n,x)=>n+x.q,0)
 const resumo='<small id="salvo">'+(dirty?'Alterações pendentes':slot()?'Rascunho salvo':'Novo pedido')+'</small>'+
  (carrinho||'<div class="pedidoVazio">'+icon(1)+'Escolha um produto para começar.</div>')+
  (delivery&&quantidade?row('Entrega',br(d.taxa)):'')+
  '<div class="split totalPedido">Total<strong>'+br(soma)+'</strong></div>'+
  '<button type="button" class="full primary" data-a="enviar" '+(quantidade?'':'disabled')+'>Revisar e confirmar</button>'+
  '<div class="opcoes">'+btn('guardar','Salvar rascunho')+btn('descartar','Descartar')+'</div>'+
  '<small>A troca de atendimento salva o rascunho. Só a confirmação envia o pedido para preparo.</small>'
 return '<div class="kdesk">'+card(icon(6)+' Dados do cliente',cadastro)+
  card(icon(0)+' Produtos','<div class="kproducts">'+produtos+'</div>')+
  card(icon(1)+' Pedido'+(quantidade?' · '+quantidade+(quantidade===1?' item':' itens'):''),resumo)+'</div>'
}
function andamento(){
 const grupos={}
 for(const a of fila.prep.filter(x=>!x.pronto)){
  const d=fila.ped.find(x=>x.id===a.pedido).dados
  ;(grupos[a.setor]??=[]).push(row('#'+a.pedido+' · '+labelPedido(d)+'<br><strong>'+a.quantidade+' × '+esc(a.produto)+'</strong><small>'+esc(d.nota)+'</small>',btn('pronto'+a.id,'Pronto')))
 }
 const lista=fila.ped.slice().reverse().map(p=>{
  const d=p.dados,abertos=fila.prep.filter(x=>x.pedido===p.id&&!x.pronto)
  return card('#'+p.id+' · '+labelPedido(d),'<small>'+data(p.criado)+' · '+(abertos.length?'Falta preparar em '+[...new Set(abertos.map(x=>esc(x.setor)))].join(', '):'Preparo concluído')+'</small><p>'+p.itens.map(x=>x.q+' × '+esc(x.nome)).join(' · ')+'</p>'+
  (d.endereco?'<p>'+esc(d.endereco)+' · '+esc(d.telefone)+'</p>':'')+row(p.pagamento?'Pago em dinheiro':'A receber',br(p.total))+(p.pagamento?'':pagando===p.id?form('receber',fld('valor','Dinheiro recebido (R$)')+'<div id="due"></div>','Confirmar recebimento'):btn('pagar'+p.id,'Receber','primary full')))
 }).join('')
 return btn('fila','Atualizar pedidos')+'<div class="duo"><div class="stack"><h2>Produção por setor</h2>'+(Object.entries(grupos).map(([n,linhas])=>card(esc(n),linhas.join(''))).join('')||'Nenhum preparo pendente.')+'</div><div class="stack"><h2>Pedidos do turno</h2>'+(lista||'Nenhum pedido confirmado.')+'</div></div>'
}
const pedidoApi=(acao,obj)=>api('pedido',{acao,turno:t.id,chave:crypto.randomUUID(),...obj})
const contexto=()=>({lugar,revisao:slot()?.revisao||null})
async function guardar(){
 if(!dirty)return
 const chave=crypto.randomUUID()
 const dados=structuredClone(draft)
 await pedidoApi('guardar',{...contexto(),chave,dados})
 fila.ras=fila.ras.filter(x=>x.lugar!==lugar)
 fila.ras.push({lugar,revisao:chave,dados})
 dirty=false
}
async function acaoPedido(a){
 if(a==='guardar'){await guardar();flash=slot()?'Rascunho salvo.':'Preencha os dados ou adicione um item.';return render()}
 if(a==='descartar'){
  if(!confirm('Descartar o rascunho de '+tituloAtendimento(lugar)+'?'))return
  if(slot())await pedidoApi('descartar',contexto())
  dirty=false;return load(5)
 }
 if(a==='buscar'){
  const c=await api('cliente',{telefone:draft.telefone})
  if(!c)throw Error('Cliente novo. O cadastro será salvo ao confirmar o pedido.')
  if(draft.nome&&draft.nome!==c.nome&&!confirm('Usar o cadastro de '+c.nome+'?'))return
  draft.nome=c.nome;agenda=c.enderecos;dirty=true;return render()
 }
 if(a.startsWith('end')){draft.endereco=agenda[+a.slice(3)];dirty=true;return render()}
 if(a.startsWith('add')||a.startsWith('sub')){
  const id=+a.slice(3),x=draft.itens.find(v=>v.id===id)
  if(!x)draft.itens.push({id,q:1})
  else x.q=Math.min(99,x.q+(a.startsWith('add')?1:-1))
  draft.itens=draft.itens.filter(v=>v.q>0);dirty=true;return render()
 }
 if(a==='enviar'){
  if(!draft.itens.length)throw Error('Escolha os produtos.')
  await guardar()
  let soma=draft.taxa
  const linhas=draft.itens.map(x=>{const c=state.catalogo.find(v=>v.id===x.id);soma+=c.preco*x.q;return x.q+' × '+c.nome})
  if(!confirm([tituloAtendimento(lugar),draft.canal,draft.nome,draft.telefone,draft.endereco,draft.mesa&&'Mesa '+draft.mesa,...linhas,draft.nota,'Total '+br(soma),'Enviar para preparo?'].filter(Boolean).join('\n')))return render()
  const r=await pedidoApi('confirmar',{...contexto(),dados:draft,total:soma})
  flash='Pedido #'+r.pedido+' enviado para preparo.';return load(6)
 }
 if(a.startsWith('pronto')){await pedidoApi('pronto',{id:+a.slice(6)});return load(6)}
 if(a.startsWith('pagar')){pagando=+a.slice(5);render();total=fila.ped.find(p=>p.id===pagando).total;return}
}
document.addEventListener('input',e=>{
 if(!e.target.closest('#cad'))return
 const {name,value}=e.target
 draft[name]=name==='taxa'?Number(value):name==='telefone'?value.replace(/\D/g,''):value.trim()
 dirty=true;$('#salvo').textContent='Alterações pendentes'
 if(['nome','mesa','telefone'].includes(name))$('.posto.on small').innerHTML=resumoAtendimento(draft)
 if(name==='telefone'){if(agenda.length){draft.endereco='';if($('[name=endereco]'))$('[name=endereco]').value=''}agenda=[];$('.kbuttons')?.remove()}
 if(name==='canal'){draft.mesa='';draft.endereco='';draft.taxa=value==='Delivery'?200:0}
 if(['canal','taxa'].includes(name))render()
})
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})

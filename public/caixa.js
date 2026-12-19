
const paths=[
'M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v5H3z M14 15h7v5h-7z',
'M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8M8 12h6',
'M2 17h20 M4 17a8 8 0 0 1 16 0 M12 9V6 M10 5h4 M5 20h14',
'M2 7h13v11H8 M4 18H2V7 M15 10h4l3 4v4h-2 M16 18h-1 M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
'M3 6h18v14H3z M3 10h18 M7 15h4 M16 15h1',
'M5 4h14l2 6H3z M5 10v10h14V10 M9 20v-6h6v6',
'M12 3a4 4 0 1 0 .01 0 M4 21v-2a8 6 0 0 1 16 0v2',
'M4 10a8 8 0 1 1 1 7 M4 4v6h6',
'M3 7Q12 -1 21 7L12 22Z M5 10Q12 4 19 10 M12 11a1 1 0 1 0 0.1 0 M12 16h.1 M9 12h.1 M15 10h.1',
'M2 10a10 7 0 0 1 20 0z M3 17h18q0 4-4 4H7q-4 0-4-4 M2 13l5 1 3-1 4 2 4-2 4 1 M8 7h.1 M12 6h.1 M16 7h.1',
'M4 10q8 4 16 0l-2 12H6z M6 10L4 4l3-1 2 8 M10 10V2h3v8 M15 11l2-7 3 1-2 6 M10 16h4',
'M7 5h10l-1 17H8z M6 5h12 M12 5V2h5 M10 11h4 M9 16h6',
'M4 6h16v10H4z M7 16l-2 6 M17 16l2 6 M8 10h8']
function icon(i){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'}
const brand='<div class="brand"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 3h9v34H2z" fill="#408aff"/><path d="M13 20L27 3h11L24 20l14 17H27z" fill="#5cbfff"/><path d="M13 20h11l14 17H27z" fill="#296af3"/></svg>Kikas</div>'
const $=s=>document.querySelector(s), br=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}), data=t=>new Date(t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}), esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const row=(a,b)=>'<div class="split line"><span>'+a+'</span><b>'+b+'</b></div>'
const btn=(a,s,cls='')=>'<button type="button" data-a="'+a+'" class="'+cls+'">'+s+'</button>'
const fld=(n,label,type='text',required=true)=>'<label>'+label+'<input name="'+n+'" type="'+type+'" '+(type==='password'?'minlength="8" maxlength="100"':n==='motivo'?'maxlength="160"':'inputmode="decimal" placeholder="0,00"')+(required?' required':'')+'></label>'
const form=(a,body,title)=>'<form data-form="'+a+'">'+body+'<button class="primary full">'+title+'</button></form>'
const card=(title,body)=>'<div class="card"><h2>'+title+'</h2>'+body+'</div>'
function cents(s){
 if(!/^\d{1,7}([.,]\d{1,2})?$/.test(s))throw Error('Informe um valor em reais, por exemplo 10,50.')
 const [i,f='']=s.split(/[.,]/);return Number(i)*100+Number(f.padEnd(2,'0'))
}
let nativa=false,instalado=false,state,t,items={},busy=false,total=0,view=0,detail=[],current,flash='',pending
const err=e=>{let el=$('#error');if(el){el.textContent=e.message;el.scrollIntoView({block:'nearest'})}}
async function api(path,p={}){
 const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
 if(r.status===401){location.reload();throw Error('Sessão encerrada')}
 const x=await r.json();if(!r.ok)throw Object.assign(Error(x.erro),{status:r.status});return x
}
function login(newUser){
 $('#app').innerHTML='<section class="login">'+brand+card(newUser?'Primeira configuração':'Acessar o caixa','<p class="lead muted">Treinamento local · Use somente dados fictícios.</p><div id="error" role="alert"></div>'+
 (newUser?form('configurar',fld('a','Senha de Matheus','password')+fld('b','Senha da proprietária','password')+'<small>Use senhas de teste diferentes, com 8 ou mais caracteres.</small>','Salvar perfis'):form('entrar','<label>Perfil<select name="nome"><option>Matheus</option><option>Proprietária</option></select></label>'+fld('senha','Senha','password'),'Entrar')))+'</section>'
}
async function load(next=0,id,destino=lugar){
 state=await api('estado');t=state.turnos.find(x=>!x.fechado)
 current=state.turnos.find(x=>x.id===id)||t
 if(next===3||next===4)detail=await api('detalhe',{id:current.id})
 if(next===0&&state.nome==='Matheus'&&t&&fila?.turno!==t.id)fila=await api('fila').catch(()=>null)
 if(next===5||next===6){
  const nova=await api('fila')
  if(!t||nova?.turno!==t.id)throw Error('Turno alterado. Volte ao caixa.')
  fila=nova
  if(next===5){lugar=destino;retomar()}
  pagando=null
 }
 view=next;render()
}
function render(){
 const manager=state.nome==='Matheus',last=state.turnos[0]
 let body='',list=state.catalogo.filter(x=>items[x.id])
 total=list.reduce((n,x)=>n+x.preco*items[x.id],0)
 if(view===7){
 body='<div class="duo">'+card('Kikas 0.2.5','<p>Treinamento local para Windows · 64 bits</p><p>Use o atalho de cópia de segurança no menu Iniciar após encerrar o programa.</p>'+btn('encerrar','Encerrar programa','full primary'))+card('Atualizações','<div id="canal"></div>')+'</div>'
 }else if(view===0&&manager&&!t)body='<div class="duo">'+card('Abertura de caixa',form('abrir',fld('valor','Fundo contado (R$)')+fld('motivo','Motivo se houver diferença','text',false),'Abrir turno'))+card('Referência anterior',last?row('Fundo deixado',br(last.remanescente))+'<p class="lead muted">Registre o dinheiro contado antes da primeira movimentação.</p>':'<p class="lead muted">Primeiro turno. O fundo inicial pode ser zero.</p>')+'</div>'
 else if(view===0&&manager){
 body='<div class="metrics">'+[['Fundo inicial',t.fundo],['Vendas',t.vendas],['Gaveta',t.saldo]].map(([n,v])=>'<div class="metric"><div><small>'+n+'</small><strong>'+br(v)+'</strong></div></div>').join('')+'</div><div class="duo"><div class="stack"><h2>Bebidas · balcão</h2><div class="products">'+state.catalogo.filter(x=>x.id<=4).map(x=>btn('mais'+x.id,icon(11)+esc(x.nome)+'<span>'+br(x.preco)+'</span>','tile')).join('')+'</div></div>'+card('Venda em dinheiro',(list.length?list.map(x=>row(esc(x.nome)+'<small>'+br(x.preco)+' por un.</small>','<div class="row">'+btn('menos'+x.id,'−','mini')+items[x.id]+btn('mais'+x.id,'+','mini')+'</div>')).join(''):'<p class="lead muted">Selecione uma bebida para começar.</p>')+row('Total','<span class="money">'+br(total)+'</span>')+(total?form('venda',fld('valor','Dinheiro recebido (R$)')+'<div id="due" aria-live="polite">Confira o troco antes de receber.</div>','Confirmar recebimento')+btn('limpar','Limpar itens','full'):''))+'</div>'
 }else if(view===5)body=painel()
 else if(view===6)body=andamento()
 else if(view===1){
 body='<div class="stack lead">'+(state.turnos.map(x=>card('Turno '+x.id+' · '+(x.fechado?'Fechado':'Aberto'),'<small>'+data(x.aberto)+'</small>'+row('Vendas',br(x.vendas))+btn('rel'+x.id,x.conferido?'Ver conferência':'Ver relatório','full'))).join('')||'<p>Nenhum turno registrado.</p>')+'</div>'
 }else if(view===2&&t&&manager){
 body='<div class="duo">'+card('Movimentar dinheiro',form('movimento','<label>Tipo<select name="tipo"><option>sangria</option><option>reforço</option></select></label>'+fld('valor','Valor (R$)')+fld('motivo','Motivo'),'Registrar movimento'))+card('Fechar turno',row('Esperado na gaveta',br(t.saldo))+form('fechar',fld('valor','Contagem final (R$)')+fld('manter','Deixar para o próximo turno (R$)')+fld('motivo','Motivo se houver diferença','text',false),'Conferir e fechar'))+'</div>'
 }else if(view===4){
 const m=detail.find(x=>x.id===current.mov)
 body=card('Comprovante de teste #'+m.id,'<small>SEM VALOR FISCAL · '+data(m.hora)+'</small>'+m.itens.map(x=>row(x.q+' × '+esc(x.nome),br(x.preco*x.q))).join('')+row('Total',br(m.valor))+row('Recebido',br(m.recebido))+row('Troco',br(m.recebido-m.valor))+btn('print','Imprimir comprovante','full')+btn('inicio','Nova venda','primary full'))
 body='<div class="paper">'+body+'</div>'
 }else if(view===3){
 let x=current
 body='<div class="duo">'+card('Turno '+x.id,'<small>'+data(x.aberto)+' → '+(x.fechado?data(x.fechado):'em aberto')+'</small>'+row('Fundo inicial',br(x.fundo))+(x.anterior!==null?row('Diferença inicial',br(x.fundo-x.anterior)):'')+row('Vendas',br(x.vendas))+row('Reforços',br(x.entradas))+row('Sangrias',br(x.saidas))+row('Esperado',br(x.saldo))+(x.fechado?row('Contado',br(x.contado))+row('Diferença final',br(x.contado-x.esperado))+row('Retirado no fechamento',br(x.contado-x.remanescente))+row('Fundo deixado',br(x.remanescente)):'')+esc(x.motivo)+(x.conferido?row('Conferido em '+data(x.conferido),esc(x.parecer)):(!manager&&x.fechado?form('conferir',fld('motivo','Parecer da proprietária'),'Registrar conferência'):''))+btn('print','Imprimir relatório','full'))+card('Movimentos',detail.map(m=>row('#'+m.id+' · '+m.tipo+' · '+br(m.valor)+'<small>'+esc(m.descricao)+' · '+data(m.hora)+'</small>',m.itens?btn('via'+m.id,'Ver via','mini'):'')).join('')||'<p class="lead">Sem movimentos.</p>')+'</div>'
 }
 $('#app').innerHTML='<div class="shell"><aside>'+brand+'<nav>'+(manager?btn('inicio',icon(4)+' Caixa',view===0?'on':'')+(t?menuAtendimentos()+btn('fila',icon(2)+' Pedidos',view===6?'on':'')+btn('mov',icon(1)+' Movimentos',view===2?'on':''):''):'')+btn('historico',icon(0)+' Histórico',view===1?'on':'')+(instalado&&manager?btn('sistema',icon(12)+' Sistema'):'')+btn('sair',icon(6)+' Sair')+'</nav></aside><main><header><span class="pill warm">TREINAMENTO · 0.2.5</span>'+(nativa?btn('tela','Tela cheia · F11','mini'):'')+'<b>'+state.nome+'</b></header><section><h1>'+['Caixa de balcão','Histórico','Controle da gaveta','Relatório','Venda registrada',tituloAtendimento(lugar),'Pedidos e produção','Sistema'][view]+'</h1><small>Base de treinamento · sem valor fiscal</small><div id="error" role="alert"></div><div id="flash">'+esc(flash)+'</div>'+body+'</section></main></div>'
 flash=''
 if(nativa&&manager){
  exibirVersao()
  if(!temporizador&&versao.fase==='consultando')void consultarVersao()
 }
}
async function guard(f){
 if(busy)return;busy=true;$("#app").inert=true
 try{await f()}catch(e){err(e)}finally{busy=false;$("#app").inert=false}
}
document.addEventListener('input',e=>{
 if(!$('#due'))return
 try{const d=cents(e.target.value)-total;$('#due').textContent=d<0?'Faltam '+br(-d):'Troco '+br(d)}catch{$('#due').textContent='Revise o valor.'}
})
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return
 return guard(async()=>{
 if(/^(guardar|descartar|buscar|end|add|sub|enviar|pronto|pagar)/.test(a))return acaoPedido(a)
 if(view===5)await guardar()
 if(a.startsWith('slot')||a==='fila'){
  if(Object.values(items).some(Boolean))throw Error('Conclua ou limpe a venda rápida antes de trocar de tela.')
  return a==='fila'?load(6):load(5,null,Number(a.slice(4)))
 }
 if(a==='tela')return api('tela')
 if(a==='depois'){adiada=true;exibirVersao();return}
 if(a==='consultar'){adiada=false;await consultarVersao(true);return}
 if(a==='instalar'){
  if(t)throw Error('Feche o turno antes de atualizar.')
  if(!confirm('Encerrar o Kikas e abrir o instalador da versão '+versao.versao+'? A instalação verifica o backup antes de atualizar.'))return
  try{await api('instalar',{versao:versao.versao})}catch(e){await consultarVersao();throw e}
  $('#app').innerHTML='<section class="login">'+brand+'<p>Abrindo o instalador. Aguarde o encerramento do Kikas.</p></section>'
  return
 }
 if(a==='sistema')return load(7)
 if(a==='encerrar'){
  if(!confirm('Encerrar o programa neste computador? O turno permanecerá como está.'))return
  await api('encerrar')
  $('#app').innerHTML='<section class="login">'+brand+'<h2>Encerramento solicitado</h2><p>Você pode fechar esta janela. Aguarde o término antes de atualizar.</p></section>'
  return
 }
 if(a==='print')return window.print()
 if(a==='sair'){await api('sair');location.reload();return}
 if(a==='limpar'){items={};return render()}
 if(a.startsWith('mais')||a.startsWith('menos')){
  const k=a.slice(-1);items[k]=Math.max(0,Math.min(99,(items[k]||0)+(a.startsWith('mais')?1:-1)));return render()
 }
 if(a.startsWith('via')){current.mov=Number(a.slice(3));view=4;return render()}
 if(a.startsWith('rel'))return load(3,Number(a.slice(3)))
 if(a==='mov'&&Object.values(items).some(Boolean)){alert('Conclua ou limpe a venda antes de movimentar o caixa.');return}
 await load(a==='mov'?2:a==='historico'?1:state.nome==='Matheus'?0:1)
})})
document.addEventListener('submit',e=>{
 e.preventDefault()
 guard(async()=>{
 const form=e.target,a=form.dataset.form,f=Object.fromEntries(new FormData(form))
 if(a==='receber'){
  const r=await pedidoApi('receber',{id:pagando,versao:t.versao,valor:cents(f.valor)})
  current={mov:r.movimento};detail=await api('detalhe',{id:t.id});view=4;return render()
 }
 if(a==='configurar'){await api(a,f);return login(false)}
 if(a==='entrar'){await api(a,f);await load(f.nome==='Matheus'?0:1);if(nativa)await api('janela-pronta');return}
 const p={acao:f.tipo||a,motivo:(f.motivo||'').trim(),turno:a==='conferir'?current.id:t?.id,versao:t?.versao}
 if(a!=='conferir')p.valor=cents(f.valor)
 if(a==='abrir')p.anterior=state.turnos[0]?.id||0
 if(a==='fechar'){
  p.manter=cents(f.manter)
  if(p.manter>p.valor)throw Error('O fundo não pode superar o contado.')
  if(!confirm('Fechar o turno '+t.id+'? Diferença de '+br(p.valor-t.saldo)+'. Deixar '+br(p.manter)+'.'))return
 }
 if(a==='venda'){p.total=total;p.itens=state.catalogo.filter(x=>items[x.id]).map(x=>({id:x.id,q:items[x.id]}))}
 const serialized=JSON.stringify(p)
 if(pending?.data!==serialized)pending={data:serialized,key:crypto.randomUUID()}
 const r=await api('salvar',{...p,chave:pending.key})
 pending=null;items={};flash='Registro salvo no banco local.'
 if(a==='venda'){current={mov:r.movimento};detail=await api('detalhe',{id:r.turno});view=4;return render()}
 await load(a==='fechar'||a==='conferir'?3:0,r.turno)
 })
})
let versao={fase:'consultando'},adiada=false,temporizador
function exibirVersao(){
 $('#avisoVersao')?.remove()
 const local=$('#canal')
 const pronta=versao.fase==='pronta'
 const mensagens={
  consultando:'Consultando atualizações…',baixando:'Baixando a versão '+versao.versao+' · '+versao.percentual+'% recebido',
  atual:'Kikas atualizado. A consulta ao canal privado foi concluída.',config:'Ativação pendente. Extraia o ZIP completo e mantenha Kikas.ativar junto do instalador na primeira instalação.',acesso:'Acesso ao canal recusado. Solicite a revisão da autorização deste caixa.',
  invalida:'Não foi possível validar o pacote. Instalação bloqueada.',
  indisponivel:'Não foi possível acessar as atualizações. Confira a internet e tente novamente. O caixa continua disponível.',
  pronta:'Versão '+versao.versao+' baixada e verificada.'
 }
 const acao=t?'<small>Feche o turno para atualizar.</small>':btn('instalar','Atualizar agora','primary')
 if(local){
  local.innerHTML='<p role="status">'+esc(mensagens[versao.fase])+'</p>'+
   (versao.fase==='baixando'?'<progress aria-label="Download da atualização" max="100" value="'+Number(versao.percentual)+'"></progress>':'')+(pronta?acao:['consultando','baixando'].includes(versao.fase)?'':btn('consultar','Verificar novamente'))
 }else if(pronta&&!adiada&&[0,3].includes(view)&&$('main section')){
  $('main section h1').insertAdjacentHTML('afterend','<div class="card wrap" role="status" id="avisoVersao"><b>'+esc(mensagens.pronta)+'</b>'+acao+btn('depois','Lembrar depois','mini')+'</div>')
 }
}
async function consultarVersao(forcar=false){
 clearTimeout(temporizador)
 try{versao=await api(forcar?'consultar':'versao')}catch{versao={fase:'indisponivel'}}
 exibirVersao()
 if(['consultando','baixando'].includes(versao.fase))temporizador=setTimeout(()=>consultarVersao(),2500)
}
api('inicio').then(x=>{instalado=!!x.instalado;nativa=!!x.nativa;return x.nome?load(x.nome==='Matheus'?0:1):login(x.novo)}).then(()=>{if(nativa)return api('janela-pronta')}).catch(e=>$('#app').textContent=e.message)

window.kikasFechar=async()=>{
 if(busy){err(Error('Aguarde a operação terminar para fechar.'));return}
 if(Object.values(items).some(Boolean)&&!confirm('Sair sem concluir a venda rápida? Os itens dessa venda serão descartados.'))return
 if(document.querySelector('form input:not([type=password])')&&view!==5&&[...document.querySelectorAll('form input:not([type=password])')].some(x=>x.value)&&!confirm('Sair sem gravar os valores digitados neste formulário?'))return
 await guard(async()=>{
  if(view===5&&dirty)await guardar()
  location.assign('/__fechar')
 })
}
document.addEventListener('keydown',e=>{
 if(nativa&&$('.shell')&&e.key==='F11'){
  e.preventDefault()
  if(!e.repeat)api('tela').catch(err)
 }
})

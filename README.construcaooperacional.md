# README — Construção operacional do Kikas ERP

> **Documento mestre consolidado**  
> Produto: Kikas ERP (evolução do Kikas PDV)  
> Empresa responsável: **VHS Home Studio**  
> Unidade de referência: Kikas Pizzaria & Petiscaria — São Jorge do Patrocínio/PR  
> Data-base: 24/12/2026  
> Status: referência de requisitos e planejamento — sujeito à validação e aprovação antes de mudanças estruturais.

## 1. Finalidade e regra de interpretação

Este documento reúne a visão do produto, os requisitos operacionais, as decisões registradas, a arquitetura técnica existente, o licenciamento, as fases, os bloqueios conhecidos e os critérios de aceite do Kikas ERP.

Ele consolida:
- O documento enviado em 24/12/2026, “Kikas ERP: instruções para a IA que vai construir o projeto”.
- O levantamento operacional `README.operacional.md` disponível na PR #8.
- A documentação técnica consultada na branch `correcao/banco-seguranca`: estado do projeto, arquitetura, roadmap e plano de release.
- Decisões e esclarecimentos posteriores registrados pelo usuário, inclusive a grafia oficial **VHS Home Studio**.

### 1.1 Classificação obrigatória

- **CONFIRMADO:** requisito ou decisão explicitamente informado pelo usuário.
- **PROPOSTO:** alternativa sugerida, ainda não aprovada.
- **PENDENTE:** depende de informação, levantamento ou decisão.
- **IMPLEMENTADO:** existe no código/documentação, mas isso não significa que passou nos testes.
- **VALIDADO:** existe evidência reproduzível de teste e aceite.
- **BLOQUEADO:** não deve avançar até que a condição indicada seja resolvida.

Uma proposta não pode ser tratada como requisito confirmado. Uma funcionalidade implementada não pode ser chamada de validada sem evidência.

### 1.2 Princípio central da experiência

> “Quem opera deve saber o próximo passo sem precisar que alguém explique onde clicar.”

O sistema deve conduzir o operador por etapas claras, preservar o contexto de cada atendimento e prevenir erros de operação.

## 2. Resumo executivo

O Kikas ERP será a plataforma integrada de gestão e operação do Kikas Pizzaria & Petiscaria, evoluindo o Kikas PDV existente. A visão de produto inclui caixa, vendas, atendimento, salão, cozinha, compras, estoque, fichas técnicas, financeiro, delivery, aplicativos complementares e integração com o portal da VHS Home Studio.

A consolidação mantém duas forças:
1. O documento mais recente amplia e esclarece a visão do produto e da operação.
2. O planejamento técnico existente estabelece controles de arquitetura, segurança, integridade, testes e distribuição.

**Direção consolidada:** não descartar a base técnica atual nem trocar a stack por sugestão ainda não aprovada. Incluir Wi-Fi local, aplicativos Android e KDS como objetivos do produto, mas especificar e fasear sua implantação antes de alterar a arquitetura.

Este documento não declara o produto pronto, não aprova mudanças de tecnologia e não autoriza publicação ou distribuição.

## 3. Contexto operacional

| Indicador | Informação levantada |
|---|---|
| Estabelecimento | Kikas Pizzaria & Petiscaria |
| Localidade | São Jorge do Patrocínio, Paraná |
| Unidades | Uma |
| Mesas | Aproximadamente 20 |
| Capacidade | Aproximadamente 120 lugares |
| Caixa | Um posto principal |
| Volume em dia fraco/normal | Cerca de 12–18 pedidos |
| Dia intenso | Cerca de 45 pedidos |
| Pico informado | Cerca de 60 pedidos |
| Funcionamento | Noturno; pode ultrapassar a meia-noite |

Horários informados no levantamento operacional:
- Segunda a quinta: 18h–23h30.
- Sexta e sábado: 17h–00h.
- Domingo: 17h–23h30.

Os horários devem ser configuráveis, não codificados como regra imutável. Um turno que ultrapasse a meia-noite permanece associado à abertura original, preservando os horários reais dos eventos.

Equipe e responsabilidades levantadas:
- Proprietária: chapa, compras, financeiro, conferência e autorizações; pode cobrir o caixa.
- Matheus: caixa/gerência, WhatsApp, bebidas, estoque, preços, distribuição de entregas, cobrança de mesas e fechamento.
- Dois garçons; um também pode realizar entregas.
- Equipe de pizza, auxiliar de cozinha e responsável pela fritadeira.

As permissões definitivas devem ser formalizadas por função, sem presumir que todos tenham as mesmas alçadas.

## 4. Requisitos confirmados do produto

### 4.1 Plataforma e operação

- Sistema de gestão ERP para o restaurante.
- Aplicação principal Windows, entregue como executável instalável.
- Operação da loja deve funcionar sem internet.
- O documento de 24/12 também confirma a necessidade de funcionamento pela rede Wi-Fi local.
- Computador principal concentra o caixa e o banco operacional local.
- Aplicativos Android previstos para garçom, entregador e gerente.
- KDS na cozinha e impressão térmica de comandas/pedidos de produção.
- Entregador deve trabalhar com rede móvel quando disponível e lidar com perda de conexão.
- Backup no computador principal e cópia criptografada externa/nuvem.
- Venda a prazo deve gerar contas a receber.
- Compras/documentos de entrada devem alimentar o controle de estoque, conforme fluxo validado.
- O site e o fluxo de ativação devem estar prontos antes da primeira distribuição comercial.

### 4.2 Canais de atendimento

| Canal | Regra operacional |
|---|---|
| Balcão | Venda rápida de itens prontos: bebidas, doces, balas e conveniência. Não usar para pizza, lanche ou porção que exija preparo nesse fluxo rápido. |
| Retirada | Pizzas, lanches, porções, completas/pratos, yakisoba, bebidas e doces. |
| Entrega | Pedido associado a cliente, endereço, complementos, observações e conferência de expedição. |
| Salão/mesa | Garçom registra consumo por mesa/comanda. A comanda identifica o consumo; caixa finaliza o pagamento conforme alçadas. |

### 4.3 Três atendimentos independentes

A decisão operacional mais recente é manter três espaços simultâneos:
1. Atendimento independente 1.
2. Atendimento independente 2.
3. Carrinho registrador rápido de balcão.

Regras obrigatórias:
- Cada espaço mantém cliente, canal, itens, observações e estado próprios.
- Alternar entre espaços não envia, cobra, cancela, limpa ou altera outro carrinho.
- Rascunho salvo, aguardando envio e pedido confirmado devem ser estados distintos.
- O operador deve retomar o atendimento exatamente de onde parou.
- Possibilidade futura de janelas/abas ou dois monitores não significa autorização automática para multi-terminal em rede.

### 4.4 Pagamentos e caixa

Formas de pagamento levantadas:
- Dinheiro.
- Pix.
- Débito.
- Crédito.
- A prazo, condicionado à definição formal das regras.

Regras:
- Caixa pode abrir com R$ 0,00 quando permitido pelo fluxo.
- Registrar fundo contado, vendas, entradas, retiradas, sangrias, valores por meio de pagamento, conferência, diferenças, justificativas e responsáveis.
- Fechamento deve permanecer acessível depois da abertura.
- Fechamento pode ser bloqueado por pendência, mas deve indicar o pedido/rascunho e a ação de revisão necessária.
- Histórico de caixas anteriores nunca pode ser apagado por nova abertura ou fechamento.
- Pagamento recebido por outra pessoa deve ser conciliado sem duplicidade.
- Identificar quem registrou, recebeu, conferiu e finalizou cada pagamento.
- A prazo só pode ser liberado depois de definir autorização, limite, vencimento, pagamentos parciais e cobrança.

Exemplo operacional de conferência:
- Fundo inicial: R$ 100,00.
- Venda em dinheiro: R$ 40,00; cliente entrega R$ 50,00; troco: R$ 10,00.
- Pix: R$ 60,00.
- Cartão: R$ 30,00.
- Sangria: R$ 20,00.
- Total de vendas: R$ 130,00.
- Dinheiro esperado na gaveta: R$ 120,00.
- Se contado R$ 118,00, diferença: -R$ 2,00.

A gaveta aumenta pelo valor líquido retido em dinheiro, não pelo valor recebido antes do troco.

### 4.5 Autorizações e auditoria

Alçadas levantadas:
- Proprietária: autorizar descontos, cancelamentos e retirada de itens já enviados à cozinha.
- Matheus: operação de caixa/gerência, preços do catálogo, sangria, estoque e distribuição de entregas, respeitando alçadas ainda a formalizar.

O sistema deve registrar autor, autorizador, data/hora, motivo, estado anterior e resultado das ações sensíveis. A regra definitiva para cada ação deve constar na matriz de permissões.

### 4.6 Pedidos, produção e expedição

- Um identificador comum conecta pedido, itens e setores.
- Cada setor visualiza as tarefas pertinentes, mantendo referência comum do pedido.
- Registrar estado individual dos itens e estado geral do pedido.
- Exibir mesa, canal, rodada, destino e responsável quando aplicável.
- Conferir endereço, complementos, molhos, sachês e observações antes da expedição.
- Falha de impressão não pode apagar nem tornar irrecuperável o pedido.
- Falta de produto deve ser identificada antes de encaminhar o item à produção.

### 4.7 Delivery e endereço

- Cadastro do cliente mantém endereço reutilizável e permite atualização.
- Distinguir endereço cadastrado da localização compartilhada especificamente para um pedido.
- Localização/GPS do cliente integra o fluxo desejado.
- Navegação por Google Maps/Waze, mapas offline e detalhes do comportamento sem rede móvel ainda precisam de especificação técnica.

### 4.8 Produtos, cardápio e regras registradas

Regras e informações levantadas:
- Não oferecer gorgonzola.
- Quatro queijos inclui cheddar e exclui gorgonzola.
- Não combinar meia pizza doce com meia salgada.
- Quando houver sabor especial, aplica-se o preço do sabor especial para o tamanho, conforme regra registrada.
- Pepperoni e frango defumado foram tratados como tradicionais no levantamento atual.
- Filé Mignon: M e G.
- Moda da Casa: M, G e GG.
- Camarão: M e G.
- Sabores doces citados: chocolate, brigadeiro e Romeu e Julieta.
- Combo Kikas informado a R$ 85,00: três X-saladas tradicionais, 40 salgados e batata com bacon e cheddar. Composição precisa ser conferida antes do cadastro definitivo.
- Mini churros: meia porção R$ 18,00; inteira R$ 26,00.
- Monster: R$ 15,00.
- Molhos rosé e verde: adicionais produzidos; valor informado de R$ 2,00 cada, em porção de meio copinho pequeno.
- Azeitona permanece; cebola roxa foi adicionada; carne foi omitida da lista de insumos apresentada; coentro fresco foi excluído.

Preços e composições são dados levantados e precisam ser conferidos com a tabela vigente antes de carga definitiva.

### 4.9 Estoque, compras e fichas técnicas

Separar claramente:
- **Insumos:** matérias-primas consumidas na produção.
- **Mercadorias de revenda:** bebidas, doces, balas e itens comprados prontos.
- **Produtos produzidos:** itens elaborados pela cozinha.
- **Fichas técnicas:** ingredientes, quantidades, unidades, conversões, perdas, rendimento e custo.
- **Catálogo de venda:** categorias, produtos, tamanhos, variações, adicionais, preços e disponibilidade.
- **Cardápio digital:** apresentação do catálogo e fluxo de consulta/pedido.

Regras:
- Estoque deriva de movimentos rastreáveis: entrada, consumo, perda, ajuste, devolução e saída por venda.
- Saldo é calculado pelo histórico; não pode ser editado sem trilha.
- Mercadoria pronta para revenda não exige ficha de produção.
- Compra deve registrar fornecedor, recebimento e documento quando aplicável.
- Importação XML, mapeamento de itens, conversão de unidade e bloqueio de nota duplicada são requisitos a detalhar na especificação de compras.
- Compras sem XML ou fora do CNPJ precisam de validação contábil para classificar estoque/custo ou despesa.

### 4.10 Cardápio digital

- Derivado do catálogo único; não duplicar regra de preço ou disponibilidade.
- Permitir consulta fora do expediente.
- Bloquear carrinho e envio quando a operação estiver fechada.
- Gerente/caixa controlam abertura e fechamento do canal digital.
- Pedido digital deve chegar identificado e passar pelo fluxo de revisão/aceite definido antes de produção.
- WhatsApp Web é apoio operacional, não substitui o registro interno.

## 5. Direção de experiência e interface

- Identidade profissional, moderna, tecnológica e confiável.
- Fluxo guiado: uma etapa por vez, com próxima ação evidente.
- Evitar dashboards densos e aparência de planilha/formulário.
- Ações principais visíveis, sem rolagem desnecessária.
- Interface adaptável a telas menores.
- Estados claros: rascunho salvo, aguardando envio, pedido confirmado, em preparo, pronto, expedido, pago e encerrado.
- Expiração de sessão não pode apagar dados digitados; deve preservar rascunho e orientar recuperação.
- Login e materiais devem usar a identidade Kikas ERP e a empresa **VHS Home Studio**.

## 6. Arquitetura técnica atual e decisões de tecnologia

### 6.1 Arquitetura documentada no repositório

A linha atual documentada utiliza:
- Desktop Windows: Tauri + WebView2.
- Servidor local: Node.js 24 + TypeScript nativo.
- Banco local: PostgreSQL 17.
- Interface local: arquivos estáticos servidos pelo processo Node.
- Servidor HTTP em loopback, padrão `127.0.0.1:47103`.
- PostgreSQL local, porta padrão `55473`.
- Valores monetários representados em centavos inteiros.
- Dados persistentes separados dos arquivos do aplicativo.

O fluxo atual é: aplicativo desktop inicia o processo local; Node inicializa/verifica PostgreSQL; WebView2 acessa o servidor por loopback; servidor valida sessão e perfil; banco mantém os dados operacionais.

### 6.2 Propostas que não estão aprovadas

O documento de 24/12 sugere, mas não decide:
- C#/.NET, WPF, .NET MAUI e ASP.NET.
- SQLite no computador principal.
- Tailscale/VPN para acesso remoto.
- Google Drive com backup a cada 30 minutos e no fechamento.
- Pareamento de celulares por QR Code.
- Google Maps/Waze e mapas offline.
- Fórmula específica de markup com média de três meses.

Essas opções precisam de comparação de custo, segurança, manutenção, migração, compatibilidade e reaproveitamento. Não substituir Node/TypeScript, Tauri/WebView2 ou PostgreSQL sem decisão explícita do usuário e plano de migração.

### 6.3 Conflitos a reconciliar

| Tema | Planejamento técnico anterior | Documento de 24/12 | Tratamento consolidado |
|---|---|---|---|
| Tecnologia | Node 24, TypeScript, Tauri/WebView2, PostgreSQL 17 | Propõe C#/.NET e SQLite | Preservar base atual até análise e aprovação. |
| Rede | Um computador; LAN/multi-terminal não aprovados para a fase técnica anterior | Wi-Fi local e apps Android são requisitos confirmados | Incorporar à visão do produto; especificar arquitetura e fase antes de implementar. |
| KDS | KDS remoto fora do escopo técnico anterior | KDS na cozinha e KOT impressa confirmados | Especificar dispositivos, rede, impressoras, contingência e segurança. |
| Interface | UI local servida em HTML pelo processo Node | Pede sistema Windows “sem telas HTML” | Esclarecer se significa experiência nativa, empacotamento ou proibição tecnológica; não reescrever sem decisão. |
| Fases | Estabilização e estoque primeiro | Caixa/vendas na Fase 1, apps/KDS na Fase 2, estoque na Fase 3 | Conciliar fases funcionais com gates de estabilidade obrigatórios. |
| Licença | Um computador autorizado, 180 dias offline | Apps licenciados complementares e pareamento | Definir se celulares são dispositivos complementares e como se vinculam à licença principal. |

### 6.4 Segurança e integridade obrigatórias

- Menor privilégio; separar identidade administrativa/manutenção da identidade operacional.
- Não permitir que operador use privilégios administrativos do PostgreSQL.
- Auditar autenticação, sessões, SQL dinâmico, funções de segurança e grants.
- Mutação de dados deve validar autorização e preservar invariantes.
- Search path fixo, proteção de segredos e logs sem dados sensíveis.
- Operações críticas idempotentes, identificadas por UUID, para evitar duplicidade.
- Auditoria de ações sensíveis preservada e não editável pelo operador.
- Não desativar fsync/synchronous_commit.
- Não aplicar tuning perigoso sem avaliação.
- Migrations versionadas e imutáveis, com histórico e checksums.

### 6.5 Backup, atualização e recuperação

- Backup local e cópia externa criptografada são requisitos; provedor, frequência, retenção e custódia da chave estão pendentes.
- Testar restauração em ambiente isolado e conferir os dados restaurados.
- Atualizador deve validar produto, versão, arquitetura, integridade e autenticidade.
- Fazer backup verificável antes de migrações.
- Preservar dados em atualização e desinstalação.
- Não afirmar upgrade validado sem testar instalação anterior com dados preservados.
- Rotina de backup não pode encerrar PostgreSQL que já estava ativo e não foi iniciado por ela.

## 7. Licenciamento e VHS Home Studio

### 7.1 Modelo de licença já definido

- Funcionamento offline por 180 dias após ativação.
- Renovação online.
- Vínculo a um único computador autorizado.
- Não alterar esse modelo sem autorização expressa.

### 7.2 Fluxo desejado para o cliente

1. Cliente acessa o site institucional VHS Home Studio.
2. Cria conta ou entra com usuário e senha.
3. Acessa o portal autenticado.
4. Consulta o Kikas ERP e as versões oficiais liberadas.
5. Após liberação administrativa, consulta/obtém a chave de ativação.
6. Na primeira inicialização, informa ou cola a chave e ativa.
7. O aplicativo informa status, validade e computador vinculado.
8. O cliente consulta a licença depois em Configurações > Licença.
9. O portal oferece suporte e instruções de atualização.

A chave privada de assinatura deve permanecer no servidor. Não expor chaves em páginas públicas nem armazená-las em texto aberto no navegador.

### 7.3 Escopo institucional

- Página institucional da VHS Home Studio.
- Página de apresentação do Kikas ERP.
- Cadastro e login de clientes.
- Portal autenticado.
- Central de downloads e versões oficiais.
- Central de licenças e chaves de ativação.
- Painel administrativo interno separado do portal de clientes.
- Suporte.

Site e ativação precisam estar prontos antes da primeira distribuição. Publicação e deploy exigem autorização expressa.

## 8. Plano de fases consolidado

A sequência abaixo organiza a visão funcional mais recente. Os gates técnicos de estabilização são transversais e não podem ser ignorados.

| Fase | Entrega | Condição de avanço |
|---|---|---|
| 0 — Especificação e fundação | Documento mestre, licença, arquitetura, segurança, contratos e critérios de aceite | Aprovação do usuário antes de codificar mudanças estruturais. |
| 1 — Operação central | Usuários, permissões, catálogo/cardápio, caixa, vendas, pagamentos, contas a receber a prazo, comanda impressa e backup | Fluxos completos testados; regras de crédito e hardware definidas. |
| 2 — Salão e cozinha | Aplicativo garçom, KDS, impressão de KOT e cancelamento/autorização | Rede, dispositivos, impressoras, alçadas e contingência especificados. |
| 3 — Compras e estoque | Fornecedores, compras/XML, insumos, revenda, movimentos e fichas técnicas | Contrato de dados, conversões, idempotência, auditoria e testes aprovados. |
| 4 — Gestão financeira | Despesas, custos, markup, relatórios e indicadores | Regras contábeis e formação de preço aprovadas. |
| 5 — Delivery e canais digitais | Aplicativo entregador, localização/GPS, operação móvel offline e cardápio digital | Segurança, geolocalização, contingência e fluxo de pedidos aprovados. |
| Comercial — pré-distribuição | Site VHS Home Studio, portal, licenças, downloads, suporte e administração | Instalador, ativação, atualização, backup/restauração e aceite comercial aprovados. |

### 8.1 Gate técnico transversal — estabilização

Antes de ampliar o produto, concluir e evidenciar:
- Falha de instalação limpa Windows.
- Suíte integrada PostgreSQL e encerramento/limpeza de testes.
- Auditoria e correção de privilégios.
- Migrations sequenciais para bases existentes.
- Backup e restauração real.
- Atualização sobre instalação anterior preservando dados.
- Licença offline e vínculo ao computador.
- Testes funcionais de regressão.

### 8.2 Roadmap técnico existente

O roadmap da branch `correcao/banco-seguranca` organiza o trabalho em:
1. Etapa 0: estabilização da base técnica.
2. Etapa 1: contrato de dados do estoque.
3. Etapa 2: cadastro e movimentação de estoque.
4. Etapa 3: fichas técnicas e custos.
5. Etapa 4: catálogo de venda.
6. Etapa 5: cardápio digital.
7. Etapa 6: preparação da versão oficial.

A ordem funcional consolidada neste README não elimina esse roadmap. Os dois devem ser reconciliados em um backlog único após aprovação.

## 9. Estado técnico conhecido do Kikas PDV

**Último estado documental consultado:** revisão de 20/12/2026, branch `correcao/banco-seguranca`, commit-base `869c177889eab039b4c05637afe746c787b4745c`, versão declarada 0.2.4.

> **Classificação registrada: PILOTO TÉCNICO — NÃO APROVADO PARA USO COMERCIAL OU DISTRIBUIÇÃO.**

### 9.1 Implementação identificada

| Área | Estado documental |
|---|---|
| Servidor local Node/TypeScript | Implementado |
| PostgreSQL local | Implementado; segurança e ciclo de vida em auditoria |
| Login caixa/dono | Implementado; aceite de segurança pendente |
| Caixa e movimentos | Implementados; regressão completa pendente |
| Rascunhos e pedidos | Implementados; aceite completo pendente |
| Três espaços de rascunho | Implementados no fluxo atual; isolamento ainda precisa de cenários de teste |
| Produtos básicos | Cadastro básico implementado, sem estoque |
| Clientes e preparos | Implementação básica identificada; aceite pendente |
| Estoque, insumos e revenda | Não implementados na revisão |
| Fichas técnicas e custos | Não implementados na revisão |
| Catálogo completo | Não implementado na revisão |
| Cardápio digital | Não implementado na revisão |
| NFC-e/SAT | Não identificado no esquema consultado |

### 9.2 Evidência de CI registrada

Workflow **Kikas • Janela Windows**, execução #39, ID `50691886369`, associado ao commit `869c177`:
- Node.js 24.24.0: sucesso.
- `npm ci` e verificação de tipos: sucesso.
- Compilação Tauri/WebView2: sucesso.
- Instalação e teste em máquina limpa: **falha**.
- Assinatura e envio de artefato: ignorados após a falha.

Essa execução não comprova prontidão para uso. A causa da falha de instalação limpa deve ser examinada nos logs do job.

### 9.3 Bloqueios técnicos registrados

1. Diagnosticar e corrigir a instalação limpa Windows.
2. Estabilizar suíte integrada PostgreSQL, incluindo encerramento do processo e limpeza segura de diretório temporário.
3. Auditar privilégios: a aplicação ainda usa identidade administrativa e há escritas diretas em produto e operador.
4. Implementar migrations sequenciais para bases existentes.
5. Validar backup, restauração e recuperação.
6. Validar atualização sobre instalação anterior preservando dados.
7. Validar licença offline de 180 dias e vínculo a um computador.
8. Implementar módulos prioritários e executar aceite funcional.

### 9.4 PR #3 — correção do check de ativação

Registro histórico:
- Commit: `b13896d819dd42f445c52ed48cb2daa60a5a5fad`.
- Workflow de validação #23, ID `51349349648`, terminou com sucesso.
- O workflow passou a tratar explicitamente a ausência dos arquivos do Worker/testes.
- Os passos específicos de sintaxe do Worker e testes de migração foram ignorados porque os arquivos não existiam naquele commit.

Isso comprova a correção do check que falhava por arquivo ausente; não comprova execução da sintaxe do Worker nem dos testes de migração. Também havia ausência de evidência local de `npm run verificar`; a tarefa não deve ser declarada concluída sem essa verificação.

### 9.5 README operacional e PR #8

O levantamento operacional foi criado em:
- Branch: `docs/levantamento-operacional`.
- Commit: `e41d215f0d505b39d145d460897c01b62c5aeee1`.
- Arquivo: `README.operacional.md`.
- PR #8: https://github.com/matheusadmin/kikas-pdv/pull/8

No último estado registrado, a PR #8 estava aberta como draft e sem merge. Este README de construção operacional é um documento separado e não altera o estado da PR #8.

## 10. Problemas identificados no piloto que precisam ser prevenidos

- Pedido confirmado não podia ser cancelado e bloqueava fechamento.
- Expiração de sessão recarregava a tela e perdia dados digitados.
- Aplicação usava usuário administrador do banco; operador podia alterar registros.
- Produtos e preços estavam fixos no código.
- Backup manual ficava no mesmo disco.

O documento de 24/12 informou que os testes do piloto não foram executados naquela análise. Os itens acima são achados/riscos a reproduzir, corrigir e validar com evidência.

## 11. Pendências para decisão e levantamento

| # | Pendência | Definição necessária |
|---|---|---|
| 1 | NFC-e | Decidir se entra no escopo; validar certificado e regras com contador. |
| 2 | Comercialização | Definir se o Kikas ERP será exclusivo do Kikas ou vendido a outros estabelecimentos. |
| 3 | Hardware | Inventariar computadores, celulares, tablets e impressoras; modelos, quantidades e conexões. |
| 4 | Rede | Mapear Wi-Fi, cabeamento, cobertura, telas por setor e conexões simultâneas. |
| 5 | Venda a prazo | Definir autorização, limite, vencimento, pagamentos parciais, cobrança e bloqueios. |
| 6 | Cobertura do caixa | Definir como a proprietária registra recebimentos quando assume o caixa e como Matheus confere. |
| 7 | Dados comerciais | Conferir preços, composições, unidades, conversões, perdas e dados do sistema anterior. |
| 8 | Licenciamento comercial | Definir quem libera licenças, quantidade de celulares complementares, domínio e hospedagem. |
| 9 | Compras fora do CNPJ | Validar com contador classificação como estoque/custo ou despesa. |
| 10 | Backup externo | Escolher provedor, frequência, retenção, criptografia, recuperação e custódia da chave. |
| 11 | GPS e navegação | Definir localização e comportamento quando entregador estiver sem rede móvel. |
| 12 | “Sem telas HTML” | Esclarecer se é exigência de tecnologia, empacotamento ou apenas experiência final. |
| 13 | Dispositivos móveis e licença | Definir como celulares complementares se vinculam à licença principal de um computador. |
| 14 | Propriedade e liberação | Definir responsáveis por aprovar cancelamentos, descontos, liberação de dispositivos e licenças. |

Também precisam ser confirmados: sequência real de abertura do expediente; quem autoriza abertura de delivery; cobertura do salão em equipe reduzida; associação de pagamentos recebidos fora do caixa; composição final de combos; rendimento e unidades das fichas técnicas; exportação de dados do sistema anterior; pico de pedidos por intervalo de 15 minutos.

## 12. Critérios transversais de aceite

Nenhum módulo deve ser considerado concluído apenas porque a tela existe.

Critérios obrigatórios:
1. Contrato de dados, invariantes e regras definidos antes da implementação.
2. Teste deve falhar antes da correção e passar depois, com evidência registrada.
3. Valores monetários em centavos inteiros; banco como fonte da verdade.
4. Operações críticas idempotentes e auditáveis.
5. Estoque calculado por movimentos, sem saldo manual editável.
6. Testes positivos e negativos de permissões usando as identidades reais.
7. Teste de instalação limpa e atualização sobre instalação existente.
8. Backup restaurado em ambiente isolado, com conferência dos dados.
9. Testes de perda de internet, reinício, falha de impressão e recuperação.
10. Relatório deve separar implementado, testado, não testado e pendente.
11. Só marcar **APROVADO** com evidência reproduzível dos critérios exigidos.

Formato de relatório de engenharia:
```
TAREFA: <número>
ARQUIVOS: <caminho — criado/alterado>
COMANDOS: <comando> → <saída real>
DIFF: <git diff --stat>
NÃO TESTADO: <lista>
PENDÊNCIAS: <lista ou "nenhuma">
```

Não resumir ou inventar saídas de comandos. Se a execução local não ocorreu, declarar expressamente.

## 13. Governança e limites

- Confirmar branch e estado do repositório antes de qualquer alteração.
- Não alterar `main` nem a linha `0.3.0` durante trabalho em branch candidata.
- Não fazer merge, release, tag, deploy, publicação, distribuição ou atualização de produção sem autorização expressa.
- Não modificar produção sem autorização.
- Não sobrescrever migrations existentes; criar novas versões.
- Não afirmar teste, build, instalação ou upgrade sem evidência real.
- Não tratar sugestão como decisão do usuário.
- Não usar o ZIP `kikas-pdv-v2` rejeitado como base.
- Não misturar o Kikas ERP com o projeto anterior descontinuado.
- Preferir recursos gratuitos; custos externos precisam de avaliação e aprovação.
- Não executar instaladores/scripts de ativação desconhecidos.
- Não implementar servidor LAN, multi-terminal, descoberta de dispositivos, sincronização distribuída, KDS remoto ou VPN sem especificação técnica e aprovação.
- Não trocar PostgreSQL por SQLite nem migrar para C#/.NET sem análise formal e aprovação.
- Não iniciar mudanças estruturais antes de apresentar a especificação de licenciamento e a especificação da Fase 1 (telas, regras, banco, permissões, backup e critérios de aceite) para aprovação.

## 14. Próximos passos recomendados

1. Revisar e aprovar este documento mestre como referência consolidada.
2. Produzir a especificação formal do licenciamento, preservando os 180 dias offline e o vínculo a um computador; esclarecer como os celulares complementares se relacionam com essa regra.
3. Produzir a especificação completa da Fase 1: telas, papéis, fluxos, regras, modelo de dados, permissões, auditoria, backup e critérios de aceite.
4. Definir o limite da primeira distribuição e listar explicitamente o que ficará fora dela.
5. Resolver os gates de estabilização técnica e registrar evidências.
6. Especificar Wi-Fi local, apps Android, KDS e impressoras em documentos técnicos próprios.
7. Planejar o site e portal VHS Home Studio, sem publicar ou fazer deploy antes de autorização.
8. Reconciliar este plano funcional com o backlog técnico e atualizar o estado do projeto somente após verificações reais.

## 15. Referências do projeto

- Repositório: https://github.com/matheusadmin/kikas-pdv
- Levantamento operacional: [README.operacional.md — PR #8](https://github.com/matheusadmin/kikas-pdv/blob/docs/levantamento-operacional/README.operacional.md)
- Estado técnico: `docs/ESTADO-DO-PROJETO.md`, branch `correcao/banco-seguranca`.
- Arquitetura: `docs/ARQUITETURA.md`, branch `correcao/banco-seguranca`.
- Roadmap técnico: `docs/ROADMAP.md`, branch `correcao/banco-seguranca`.
- Plano de release: `docs/PLANO-RELEASE-1.0.0.md`, branch `correcao/banco-seguranca`.
- Documento do usuário de 24/12/2026: “Kikas ERP: instruções para a IA que vai construir o projeto”.

---

**Aviso:** este arquivo consolida requisitos e registros conhecidos. Não significa que o software esteja pronto, que testes estejam aprovados, que a arquitetura nova esteja decidida ou que exista autorização para alterar código, banco, produção ou publicar qualquer versão.

**Regra de atualização:** mudanças devem registrar origem, data, decisão, responsável e impacto nos testes. Preservar o histórico; não apagar decisões anteriores sem rastreabilidade.

# Levantamento operacional — Kikas PDV

> Documento de referência funcional e operacional, consolidado a partir dos levantamentos recuperados e das decisões posteriores registradas nas conversas do projeto.
>
> **Finalidade:** orientar análise, especificação, implementação e testes do Kikas PDV com base na operação real do restaurante. Este documento não substitui a arquitetura técnica, as migrations, os contratos de API ou os critérios formais de aceite.

**Situação do documento:** consolidação operacional; existem lacunas explicitamente marcadas como pendentes.  
**Unidade de referência:** Kikas Pizzaria & Petiscaria — São Jorge do Patrocínio, Paraná.  
**Escopo atual do produto:** uma unidade, um computador autorizado, aplicação local Windows.

## 1. Objetivo e princípio de operação

O sistema deve reduzir erros, preservar o contexto dos atendimentos e tornar o trabalho previsível para caixa, gerência, salão e cozinha.

**Conceito raiz:** “Quem opera deve saber o próximo passo sem precisar que alguém explique onde clicar.”

A interface deve conduzir o operador por etapas claras, apresentar a próxima ação relevante e evitar que a alternância entre tarefas apague, envie, cobre ou cancele outro atendimento.

## 2. Contexto da operação

| Item | Levantamento |
|---|---|
| Estabelecimento | Kikas Pizzaria & Petiscaria |
| Unidades | Uma |
| Capacidade aproximada | 120 pessoas |
| Mesas | Cerca de 20 |
| Caixa | Um posto de caixa |
| Volume em dia fraco | Cerca de 12 pedidos |
| Volume em dia normal | Cerca de 18 pedidos |
| Volume em dia intenso | Cerca de 45 pedidos |
| Pico/recorde informado | Cerca de 60 pedidos |

Os volumes são estimativas operacionais informadas no levantamento, não métricas extraídas automaticamente do sistema.

## 3. Horários de funcionamento

| Dia | Horário informado |
|---|---|
| Segunda a quinta | 18h às 23h30 |
| Sexta e sábado | 17h às 00h |
| Domingo | 17h às 23h30 |

A semana operacional informada totaliza aproximadamente 42h30, sem considerar preparação e fechamento. Um turno que ultrapasse a meia-noite deve continuar vinculado ao dia/turno em que foi aberto, preservando os horários reais dos eventos.

Os horários devem ser configuráveis; não devem ser codificados como regra imutável.

## 4. Canais de atendimento e regras

### 4.1 Balcão

Atendimento rápido para itens prontos de consumo imediato, como bebidas, doces e balas. Não deve oferecer pizzas, lanches ou porções como itens de preparo nesse canal.

### 4.2 Retirada

Pedidos feitos para retirada no estabelecimento. Pode incluir lanches, pizzas, porções, pratos/completas, yakisoba, bebidas e doces.

### 4.3 Entrega

Atendimento de delivery, com registro do cliente, endereço, itens, complementos, observações e informações necessárias para expedição. O endereço deve poder ser reutilizado e atualizado no cadastro do cliente.

### 4.4 Salão / mesa

O garçom identifica a mesa e a comanda para registrar consumo. A comanda é referência de acompanhamento; o caixa é responsável pela finalização do pagamento, conforme as regras de operação definidas.

### 4.5 Formas de pagamento levantadas

- Dinheiro.
- Pix.
- Débito.
- Crédito.
- A prazo, sujeito às regras e permissões que forem formalmente definidas.

O registro de recebimento feito por entregador ou garçom não deve duplicar a baixa financeira. A finalização e conciliação seguem a autoridade do caixa/gerência.

## 5. Equipe, responsabilidades e alçadas

O levantamento original descreveu uma equipe de aproximadamente oito pessoas:

| Função operacional | Responsabilidades levantadas |
|---|---|
| Proprietária | Chapa, compras, financeiro, autorizações e conferência; pode cobrir o caixa |
| Matheus — caixa/gerência | Caixa, WhatsApp, bebidas, estoque, preços, distribuição de entregas, cobrança de mesas e fechamento |
| Garçons (dois) | Atendimento de salão; um também pode realizar entregas |
| Pizzaiolo e auxiliar | Produção de pizzas |
| Auxiliar de cozinha | Apoio à produção |
| Responsável pela fritadeira | Produção de itens fritos |

Alçadas levantadas:
- Proprietária: autorizar descontos, cancelamentos e retirada de itens já encaminhados à cozinha.
- Matheus: preços do catálogo, sangria, operação do caixa, estoque e distribuição de entregas.
- A cobertura do salão e a redistribuição de tarefas em equipes reduzidas ainda precisam de definição.

O sistema deve representar permissões por função e registrar quem executou ou autorizou ações sensíveis. Não presumir que todos os integrantes terão as mesmas permissões.

## 6. Abertura do expediente e do caixa

A proprietária costuma chegar primeiro; Matheus abre o caixa. O fundo de troco é variável e permanece na gaveta.

Fluxo operacional proposto:
1. Conferir equipe e responsáveis presentes.
2. Verificar pedidos antecipados e avisos.
3. Conferir disponibilidade de massas, queijos, sabores e demais itens críticos.
4. Conferir chapa, fritadeira e equipamentos.
5. Conferir bebidas, embalagens, molhos e sachês.
6. Preparar salão e verificar faltas.
7. Verificar sistema, impressoras e conectividade.
8. Contar o fundo de caixa e registrar o valor efetivamente contado.
9. Liberar o início do atendimento conforme a decisão operacional.

A abertura pode ocorrer com valor inicial de R$ 0,00 quando autorizado pelo fluxo do sistema. O valor de referência de fechamento anterior não substitui a contagem atual. Diferenças devem ser preservadas e explicadas, nunca corrigidas silenciosamente.

## 7. Atendimento em dupla e interrupções

Matheus alterna entre salão e WhatsApp. Quando o cliente está indeciso, pode retornar à mesa; quando o WhatsApp está livre, atende mesas e lança pedidos. Em picos, pode aumentar o prazo informado e continuar atendendo.

Quando Matheus sai para uma entrega, a proprietária pode assumir o caixa, receber dinheiro/cartão e depois repassar os comprovantes ou valores para validação. O sistema precisa permitir que a operação continue sem criar lançamentos duplicados.

Comportamento esperado:
- Preservar o rascunho e o contexto antes de trocar de tarefa.
- Permitir retomar a mesa ou conversa no ponto em que parou.
- Identificar quem registrou, recebeu, conferiu e finalizou cada pagamento.
- Não somar novamente ao caixa um valor que já foi registrado.
- Manter a trilha de auditoria das ações e correções.

**Ponto ainda pendente:** confirmar se a proprietária registra os pagamentos no sistema em tempo real ou apenas repassa os valores para Matheus lançar; também definir como cada pagamento recebido durante a ausência é associado à mesa/comanda.

## 8. Multiatendimento e carrinhos independentes

A decisão operacional mais recente é manter **três espaços ativos de atendimento**:
1. Atendimento independente 1.
2. Atendimento independente 2.
3. Carrinho registrador de balcão, destinado a operações rápidas.

Exemplo: dois atendimentos de delivery podem permanecer aguardando respostas dos clientes enquanto o caixa conclui uma venda rápida de balcão.

Regras obrigatórias:
- Cada espaço mantém itens, observações, canal e cliente próprios.
- Alternar entre espaços não pode enviar, cobrar, cancelar, limpar ou alterar outro carrinho.
- Um rascunho não pode ser confundido com pedido confirmado.
- A interface deve identificar claramente qual atendimento está ativo.
- O operador deve conseguir retomar cada atendimento sem perder o que já foi informado.

A disposição visual pode permitir janelas/abas independentes e uso em dois monitores no futuro, mas isso não autoriza implementar multi-terminal ou sincronização em rede nesta fase.

## 9. Pedidos, produção e expedição

Problemas levantados:
- Comandas impressas podem ser perdidas.
- Pizzaiolo, chapa e fritadeira podem se confundir sobre os itens.
- Garçom pode perder a referência de mesa, rodada ou itens prontos.
- Entregador pode sair sem endereço correto, molho ou sachê.
- A falta de produto pode ser descoberta somente depois que o pedido foi iniciado.

Diretrizes funcionais:
- Um identificador comum deve conectar pedido, itens e setores de produção.
- Cada setor deve visualizar apenas as tarefas pertinentes, mantendo referência comum do pedido.
- Registrar estados individuais dos itens e estado geral do pedido.
- Exibir mesa, canal, rodada, destino e responsável quando aplicável.
- Criar conferência de expedição com endereço, complementos, molhos, sachês e observações.
- Impedir confirmação de item indisponível e informar a falta antes de encaminhar à produção.
- Diferenciar claramente rascunho salvo, aguardando envio e pedido confirmado.

## 10. Delivery e endereço

O caixa/gerência distribui as entregas. A saída para entrega dura em média cerca de dez minutos, conforme estimativa do levantamento.

O cadastro do cliente deve:
- Guardar endereço de entrega reutilizável.
- Permitir substituir ou atualizar o endereço.
- Distinguir endereço cadastrado de localização compartilhada para um pedido específico.
- Exibir informações suficientes para conferência antes da saída.

O processo deve preservar o pedido e o caixa enquanto o responsável está fora. Recursos de GPS, operação offline e aplicativo móvel pertencem ao roadmap específico e não devem ser considerados implementados apenas por constarem neste levantamento.

## 11. Caixa, recebimentos e fechamento

O caixa precisa registrar:
- Fundo de abertura contado.
- Vendas por forma de pagamento.
- Entradas e retiradas de dinheiro.
- Sangrias e demais movimentos autorizados.
- Valor esperado por meio de pagamento.
- Valor efetivamente contado/conferido.
- Diferenças, justificativas e responsável.
- Histórico de turnos abertos e fechados.

Regras:
- O caixa pode ser aberto com R$ 0,00.
- Após a abertura, o fechamento deve permanecer acessível.
- O fechamento pode ser bloqueado por pendências, mas deve indicar exatamente qual pedido, rascunho ou operação precisa de revisão.
- O sistema não deve apagar o histórico de caixas anteriores ao abrir ou fechar novamente.
- Pagamentos recebidos por outra pessoa precisam ser conciliados sem duplicidade.
- A prazo só deve ser habilitado quando as regras de autorização, limite, vencimento e cobrança estiverem definidas.

### Exemplo de conferência levantado

| Movimento | Valor |
|---|---:|
| Fundo inicial | R$ 100,00 |
| Venda em dinheiro (valor da venda) | R$ 40,00 |
| Valor recebido em dinheiro | R$ 50,00 |
| Troco devolvido | R$ 10,00 |
| Venda em Pix | R$ 60,00 |
| Venda em cartão | R$ 30,00 |
| Sangria | R$ 20,00 |
| Total de vendas | R$ 130,00 |
| Dinheiro esperado na gaveta | R$ 120,00 |
| Dinheiro contado no exemplo | R$ 118,00 |
| Diferença | -R$ 2,00 |

O exemplo é ilustrativo e serve para validar a regra de caixa: a gaveta aumenta pelo valor líquido efetivamente retido em dinheiro, não pelo valor total da venda nem pelo valor recebido antes do troco.

## 12. Estoque, insumos, revenda e compras

O levantamento identificou ausência de controle confiável de inventário e descoberta tardia de faltas.

O domínio deve separar:
- **Insumos:** matérias-primas consumidas na produção.
- **Mercadorias prontas para revenda:** bebidas, doces, balas e itens comprados prontos.
- **Produtos produzidos:** itens elaborados pela cozinha, relacionados a fichas técnicas.
- **Fichas técnicas:** composição, quantidades, unidades, rendimento, perdas e custo.
- **Catálogo de venda:** itens, categorias, tamanhos, variações, adicionais e preços.
- **Cardápio digital:** apresentação do catálogo e fluxo de consulta/pedido.

Diretrizes:
- Estoque deve ser rastreável por movimentos de entrada, consumo, perda, ajuste, devolução e saída por venda.
- Saldo deve ser calculado a partir do histórico; não deve ser um número editável sem trilha.
- Cadastro de insumos não deve ser confundido com ficha técnica.
- Produtos comprados prontos para revenda não precisam de receita de produção.
- Compras devem registrar fornecedor, recebimento e documento quando aplicável.
- Sugestões de compra podem considerar saldo, consumo e pedidos em aberto, sem substituir a conferência humana.

## 13. Regras de cardápio já levantadas

Regras e decisões registradas:
- Não oferecer gorgonzola.
- Quatro queijos inclui cheddar e não inclui gorgonzola.
- Não permitir meia pizza doce com meia salgada.
- Permitir combinação de dois sabores tradicionais/especiais conforme regra aprovada; quando houver sabor especial, o preço da pizza segue o preço do sabor especial para o tamanho.
- Pepperoni e frango defumado foram tratados como tradicionais no levantamento atual.
- Filé Mignon: tamanhos M e G.
- Moda da Casa: M, G e GG.
- Camarão: M e G.
- Sabores doces citados: chocolate, brigadeiro, Romeu e Julieta.
- Combo Kikas: R$ 85,00; componentes informados: três X-saladas tradicionais, 40 salgados e batata com bacon e cheddar. A composição deve ser conferida antes de virar cadastro definitivo.
- Mini churros: meia porção R$ 18,00; inteira R$ 26,00.
- Monster: R$ 15,00.
- Molhos rosé e verde são produzidos, vendidos como adicionais, custo/preço informado de R$ 2,00 cada, em porção de meio copinho pequeno.
- Azeitona permanece; cebola roxa foi adicionada.
- Carne foi omitida da lista de insumos apresentada; coentro fresco foi excluído.

Preços e composição devem ser tratados como dados sujeitos a confirmação antes de carga definitiva. Não presumir que este documento substitui a tabela de preços vigente.

## 14. Cardápio digital e canais digitais

O cardápio digital deve derivar do catálogo único, com foco em apresentação clara e marketing, sem duplicar regras de preço ou disponibilidade.

Regras levantadas:
- Cliente pode consultar itens fora do horário de atendimento.
- Carrinho e envio de pedido ficam bloqueados fora do expediente.
- Gerente/caixa controlam a abertura e o fechamento da operação digital.
- O pedido digital deve chegar identificado e passar por revisão/aceite no caixa antes de seguir para produção.
- WhatsApp Web é ferramenta de apoio ao atendimento, não substitui o registro interno do pedido.

Exemplo de horário citado para sexta-feira: 17h às 00h para delivery e retirada. A configuração final deve ser administrável.

## 15. Problemas operacionais que o sistema deve reduzir

1. Comanda impressa perdida ou ilegível.
2. Falta de clareza sobre o que cada setor deve preparar.
3. Perda de referência de mesa, rodada ou itens prontos.
4. Entrega sem endereço ou complemento conferido.
5. Molhos, sachês e observações esquecidos.
6. Falta de produto descoberta tarde.
7. Rascunho perdido ao alternar entre WhatsApp, salão e balcão.
8. Diferença de caixa sem explicação ou fundo inicial omitido.
9. Histórico de caixa perdido ao abrir/fechar novamente.
10. Pagamento lançado em duplicidade durante cobertura do caixa.
11. Dependência de conhecimento informal para treinar novos operadores.
12. Falta de inventário, histórico de compras e indicadores de gestão.

## 16. Infraestrutura e equipamentos — dados ainda incompletos

O levantamento não confirmou integralmente:
- Modelo e quantidade de computadores, tablets e celulares.
- Impressoras disponíveis e setores atendidos por cada uma.
- Rede Wi-Fi, cabeamento, qualidade e pontos de acesso.
- Nobreak, proteção elétrica e contingência de energia.
- Telas disponíveis em cozinha, chapa, fritadeira e expedição.
- Exportação e qualidade dos dados do sistema anterior.
- Pico de pedidos por intervalo de 15 minutos.
- Quantidade máxima de comandas simultâneas.

Esses itens precisam ser verificados no local antes de definir dependências de hardware ou prometer integrações.

## 17. Prioridades funcionais

Ordem operacional consolidada:
1. Demonstrar um fluxo completo de pedido misto, produção, entrega/retirada e fechamento.
2. Estabilizar canais e preservar atendimentos simultâneos.
3. Melhorar conferência de pedidos, expedição e disponibilidade.
4. Implementar cadastro e movimentação de estoque.
5. Separar insumos e mercadorias prontas para revenda.
6. Implementar fichas técnicas e custos de produtos produzidos.
7. Completar catálogo, tamanhos, variações, adicionais e regras de preço.
8. Construir o cardápio digital derivado do catálogo.
9. Evoluir compras, contas, indicadores e relatórios.

A prioridade de implementação técnica vigente no roadmap do repositório começa pela estabilização da base e pelo contrato de dados do estoque. Este documento registra necessidades operacionais; não autoriza pular os gates técnicos de segurança e integridade.

## 18. Cenário de teste operacional de referência

Caso levantado: uma mesa fictícia solicita pizza, hambúrguer, batata e bebidas. O fluxo deve demonstrar:
- Registro de todos os itens na mesma referência de atendimento.
- Encaminhamento dos itens aos setores corretos.
- Estados independentes de preparo e identificação comum do pedido.
- Recuperação do pedido mesmo se houver falha de impressão.
- Alternância do caixa para atender uma retirada sem perder o atendimento da mesa.
- Uma única cobrança consolidada, sem duplicidade de pagamento ou baixa.

Caso de caixa: usar o exemplo da seção 11 para conferir fundo, recebimento, troco, Pix, cartão, sangria, valor esperado e diferença.

## 19. Pendências para validação com a operação

1. Confirmar a sequência real de abertura e quem autoriza o início de delivery.
2. Definir quem cobre o salão quando a equipe está reduzida.
3. Confirmar como a proprietária registra pagamentos quando assume o caixa.
4. Definir como pagamentos recebidos durante uma entrega são vinculados à mesa/pedido.
5. Confirmar regras de venda a prazo, autorização, limite e vencimento.
6. Inventariar hardware, impressoras, rede e telas por setor.
7. Medir pico de pedidos por 15 minutos e comandas simultâneas.
8. Conferir a composição e os preços atuais de todos os produtos e combos.
9. Confirmar unidades, conversões, perdas e rendimentos das fichas técnicas.
10. Validar os dados exportáveis do sistema anterior e a estratégia de migração.

## 20. Limites e uso deste documento

- Este arquivo consolida informações recuperadas de levantamentos operacionais e decisões posteriores; não é uma transcrição integral de todas as entrevistas.
- Quando há conflito, uma decisão posterior explicitamente registrada prevalece sobre uma proposta antiga, mas deve ser validada contra os documentos atuais do produto.
- Itens marcados como pendentes não devem ser tratados como requisitos fechados.
- Nenhuma regra aqui autoriza alterar licença, arquitetura, segurança, banco, preço em produção ou publicar o produto.
- O estado técnico oficial continua sendo o descrito em [docs/ESTADO-DO-PROJETO.md](docs/ESTADO-DO-PROJETO.md), e o planejamento de implementação em [docs/ROADMAP.md](docs/ROADMAP.md).

---

**Regra de atualização:** ao mudar uma regra operacional, registrar a decisão, sua origem, data e impacto nos testes. Não apagar decisões anteriores sem preservar o histórico.

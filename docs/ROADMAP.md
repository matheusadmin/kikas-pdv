# Roadmap — Kikas PDV

O roadmap prioriza a estabilidade necessária para proteger os dados e, em seguida, os módulos de gestão solicitados. Nenhuma etapa representa autorização automática de publicação.

## Etapa 0 — Estabilizar a base técnica

- [x] Corrigir o bloqueio de instalação/validação automatizada identificado no ciclo anterior e repetir a CI Windows.
- [x] Executar `npm run verificar` (typecheck + suíte integrada) no runner Windows e registrar a evidência na execução [#48](https://github.com/matheusadmin/kikas-pdv/actions/runs/51350592616).
- [x] Executar os testes automatizados de assinatura, canal, desktop, PostgreSQL, movimentos, concorrência e backup/restauração cobertos pelo workflow #48.
- [ ] Auditar autenticação, sessões, privilégios e SQL dinâmico.
- [ ] Separar credenciais administrativas e operacionais sem quebrar instalações existentes.
- [ ] Criar migrações sequenciais com histórico, checksum e estratégia de reversão/recuperação.
- [ ] Repetir backup/restauração em instalação Windows real, com cópia isolada.
- [ ] Testar atualização sobre instalação anterior com dados preservados em equipamento Windows real.
- [ ] Executar ensaio físico da instância única no computador Windows de destino.
- [ ] Validar CNG/TPM 2.0 em equipamento físico.

**Limites da evidência:** a CI #48 foi executada em runner Windows descartável. Ela não comprova uso no computador real do restaurante, upgrade de instalação existente com dados reais, TPM físico ou aprovação comercial.

**Saída:** testes automatizados da base repetíveis; validações físicas e auditoria de segurança ainda necessárias.

## Etapa 1 — Contrato de dados do estoque

- [ ] Definir cadastro de insumos.
- [ ] Definir cadastro de mercadorias prontas para revenda.
- [ ] Definir unidades de medida e conversões permitidas.
- [ ] Definir fornecedores e documento de compra, se necessário ao primeiro ciclo.
- [ ] Definir movimentos: entrada, consumo, perda, ajuste, devolução e saída por venda.
- [ ] Definir idempotência, auditoria, concorrência e invariantes.
- [ ] Criar testes de domínio antes da implementação.

**Saída:** modelo aprovado por testes, sem saldo editável manualmente.

## Etapa 2 — Cadastro e movimentação de estoque

- [ ] Implementar cadastro de insumos.
- [ ] Implementar cadastro de produtos prontos para revenda.
- [ ] Implementar entradas e saídas.
- [ ] Implementar consulta de saldo calculado e histórico.
- [ ] Garantir que venda e baixa de estoque não dupliquem movimentações.
- [ ] Testar concorrência, cancelamento, ajuste e recuperação.

**Saída:** estoque rastreável, com saldo reproduzível a partir do histórico.

## Etapa 3 — Fichas técnicas e custo

- [ ] Definir ingredientes, quantidades brutas/líquidas, unidade, perdas e rendimento.
- [ ] Implementar ficha técnica de produtos produzidos.
- [ ] Calcular custo por lote e por unidade.
- [ ] Definir atualização histórica de custo sem reescrever vendas antigas.
- [ ] Integrar produção e consumo de insumos com idempotência.
- [ ] Testar rendimento, conversões, perdas e alterações de preço de compra.

**Saída:** custo calculado e auditável.

## Etapa 4 — Catálogo de venda

- [ ] Categorias e produtos.
- [ ] Tamanhos, variações e adicionais.
- [ ] Regras de preço e composição.
- [ ] Disponibilidade por canal e horário.
- [ ] Relação com produtos de revenda e fichas técnicas.
- [ ] Testes de preço, composição e impacto no estoque.

**Saída:** catálogo único consumível pelo PDV.

## Etapa 5 — Cardápio digital

- [ ] Interface pública derivada do catálogo.
- [ ] Disponibilidade por horário operacional.
- [ ] Bloqueio de carrinho fora do expediente, mantendo consulta de itens.
- [ ] Fluxo de pedido e integração com atendimento.
- [ ] Segurança, privacidade e testes de ponta a ponta.

**Saída:** cardápio digital sem duplicar regras de produto e preço.

## Etapa 6 — Preparação da versão oficial

- [ ] Concluir os critérios do plano 1.0.0.
- [ ] Executar testes Windows limpo e atualização real.
- [ ] Validar instalação, licença, backup, restauração e recuperação.
- [ ] Revisar documentação, dependências e redistribuíveis.
- [ ] Produzir evidências, hashes e artefatos.
- [ ] Solicitar autorização expressa antes de publicar.

## Fora do escopo desta fase

Multi terminal em rede, servidor LAN, sincronização distribuída, KDS remoto, multi loja, telemetria paga, serviços pagos e emissão fiscal não devem interromper a prioridade de estoque e catálogo. A inclusão exige decisão e especificação próprias.

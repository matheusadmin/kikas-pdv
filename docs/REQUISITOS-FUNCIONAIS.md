# Requisitos funcionais — Kikas PDV

## Como interpretar este documento

- **Existente no código:** há implementação identificável, mas isso não significa aceite de ponta a ponta.
- **Parcial:** existe parte do fluxo ou uma estrutura inicial; faltam regras, integração ou validação.
- **Não implementado:** não foi identificado no escopo de código consultado.
- **Planejado:** requisito futuro aprovado como direção, ainda sem implementação.

## Caixa e autenticação

| ID | Requisito | Situação |
|---|---|---|
| RF-001 | Autenticar operador local | Existente no código; regressão e segurança pendentes |
| RF-002 | Diferenciar caixa e dono | Existente no código; outros papéis não estão disponíveis na versão consultada |
| RF-003 | Abrir turno com fundo inicial | Existente no código; aceite completo pendente |
| RF-004 | Registrar venda, sangria e reforço | Existente no código; aceite completo pendente |
| RF-005 | Fechar turno e registrar conferência | Existente no código; aceite completo pendente |
| RF-006 | Consultar histórico de turnos e movimentos | Existente no código; aceite completo pendente |
| RF-007 | Impedir mais de um turno aberto | Regra presente no esquema; teste de concorrência e recuperação pendentes |

## Atendimento e pedidos

| ID | Requisito | Situação |
|---|---|---|
| RF-010 | Manter rascunhos de atendimento | Existente no código |
| RF-011 | Manter três espaços de rascunho independentes | Estrutura presente; aceite de todos os cenários pendente |
| RF-012 | Restringir o terceiro espaço ao balcão | Validação presente no servidor |
| RF-013 | Confirmar pedido e gerar preparo por setor | Implementação existente; aceite completo pendente |
| RF-014 | Consultar pedidos, rascunhos e preparos | Implementação existente; cobertura pendente |
| RF-015 | Registrar recebimento do pedido | Implementação existente; regras de pagamento completas pendentes |
| RF-016 | Acumular várias compras em uma comanda/mesa | Não implementado |
| RF-017 | Cancelar pedido após confirmação | Não implementado |
| RF-018 | Pizza com dois sabores e regra de preço | Não implementado |
| RF-019 | Impressão por setor e painel remoto de cozinha | Não implementados |

## Produtos e catálogo

| ID | Requisito | Situação |
|---|---|---|
| RF-020 | Cadastrar produto vendável com nome, preço e setor | Existente no código |
| RF-021 | Ativar e desativar produto | Existente no código |
| RF-022 | Separar insumo de mercadoria pronta para revenda | Planejado; não implementado |
| RF-023 | Categorias, tamanhos, variações e adicionais | Planejado; catálogo completo não implementado |
| RF-024 | Regras de canal e disponibilidade de venda | Parcial; validar e formalizar antes do aceite |

## Estoque e produção

| ID | Requisito | Situação |
|---|---|---|
| RF-030 | Cadastrar insumos com unidade de medida | Planejado; não implementado |
| RF-031 | Cadastrar mercadorias prontas para revenda | Planejado; não implementado |
| RF-032 | Registrar compras e entradas | Planejado; não implementado |
| RF-033 | Registrar consumo, perdas, ajustes e saídas | Planejado; não implementado |
| RF-034 | Calcular saldo a partir de movimentações rastreáveis | Planejado; não implementado |
| RF-035 | Criar ficha técnica com quantidades, rendimento e perdas | Planejado; não implementado |
| RF-036 | Calcular custo da receita e custo unitário | Planejado; não implementado |
| RF-037 | Baixar estoque por venda ou produção sem duplicidade | Planejado; não implementado |

## Futuro

| ID | Requisito | Situação |
|---|---|---|
| RF-040 | Cardápio digital integrado ao catálogo | Futuro; não implementado |
| RF-041 | Emissão NFC-e/SAT | Não implementada |
| RF-042 | Operação multi terminal em rede | Fora do escopo atual |
| RF-043 | Aplicativos móveis de garçom/entregador | Futuro; não implementados |

## Regras de integridade para os módulos futuros

1. Valores monetários devem ser armazenados em centavos inteiros.
2. Quantidades devem usar precisão adequada à unidade de medida, sem impor três casas decimais a todos os insumos.
3. Saldo não deve ser editado diretamente: deve ser derivado de movimentos rastreáveis.
4. Cada operação de escrita deve possuir chave de idempotência e resultado recuperável.
5. Compra, consumo, perda, ajuste, produção e venda precisam de histórico auditável.
6. Ficha técnica deve separar quantidade bruta, quantidade líquida, perda, rendimento e unidade.
7. Produtos prontos para revenda não devem exigir ficha técnica de produção.
8. O catálogo de venda deve referenciar produtos e regras de preço sem se tornar o próprio estoque.
9. O cardápio digital deve consumir o catálogo; não deve duplicar cadastro e preço.
10. Migrações devem preservar dados e ter teste de instalação nova e atualização de cópia anterior.

# Decisões arquiteturais — Kikas PDV

Este registro consolida decisões de produto e engenharia já estabelecidas. Uma decisão não prova que sua implementação esteja concluída.

## DEC-001 — Manter a arquitetura local atual

**Decisão:** manter Tauri + WebView2, Node.js 24 com TypeScript nativo e PostgreSQL 17.

**Motivo:** preservar a base existente e reduzir retrabalho e risco de migração.

**Alternativas não adotadas nesta fase:** trocar o banco por SQLite ou Firebird.

## DEC-002 — Um computador autorizado

**Decisão:** o produto atual será instalado em um único computador autorizado.

**Limite:** não implementar agora operação multi terminal, servidor central, descoberta LAN ou sincronização entre máquinas.

## DEC-003 — Licença offline

**Decisão:** tolerância offline de 180 dias, com renovação pela internet, mantendo a regra de um computador autorizado.

**Estado:** política aprovada pelo produto; enforcement, recuperação e testes de troca/reinstalação ainda precisam de evidência.

## DEC-004 — Não introduzir custos sem aprovação

**Decisão:** priorizar ferramentas e distribuição gratuitas. Não adicionar assinatura Authenticode paga, SaaS, infraestrutura paga ou telemetria paga sem aprovação expressa.

**Estado:** o instalador atual não deve ser descrito como assinado por certificado Authenticode.

## DEC-005 — Dinheiro em centavos inteiros

**Decisão:** armazenar valores monetários como inteiros em centavos. Não usar ponto flutuante para cálculo financeiro.

## DEC-006 — Estoque baseado em movimentos

**Decisão:** saldo de estoque será derivado de movimentos rastreáveis. Não haverá edição livre de saldo como fonte de verdade.

**Consequência:** entradas, consumo, perdas, ajustes, devoluções e saídas precisam de histórico, autor, instante, motivo e idempotência.

## DEC-007 — Separar os conceitos de produto

**Decisão:** manter separados:
- insumos;
- mercadorias prontas para revenda;
- produtos produzidos;
- fichas técnicas;
- catálogo de venda;
- cardápio digital.

Mercadoria pronta de fornecedor não exige ficha técnica de produção. O cardápio digital deverá consumir o catálogo, sem duplicar regras e preços.

## DEC-008 — Segurança por privilégio mínimo

**Decisão:** separar identidade administrativa de manutenção e identidade operacional da aplicação. A role operacional não deve executar DDL nem escrita direta indiscriminada.

**Estado:** arquitetura-alvo documentada na auditoria PostgreSQL; implementação ainda pendente. Não aplicar grants/revokes isolados antes de converter e testar todos os chamadores.

## DEC-009 — Atualizações preservam dados

**Decisão:** atualizações devem validar integridade e compatibilidade, produzir backup verificável e ter recuperação testada. Dados e cópias devem sobreviver à remoção do aplicativo.

**Estado:** requisito obrigatório; atualização real sobre cópia de instalação existente ainda precisa de prova.

## DEC-010 — Versionamento semântico

- PATCH: correção compatível.
- MINOR: funcionalidade compatível.
- MAJOR: mudança incompatível.

Nenhum número de versão deve ser alterado apenas para fazer a documentação parecer atualizada. A versão do pacote precisa coincidir com instalador, manifesto e artefatos.

## DEC-011 — Evidência antes de aprovação

**Decisão:** separar claramente código implementado, teste executado e funcionalidade aprovada. Não declarar aprovação com base apenas em compilação, tela ou presença de código.

## DEC-012 — Liberação exige autorização

**Decisão:** não publicar release, tag, instalador, atualização automática ou merge em linha oficial sem autorização expressa.

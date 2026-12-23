# Estado do projeto — Kikas PDV

**Data da revisão documental:** 23/12/2026  
**Branch de trabalho:** `correcao/banco-seguranca` (registro preparado em PR draft `docs/registro-ci-t01`)  
**Commit validado pela CI:** `091d960d80204e79349d7ac0f24c5b032a7a4723`  
**Versão declarada em `package.json`:** `0.2.4`  
**Versão declarada em `windows/setup.nsi`:** `0.2.4`

## Classificação geral

**PILOTO TÉCNICO — NÃO APROVADO PARA USO COMERCIAL OU DISTRIBUIÇÃO.**

A documentação foi revisada com base nos arquivos da branch e nas evidências do workflow Windows #48. A CI executou testes automatizados em runner descartável; não representa ensaio físico no computador do restaurante nem aprovação comercial.

## Implementação identificada

| Área | Evidência observada | Classificação |
|---|---|---|
| Servidor local Node/TypeScript | `server.ts` | Implementado |
| PostgreSQL local | `db.ts`, `schema.sql` | Implementado; segurança e ciclo de vida ainda em auditoria |
| Login caixa/dono | rotas `/entrar`, funções SQL e tabela `operador` | Implementado; aceite de segurança pendente |
| Caixa e movimentos | `turno`, `movimento`, função `aplicar` | Implementado; regressão completa pendente |
| Rascunhos e pedidos | `rascunho`, `pedido`, função `atendimento` | Implementado; aceite completo pendente |
| Três espaços de rascunho | campo `lugar` limitado a 1–3 | Implementado no fluxo atual; cenários de isolamento pendentes |
| Produtos básicos | tabela `produto` e rota `/produto` | Implementado, sem estoque |
| Clientes e preparos | tabelas e rotas correspondentes | Implementação básica identificada; aceite pendente |
| Estoque de insumos e revenda | não identificado no esquema consultado | Não implementado |
| Fichas técnicas e custos | não identificados | Não implementados |
| Catálogo completo | apenas cadastro básico de produto | Não implementado |
| Cardápio digital | não identificado | Não implementado |
| NFC-e/SAT | não identificado | Não implementado |

## Evidência de CI no commit-base

Workflow **Kikas • Janela Windows**, execução #39, ID `50691886369`, associada ao commit `869c177`:

| Etapa | Resultado |
|---|---|
| Confirmar Node.js 24.24.0 | Sucesso |
| `npm ci` e verificação de tipos | Sucesso |
| Compilar janela Tauri com WebView2 | Sucesso |
| Instalar e testar o piloto em máquina limpa | **Falha** |
| Assinar pacote e enviar artefato | Ignorados após a falha |

A execução comprova que algumas etapas técnicas passaram e que o teste de instalação limpa falhou. Não comprova que a aplicação esteja pronta para uso. A causa específica da falha de instalação precisa ser examinada nos logs do job antes de qualquer correção ou nova aprovação.

## Evidência atualizada de CI — 23/12/2026

Workflow **Kikas • Janela Windows**, execução #48, ID `51350592616`, associada ao commit `091d960d80204e79349d7ac0f24c5b032a7a4723`:
[abrir execução #48](https://github.com/matheusadmin/kikas-pdv/actions/runs/51350592616).

| Etapa | Resultado |
|---|---|
| Node.js 24.24.0 e `npm ci` | Sucesso |
| `npm run typecheck` (job `tipos`) | Sucesso |
| `npm run verificar` (typecheck + `npm test` / `node teste.mjs`) | Sucesso |
| Testes de assinatura e canal | Sucesso |
| Testes integrados PostgreSQL, movimentos, concorrência, backup e restauração | Sucesso |
| Compilação Tauri/WebView2 | Sucesso |
| Instalação limpa e verificações da janela única | Sucesso |
| Testes desktop de instalação/atualização/recuperação | Sucesso |
| Assinatura efêmera e upload do artefato de CI | Sucesso |

Os logs mostram a execução explícita de `npm run verificar`, com typecheck e suíte integrada concluídos sem erro. O job Windows e o job de tipos terminaram com `success`. O job condicional de treinamento/publicação ficou `skipped`, como esperado para execução que não é tag. O artefato é de CI, temporário; não foi publicada release nem instalador oficial.

A execução #39 registrada abaixo é evidência histórica da falha anterior, não o estado atual dos testes automatizados. A CI #48 corrige essa lacuna no runner Windows, mas não substitui a validação física de máquina real nem comprova upgrade de uma instalação existente com dados do restaurante.

## Verificação consolidada das PRs draft #1–#5 — 23/12/2026

| PR | Execução | Resultado e limite |
|---|---|---|
| #1 | Windows #16 — [execução](https://github.com/matheusadmin/kikas-pdv/actions/runs/50617103399) | Build Tauri, instalação limpa e verificações do piloto: sucesso. |
| #2 | Ativação #10 — [execução](https://github.com/matheusadmin/kikas-pdv/actions/runs/50617887726) | Sintaxe do Worker e testes de migração/restrições SQLite: sucesso. |
| #3 | Ativação #23 — [execução](https://github.com/matheusadmin/kikas-pdv/actions/runs/51349349648) | Check sucesso; etapas específicas ignoradas porque os arquivos do Worker/testes não existem no commit. Não equivalem a testes aprovados. |
| #4 | Ativação #21 — [execução](https://github.com/matheusadmin/kikas-pdv/actions/runs/50619909994) | Sintaxe do Worker e testes das migrações/restrições SQLite: sucesso. |
| #5 | Windows #23 — [execução](https://github.com/matheusadmin/kikas-pdv/actions/runs/50620732573) | Build Tauri, compilação e teste de codificação do helper TPM/CNG, instalação limpa: sucesso. Não valida TPM físico. |

Os jobs de validação listados terminaram. As cinco PRs continuam abertas em rascunho e não foram mescladas. As validações físicas de TPM/CNG e de uso no computador real continuam pendentes.

## Situação das PRs e integração

- PRs #1, #2, #3 e #5 permanecem abertas em rascunho e o GitHub informa `mergeable=true` na última consulta.
- PR #4 permanece aberta em rascunho e o GitHub informa `mergeable=false`. A causa exata não foi determinada nesta revisão; não foi tentada integração/rebase nem merge.
- PR #7 contém este registro documental e o roadmap atualizado. Ela permanece draft, sem merge.
- Nenhuma branch de produção, release ou instalador oficial foi alterada.

## Bloqueios principais

1. Executar ensaio físico de instalação/uso no computador Windows real, sem dados de produção.
2. Ensaiar atualização sobre instalação anterior e validar preservação de dados em cópia isolada.
3. Completar a auditoria de privilégios do PostgreSQL: a aplicação ainda usa a identidade administrativa e há escritas diretas em produto e operador.
4. Implementar migrações sequenciais e testadas para bases existentes.
5. Repetir backup/restauração em cenário de instalação real e validar preservação de dados.
6. Validar política de licença de 180 dias offline e um computador autorizado.
7. Implementar e testar os módulos prioritários de estoque, insumos, revenda, fichas técnicas e catálogo.
8. Definir e executar os critérios de aceite funcional da versão inicial.

## O que esta revisão não fez

- Não executou testes no computador local do usuário.
- Não alterou banco nem dados reais.
- Não publicou release, tag, instalador oficial ou atualização; o artefato gerado foi apenas de CI e temporário.
- Não alterou `main` nem `0.3.0`.
- Não declarou aprovação de funcionalidade ou de versão.

## Critério de mudança de estado

O estado só deve mudar para **APROVADO** quando houver evidência reproduzível dos testes obrigatórios, instalação limpa, atualização sobre base existente, backup/restauração, segurança, integridade e aceite funcional. A documentação sozinha não satisfaz esses critérios.

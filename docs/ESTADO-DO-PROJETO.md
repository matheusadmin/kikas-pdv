# Estado do projeto — Kikas PDV

**Data da revisão documental:** 20/12/2026  
**Branch consultada:** `correcao/banco-seguranca`  
**Commit-base consultado:** `869c177889eab039b4c05637afe746c787b4745c`  
**Versão declarada em `package.json`:** `0.2.4`  
**Versão declarada em `windows/setup.nsi`:** `0.2.4`

## Classificação geral

<text></text>
**PILOTO TÉCNICO — NÃO APROVADO PARA USO COMERCIAL OU DISTRIBUIÇÃO.**

A documentação foi revisada com base nos arquivos da branch e no resultado do workflow associado ao commit-base. Esta é uma revisão documental e estática; não executou o aplicativo, não modificou banco e não substitui os testes funcionais.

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

## Bloqueios principais

1. Corrigir e repetir o teste de instalação limpa no Windows.
2. Diagnosticar e estabilizar a suíte integrada PostgreSQL, inclusive encerramento do processo e limpeza segura do diretório temporário.
3. Completar a auditoria de privilégios do PostgreSQL: a aplicação ainda usa a identidade administrativa e há escritas diretas em produto e operador.
4. Implementar migrações sequenciais e testadas para bases existentes.
5. Validar backup, restauração e recuperação em cenário realista.
6. Validar atualização sobre instalação anterior preservando dados.
7. Validar política de licença de 180 dias offline e um computador autorizado.
8. Implementar e testar os módulos prioritários de estoque, insumos, revenda, fichas técnicas e catálogo.
9. Definir e executar os critérios de aceite funcional da versão inicial.

## O que esta revisão não fez

- Não executou `npm test`, `npm run typecheck` nem compilação local.
- Não executou PostgreSQL nem alterou dados.
- Não gerou instalador, assinatura ou artefato.
- Não publicou release, tag ou atualização.
- Não alterou `main` nem `0.3.0`.
- Não declarou aprovação de funcionalidade ou de versão.

## Critério de mudança de estado

O estado só deve mudar para **APROVADO** quando houver evidência reproduzível dos testes obrigatórios, instalação limpa, atualização sobre base existente, backup/restauração, segurança, integridade e aceite funcional. A documentação sozinha não satisfaz esses critérios.

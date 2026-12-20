# Auditoria de acesso ao PostgreSQL — Kikas PDV

## Escopo e segurança da mudança

Auditoria estática da branch `correcao/banco-seguranca`, commit-base de referência consultado durante a tarefa. Nenhum SQL foi executado e nenhum banco de dados foi alterado. Este documento não declara permissões corrigidas nem testes aprovados.

## Situação observada

- `db.ts` inicializa o cluster com `kikas_local` e usa essa mesma identidade em `psql` e em `pg.Client`.
- `db(migrate)` executa `schema.sql` pela conexão administrativa.
- `server.ts` importa uma única função `sql`; portanto consultas e escritas da aplicação compartilham a identidade administrativa.
- `/configurar` insere operadores diretamente.
- `/produto` executa INSERT/UPDATE diretamente.
- `/operador` executa INSERT/UPDATE diretamente.
- `/pedido` usa a função `atendimento(text,jsonb)`.
- `/salvar` usa a função `aplicar(text,jsonb)`.
- As funções `atendimento` e `aplicar` estão definidas sem `SECURITY DEFINER`, sem revogação explícita de EXECUTE de PUBLIC e sem grants restritos no schema consultado.
- A autenticação consulta diretamente `operador.segredo`; uma role de aplicação com SELECT irrestrito em `operador` poderia ler hashes de senha.
- A rota `/estado` lê `produto` e `resumo`; `/fila`, `/detalhe` e `/cliente` consultam tabelas diretamente.
- O servidor usa SQL dinâmico construído em TypeScript. Valores textuais são em grande parte serializados por `lit()`/`textLit()`, mas isso não substitui a separação de privilégios no banco.

## Matriz de operações observadas

| Área | Leitura atual | Escrita atual | Controle pretendido |
|---|---|---|---|
| Inicialização | contagem de operadores | criar dois operadores iniciais | funções de configuração executáveis apenas pela role da aplicação; primeira configuração protegida contra repetição |
| Autenticação | nome, segredo, papel, ativo | nenhuma | função de autenticação/consulta mínima; nunca conceder SELECT de segredo à role da aplicação |
| Estado do PDV | produto ativo, resumo/turnos | nenhuma | SELECT restrito ou views de leitura |
| Fila e detalhe | rascunho, pedido, preparo, movimento | nenhuma | SELECT restrito aos dados necessários |
| Pedido | dados auxiliares | atendimento, confirmação, recebimento e preparo via `atendimento` | SECURITY DEFINER com validação interna, owner controlado, search_path fixo e EXECUTE concedido explicitamente |
| Caixa | resumo e histórico | abertura, venda, sangria, reforço, fechamento e conferência via `aplicar` | SECURITY DEFINER com validação interna e EXECUTE explícito |
| Produto | catálogo | criar, editar, ativar e desativar | função de gestão; sem INSERT/UPDATE direto |
| Operador | lista sem segredo | criar, redefinir senha, ativar e desativar | funções de gestão; sem INSERT/UPDATE direto |

## Arquitetura-alvo

1. `kikas_local` permanece como identidade administrativa local para inicialização, migrações e manutenção. Não deve ser usada pelas requisições do PDV.
2. `kikas_app` será uma role `LOGIN` sem superuser, createdb, createrole, replication ou bypassrls; não será dona de tabelas, sequências, schemas ou funções privilegiadas.
3. A credencial de `kikas_app` será criada uma única vez, persistida com ACL restrita no diretório de dados e não impressa em logs. A migração não pode regenerá-la a cada inicialização.
4. `db.ts` terá conexões distintas: administração para migrações/manutenção e aplicação para consultas operacionais. O servidor só receberá a conexão de aplicação.
5. A role da aplicação receberá apenas SELECT nas relações/colunas ou views estritamente necessárias e EXECUTE nas funções operacionais explicitamente autorizadas.
6. A tabela `operador` não poderá expor `segredo` à role da aplicação. A autenticação deve ser mediada por função que devolva apenas o material mínimo necessário ou, preferencialmente, valide a senha em operação controlada.
7. Toda função privilegiada usará `SECURITY DEFINER`, owner administrativo não-login quando viável, `SET search_path` fixo e qualificação explícita de objetos. EXECUTE será revogado de PUBLIC e concedido somente a `kikas_app`.
8. A role da aplicação não terá INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, CREATE ou privilégios de sequência diretos.
9. As funções de configuração, produto e operador validarão perfil, entrada, integridade e idempotência dentro do banco; não confiarão apenas na interface.
10. Migrações serão numeradas e aplicadas pelo processo administrativo antes de o servidor aceitar requisições.

## Plano de migração segura

### Fase 1 — Separar conexões sem mudar comportamento funcional
- Extrair leitura da credencial administrativa e criar credencial independente da aplicação.
- Criar/validar role `kikas_app` idempotentemente.
- Manter instalação existente e dados intactos.
- Fazer o processo de inicialização validar a conexão administrativa e a conexão de aplicação antes de abrir a porta HTTP.

### Fase 2 — Criar a API SQL privilegiada
- Migrar autenticação para função segura sem SELECT de `segredo` pela aplicação.
- Endurecer `atendimento` e `aplicar`.
- Criar funções de configuração inicial, gestão de produtos e gestão de operadores.
- Revogar privilégios implícitos de PUBLIC e aplicar grants explícitos.

### Fase 3 — Trocar os chamadores do servidor
- Substituir cada escrita SQL direta por chamada de função.
- Manter leituras necessárias com privilégios mínimos.
- Confirmar que a role usada em `server.ts` é sempre `kikas_app`.
- Garantir que nenhum script operacional ou rota HTTP obtenha a credencial administrativa.

### Fase 4 — Testes de segurança e compatibilidade
Executar em cluster PostgreSQL descartável e, separadamente, em cópia controlada de uma base anterior:
- `current_user` da conexão operacional é `kikas_app`.
- `rolsuper`, `rolcreatedb`, `rolcreaterole`, `rolreplication` e `rolbypassrls` são falsos.
- CREATE/ALTER/DROP e escrita direta em cada tabela operacional são negados.
- Leitura permitida funciona sem revelar hashes de senha.
- Funções autorizadas funcionam para caixa/dono conforme regra.
- Funções negam perfil inativo ou papel incorreto.
- Repetição idempotente não duplica pedido, movimento ou operador.
- Instalação nova e atualização preservam operadores, turnos, movimentos, pedidos, recibos, catálogo e sequência.
- Reinício do aplicativo não troca nem perde a credencial da role operacional.

## Bloqueios que impedem implementação segura imediata

- A credencial de aplicação precisa de ciclo de vida persistente e recuperação definido para instalações existentes.
- A primeira configuração de operadores e a autenticação dependem atualmente de leitura direta do hash de senha.
- As rotas de produto e operador têm múltiplas operações que precisam ser convertidas em funções SQL antes de revogar DML.
- O SQL atual usa funções que precisam ser endurecidas antes de conceder EXECUTE à role operacional.
- Não há PostgreSQL disponível no ambiente desta sessão para executar migrações e testes reais; por isso não será declarado aceite de banco até CI/ambiente descartável comprovar os cenários.

## Status

**AUDITORIA ESTÁTICA CONCLUÍDA — IMPLEMENTAÇÃO E TESTES PENDENTES.**

Nenhuma permissão foi alterada por esta auditoria. Não aplicar grants/revokes isoladamente antes de migrar todos os chamadores, pois isso interromperia autenticação, configuração, catálogo ou operação.

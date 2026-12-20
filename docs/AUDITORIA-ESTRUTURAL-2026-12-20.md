# Auditoria estrutural — Kikas PDV
Data: 20/12/2026

## Escopo e método

Auditoria estática do repositório `matheusadmin/kikas-pdv`, na branch de diagnóstico `auditoria/estrutura-kikas-pdv`, criada a partir do commit fixado:

`869c177889eab039b4c05637afe746c787b4745c`

Nenhum arquivo de aplicação, SQL, configuração de build ou instalador foi alterado nesta auditoria. O único artefato desta branch é este relatório. A auditoria confronta a árvore do repositório, o schema, servidor, interface, scripts de manutenção, testes e execução de CI associada ao commit-base.

A classificação usa cinco estados distintos:

- **Implementado e aprovado:** existe implementação e evidência de testes concluídos com sucesso para os critérios definidos.
- **Implementado, mas sem teste:** há implementação identificável, mas não existe evidência suficiente de teste aprovado.
- **Parcial:** há parte da funcionalidade, mas faltam componentes ou regras essenciais.
- **Ausente:** não foi encontrada implementação no commit auditado.
- **Implementado:** existe código, mas o critério de aprovação ainda não foi demonstrado; usar junto da observação da evidência disponível.

Nenhum módulo foi classificado como “implementado e aprovado” nesta auditoria, porque a execução integrada de CI do commit-base terminou com falha e não há evidência completa de aceite funcional em instalação limpa e atualização real.

## 1. Base técnica comprovada

| Componente | Evidência no repositório | Situação |
|---|---|---|
| Aplicativo desktop | `janela/Cargo.toml`, `janela/src/main.rs`, `janela/tauri.conf.json` | Implementado, teste de janela no CI |
| Interface | `public/index.html`, `public/caixa.js`, `public/pedidos.js` | Implementada |
| Servidor local | `server.ts`, HTTP em `127.0.0.1:47103` | Implementado |
| Runtime | Node.js 24.24.0 definido no workflow e empacotado | Implementado |
| Banco | PostgreSQL 17, cluster local e porta 55473 em `db.ts` | Implementado |
| Driver | `pg` 8.16.3 em `package.json` | Implementado |
| Instalador | NSIS em `windows/setup.nsi` e `windows/launcher.nsi` | Parcial; piloto de treinamento |
| Atualização | `canal.mjs`, `atualizar.mjs`, assinatura Ed25519 de canal | Parcial; não equivale a assinatura Authenticode |
| Versão do pacote | `package.json` declara 0.2.4; NSIS declara 0.2.4 | Diverge do README, que anuncia 0.3.0 |
| Migrações | `schema.sql` reaplicado por `db.ts` e `manutencao.mjs` | Parcial; não há runner versionado/checksum |
| Estrutura de diretórios | Não há pasta de módulos de domínio nem pasta numerada de migrations na árvore auditada | Estado real é mais simples que a arquitetura conceitual proposta |

## 2. Matriz funcional

| Módulo | Evidência concreta | Estado | Critério que falta para aprovação |
|---|---|---|---|
| Configuração inicial | `server.ts` rota `/configurar`; tabela `operador` | Implementado, mas sem teste aprovado | Testar primeira configuração, repetição, instalação existente e bloqueio de reconfiguração |
| Autenticação | `scryptSync` no servidor; funções `kikas_salt` e `kikas_validar` | Implementado; testes exercitados na CI, suíte global falhou no encerramento | Testes positivos/negativos, bloqueio, sessões e privilégios com role operacional real |
| Perfis | Banco limita papéis a `caixa` e `dono`; gestão em `/operador` | Parcial | Testar matriz completa de autorização; perfis garçom, entregador, cozinha e financeiro não existem neste schema |
| Abertura e fechamento de caixa | Tabela `turno`, função `aplicar`, view `resumo` | Implementado; sem aprovação global | Reexecutar suíte integrada e validar todos os casos em Windows |
| Venda direta de balcão | Tabela `movimento`, função `aplicar`, interface `caixa.js` | Implementado; sem aprovação global | Testar limites, troco, concorrência e persistência em instalação limpa |
| Sangria e reforço | Tipos de movimento e função `aplicar` | Implementado; sem aprovação global | Testar autorização, divergência e recuperação |
| Histórico e conferência | `movimento`, `turno`, `resumo`; rota `/detalhe` | Parcial | Relatórios e filtros gerenciais ainda não estão implementados |
| Atendimento simultâneo | `rascunho` com posições 1–3; `pedidos.js`; função `atendimento` | Implementado; testes exercitados, sem aprovação global | Testar concorrência real entre janelas e persistência após falhas abruptas |
| Canais | Validação de Balcão, Delivery, Retirada e Salão em `server.ts` | Implementado; sem aprovação global | Conferir regras finais de canal e fluxo de pagamento |
| Pedidos e preparos por setor | Tabelas `pedido` e `preparo`; função `atendimento` | Implementado; sem aprovação global | Testar fila, reabertura, cancelamento e falhas de comunicação |
| Cadastro de produtos | Tabela única `produto`; rota `/produto` | Parcial | CRUD não tem suíte específica suficiente; cadastro ainda não representa insumo, mercadoria e produzido |
| Catálogo de venda | Produtos com nome, preço, setor e ativo | Parcial | Categorias, tamanhos, variações, adicionais e vínculo com origem de estoque não existem |
| Clientes e endereços | Tabela `cliente`, rota `/cliente` e lógica em `atendimento` | Implementado; sem aprovação global | Validar duplicidade, atualização, privacidade e recuperação |
| Compras e fornecedores | Nenhuma tabela/rota/módulo correspondente | Ausente | Modelar e implementar depois da base de estoque |
| Cadastro de insumos | Nenhuma tabela/rota/módulo correspondente | Ausente | Cadastro próprio, unidades de compra/consumo e conversões |
| Mercadorias prontas para revenda | Nenhuma entidade separada | Ausente | Entidade própria e regras de entrada/baixa |
| Estoque e inventário | Nenhuma tabela de movimento/saldo de estoque | Ausente | Movimentação, inventário, rastreabilidade e custo |
| Ficha técnica | Nenhuma tabela ou módulo | Ausente | Itens, quantidades, unidade, rendimento, perdas e custo |
| Produção com baixa de insumos | `preparo` registra fila/setor, não consumo de estoque | Parcial | Separar ordem de preparo de produção e consumo real de insumos |
| Cardápio digital | Não há módulo web público de cardápio/pedido | Ausente | Depende de catálogo consolidado e regras de horário |
| Fiscal NFC-e/SAT | Não há tabelas, rotas, certificado, CSC, série ou emissor | Ausente | Levantamento fiscal e projeto próprio antes de prometer emissão |
| Pagamentos Pix/cartão/a prazo | Schema registra valor recebido em dinheiro; UI apresenta “Receber em dinheiro” | Ausente no fluxo auditado | Definir meios de pagamento e conciliação |
| Conta acumulada por mesa | Pedido individual com número de mesa; README declara ausência de conta acumulada | Ausente | Comanda/conta, transferência, divisão e fechamento |
| Cancelamento após confirmação | Não foi encontrada ação/estado de cancelamento | Ausente | Regras por perfil, estorno e auditoria |
| WhatsApp e entrega com GPS | Não há integração no código auditado | Ausente | Fora da base funcional atual |
| Relatórios avançados | View `resumo` e histórico básico | Parcial | Indicadores, filtros, custos e relatórios |
| Backup lógico | `backup.ts`, `pg_dump -Fc`, `pg_restore -l` | Implementado; sem aprovação global | Teste automatizado de restauração já existe, mas a suíte CI não concluiu com sucesso |
| Backup frio/manutenção | `manutencao.mjs` copia `base` e `acesso`, calcula SHA-256 e tenta recuperar | Parcial | Testar falha em cada etapa e restauração real de cópia em outra instalação |
| Instalação limpa | `windows/validar.ps1` testa NSIS, inicialização e login | Parcial | CI atual falha antes de chegar à etapa de instalação limpa |
| Atualização de instalação existente | Lógica em `manutencao.mjs` e `atualizar.mjs` | Parcial | Não há evidência de upgrade real preservando dados de uma instalação anterior |
| Licença de 180 dias / um computador | Não há implementação identificável neste commit | Ausente neste commit | A política aprovada é requisito do produto, mas não está comprovada no código desta branch |
| Assinatura de distribuição | Assinatura Ed25519 efêmera de manifesto no workflow; sem Authenticode | Parcial | Definir e validar assinatura final sem introduzir custo não aprovado |

## 3. Auditoria de segurança — achados comprovados

### 3.1 Identidade do PostgreSQL

- `db.ts` inicializa o cluster com o usuário `kikas_local`.
- O mesmo usuário é usado pela função `sql()` em `psql` e `pg.Client`.
- O usuário criado por `initdb --username=kikas_local` é o superusuário inicial do cluster.
- O servidor HTTP importa essa mesma função `sql()`; portanto as requisições operacionais usam a identidade administrativa.

**Risco:** a autenticação encapsulada não limita o impacto de uma falha na aplicação enquanto o servidor continuar conectado como superusuário.

### 3.2 Funções SQL

- `kikas_salt` e `kikas_validar` usam `SECURITY DEFINER`, `search_path` fixo, revogação de PUBLIC e GRANT para `kikas_local`.
- `atendimento` e `aplicar` são criadas sem `SECURITY DEFINER`, sem `SET search_path` e sem revogação explícita de EXECUTE de PUBLIC.
- A aplicação ainda executa leituras e escritas diretas em tabelas.

**Risco:** os controles adicionados à autenticação não foram estendidos às demais funções e operações.

### 3.3 Escritas diretas no servidor

- `/configurar` grava operadores diretamente.
- `/produto` executa INSERT/UPDATE em `produto`.
- `/operador` executa INSERT/UPDATE em `operador`.
- `/pedido` chama `atendimento`; `/salvar` chama `aplicar`.

**Decisão técnica:** não criar/revogar privilégios de uma role operacional antes de migrar todos esses chamadores e testar a instalação nova e a existente.

### 3.4 Senhas, sessão e API local

- O servidor usa `scryptSync` com salt aleatório de 16 bytes e saída de 32 bytes.
- A API escuta em `127.0.0.1`.
- Requisições POST exigem Origin e Content-Type específicos.
- A sessão usa token aleatório, cookie HttpOnly/SameSite=Strict e expiração de 30 minutos em memória.
- Há limite global simples de tentativas de login por janela de um minuto.

O hash atual é scrypt; a alegação do Venice de que o projeto necessariamente usa MD5/crypt não corresponde ao código auditado. Parâmetros e custo do scrypt ainda devem ser documentados e testados. Não há motivo para trocar algoritmo sem medir a configuração existente.

## 4. Dinheiro, quantidades e idempotência

- Valores persistidos no schema são majoritariamente `bigint`: preço, fundo, movimento e total.
- O servidor valida números recebidos com `Number.isSafeInteger`.
- As operações de venda recalculam preço e total no banco.
- `recibo.chave` é UUID e as funções retornam a resposta já registrada quando recebem a mesma chave e os mesmos dados.
- `rascunho.revisao` e a versão do resumo são usadas para detectar alterações concorrentes.
- Quantidades atuais são inteiros (`int`) e não suportam adequadamente unidades fracionárias de insumos.

**Conclusão:** o alerta genérico de que o projeto calcula dinheiro em ponto flutuante não descreve o armazenamento atual: o banco usa centavos inteiros. A futura camada de estoque precisará definir precisão para gramas, mililitros, unidades e conversões, sem assumir que toda quantidade seja inteira.

## 5. CI — evidência e falha atual

Execução identificada no commit-base:

- Run: `50691886369` — workflow `Kikas • Janela Windows`.
- Job `tipos`: concluído com sucesso; `npm ci` e `npm run typecheck` passaram.
- Job `piloto`: falhou.
- Node.js 24.24.0 e compilação Tauri concluíram.
- Testes de assinatura e canal simulado registraram mensagens OK.
- A suíte integrada terminou com erro durante `stop()`, ao executar `pg_ctl stop`:

```
Error: pg_ctl: directory "C:/Users/RUNNER~1/AppData/Local/Temp/kikas-1QC8C5/base" does not exist
Program "node.exe" ended with non-zero exit code: 1
Process completed with exit code 1.
```

O código de `teste.mjs` chama `stop()` no bloco `finally` e só depois remove o diretório temporário. Há chamadas anteriores de parada/reinício no próprio teste. A causa exata do diretório ausente ainda não está demonstrada. **Este log não comprova a hipótese de modo single-user** mencionada na avaliação externa; ele comprova uma falha de ciclo de vida/limpeza que precisa ser reproduzida e diagnosticada.

A suíte não pode ser declarada aprovada. A etapa de assinatura e upload do artefato foi ignorada porque o job falhou.

## 6. Inconsistências documentais e de distribuição

- `package.json`: 0.2.4.
- `windows/setup.nsi`: 0.2.4.
- `README.md`: título 0.3.0 e texto que atribui uso comercial à 0.3.0.
- O README declara que o repositório é público; os metadados do GitHub retornam visibilidade **private**.
- O README referencia `LICENCA.md`, ausente na árvore auditada.
- O README referencia `docs/fiscal-nfce.md`, também ausente.
- O instalador e a janela ainda exibem “Treinamento”.
- O README declara explicitamente que não há estoque, fiscal, impressão por setor, rede de garçons ou conta acumulada por mesa.

Essas divergências precisam ser corrigidas documentalmente quando houver decisão de versão e distribuição; não se deve simplesmente alterar a versão para 0.3.0 ou declarar uso comercial.

## 7. Lacunas priorizadas

### P0 — estabilidade e segurança da base atual

1. Reproduzir e corrigir a falha de limpeza PostgreSQL da CI, sem ocultar o erro nem ignorar falha de parada.
2. Obter CI verde no commit corrigido, incluindo suíte integrada e testes de desktop.
3. Separar conexão administrativa da conexão operacional; o servidor não deve usar superusuário.
4. Migrar as escritas diretas de produto, operador e configuração para operações SQL controladas antes de restringir DML.
5. Endurecer `atendimento` e `aplicar` com owner, privilégios e search_path explícitos.
6. Definir migração segura para instalação nova e bases existentes; não reaplicar schema inteiro como substituto de migrações versionadas.
7. Resolver divergências de versão e referências documentais sem publicar ou alterar a linha oficial.

### P1 — prioridade funcional aprovada pelo proprietário

1. Modelar fornecedores e compras.
2. Criar cadastro de insumos com unidade de compra, unidade de consumo e conversão.
3. Criar cadastro separado de mercadorias prontas para revenda.
4. Criar movimentos de estoque e inventário rastreável.
5. Criar fichas técnicas com rendimento, perdas e custo.
6. Separar catálogo de venda do cadastro/controle de estoque.
7. Integrar venda, produção e baixa de estoque com idempotência e trilha de histórico.

### P2 — depois da base operacional

- Cardápio digital.
- Integração fiscal após levantamento dos requisitos aplicáveis.
- TEF e pagamentos eletrônicos.
- Relatórios gerenciais avançados.
- Multi-terminal, aplicativos móveis e integrações externas somente se forem novamente priorizados pelo proprietário.

## 8. Decisões do projeto preservadas

Esta auditoria não altera as decisões já aprovadas:

- Node 24, TypeScript, Tauri/WebView2 e PostgreSQL 17 permanecem.
- O projeto é o Kikas PDV; não reabrir o projeto anterior.
- Instalação autorizada em um computador.
- Licença offline de 180 dias com renovação pela internet.
- Prioridade: estoque, insumos, mercadorias de revenda, fichas técnicas e catálogo de venda.
- Recursos gratuitos devem ser preferidos; nenhum serviço ou certificado pago será contratado sem autorização.
- Não publicar release, tag, instalador, atualização ou merge sem autorização expressa.
- Não alterar `main` nem `0.3.0` durante o trabalho na branch de diagnóstico.

## 9. Critério de saída da auditoria

A auditoria estrutural está concluída quando cada módulo possuir evidência de arquivo, tabela/função e teste ou ausência explícita. A auditoria de segurança permanece aberta até validar privilégios reais com roles separadas. A CI permanece bloqueada até o teste integrado encerrar com código zero e a execução completa do workflow terminar com sucesso.

**Status geral: AUDITORIA ESTÁTICA DOCUMENTADA — NÃO É ACEITE DE PRODUÇÃO.**

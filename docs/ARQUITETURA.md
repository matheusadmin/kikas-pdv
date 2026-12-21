# Arquitetura — Kikas PDV

## Arquitetura implementada na linha atual

A implementação consultada nesta revisão usa:

- **Desktop:** aplicação Windows com Tauri e WebView2.
- **Servidor local:** Node.js 24 e TypeScript nativo.
- **Banco de dados:** PostgreSQL 17 em instalação local.
- **Interface web local:** arquivos estáticos servidos pelo processo Node.
- **Persistência:** banco PostgreSQL local, separado dos arquivos do aplicativo.
- **Valores monetários:** inteiros representando centavos.

O servidor HTTP do PDV escuta em `127.0.0.1` na porta padrão `47103`. O PostgreSQL é configurado localmente na porta `55473`. Os testes de integração usam portas e diretórios temporários próprios. Esses números são detalhes da implementação atual, não uma API pública.

## Limite de implantação

O produto atual é local e direcionado a um único computador autorizado. Não há arquitetura de produção multi terminal, servidor central de rede, descoberta LAN, sincronização distribuída ou KDS remoto aprovados. Não implementar esses componentes nesta etapa.

A política de produto definida é um computador autorizado e tolerância offline de licença por 180 dias, com renovação pela internet. A aplicação integral e os cenários de recuperação dessa política ainda precisam de validação; a decisão não deve ser confundida com prova de funcionamento.

## Fluxo simplificado

1. O aplicativo desktop inicia o processo local.
2. O processo Node inicializa ou verifica o PostgreSQL local.
3. A interface desktop/WebView2 acessa o servidor por loopback.
4. O servidor valida sessão, perfil e conteúdo recebido.
5. O PostgreSQL mantém caixa, movimentos, produtos, clientes, rascunhos, pedidos e preparos.

## Banco de dados observado

O esquema atual contém, entre outros objetos:

- `loja`, `operador`, `turno`, `produto`, `movimento`, `recibo`;
- `cliente`, `rascunho`, `pedido`, `preparo`;
- view `resumo`;
- funções `kikas_salt`, `kikas_validar`, `atendimento` e `aplicar`.

O cadastro `produto` atual representa itens vendáveis com nome, preço, setor e estado ativo. Não é um cadastro de insumos, não possui saldo de estoque e não substitui ficha técnica.

O esquema está concentrado em `schema.sql`. Uma estratégia completa de migrações sequenciais numeradas, com histórico e checksum por versão, ainda é necessária antes de tratar atualização de base existente como aprovada.

## Segurança — situação e trabalho pendente

A auditoria estática identificou que o servidor usa a conexão administrativa `kikas_local` para operações de aplicação e ainda realiza escritas diretas em produto e operador. As funções de pedido e caixa também precisam de revisão de privilégios e configuração segura.

A role operacional separada `kikas_app`, com privilégio mínimo, é uma arquitetura-alvo documentada, não uma mudança concluída. Não revogar DML nem trocar credenciais sem converter todos os chamadores e testar instalação nova e atualização de cópia existente.

Controles já observados no código incluem escuta HTTP em loopback, validação de origem e tipo de conteúdo, cookies de sessão HttpOnly/SameSite, limitação de tentativas de login e hash de senha com scrypt. Esses controles não substituem uma auditoria completa de segurança.

Ver [Auditoria de acesso ao PostgreSQL](AUDITORIA-ACESSO-POSTGRESQL.md).

## Backup e atualização

O projeto possui rotinas distintas de backup lógico e cópia física/manutenção. Elas precisam ser avaliadas como fluxos separados. A existência de um arquivo de backup ou de uma verificação de integridade não comprova que a restauração operacional foi aprovada.

Toda atualização deve:
- verificar versão, integridade e autenticidade do pacote;
- impedir execução com turno aberto quando aplicável;
- preservar dados e cópias;
- realizar backup verificável antes de migrações;
- ter caminho de recuperação testado;
- não sobrescrever dados sem confirmação e evidência.

## Evolução permitida

A arquitetura deve manter fronteiras claras entre cadastro de insumos, mercadorias para revenda, fichas técnicas, catálogo de venda e futuro cardápio digital. A evolução de estoque deve começar com contratos de dados, invariantes e testes, sem trocar PostgreSQL nem introduzir infraestrutura de rede nesta fase.

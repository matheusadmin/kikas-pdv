# Plano de lançamento — Kikas PDV 1.0.0

## Objetivo

Publicar uma primeira versão oficial instalável do Kikas PDV e, a partir dela, distribuir correções e melhorias em versões identificadas. Não haverá uma linha de instaladores de homologação para uso no restaurante.

Este documento é um plano de engenharia. Sua criação não significa que a versão 1.0.0 esteja pronta, aprovada ou publicada.

## Política de versões

Adotar versionamento semântico:

- **PATCH** (ex.: 1.0.1): correções compatíveis, sem mudança intencional de funcionalidades.
- **MINOR** (ex.: 1.1.0): melhorias e funcionalidades compatíveis.
- **MAJOR** (ex.: 2.0.0): mudanças incompatíveis ou estruturais que exijam migração ou adaptação.

Toda versão publicada deve possuir changelog, identificador de commit, artefatos, hashes, evidência dos testes e instruções de atualização/recuperação.

## Regras de publicação

1. O desenvolvimento ocorre em branch de trabalho; a versão instalada não é modificada diretamente.
2. Cada mudança deve ser revisada e testada antes de integrar à linha oficial.
3. Nenhuma atualização pode apagar ou sobrescrever dados operacionais.
4. Migrações de banco devem ser versionadas, transacionais quando possível, repetíveis com segurança e compatíveis com a versão de origem declarada.
5. O atualizador deve verificar autenticidade, integridade, produto, arquitetura e versão antes de executar qualquer pacote.
6. Deve existir backup verificável e procedimento de recuperação antes de uma migração ou atualização que altere dados.
7. Falha em pré-requisito ou validação deve interromper a atualização sem iniciar uma instalação parcial.
8. Uma versão só pode ser chamada de **APROVADA** quando os testes obrigatórios tiverem sido executados e suas evidências estiverem disponíveis.
9. Não publicar release, tag, instalador ou atualização automática sem autorização expressa para a liberação.

## Bloqueios identificados na auditoria inicial

Os itens abaixo foram observados na branch de trabalho `correcao/banco-seguranca`; precisam ser reavaliados após as correções:

- O manifesto de pacote e o instalador ainda identificam o produto como treinamento, com versão 0.2.4.
- O `package.json` declara versão 0.2.4, enquanto o README descreve 0.3.0 como início de uso comercial.
- O instalador usa diretórios e registro `KikasPiloto` / `KikasTreino`.
- O servidor executa operações de escrita em tabelas de operador e produto por SQL direto.
- A conexão de aplicação usa `kikas_local`, a mesma identidade administrativa usada para inicializar o cluster PostgreSQL.
- A rotina `backup.ts` pode parar o PostgreSQL no bloco `finally`, mesmo quando o serviço já estava ativo antes da execução.
- O processo de atualização e assinatura ainda contém identificadores de piloto e precisa de revisão integral.
- O arquivo `LICENCA.md` referenciado pelo README não foi encontrado na revisão inicial.
- O fluxo de instalação, atualização, backup, restauração e reversão ainda não possui evidência suficiente para liberação oficial.

## Etapas e critérios de aceite

### Etapa A — Segurança e integridade do banco

- Separar identidade administrativa de manutenção e identidade de execução da aplicação.
- Restringir a identidade da aplicação: sem DDL e sem escrita direta não autorizada.
- Concentrar mutações em funções controladas, com privilégios mínimos e validação no banco.
- Definir migrações para instalação nova e atualização de bases existentes.
- Preservar operadores, turnos, movimentos, pedidos, recibos e histórico.
- Testar permissões negativas e positivas com as identidades reais.

**Aceite:** instalação nova e atualização de base existente aprovadas; DDL e DML direto proibidos à aplicação; operações autorizadas funcionando pelas funções previstas; histórico preservado.

### Etapa B — Backup, restauração e recuperação

- Corrigir o ciclo de vida do PostgreSQL para que uma rotina não encerre um processo que não iniciou.
- Definir política de backup local e cópia externa opcional.
- Verificar integridade do backup e realizar restauração em base isolada.
- Testar falhas durante cópia, migração e atualização.
- Documentar retenção, localização e procedimento de recuperação.

**Aceite:** backup restaurado com conferência dos dados; operação do PDV não interrompida indevidamente; recuperação demonstrada em teste.

### Etapa C — Instalação e operação no Windows

- Definir identidade, versão, diretórios, registro, atalhos e desinstalação oficiais.
- Validar pré-requisitos, inicialização, autenticação, janela, encerramento e execução única.
- Verificar permissões do diretório de dados e proteção de credenciais.
- Confirmar política de um computador autorizado e comportamento offline da licença.

**Aceite:** instalação limpa e atualização sobre versão anterior testadas em Windows x64, sem perda de dados.

### Etapa D — Atualização e distribuição

- Definir chave de assinatura de distribuição e processo seguro de custódia.
- Validar assinatura e hash do pacote antes da execução.
- Impedir downgrade e pacote de produto/arquitetura incorretos.
- Garantir atualização atômica ou recuperação segura se a instalação falhar.
- Remover rótulos, nomes e mensagens de treinamento/piloto.

**Aceite:** pacote oficial verificável; atualização válida concluída; pacote adulterado, inválido, repetido ou incompatível rejeitado.

### Etapa E — Aceite funcional

Executar os cenários funcionais documentados do projeto, incluindo autenticação e perfis, abertura, venda, atendimento simultâneo, pedidos, pagamentos, produção, fechamento, conferência, reinício, backup e restauração.

Cada cenário deve registrar: pré-condições, dados usados, passos, resultado esperado, resultado observado e evidência.

**Aceite:** todos os cenários obrigatórios da versão inicial aprovados; falhas críticas e altas resolvidas; itens fora do escopo explicitamente documentados.

### Etapa F — Liberação 1.0.0

- Congelar o commit candidato.
- Executar a suíte final em ambiente Windows limpo e em atualização sobre base existente.
- Registrar versões de Node.js, PostgreSQL, WebView2, Windows e dependências.
- Gerar instalador, manifesto, hash e assinatura.
- Conferir os artefatos baixados e instalados.
- Publicar somente após autorização expressa.

## Escopo funcional da 1.0.0

O escopo funcional definitivo ainda precisa ser confrontado com os documentos de requisitos e os cenários de aceite do projeto. Não se deve inferir que funcionalidades mencionadas no README estejam completas apenas porque aparecem na interface ou no código.

Recursos não implementados ou não validados devem ser declarados como indisponíveis na versão inicial, sem promessas implícitas.

## Situação atual

**STATUS: EM PREPARAÇÃO — NÃO LIBERADO PARA USO OFICIAL.**

Este plano não autoriza publicação, não substitui testes e não declara qualquer critério de aceite como concluído.

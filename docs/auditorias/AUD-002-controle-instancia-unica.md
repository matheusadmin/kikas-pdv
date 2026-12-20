# AUD-002 — Implementação do controle de instância única

- Projeto: Kikas PDV
- Branch: `fix/0.2.5-instancia-unica`
- Base de código: versão declarada `0.2.5`
- Escopo: exclusividade de processo no computador local.
- Estado: código incorporado à branch 0.2.5; validação automatizada Windows pendente.

## Alterações realizadas

1. Criado `instancia.mjs`, que reserva uma porta TCP exclusiva em loopback (`127.0.0.1:47102`) antes de iniciar o servidor Node, o PostgreSQL ou a janela Tauri.
2. A reserva é atômica no sistema operacional. O processo proprietário mantém o socket aberto; o sistema operacional libera a porta quando o processo termina, inclusive em encerramento abrupto.
3. Uma segunda abertura reconhece o protocolo local do Kikas, envia o comando de foco e encerra sem iniciar servidor, banco ou segunda janela.
4. O primeiro processo mantém o pedido de foco pendente caso a janela ainda esteja sendo criada e o encaminha assim que o processo Tauri estiver disponível.
5. Se a porta estiver ocupada por outro processo que não fale o protocolo Kikas, a inicialização falha de forma conservadora; não inicia uma segunda cópia.
6. O módulo foi incluído na lista de arquivos empacotados pelo teste do instalador.
7. Adicionado `teste-instancia.mjs` para cobrir instância existente, comando de foco, corrida entre duas inicializações e liberação após encerramento.
8. O teste foi incluído em `npm test` e na validação do Windows. O workflow da linha 0.2.5 foi configurado para executar a validação Windows em pushes na branch `melhoria/canal-direto` e na branch isolada `fix/0.2.5-instancia-unica`, quando os arquivos do launcher, mutex, testes, janela ou configuração mudam.

## Verificação já executada

O teste de concorrência já havia passado isoladamente em Linux na implementação anterior. Nesta integração 0.2.5, a mesma suíte será reexecutada no GitHub Actions Windows antes de considerar o aceite:
- um único processo obtém a reserva;
- a segunda abertura identifica a instância existente e solicita foco;
- duas aquisições concorrentes resultam em exatamente um proprietário;
- a porta fica disponível novamente após o encerramento do proprietário.

## O que ainda não está comprovado

- A suíte completa do projeto não foi executada nesta alteração.
- O build Tauri/Windows, o instalador NSIS e o teste de duas aberturas no Windows ainda precisam passar no GitHub Actions.
- A exclusividade vale para processos que usam o launcher oficial do Kikas. Não é um mecanismo de licença, não bloqueia cópia de dados ou inicialização manual do servidor por alguém com acesso técnico ao computador.
- A licença vinculada a um único computador, ativação, revogação e transferência continuam pendentes de serviço de autorização e gestão segura de chaves.

## Segurança operacional

A porta de coordenação escuta apenas em loopback, não na rede local. O protocolo é restrito à sinalização de foco; não transmite dados do restaurante, credenciais ou comandos de negócio. Se a porta estiver indisponível ou ocupada por serviço incompatível, o programa prefere não iniciar a permitir duas instâncias.

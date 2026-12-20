# DEC-001 — Execução em um único computador

- Projeto: Kikas PDV
- Versão-alvo: 0.2.5
- Estado: requisito aprovado; mutex local incorporado à branch 0.2.5; licença vinculada ao equipamento ainda pendente
- Base: branch `fix/0.2.5-instancia-unica`

## Decisão

O Kikas PDV poderá operar em apenas um computador autorizado por instalação. Não haverá suporte a dois terminais simultâneos nem servidor compartilhado em rede nesta etapa.

## Comportamento obrigatório

1. Uma única instância do aplicativo por computador. Uma segunda abertura deve focar a janela existente, sem iniciar outro servidor, banco ou turno.
2. A instalação deve possuir uma identidade local persistente, guardada fora da pasta substituída durante atualizações.
3. A identidade do equipamento deve ser comparada com a autorização local antes de iniciar o PDV.
4. Falha, ausência ou inconsistência da autorização deve bloquear a operação de forma segura e explicar como solicitar recuperação; nunca apagar ou inicializar outra base automaticamente.
5. Atualizações e reinstalações no mesmo equipamento devem preservar identidade, banco, dados e cópias de segurança.
6. Troca de equipamento ou defeito deve ter procedimento administrativo explícito de transferência/revogação, com cópia de segurança verificada antes da migração.
7. O modo de operação local deve continuar funcionando sem internet depois de autorizado.

## Limite técnico importante

Uma autorização totalmente offline não consegue impedir de forma absoluta que alguém copie toda a instalação e seus dados para outro computador. Para impor exclusividade real entre equipamentos, é necessário um serviço de ativação/heartbeat online ou uma transferência administrativa controlada com credencial assinada. Como a operação deve funcionar offline, a primeira ativação pode exigir internet e a autorização assinada deve ser armazenada localmente. Sem conectividade, não será possível detectar que a mesma autorização foi clonada para outro equipamento.

Política offline aprovada: licença assinada válida por 180 dias, com renovação pela internet; sem conexão, o Kikas funciona até o vencimento. Após vencer, não inicia novo turno, preserva dados e não interrompe turno já iniciado.\n\nA implementação não deve alegar proteção inviolável baseada apenas em MAC address, hostname, serial de disco ou fingerprint simples. Identificadores de hardware podem mudar e podem ser falsificados. Usar combinação estável de sinais, armazenamento protegido pelo sistema operacional e assinatura criptográfica; documentar limites e fluxo de recuperação.

## Atualizador — requisitos de segurança

- Verificar manifesto e pacote assinados por chave confiável distribuída independentemente.
- Não aceitar chave pública fornecida junto do próprio pacote.
- Baixar para área temporária, validar assinatura e versão antes de instalar.
- Exigir PDV e turno encerrados; bloquear atualização com turno aberto, rascunhos ou operações pendentes.
- Fazer backup consistente, verificar que pode ser restaurado e preservar cópias anteriores.
- Aplicar atualização de forma atômica, manter rollback e nunca executar versão antiga sobre banco migrado.
- Não remover nem substituir diretórios de dados e cópias.
- Falha em qualquer verificação deve manter a versão atual funcionando e informar o motivo sem expor segredos.

## Critérios de aceite

- Duas aberturas no mesmo computador resultam em apenas uma instância.
- Uma instalação não autorizada não abre o PDV nem modifica a base.
- Atualização no equipamento autorizado preserva identidade, dados, histórico e backups.
- Instalação sem internet após ativação continua operacional.
- Turno aberto, rascunho pendente ou recebimento incerto bloqueia atualização.
- Pacote alterado, assinatura inválida ou manifesto não confiável é rejeitado.
- Backup e rollback são demonstrados em teste.
- Recuperação/troca de equipamento é testada sem perda de dados.

## Fora de escopo nesta versão

- Acesso simultâneo por vários computadores.
- Servidor de rede local para terminais.
- Bloqueio global offline de cópias clonadas sem autoridade central.
- Publicação em produção antes dos testes no equipamento-alvo e aceite explícito.

# AUD-001 — Auditoria técnica da execução em computador único

- Projeto: Kikas PDV
- Branch auditada: `release/0.2.3-computador-unico`
- Versão declarada pelo código: `0.2.4`
- Estado: diagnóstico concluído; implementação de licença por equipamento pendente.

## 1. Estado encontrado

A branch já contém uma aplicação desktop Windows com Tauri/WebView2, servidor Node local e PostgreSQL local. O atualizador e o instalador também já existem. Portanto, não se deve reconstruir esses componentes nem substituir o fluxo atual sem necessidade.

O `package.json`, `README.md`, `janela/Cargo.toml`, `janela/tauri.conf.json`, `windows/setup.nsi` e o workflow Windows declaram a versão 0.2.4. O nome da branch e a decisão DEC-001 ainda apontam para 0.2.3. A próxima versão de trabalho deve ser definida sem retroceder a versão existente.

## 2. Controles que já existem

- O launcher tenta contatar o servidor local em `127.0.0.1:47103/mostrar` antes de abrir outra janela.
- O servidor e a janela nativa usam comunicação local; o servidor só escuta em loopback.
- A instalação/backup/manutenção tenta reservar a porta do servidor e recusa operação quando a porta está ocupada.
- O instalador verifica turno aberto, faz cópia da base e do diretório de acesso, compara hash da cópia e tenta recuperar a base em falha.
- O teste desktop verifica que uma segunda abertura não cria uma segunda janela e que a janela existente permanece visível.
- O atualizador verifica hash e assinatura Ed25519 vinculados a execução/commit de CI, baixa o instalador e exige turno fechado antes de iniciar a instalação.

## 3. Lacunas comprovadas

1. **Não há licença vinculada ao computador.** Não foi encontrado fluxo de ativação, identidade de máquina, licença assinada por autoridade externa, revogação ou transferência administrativa. Copiar instalador e dados para outro PC não é impedido pelo código atual.
2. **A exclusividade de instância não é atômica no launcher.** A checagem HTTP `/mostrar` é uma consulta antes da inicialização; duas aberturas simultâneas podem atravessar a checagem antes de o primeiro servidor começar a escutar. O teste atual cobre segunda abertura sequencial, não corrida simultânea.
3. **A reserva da porta é um controle de manutenção, não uma identidade de equipamento.** Não comprova que a instalação está no computador autorizado.
4. **A assinatura de atualização é efêmera por execução de CI.** Ela ajuda a verificar a proveniência do pacote do piloto, mas não substitui uma chave estável de ativação/licenciamento.
5. **A transferência de equipamento ainda não existe.** A cópia de segurança local e a recuperação do instalador não constituem revogação do equipamento antigo nem autorização do novo.

## 4. Dependência necessária para licença real

A exigência de bloquear cópias entre computadores e continuar offline depois da ativação requer uma autoridade de ativação online, ainda que a operação diária permaneça local. Essa autoridade precisa:
- registrar uma única instalação ativa por licença;
- emitir uma autorização assinada para a identidade protegida do equipamento;
- permitir revogação/transferência autenticada;
- manter a chave privada exclusivamente no serviço, nunca no aplicativo;
- permitir validação local da assinatura sem internet após a ativação.

Sem essa autoridade e sua chave privada, não é seguro criar uma licença “assinada” dentro do próprio aplicativo. Uma autorização totalmente offline também não consegue detectar que uma cópia completa foi clonada para outro computador.

## 5. Sequência de implementação

1. Corrigir a exclusividade de instância com um mutex nomeado do Windows, mantendo o comportamento de focar a janela existente. Acrescentar teste de corrida com duas inicializações simultâneas.
2. Definir e implementar o serviço de ativação, emissão, revogação e transferência, com chave privada fora do repositório e do instalador.
3. Implementar identidade local protegida pelo Windows (DPAPI) e licença assinada, persistentes fora da pasta versionada.
4. Validar a licença antes de iniciar servidor, banco ou PDV; falhas devem bloquear sem criar, apagar ou migrar dados.
5. Ligar o atualizador existente aos novos controles, preservando dados, identidade, licença, backup, verificação de pacote e rollback.
6. Testar instalação limpa, cópia para outro PC, operação offline, reinstalação, atualização, falha/rollback e transferência administrativa em Windows descartável.
7. Só então abrir PR para revisão; não publicar nem alterar `main` sem aceite.

## 6. Proteção de dados e publicação

A branch de trabalho é isolada. `main` e a versão 0.2.4 não devem ser alteradas durante esta implementação. Nenhum instalador deve ser distribuído como versão com exclusividade por computador antes de passar pelos testes acima.

# Fila de tarefas — Kikas PDV

Fila ordenada de trabalho da IA, derivada dos próximos passos de `docs/ESTADO-DO-PROJETO.md` e das pendências dos PRs draft #1 a #5. A IA pega a primeira tarefa **verde** com status `pronta`, executa somente ela e registra a evidência, conforme o `AGENTS.md`.

Status possíveis: `pronta`, `em andamento`, `bloqueada`, `aguardando decisão do Matheus`, `concluída`.

| ID | Tarefa | Faixa | Critério de pronto | Status | Origem |
| --- | --- | --- | --- | --- | --- |
| T-03 | Validar a instância única em computador Windows real (segunda abertura foca a janela existente) | amarela | Teste físico registrado com evidência (passos, resultado e data) | bloqueada | PR #1 e #3; ESTADO |
| T-04 | Testar a identidade CNG/TPM em equipamento Windows real com TPM 2.0 (provisionamento, assinatura e verificação) | amarela | Teste físico registrado com evidência, sem expor chave privada | bloqueada | PR #5; ESTADO |
| T-05 | Incluir o utilitário `kikas-dispositivo.exe` no instalador/launcher e integrar o gate de licença offline de 180 dias | amarela | Instalador gerado sem publicar, `npm run verificar` verde e CI Windows verde | bloqueada | PR #5 |
| T-06 | Validar o endurecimento da licença vinculada ao equipamento (PR #4) após a CI | amarela | CI verde e validação registrada com evidência | bloqueada | PR #4; ESTADO |
| T-07 | Ensaio de atualização e de backup/restauração em Windows real, conforme o estado do projeto | amarela | Ensaio registrado com evidência (versões de origem/destino e resultado) | bloqueada | ESTADO |
| T-08 | Decidir os itens pendentes do responsável registrados no estado do projeto | vermelha | Decisão do Matheus registrada no documento correspondente | aguardando decisão do Matheus | ESTADO |
| T-09 | Conta, credenciais e publicação da ativação em Cloudflare (Worker/D1/KV) | vermelha | "Sim" específico do Matheus para esse passo, sem registrar credencial no repositório | aguardando decisão do Matheus | PR #2; ESTADO |
| T-10 | Assinatura Authenticode do instalador | vermelha | "Sim" específico do Matheus e certificado definido por ele | aguardando decisão do Matheus | ESTADO |
| T-11 | Revisar e decidir o merge da pilha de PRs draft #1 a #5, na ordem da pilha | vermelha | "Sim" específico do Matheus para cada merge, um passo por vez | aguardando decisão do Matheus | PR #1 a #5 |
| T-12 | Decidir o destino das branches sem PR (`correcao/banco-seguranca`, `auditoria/estrutura-kikas-pdv`, `0.3.0`, `melhoria/canal-direto`) | vermelha | Decisão do Matheus registrada nesta fila | aguardando decisão do Matheus | ESTADO |

## Concluídas

### T-02 — concluída em 23/12/2026

Verificação dos checks atuais das cinco PRs draft (nenhuma foi mesclada):

| PR | Workflow / execução | Resultado observado |
|---|---|---|
| #1 | Kikas • Janela Windows, [#16](https://github.com/matheusadmin/kikas-pdv/actions/runs/50617103399) | Sucesso: build Tauri, instalação limpa, assinatura efêmera e upload do artefato de CI. |
| #2 | Validar ativação Cloudflare, [#10](https://github.com/matheusadmin/kikas-pdv/actions/runs/50617887726) | Sucesso: sintaxe do Worker e restrições/migração D1 em SQLite. |
| #3 | Validar ativação Cloudflare, [#23](https://github.com/matheusadmin/kikas-pdv/actions/runs/51349349648) | Check concluído com sucesso; etapas de sintaxe/migração foram ignoradas porque os arquivos do Worker/testes não existem no commit. Causa registrada; não considerar esses testes executados. |
| #4 | Validar ativação Cloudflare, [#21](https://github.com/matheusadmin/kikas-pdv/actions/runs/50619909994) | Sucesso: sintaxe do Worker e testes das migrações/restrições SQLite. |
| #5 | Kikas • Janela Windows, [#23](https://github.com/matheusadmin/kikas-pdv/actions/runs/50620732573) | Sucesso: build Tauri, compilação e teste de codificação do helper TPM/CNG, instalação limpa. Não comprova TPM físico. |

Os cinco workflows terminaram. Os jobs condicionais de treinamento/publicação foram ignorados quando aplicável; nenhum artefato foi publicado como release. PRs #1–#5 permanecem draft e sem merge. Validação física de TPM permanece na T-04; conflitos/integração e decisões de merge não foram autorizados.

### T-01 — concluída em 23/12/2026

- Correção do check do PR #3: commit [b13896d](https://github.com/matheusadmin/kikas-pdv/commit/b13896d819dd42f445c52ed48cb2daa60a5a5fad). Check PR #3 verde na execução #23; validação específica do Worker foi corretamente ignorada porque os arquivos não existiam naquele commit.
- Inclusão de `npm run verificar` na rotina Windows: commit [091d960](https://github.com/matheusadmin/kikas-pdv/commit/091d960d80204e79349d7ac0f24c5b032a7a4723).
- Evidência de execução: [workflow Windows #48](https://github.com/matheusadmin/kikas-pdv/actions/runs/51350592616), conclusão `success`, associado ao commit `091d960d80204e79349d7ac0f24c5b032a7a4723`.
- Comandos observados nos logs: `npm ci`; `npm run verificar` (executou `npm run typecheck` e `npm test` / `node teste.mjs`); `node teste-assinatura.mjs`; `node teste-canal.mjs`; `node teste-desktop.mjs`.
- Resultado: typecheck, suíte integrada PostgreSQL, testes de assinatura/canal, build Tauri, instalação limpa e verificações da janela única passaram no runner Windows.
- Limite da evidência: não valida instalação/atualização no computador real do restaurante, nem substitui os ensaios físicos das tarefas amarelas.



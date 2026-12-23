# Fila de tarefas — Kikas PDV

Fila ordenada de trabalho da IA, derivada dos próximos passos de `docs/ESTADO-DO-PROJETO.md` e das pendências dos PRs draft #1 a #5. A IA pega a primeira tarefa **verde** com status `pronta`, executa somente ela e registra a evidência, conforme o `AGENTS.md`.

Status possíveis: `pronta`, `em andamento`, `bloqueada`, `aguardando decisão do Matheus`, `concluída`.

| ID | Tarefa | Faixa | Critério de pronto | Status | Origem |
| --- | --- | --- | --- | --- | --- |
| T-01 | Investigar e corrigir o check que está falhando (0/1) no PR #3 (instância única 0.2.5) | verde | Check do PR #3 verde, com comando e resultado registrados nesta fila | pronta | PR #3 |
| T-02 | Concluir a CI Windows dos PRs draft #1 a #5 e registrar o resultado de cada um | verde | Todos os checks dos PRs #1 a #5 concluídos e registrados, ou falha com causa identificada | bloqueada | PR #1 a #5; ESTADO |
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

_Nenhuma ainda. Ao concluir, mover o item para cá com status, data, PR/commit e evidência de verificação._

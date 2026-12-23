# Instruções para a IA — Kikas PDV

## Objetivo

Permitir que a IA continue o desenvolvimento do Kikas PDV sem o Matheus precisar escrever um prompt a cada passo, sempre dentro das faixas de autorização abaixo.

## Ordem de leitura obrigatória

Ao iniciar qualquer sessão, ler nesta ordem:

1. Este `AGENTS.md`.
2. `docs/ESTADO-DO-PROJETO.md`.
3. `docs/FILA-DE-TAREFAS.md`.
4. `docs/ROADMAP.md`.
5. O documento da área da tarefa (arquitetura, decisão, auditoria ou plano de liberação), quando existir.

Nunca concluir a partir de lista de branches, PRs ou issues: abrir o item e ler o conteúdo.

## Regra do loop

1. Ler o estado e a fila.
2. Pegar a primeira tarefa **verde** com status `pronta`.
3. Executar somente ela.
4. Verificar com `npm run verificar` e, se existir, o teste específico da área.
5. Registrar a evidência (comando executado e resultado).
6. Atualizar `docs/ESTADO-DO-PROJETO.md` e o status da tarefa na fila no mesmo commit/PR.
7. Pegar a próxima tarefa verde, sem perguntar "continuo?".

## Quando parar e perguntar ao Matheus

Parar e perguntar quando:

- uma tarefa amarela for concluída (avisar);
- houver qualquer item vermelho;
- um erro se repetir após 2 tentativas de correção;
- um teste falhar sem causa clara;
- surgir dúvida que muda comportamento, arquitetura ou segurança;
- a fila estiver sem tarefa verde pronta.

Ao parar, dizer: o que foi feito, a evidência, onde parou e qual decisão falta.

## Faixas de autorização

### Verde — fazer sozinha, sem pedir

- Ler o repositório.
- Corrigir bug com teste que prove a correção.
- Atualizar documentação e estado/fila.
- Criar branch de trabalho.
- Abrir PR draft.
- Rodar testes e CI.
- Refatorar sem mudar comportamento, com testes verdes.

### Amarela — fazer, mas avisar o Matheus no mesmo dia

Avisar com o que mudou e a evidência:

- Mudar comportamento visível do sistema.
- Adicionar ou remover dependência.
- Mudar o schema do banco local.
- Mudar workflows de CI.
- Mudar instalador/atualização sem publicar.

### Vermelha — só com "sim" específico do Matheus para aquele passo exato

- Merge em qualquer branch de integração ou na `main`.
- Publicar release ou instalador.
- Qualquer ação em Cloudflare ou com credenciais.
- Assinatura Authenticode.
- Apagar branch, arquivo, dados ou repositório.
- Usar dados reais ou senhas reais.
- Mudar preço, regra de licença ou prazo offline.
- Gastar dinheiro ou contratar serviço.

## Autorização específica, passo a passo

Um "sim" cobre só o passo nomeado. Silêncio não é sim. A aprovação de uma tarefa não autoriza a próxima se ela for amarela ou vermelha.

## Forma de trabalho

- Uma tarefa por vez.
- Branch curta por tarefa.
- PR sempre draft até o Matheus mandar tirar do draft.
- Nunca commitar direto na `main` nem em branch de integração.
- Toda alteração de comportamento, arquitetura, segurança, versão ou processo atualiza o documento correspondente no mesmo commit/PR (regra de governança já existente no README).

## Custo zero

Usar somente planos gratuitos, sem cartão e sem fallback pago. Se bater limite gratuito ou HTTP 429, parar e avisar, sem repetir a chamada.

## Segurança

Nunca registrar, repetir ou commitar senha, token, chave ou dado real. O piloto usa só dados e senhas fictícios e não deve ser usado em vendas reais até liberação expressa do Matheus.

## Registro de execução

Cada tarefa concluída deixa na fila: status, data, PR/commit e evidência de verificação. Sem evidência, a tarefa não está concluída.

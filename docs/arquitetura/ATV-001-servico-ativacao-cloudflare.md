# ATV-001 — Arquitetura do serviço de ativação do Kikas

- Projeto: Kikas PDV
- Proposta: Cloudflare Workers + D1
- Branch inicial: `feature/ativacao-cloudflare`; endurecimento: `security/licenca-cng-hardening`
- Estado: desenho técnico inicial; não implantado
- Escopo: uma licença vinculada a um único computador Windows, com operação local offline.

## 1. Decisão de arquitetura

Usar um Cloudflare Worker como API pública mínima de ativação e um banco D1 para o estado das licenças e o histórico de eventos. O serviço não hospeda pedidos, clientes, caixa ou banco operacional do Kikas.

Componentes:
- Worker: valida solicitações, aplica regras de ativação e emite autorizações assinadas.
- D1: registra licenças, instalação ativa e trilha de auditoria.
- Kikas Windows: cria uma identidade criptográfica local, guarda a chave privada protegida pelo Windows e valida a licença assinada localmente.
- Chave privada ECDSA P-256 do dispositivo: CNG/TPM no Windows; somente a chave pública sai do equipamento.
- Chave Ed25519 privada do emissor: somente como secret do Worker; nunca no Git, instalador, D1 ou cliente.
- Chave pública do emissor: fixada no cliente e usada para validar a licença offline.

## 2. Fluxo proposto

1. Operador informa um código de ativação de uso único/alta entropia.
2. Kikas cria uma chave de dispositivo. Preferência: chave não exportável vinculada ao TPM por CNG; alternativa documentada: chave protegida por DPAPI, com proteção inferior contra clonagem avançada.
3. Kikas envia o código, a chave pública do dispositivo e um identificador aleatório de instalação ao Worker por HTTPS.
4. Worker calcula o hash do código, localiza a licença e tenta reservar atomicamente a única instalação ativa.
5. Se livre, Worker grava a instalação e devolve uma licença assinada contendo ID da licença, ID da instalação, fingerprint da chave pública, emissão, validade e versão do formato.
6. Kikas valida a assinatura com a chave pública embutida e verifica a correspondência com a identidade local antes de iniciar servidor, PostgreSQL ou janela.
7. A licença é armazenada fora da pasta substituída em atualizações. A operação local não consulta a nuvem a cada abertura.

## 3. Limite de segurança que precisa ficar explícito

Uma licença offline sem expiração, sem reconexão e sem hardware seguro não consegue garantir bloqueio absoluto de uma cópia clonada. Se todo o perfil/disco for clonado e a identidade privada também puder ser copiada, a cópia pode apresentar a mesma identidade. DPAPI eleva a dificuldade, mas não equivale a uma chave não exportável no TPM.

Também não existe revogação instantânea enquanto o computador estiver desconectado. A revogação/transferência passa a valer no próximo contato com o serviço. Se for exigida detecção periódica de clonagem, será necessário definir um prazo de renovação e uma janela de tolerância offline; isso reduz a liberdade de operar indefinidamente sem internet.

## 4. Política offline aprovada pelo proprietário

**Decisão confirmada em 20/12/2026: autorização local válida por 180 dias, com renovação pela internet.**

Regras:
- Cada ativação ou renovação emite uma autorização assinada com `offlineExpiresAt` igual ao instante de emissão mais 180 dias.
- O cliente pode operar offline enquanto a autorização local estiver dentro da validade.
- Quando houver internet, o Kikas deve tentar renovar de forma silenciosa, preferencialmente ao iniciar e quando faltarem 30 dias ou menos para expirar. A renovação deve exigir prova criptográfica da chave privada do computador autorizado.
- Falta de internet não bloqueia o Kikas antes do vencimento da autorização.
- Se a autorização vencer sem renovação, o Kikas não inicia uma nova sessão operacional; deve apresentar uma tela de renovação/conexão. A política de UX deve preservar dados locais e nunca apagar ou recriar o banco.
- Uma sessão/turno já iniciado não pode ser interrompido no meio por expiração. O launcher deve concluir a sessão com segurança e exigir renovação antes do próximo início.
- A renovação não muda a licença comercial nem permite ativar outro computador; apenas estende a janela offline do mesmo vínculo.
- Revogação e transferência feitas na nuvem só são percebidas pelo computador quando ele voltar a se conectar.

A validade comercial da licença (`licenses.expires_at`) continua separada da janela offline (`offlineExpiresAt`). Uma licença comercial expirada ou suspensa não pode ser renovada.

Ainda falta validar se o equipamento Windows possui TPM 2.0 disponível e habilitado, para decidir entre CNG/TPM e DPAPI como proteção da chave local.

Não criar uma política de bloqueio inesperado durante um turno. A expiração é verificada antes de iniciar uma nova sessão operacional, nunca para interromper uma sessão já aberta.

## 5. Transferência e administração

A transferência deve ser uma operação autenticada e auditada, nunca um endpoint público que aceite apenas o ID da licença. Deve exigir prova de titularidade/credencial administrativa fora do cliente e registrar motivo, operador, instalação anterior, nova instalação e data. Não liberar transferência automática pelo simples fato de o computador estar offline.

## 6. Requisitos de dados e privacidade

- Não coletar nome de usuário Windows, e-mail pessoal, MAC address, serial de disco ou localização.
- Usar UUID aleatório da instalação e fingerprint criptográfico da chave pública.
- Não registrar código de ativação em logs.
- Não armazenar chave privada no D1.
- Não incluir segredos em variáveis versionadas, Actions logs ou instalador.
- Limitar dados do D1 ao mínimo necessário e manter trilha de auditoria sem dados de operação do restaurante.

## 7. Segurança de implantação

A conta Cloudflare ainda precisa ser conectada e o ambiente criado pelo titular. Não fazer deploy até validar permissões, domínio/URL, segredos e política de transferência. Configurar ambientes separados para teste e produção; usar chaves distintas. O primeiro teste deve usar uma licença fictícia e não dados reais.

## 8. Critérios de aceite

- Uma licença não pode reservar duas instalações ativas, inclusive em ativações concorrentes.
- Repetição no mesmo dispositivo é idempotente.
- Código inválido, licença suspensa/revogada e assinatura inválida são recusados.
- Licença adulterada ou vinculada a outra chave pública não abre o PDV.
- Operação local validada sem internet durante os 180 dias de autorização.
- Renovação online autenticada gera nova licença assinada por mais 180 dias para o mesmo computador.
- Computador sem internet continua operando até o vencimento; vencido, não inicia novo turno e preserva todos os dados locais.
- Expiração durante turno não interrompe a sessão em andamento.
- Reinstalação/atualização no mesmo PC preserva identidade, banco, dados e licença.
- Transferência autenticada revoga a instalação anterior e registra auditoria.
- Teste de clonagem documenta o que TPM/DPAPI realmente impede e o que não impede.
- Falha de rede nunca apaga dados nem tenta inicializar outra base.

## 9. Sequência

1. Política offline de 180 dias aprovada; decidir e validar estratégia TPM/DPAPI.
2. Criar Worker e D1 em ambiente de teste.
3. Implementar emissão Ed25519 e reserva atômica, com nonces de uso único.
4. Implementar identidade protegida e verificação offline no Windows.
5. Integrar a checagem ao launcher antes de iniciar serviços.
6. Testar concorrência, offline, reinstalação, atualização, transferência e recuperação.
7. Revisar segurança; só então promover a produção e preparar versão distribuível.

## 10. Estado

A política de 180 dias foi aprovada e registrada. O protótipo Worker, na branch isolada de endurecimento, usa ECDSA P-256 para provar posse da chave do dispositivo e Ed25519 para assinar licenças. A migração 0002 registra hashes de nonces com unicidade, e o Worker assina o payload antes de executar as mutações D1, revalidando a validade comercial na transação. Essas alterações ainda precisam passar pelos testes automatizados e por testes de concorrência no runtime real. A integração do cliente Windows, os testes de ponta a ponta, a emissão/administração de licenças, a transferência autenticada, o rate limiting e a revisão de segurança ainda não foram implementados. Nenhum Worker foi publicado, nenhuma base D1 remota foi criada e nenhuma chave de assinatura foi gerada. A branch principal e o instalador distribuído permanecem intocados.

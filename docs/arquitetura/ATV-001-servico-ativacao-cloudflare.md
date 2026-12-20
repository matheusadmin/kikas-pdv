# ATV-001 — Arquitetura do serviço de ativação do Kikas

- Projeto: Kikas PDV
- Proposta: Cloudflare Workers + D1
- Branch: `feature/ativacao-cloudflare`
- Estado: desenho técnico inicial; não implantado
- Escopo: uma licença vinculada a um único computador Windows, com operação local offline.

## 1. Decisão de arquitetura

Usar um Cloudflare Worker como API pública mínima de ativação e um banco D1 para o estado das licenças e o histórico de eventos. O serviço não hospeda pedidos, clientes, caixa ou banco operacional do Kikas.

Componentes:
- Worker: valida solicitações, aplica regras de ativação e emite autorizações assinadas.
- D1: registra licenças, instalação ativa e trilha de auditoria.
- Kikas Windows: cria uma identidade criptográfica local, guarda a chave privada protegida pelo Windows e valida a licença assinada localmente.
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

## 4. Política que não será presumida

Antes de implementar a emissão definitiva, confirmar:
- validade da autorização local (por exemplo, 90 ou 180 dias) ou licença sem expiração;
- se a renovação periódica será obrigatória;
- como o proprietário autoriza uma transferência quando o PC antigo quebrou;
- se o equipamento Windows possui TPM 2.0 disponível e habilitado.

Não criar uma política de bloqueio inesperado durante um turno. Uma licença expirada deve impedir novo início de turno/PDV conforme regra aprovada, sem interromper nem corromper uma sessão já aberta; o comportamento exato depende da política escolhida.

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
- Operação local validada sem internet após ativação.
- Reinstalação/atualização no mesmo PC preserva identidade, banco, dados e licença.
- Transferência autenticada revoga a instalação anterior e registra auditoria.
- Teste de clonagem documenta o que TPM/DPAPI realmente impede e o que não impede.
- Falha de rede nunca apaga dados nem tenta inicializar outra base.

## 9. Sequência

1. Aprovar política de validade/renovação e estratégia TPM/DPAPI.
2. Criar Worker e D1 em ambiente de teste.
3. Implementar emissão Ed25519 e reserva atômica.
4. Implementar identidade protegida e verificação offline no Windows.
5. Integrar a checagem ao launcher antes de iniciar serviços.
6. Testar concorrência, offline, reinstalação, atualização, transferência e recuperação.
7. Revisar segurança; só então promover a produção e preparar versão distribuível.

## 10. Estado

Este documento é uma proposta técnica inicial. Nenhum Worker foi publicado, nenhuma base D1 foi criada e nenhuma chave de assinatura foi gerada. A branch principal e o instalador distribuído permanecem intocados.

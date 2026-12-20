# AUD-004 — Auditoria de segurança da licença por equipamento

- Projeto: Kikas PDV 0.2.5
- Branch de trabalho: `security/licenca-cng-hardening`
- Base: `fix/0.2.5-instancia-unica`
- Estado: auditoria estática inicial; nenhuma ativação real, publicação ou implantação.
- Escopo: vínculo de uma licença a um único Windows, chave do dispositivo, autorização offline de 180 dias e renovação.

## Resultado executivo

O protótipo Cloudflare da branch `feature/ativacao-cloudflare` ainda não pode ser conectado ao instalador. A separação entre licença comercial e janela offline está correta como conceito, mas há bloqueios de segurança e compatibilidade que precisam ser resolvidos antes de qualquer distribuição.

## Achados que bloqueiam a integração

### AUD-004-01 — Algoritmo da chave do dispositivo incompatível com o desenho CNG/TPM

O Worker atual exige uma chave pública Ed25519. O Windows CNG/TPM deve ser implementado com um algoritmo e um provedor que o Microsoft Platform Crypto Provider realmente suporte no equipamento. O caminho previsto para o protótipo Windows é ECDSA P-256 por CNG, exportando somente a chave pública e mantendo a chave privada não exportável no TPM.

A mudança exige alterar o formato JWK e a verificação de prova no Worker para EC/P-256, mantendo Ed25519 apenas para assinatura das licenças pelo emissor. Não assumir que a chave foi criada no TPM: o cliente precisa identificar e registrar o provedor efetivo. A ativação deve falhar de forma segura se o modo TPM obrigatório não estiver disponível; qualquer fallback DPAPI deve ser explicitamente identificado como nível de proteção inferior e não pode ser apresentado como TPM.

**Aceite:** teste em Windows real com TPM 2.0 habilitado; chave persistente; exportação pública; assinatura e verificação; tentativa de exportação privada recusada; reabertura do Kikas usando a mesma chave.

### AUD-004-02 — Nonce do cliente não impede replay

Os endpoints recebem um nonce aleatório criado pelo próprio cliente, mas o Worker não registra que ele já foi utilizado. Uma requisição de renovação válida capturada pode ser repetida e gerar novas licenças offline. A assinatura prova posse da chave, mas não torna a requisição de uso único.

**Correção exigida:** persistir o identificador/hash do nonce com unicidade no D1 e consumi-lo atomicamente na mesma operação que autoriza ativação ou renovação. Repetição deve retornar conflito sem emitir nova licença. Aplicar expiração e limite de tamanho; não armazenar segredos desnecessários.

**Aceite:** repetir exatamente a mesma requisição de ativação e de renovação; a primeira pode concluir e a repetição deve ser recusada, inclusive em duas solicitações concorrentes.

### AUD-004-03 — Emissão da licença ocorre depois da mutação do D1

Na ativação, o Worker grava a instalação e o evento antes de assinar a licença. Na renovação, grava último contato e evento antes de assinar. Se a assinatura falhar, o estado remoto pode mudar sem que o cliente receba a licença correspondente.

**Correção exigida:** validar e construir o payload, assinar a licença e só então executar a transação D1 que reserva/atualiza a instalação, consome o nonce e registra o evento. Se a transação não confirmar as condições esperadas, descartar a licença assinada e não entregá-la. A transação deve validar o estado atual da licença e da instalação, não depender apenas de uma leitura anterior.

**Aceite:** simular falha de configuração/assinatura e comprovar que nenhum estado de ativação ou renovação é alterado; testar duas ativações concorrentes para a mesma licença.

### AUD-004-04 — Cliente Windows ainda não verifica nem aplica a licença

O launcher atual adquire o mutex e inicia o servidor/PostgreSQL antes de existir uma verificação de licença. A licença precisa ser verificada antes da inicialização do banco e da janela. O cliente também ainda não cria uma identidade TPM/CNG, não solicita ativação, não renova, não valida localmente a assinatura do emissor e não aplica a regra de 180 dias.

**Correção exigida:** introduzir um gate no launcher, antes de iniciar o servidor. O gate deve validar assinatura Ed25519 do emissor, identificadores, fingerprint, validade comercial e janela offline; comprovar posse da chave do dispositivo em cada início; renovar silenciosamente quando houver conexão e faltarem 30 dias ou menos; e preservar a regra de não interromper turno já iniciado.

**Aceite:** licença válida/offline inicia; licença expirada impede novo turno sem apagar dados; turno em andamento não é encerrado por expiração; licença de outra instalação é recusada; falha de internet não bloqueia antes do vencimento.

## Controles complementares obrigatórios

- Proteger a chave privada do emissor somente como secret do Worker; a chave pública correspondente fica fixada no cliente.
- Não aceitar algoritmo, emissor, versão ou campos desconhecidos sem validação explícita.
- Verificar a assinatura antes de confiar em qualquer campo do payload.
- Validar relógio local com política conservadora contra retrocesso; não prometer proteção absoluta contra administrador local.
- Separar validade comercial da licença e validade offline.
- Registrar eventos sem dados de vendas, clientes, senhas ou conteúdo do banco operacional.
- Implementar transferência autenticada: revogar instalação antiga, registrar evento e só então permitir vínculo novo.
- Rate limiting e proteção contra abuso nos endpoints públicos.
- Testar concorrência e transações em D1/Workers runtime, não apenas SQLite local.
- Não colocar chave privada, código de ativação real ou credenciais em arquivos, logs, commits ou instalador.

## Plano de execução isolado

1. Corrigir contrato criptográfico do dispositivo para ECDSA P-256/CNG e manter Ed25519 para o emissor.
2. Criar migração aditiva para nonces de uso único e endurecer ativação/renovação.
3. Criar helper Windows para provisionamento e assinatura via CNG/TPM, sem exportação da chave privada.
4. Integrar o helper ao launcher sem iniciar servidor, banco ou janela antes da autorização.
5. Implementar verificação local da licença e renovação silenciosa com a política de 180 dias.
6. Criar testes de replay, concorrência, cópia para outro Windows, perda de internet, relógio, expiração e turno em andamento.
7. Revisar transferência, logs, permissões e recuperação.
8. Só depois preparar um plano de implantação Cloudflare; não criar recursos remotos sem autorização específica.

## Limites de garantia

TPM/CNG dificulta fortemente a cópia comum para outro computador, pois a chave privada não deve ser exportável. Não é uma garantia absoluta contra administrador que controla o sistema operacional, adulteração do executável, ataques físicos ou comprometimento do próprio equipamento. A janela offline de 180 dias também significa que revogação e transferência remotas só serão percebidas quando o computador voltar a se conectar.

## Estado de segurança

- `main`: intocada.
- PRs anteriores: permanecem em rascunho.
- Cloudflare: nenhum Worker/D1 criado ou publicado por esta etapa.
- Instalador distribuído: inalterado.
- Licença por equipamento: ainda não implementada nem aprovada para produção.

## Andamento técnico — 20/12/2026

A primeira rodada de endurecimento foi iniciada nesta branch:

- Worker alterado para aceitar prova de dispositivo ECDSA P-256 (JWK EC com coordenadas `x` e `y`); Ed25519 permanece exclusivo para assinatura da licença pelo emissor.
- Migração aditiva `0002_license_nonces.sql` criada para guardar hashes de nonces com chave primária única.
- Ativação e renovação agora preparam/assinam a licença antes das mutações D1 e tentam consumir o nonce na mesma operação em lote.
- Validade comercial é revalidada nas instruções de atualização D1, além da leitura inicial.
- Testes SQLite cobrem unicidade/restrição do nonce, instalação única e integridade referencial.
- O primeiro CI confirmou a sintaxe JavaScript do Worker, mas encontrou um erro no próprio teste de fixture do nonce (parâmetro SQL não fornecido). O teste foi corrigido e a segunda execução concluiu com sucesso: [GitHub Actions #50619841958](https://github.com/matheusadmin/kikas-pdv/actions/runs/50619841958).

**Ainda não aprovado:** a sintaxe do Worker e as migrações/restrições SQLite passaram no CI, mas ainda não há teste do Worker no runtime real do Cloudflare/D1, nem prova de concorrência remota. A integração CNG/TPM, a verificação local da licença e o gate no launcher ainda não foram implementados. Nenhuma licença real foi emitida.

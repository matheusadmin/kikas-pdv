# Serviço de ativação do Kikas

Este diretório contém o protótipo inicial de Worker + D1. Não implantar antes da revisão de segurança e da configuração da conta Cloudflare.

## Preparação local

1. Instalar Wrangler em ambiente de desenvolvimento isolado.
2. Criar D1 de desenvolvimento e substituir o identificador de exemplo em `wrangler.toml`.
3. Aplicar as migrações com `wrangler d1 migrations apply kikas-activation-dev --local`.
4. Gerar uma chave Ed25519 de emissor fora do repositório; guardar a chave privada como secret `LICENSE_SIGNING_PRIVATE_KEY_PKCS8_B64`.
5. Fixar a chave pública correspondente no cliente Windows antes de qualquer ativação real.

## Endpoint inicial

- `GET /health`: verificação simples de disponibilidade.
- `POST /v1/activate`: reserva uma licença para uma identidade pública de dispositivo e devolve uma licença assinada pelo emissor Ed25519 com validade offline de 180 dias.
- `POST /v1/renew`: renova a janela offline por mais 180 dias para a mesma instalação ativa, exigindo prova ECDSA P-256 da chave privada vinculada ao computador.

## Política offline aprovada

- Validade offline: **180 dias** contados da emissão/renovação.
- Renovação pela internet: silenciosa, preferencialmente ao iniciar e quando restarem 30 dias ou menos.
- Sem internet: continua operando até o vencimento da licença local.
- Após vencimento: não inicia novo turno; oferece renovação e preserva integralmente os dados. Um turno em andamento não pode ser interrompido pela expiração.
- A validade comercial da licença é independente da janela offline.

O Worker foi endurecido em branch isolada: ECDSA P-256 para prova do dispositivo, Ed25519 para assinatura das licenças, consumo único de nonce e assinatura do payload antes da mutação D1. A transação ainda precisa de testes de runtime e concorrência. O cliente Windows ainda não está integrado.

O cliente deve enviar `code`, `installationId` (UUID v4), `publicKey` (JWK Ed25519 pública), `nonce` aleatório e `proof` (assinatura Ed25519 de `SHA256(code)\ninstallationId\nSHA256(JWK canônica)\nnonce\nKIKAS-ACTIVATE-V1`). O cliente não deve enviar a chave privada.

## Não implementado ainda

- Emissão/administração segura de códigos de licença.
- Transferência/revogação administrativa autenticada.
- Rate limiting e proteção anti-abuso no edge.
- Integração do cliente Windows com renovação e verificação da janela offline.
- Integração Windows CNG/TPM ou DPAPI.
- Verificação da licença no launcher antes do banco e da janela.
- Testes automatizados de Worker, replay e concorrência no runtime D1 real.

A chave de assinatura não pode ser gerada no cliente nem commitada no Git.

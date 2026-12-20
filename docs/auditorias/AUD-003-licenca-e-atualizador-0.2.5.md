# AUD-003 — Limites de licença e canal privado na 0.2.5

- Projeto: Kikas PDV
- Versão analisada: 0.2.5
- Branch analisada: `melhoria/canal-direto`
- Branch de correção em andamento: `fix/0.2.5-instancia-unica`
- Estado: auditoria documental; bloqueios de licença permanecem pendentes.

## O que foi comprovado

1. O canal privado de distribuição consulta um manifesto assinado Ed25519 e baixa partes por HTTPS.
2. O cliente confere assinatura, tamanho e SHA-256 do instalador antes de disponibilizá-lo para instalação.
3. A primeira associação usa um convite aleatório de uso único; o servidor armazena o resumo SHA-256 do segredo local.
4. A consulta e o download precisam de internet; o PDV continua operando com a base local quando a rede está indisponível.
5. O GitHub Actions run `50437031682` concluiu com sucesso os jobs de publicação e prova Windows. O log confirma download validado do instalador 0.2.5, recusa de reutilização do convite e atualização de uma instalação 0.2.3 para 0.2.5, preservando o histórico de caixa e a venda de teste.
6. O serviço de distribuição usa o projeto Supabase `kikas-atualizacoes`; não envia vendas, cadastros, senhas ou backups do restaurante.

## Limites encontrados

1. O arquivo `canal-local` é um segredo bearer armazenado no perfil local. Quem copiar esse arquivo pode reutilizar a identidade de acesso em outro computador. O código não prova posse de uma chave TPM/CNG/DPAPI nem vincula a autorização a uma identidade de hardware.
2. O próprio README da 0.2.5 declara que o canal controla a distribuição, mas não limita instalações pelo hardware.
3. O canal de distribuição não implementa validade offline de 180 dias, renovação de licença, revogação de computador, nem bloqueio de início de turno após expiração.
4. O protótipo de ativação Cloudflare está em branch separada e não está integrado ao cliente 0.2.5; nenhum Worker/D1 foi publicado.
5. O mutex local em `instancia.mjs` impede duas instâncias do launcher no mesmo Windows, mas não impede cópia/execução em outro computador. Sua integração à 0.2.5 está sendo validada na branch de correção.
6. O instalador continua sem certificado Authenticode definitivo; a decisão vigente é manter o instalador atual e não comprar certificado neste momento.

## Decisões e critérios ainda necessários

- Manter a distribuição privada Supabase separada da autorização de licença.
- Implementar a licença de um único computador com identidade protegida no Windows, ativação/renovação online e licença assinada localmente válida por 180 dias.
- Renovar automaticamente quando houver internet, sem interromper turno já iniciado; após expiração, impedir apenas a abertura de novo turno e preservar todos os dados.
- Implementar procedimento autenticado de transferência para manutenção ou troca do equipamento.
- Testar replay, clonagem do segredo local, concorrência de ativações, falha de rede, expiração, renovação e recuperação antes de produção.

## Conclusão

A 0.2.5 comprovou o atualizador privado e a continuidade do PDV local, mas **não comprovou nem implementou a licença de uso em um único computador**. Não declarar o requisito de computador único concluído apenas com o mutex local ou com o convite de distribuição. Não publicar nem distribuir nova versão até a integração e os testes de licença serem aprovados.

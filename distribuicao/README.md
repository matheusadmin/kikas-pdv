# Atualizações privadas do Kikas para Windows

O canal do piloto usa o projeto kikas-atualizacoes em São Paulo. A loja não envia vendas, senhas, cadastros ou backups para esse projeto. O computador pode trabalhar sem internet. A consulta e o download precisam de internet.

## Primeira instalação com canal direto

Na 0.2.3 ou 0.2.4, feche o turno e use Sistema → Encerrar programa. Extraia o ZIP pessoal no computador do caixa e mantenha Kikas.ativar junto do instalador. Execute o instalador sem desinstalar a versão anterior. Entre como Matheus e confira Sistema → Atualizações. Se necessário, clique em Verificar novamente.

O primeiro pareamento usa um convite aleatório de 32 bytes em hexadecimal. O programa cria canal-local no diretório KikasPiloto e o servidor guarda apenas o resumo SHA-256 do acesso. Após verificar o manifesto, o programa remove a cópia instalada do convite. O arquivo extraído continua na pasta de origem. Não compartilhe o ZIP nem copie canal-local. O convite autoriza uma ativação do canal de leitura. Não limita instalações do programa pelo hardware.

Para trocar de computador, faça uma cópia verificada do caixa e obtenha autorização para revogar o acesso antigo antes de provisionar outro convite. Links já emitidos duram até dez minutos. Não apague dados para corrigir uma falha de consulta.

## Publicação

1. Mantenha o repositório privado. A função publicar confere o token OIDC do fluxo distribuir.yml em melhoria/canal-direto. Mudanças de ramo ou de nome exigem atualizar essa regra. Restrinja escrita no ramo a mantenedores.
2. Compile e valide a versão x64 em validar-windows.yml. Use o artefato do job piloto dentro de um dia. O canal direto independe da etapa legada de criação de release.
3. Confira a origem do artefato, o resumo do ZIP e o SHA-256 do EXE. Atualize versao, sha256, run e artefato em pacote.json somente após aprovar o instalador. O push publica antes do teste de migração. Não use um pacote experimental.
4. O publicador confere a chave pública fixada e envia partes de até 4 MiB para o bucket privado kikas-versoes. A função relê os blocos e assina o manifesto com Ed25519 usando a chave no Vault. O cliente confere o manifesto, as partes e o executável. A assinatura do manifesto não substitui Authenticode.
5. Confira o job prova. Ele usa um convite independente de laboratório com validade de 12 minutos. O teste baixa o EXE com o cliente sem GitHub CLI e verifica a atualização da 0.2.3 em Windows descartável. Para repetir apenas o teste, altere o script e use a mensagem exata «Testar apenas a entrega privada no Windows».
6. Monitore armazenamento e tráfego antes de cada publicação. Mantenha os objetos da versão ativa e da anterior e aguarde o fim de downloads antes de qualquer limpeza. A limpeza não é automática. Em caso de falha, suspenda a distribuição e publique uma versão superior corrigida. Não substitua arquivos em uso nem reduza a versão da base local.

Nunca inclua convites, chaves privadas, canal-local ou links temporários em commits, logs ou artefatos de CI. O cliente solicita confirmação para instalar e exige turno fechado.

# Canal direto do Kikas — laboratório

Este ramo ainda não publica instaladores. O ambiente de teste gera chaves descartáveis e usa uma cópia da 0.2.4 como massa de teste. Não reutilize as chaves do teste.

## Contrato de entrega

O cliente recebe na instalação inicial a URL HTTPS, a chave pública Ed25519 em SPKI base64url e a autorização de leitura de 32 bytes aleatórios em hexadecimal. O arquivo local distribuicao.json usa os campos url, publica e acesso. Não incluir a autorização no repositório, nos logs, em pacote compartilhado ou no manifesto. Ela dá acesso apenas à leitura de versões e não constitui licença de uso ou bloqueio por máquina. O pareamento definitivo do caixa e o empacotamento dessa configuração ainda estão pendentes.

O servidor mantém somente o resumo SHA-256 da autorização em KIKAS_LEITURA_SHA256. Uma função de leitura com autenticação própria atende POST e entrega URLs temporárias de dez minutos para objetos do bucket privado kikas-versoes. Proibir acesso anônimo direto ao bucket. Não usar nele backups nem dados operacionais. A chave de administração fica apenas no servidor. Revogar o acesso trocando o resumo e provisionando uma nova autorização, considerando os links ainda vigentes.

A publicação deve usar windows/partes.mjs com a chave de assinatura do responsável pela distribuição, mantida fora do servidor de leitura. Conferir o hash do instalador aprovado, enviar partes numeradas a partir de zero para piloto/<hash>/ e conferir cada uma antes de substituir piloto/manifesto.json por último. Não sobrescrever uma parte publicada. Manter a distribuição anterior durante downloads em andamento. O cliente aceita apenas pacotes assinados pela chave configurada, de versão superior, com tamanho e hash válidos. A assinatura do manifesto não substitui Authenticode.

## Verificação

Execute node teste-canal.mjs e node distribuicao/teste.mjs. O fluxo testar-direto.yml executa também HTTPS local no Windows, sem acesso do atualizador ao GitHub CLI. A etapa de preparação baixa o arquivo de referência privado pelo GitHub Actions antes de isolar o cliente. O teste com Storage é simulado. A publicação real depende do serviço, provisionamento e teste de instalação em máquina limpa.

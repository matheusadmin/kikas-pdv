# Kikas • Caixa local 0.2.5

Piloto para treinamento em um computador. Use somente dados e senhas fictícios. Não use em vendas reais. Sem emissão fiscal, integração com máquinas, impressora de cozinha, rede de garçons ou estoque. Preços simulados. Sem IA ou SaaS.

## Instalador Windows x64

Kikas-Setup-0.2.5.exe é o piloto de treinamento. Inclui Node.js 24.24.0 e PostgreSQL 17.12 empacotado por embedded-postgres. Requer Windows de 64 bits com as bibliotecas Microsoft Visual C++ x64 e o Microsoft Edge WebView2 Runtime. O instalador ainda não tem certificado Authenticode. Não desative proteções do Windows. Valide primeiro em ambiente de testes.

Use uma conta comum. Se já instalou a versão 0.2.0, 0.2.1 ou 0.2.2, feche o turno, faça a cópia e pare a versão anterior antes de prosseguir. Não volte a executar a versão antiga sobre a base atualizada. A instalação usa %LOCALAPPDATA%/KikasPiloto/app-0.2.5. Dados e cópias ficam separados em dados e copias. Não envie essas pastas para o GitHub. Cada cópia inclui o acesso ao banco e exige armazenamento restrito.

Use o atalho Kikas - Treinamento. A janela própria do Kikas abre com login compacto e maximiza após entrar. Use F11 para alternar a tela cheia. Feche pelo X ou pelo menu Sistema → Encerrar programa. O X tenta salvar o rascunho ativo. O turno continua aberto se não tiver sido fechado. Para retornar à janela minimizada, abra o mesmo atalho novamente. Use Cópia de segurança no menu Iniciar com o programa encerrado. A cópia física fica no mesmo disco. Guarde uma segunda cópia protegida em outro dispositivo. A desinstalação pelo Windows mantém a base e as cópias.

## Atualizações pelo canal privado

A primeira instalação do canal direto exige extrair o ZIP privado com o instalador e Kikas.ativar juntos. Não compartilhe o ZIP. O primeiro computador que concluir o pareamento consome o convite. O arquivo canal-local no perfil do Windows identifica a instalação nas próximas consultas. Proteja essa pasta. Para troca de equipamento ou perda desse arquivo, a manutenção deve revogar o registro anterior e emitir novo convite. Isso controla a distribuição, sem bloquear o uso offline do piloto.

O perfil Matheus pode conferir o download em Sistema, adiar pelo restante da sessão ou confirmar a instalação com o turno fechado. Sem internet, o programa usa a base local. A primeira consulta pendente pode ser repetida em Sistema. O cliente verifica a assinatura Ed25519 e a integridade dos arquivos. A instalação confere a cópia antes de migrar. A consulta requer internet, sem conta GitHub no caixa.

## Alternativa de desenvolvimento com scripts Windows

1. Extraia o ZIP em uma pasta e abra a pasta do projeto. Use uma conta comum do Windows. O piloto requer Node.js 24 ou superior no PATH e as ferramentas completas do PostgreSQL 17 em Program Files/PostgreSQL/17/bin. Se faltarem, interrompa o teste. Não reconfigure a instalação da loja.
2. Execute Instalar.cmd. O script copia o aplicativo para %LOCALAPPDATA%/KikasPiloto/app-dev-0.2.5 e cria o atalho Kikas - Desenvolvimento. Não instala dependências. Mantenha o terminal aberto. Endereço local http://127.0.0.1:47103/ após a inicialização.
3. Defina duas senhas diferentes. Entre como Matheus e abra com R$ 100. Venda uma lata por R$ 6, receba R$ 10 e confira R$ 4 de troco. Feche com R$ 106 e deixe R$ 100 para o próximo turno. Reabra o histórico. Entre como Proprietária e registre a conferência.
4. Para gerar uma cópia com o banco ligado, execute Copia.cmd. Proteja o arquivo .dump em %LOCALAPPDATA%/KikasPiloto/dados. A cópia contém informações de acesso em forma de hashes. Para desligar, saia do perfil, encerre o servidor com Ctrl+C e execute Parar.cmd. Fechar o navegador sozinho não encerra o servidor.
5. Para remover o piloto após desligar, retire o atalho de desenvolvimento e a pasta app-dev-0.2.5. Preserve dados e cópias. Nunca envie a pasta dados ao GitHub.

## Desenvolvimento

Node com TypeScript nativo e PostgreSQL 17 local exclusivo em 127.0.0.1 porta 55473. No modo de desenvolvimento tradicional, utiliza o psql. O modo empacotado usa o driver pg instalado com npm ci. O banco é inicializado pelo usuário comum do processo. O piloto usa o administrador do cluster isolado. Antes de produção, separar privilégios, validar permissões no Windows, emissão fiscal e recuperação no equipamento real.

Execute npm test como usuário comum. O teste usa pasta temporária e portas 47104 e 55474, restaura uma cópia em outro banco e compara o resumo. No Codespaces, a configuração solicita esse teste na criação sem encaminhar portas automaticamente. Não coloque dados reais na nuvem. O caixa da loja independe do Codespaces.

No Linux, KIKAS_PG indica a pasta dos binários se diferente de /usr/lib/postgresql/17/bin. Para testar a interface no próprio computador use npm start. Após interromper o processo use node parar.ts.

## Treinar o multiatendimento

Se estiver na versão 0.1.0, faça uma cópia, encerre o aplicativo e pare a base antes de instalar a nova versão. Ambas usam a mesma pasta de dados. Depois de atualizar, use somente o novo atalho. A versão antiga desconhece os pedidos pendentes.

- Abra o turno e selecione Atendimento 1. Comece um delivery com nome, telefone fictício com DDD e uma pizza. Deixe o endereço em branco por enquanto.
- Troque para Balcão rápido e selecione uma água. Volte ao primeiro atendimento. A troca salva os dados no banco. Para interromper sem trocar de tela, use Salvar rascunho antes de fechar a janela.
- Adicione endereço e taxa. Confira os itens em Revisar e confirmar. Apenas essa confirmação gera o pedido, o cadastro por telefone e as fichas por setor. Para reutilizar um endereço em uma nova entrega, informe o telefone, clique em Buscar cliente e escolha o endereço.
- Em Pedidos, marque cada preparo como pronto e registre o dinheiro recebido uma única vez. Atualize a lista manualmente se usar outra janela. O preparo e o recebimento podem ocorrer em qualquer ordem. Resolva todos os rascunhos, preparos e recebimentos antes do fechamento.
- A tela Caixa mantém a venda direta de bebidas do piloto anterior, sem envio à produção. Use Atendimento 1 ou Atendimento 2 para pedidos com preparo. Os dois atendimentos gerais e o balcão rápido são espaços de rascunho. A fila de pedidos confirmados é independente.

Esta versão registra pedidos individuais. O número da mesa identifica o destino. Ainda não há conta acumulada por mesa, cancelamento após confirmação, pizza fracionada, impressão por setor, integração com WhatsApp ou painel remoto de cozinha. Os sete produtos são exemplos. Use apenas dados fictícios.


## Instância única e limite de licença

O launcher do Kikas 0.2.5 reserva uma porta exclusiva em `127.0.0.1:47102` antes de iniciar servidor, PostgreSQL ou janela. Uma segunda abertura pelo atalho oficial apenas solicita foco à janela existente; se não conseguir confirmar o protocolo, falha sem iniciar outra cópia. Isso impede duas instâncias simultâneas pelo launcher no mesmo Windows. **Não equivale à licença vinculada a um único computador**: o canal de atualização usa um segredo local que pode ser copiado, e a ativação por equipamento com licença offline de 180 dias ainda não está integrada nesta versão. Não considerar o bloqueio de hardware concluído.

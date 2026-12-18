# Kikas • Caixa local 0.1.0

Piloto para treinamento em um computador. Use somente dados e senhas fictícios. Mantenha o Ereno para a operação real. Sem emissão fiscal, integração com máquinas, impressora de cozinha, rede de garçons ou estoque. Preços simulados. Sem IA ou SaaS.

## Windows

1. Extraia o ZIP em uma pasta e abra a pasta do projeto. Use uma conta comum do Windows. O piloto requer Node.js 24 ou superior no PATH e as ferramentas completas do PostgreSQL 17 em Program Files/PostgreSQL/17/bin. Se faltarem, interrompa o teste. Não reconfigure a instalação da loja.
2. Execute Instalar.cmd. O script copia o aplicativo para %LOCALAPPDATA%/KikasPiloto/app-0.1.0 e cria o atalho Kikas - Treinamento. Não instala dependências. Mantenha o terminal aberto. Endereço local http://127.0.0.1:47103/ após a inicialização.
3. Defina duas senhas diferentes. Entre como Matheus e abra com R$ 100. Venda uma lata por R$ 6, receba R$ 10 e confira R$ 4 de troco. Feche com R$ 106 e deixe R$ 100 para o próximo turno. Reabra o histórico. Entre como Proprietária e registre a conferência.
4. Para gerar uma cópia com o banco ligado, execute Copia.cmd. Proteja o arquivo .dump em %LOCALAPPDATA%/KikasPiloto/dados. A cópia contém informações de acesso em forma de hashes. Para desligar, saia do perfil, encerre o servidor com Ctrl+C e execute Parar.cmd. Fechar o navegador sozinho não encerra o servidor.
5. Para remover o piloto após desligar, retire o atalho e a pasta app-0.1.0. Preserve dados e cópias. Nunca envie a pasta dados ao GitHub.

## Desenvolvimento

Node com TypeScript nativo e PostgreSQL 17 local exclusivo em 127.0.0.1 porta 55473. Sem pacotes npm. O banco é inicializado pelo usuário comum do processo. O piloto usa o administrador do cluster isolado. Antes de produção, separar privilégios, validar permissões no Windows, emissão fiscal e recuperação no equipamento real.

Execute npm test como usuário comum. O teste usa pasta temporária e portas 47104 e 55474, restaura uma cópia em outro banco e compara o resumo. No Codespaces, a configuração solicita esse teste na criação sem encaminhar portas automaticamente. Não coloque dados reais na nuvem. O caixa da loja independe do Codespaces.

No Linux, KIKAS_PG indica a pasta dos binários se diferente de /usr/lib/postgresql/17/bin. Para testar a interface no próprio computador use npm start. Após interromper o processo use node parar.ts.

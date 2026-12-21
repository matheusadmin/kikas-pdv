# Visão do produto — Kikas PDV

## Propósito

O Kikas PDV é um sistema de ponto de venda e gestão operacional para restaurante. Seu propósito é organizar, em uma aplicação local, o trabalho de caixa, atendimento e pedidos, evoluindo para integrar estoque, produção, custos e catálogo de venda.

A aplicação é pensada inicialmente para uma única loja e um único computador autorizado. A operação local reduz a dependência de conexão com a internet para as rotinas centrais, mas não elimina a necessidade de cópias de segurança, manutenção e validação.

## Problemas que o produto deve resolver

- Registrar abertura, movimentações e fechamento de caixa com histórico.
- Organizar pedidos e rascunhos sem misturar atendimentos.
- Identificar o canal e o destino do pedido.
- Dar visibilidade às etapas de preparo.
- Manter cadastro confiável de insumos e mercadorias.
- Controlar entradas, saídas e saldos com rastreabilidade.
- Calcular custos de produção a partir de fichas técnicas.
- Formar um catálogo de venda coerente com estoque, produção e preços.

## Público e responsabilidades

- **Dono/gerência:** configura cadastros, acompanha resultados e executa ações administrativas autorizadas.
- **Caixa:** opera o caixa e conclui as rotinas de pagamento previstas.
- **Atendimento:** registra informações e pedidos conforme o fluxo que vier a ser aprovado.
- **Produção:** consulta e atualiza as etapas de preparo quando esse fluxo estiver implementado.

A existência de uma função desejada neste documento não significa que o respectivo perfil ou aplicativo já esteja disponível. Na versão 0.2.4, o código consultado reconhece os perfis `caixa` e `dono`.

## Princípios do produto

1. O próximo passo operacional deve ser claro para quem está usando o sistema.
2. A interface deve orientar sem esconder o estado real do pedido ou do caixa.
3. Dados financeiros e de estoque devem ter uma fonte de verdade consistente.
4. Toda movimentação relevante deve ser rastreável.
5. Ações repetidas por falha de conexão ou duplo clique não podem duplicar operações.
6. Atualizações não podem apagar dados operacionais.
7. Funcionalidades incompletas devem ser identificadas como tais, sem promessa comercial.

## Limites atuais

A versão 0.2.4 é um piloto técnico. Não há estoque, ficha técnica, custeio de produção, catálogo completo, cardápio digital, emissão fiscal ou operação multi terminal homologados. O estado exato está em [Estado do projeto](ESTADO-DO-PROJETO.md).

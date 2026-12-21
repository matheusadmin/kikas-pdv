# Kikas PDV

Sistema de ponto de venda e gestão operacional para restaurante, desenvolvido para execução local em um computador Windows.

> **Estado atual: piloto técnico 0.2.4 — não liberado para operação comercial.**  
> O repositório contém funcionalidades em desenvolvimento e testes automatizados, mas a instalação limpa do Windows ainda apresenta uma falha no fluxo de CI. Não use esta versão para registrar vendas reais.

## Objetivo do produto

O Kikas PDV está sendo construído para centralizar caixa, atendimento, pedidos e, na evolução seguinte, estoque, insumos, mercadorias para revenda, fichas técnicas, custos e catálogo de venda.

A prioridade funcional aprovada é:

1. Cadastro e controle de insumos.
2. Cadastro de produtos prontos para revenda.
3. Movimentações e rastreabilidade do estoque.
4. Fichas técnicas, rendimento, perdas e custo de produção.
5. Catálogo de venda integrado aos cadastros anteriores.
6. Cardápio digital em etapa posterior.

Esses itens representam o objetivo e o roadmap; não significam que os módulos já estejam implementados.

## Estado funcional resumido

| Área | Estado nesta revisão |
|---|---|
| Login local e perfis caixa/dono | Implementação existente; segurança e regressão ainda em validação |
| Caixa: abertura, vendas, sangria, reforço e fechamento | Implementação existente; aceite completo pendente |
| Atendimento e rascunhos simultâneos | Implementação existente para três espaços de rascunho; aceite completo pendente |
| Pedidos e etapas de preparo | Implementação existente; cobertura e aceite pendentes |
| Cadastro básico de produtos de venda | Implementado no modelo atual, sem gestão de estoque |
| Estoque de insumos e mercadorias | Não implementado |
| Fichas técnicas e custos | Não implementados |
| Catálogo completo de venda | Não implementado |
| Cardápio digital | Futuro |
| NFC-e/SAT e impressão fiscal | Não implementados |

Consulte [Estado do projeto](docs/ESTADO-DO-PROJETO.md) para a classificação detalhada e as evidências disponíveis.

## Arquitetura atual

- Aplicativo desktop Windows com Tauri e WebView2.
- Servidor local em Node.js 24 com TypeScript nativo.
- PostgreSQL 17 local.
- Comunicação HTTP restrita a loopback; não é uma solução de rede ou multi terminal.
- Valores monetários persistidos em unidades inteiras de centavos.

Detalhes, limites e pontos de segurança pendentes estão em [Arquitetura](docs/ARQUITETURA.md).

## Instalação e uso

A versão declarada atualmente no `package.json` e no script NSIS é **0.2.4**. O pacote é identificado como treinamento/piloto. Não distribua, não instale em produção e não use dados reais com esta versão.

Para desenvolvimento, consulte os scripts e as instruções técnicas existentes no repositório. Não execute instaladores ou scripts desconhecidos. Antes de qualquer teste em uma instalação que contenha dados, faça e valide uma cópia de segurança.

## Qualidade e liberação

A branch de trabalho desta revisão é `correcao/banco-seguranca`. O trabalho deve permanecer isolado dela até revisão e autorização.

No commit-base `869c177`, o workflow Windows #39 registrou:
- Node.js 24.24.0: sucesso.
- Verificação de tipos: sucesso.
- Compilação da janela Tauri: sucesso.
- Instalação e teste do piloto em máquina limpa: falha.
- Assinatura e publicação do artefato: ignoradas após a falha.

Portanto, não há aprovação de instalação, atualização, restauração ou distribuição. O resultado detalhado está em [Estado do projeto](docs/ESTADO-DO-PROJETO.md).

## Documentos do projeto

- [Visão do produto](docs/VISAO-DO-PRODUTO.md)
- [Arquitetura](docs/ARQUITETURA.md)
- [Requisitos funcionais](docs/REQUISITOS-FUNCIONAIS.md)
- [Estado do projeto e evidências](docs/ESTADO-DO-PROJETO.md)
- [Roadmap](docs/ROADMAP.md)
- [Decisões arquiteturais](docs/DECISOES-ARQUITETURAIS.md)
- [Plano de liberação 1.0.0](docs/PLANO-RELEASE-1.0.0.md)
- [Auditoria de acesso ao PostgreSQL](docs/AUDITORIA-ACESSO-POSTGRESQL.md)
- [Histórico de mudanças](CHANGELOG.md)

## Regra de comunicação

Uma funcionalidade só pode ser descrita como **aprovada** quando houver teste executado, resultado observado e evidência verificável. Código presente, tela visível ou compilação bem-sucedida, isoladamente, não comprovam funcionamento completo.

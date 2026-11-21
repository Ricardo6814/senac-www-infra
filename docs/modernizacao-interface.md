# Modernização da interface

## Entrega

A interface existente recebeu cores neutras, azul discreto, controles consistentes, foco visível, tabelas e modais ajustados aos temas claro e escuro. O menu foi organizado por atividade, pode ser recolhido e mantém a preferência no navegador. Em celulares, a navegação permanece acessível pelo botão de menu. Há um atalho de teclado para ir ao conteúdo principal.

A busca global abre no cabeçalho ou por Ctrl/Cmd+K, consulta a busca autorizada existente e permite limpar o termo e navegar para o resultado. Os cadastros e o calendário acadêmico têm pesquisa expansível com debounce, estado vazio e limpeza. A pesquisa de usuários consulta as páginas já autorizadas da API e filtra nome, e-mail e perfil sem criar endpoints.

Editar continua acessível na linha. Ações secundárias, incluindo exclusão e exportação quando disponíveis, ficam no botão de reticências com identificação acessível. As confirmações, motivos e restrições existentes foram preservados. O painel das ações não fica cortado pelo contêiner da tabela e fecha por Escape ou clique fora.

No calendário de aulas, turma, instrutor e sala ficam nos filtros essenciais. Cor, curso, UC, turno e situação ficam em **Mais filtros**. Criação, edição, remarcação, conflitos e geração continuam usando os mesmos serviços. Os rascunhos e as visualizações salvas anteriores continuam disponíveis.

Os textos de instalação e o identificador técnico de fuso foram retirados da apresentação. O fuso continua aplicado internamente ao calendário e às datas; nenhuma configuração de horário foi removida. O nome institucional legado é apresentado com a marca atual, sem alterar silenciosamente a configuração persistida.

## Escopo técnico

- `senac-www-front`: layout, estilos, busca, ações de registros, filtros e ajustes de apresentação.
- `senac-www-infra`: testes de navegador, manifesto, snapshots verificáveis e esta documentação.
- `senac-www-docs`: publicação desta documentação com histórico preservado.
- Backend, API, banco e mobile não precisaram de alterações nesta entrega. Nenhuma migration foi criada. Rotas, permissões, contratos, cálculos acadêmicos, Docker e comunicação entre serviços foram preservados.

## Verificação

- TypeScript e build de produção aprovados.
- 230 testes unitários aprovados.
- Suíte operacional de navegador: 37 cenários aprovados, incluindo permissões, confirmações, conflitos, remarcação e navegação móvel.
- Suíte de cadastro ampliada para verificar busca por teclado, debounce, limpeza, pesquisa de usuários, temas e persistência, menu recolhível e telas de 768 e 390 pixels, além dos cadastros e vínculos existentes.
- Capturas dos temas claro/escuro e das telas menores foram inspecionadas.
- CI da infraestrutura verifica as fontes exatas do manifesto, integração com PostgreSQL e execução Docker, backup/restauração e persistência. A publicação estável deve aguardar ambas as verificações.

O projeto não possui comando de lint configurado; não foi declarado resultado de lint. Testes locais usaram bancos temporários, sem dados operacionais. As verificações móveis desta entrega são da interface web responsiva; não representam teste físico do aplicativo nativo.

## Atualizar

Siga [o procedimento de atualização Linux/Kali](usabilidade-regional.md#atualizar-no-linuxkali), preservando o `.env`, a senha efetiva do PostgreSQL, os volumes e o nome do projeto Compose. Atualize a infraestrutura e aplique as revisões do manifesto antes do rebuild pelo instalador. Não basta atualizar somente a pasta do frontend. Esta entrega não modifica automaticamente uma instalação em outra máquina.

## Limites e operação

O aceite com a equipe real e dispositivos usados pela instituição continua recomendado. A busca global respeita os perfis já suportados; não foram concedidas novas permissões. A pesquisa de usuários reutiliza a listagem paginada administrativa e pode precisar de busca no servidor em bases muito grandes, em uma evolução específica da API.

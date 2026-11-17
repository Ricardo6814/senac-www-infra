# Primeira rodada de validação operacional — 13/11/2026

**Resultado atual:** a [rodada completa do Compose e HTTPS](full-compose-validation.md) superou os bloqueios de execução descritos neste histórico. Permanecem os testes no equipamento/rede/impressora da unidade.

Ensaios realizados em ambiente isolado, exclusivamente com dados fictícios. O banco original de teste foi preservado; a aplicação de navegador apontou para a cópia restaurada.

| Ensaio | Resultado |
|---|---|
| Backup pelo script real docker/backup.sh | Aprovado, formato custom do PostgreSQL |
| Restauração integral em banco novo | Aprovada, sem limpar ou substituir o banco original |
| Conteúdo restaurado | 21 tabelas comparadas por contagem e checksum de todas as linhas; conteúdo idêntico |
| Persistência após reinício do PostgreSQL | Aprovada no banco original e restaurado |
| Falha de dump | Backup anterior preservado, arquivo temporário removido |
| Retenção | Executada somente após backup bem-sucedido; valores inválidos recusados |
| Navegador Chromium real | Login, painel, calendário, turmas, relatórios e modal de recorrência aprovados |
| PDF/CSV no navegador | Prévia, abertura do visualizador e downloads aprovados; PDF A4 real. Renderização do plugin e impressão não integralmente homologadas |
| Perfis Coordenador e Instrutor | Login, menu restrito, API administrativa 403 e redirecionamento após revogação aprovados |
| Layout desktop e celular | Inspeção de capturas 1440 px e 390 px; sem overflow horizontal no celular |
| JavaScript no navegador | Nenhum pageerror nos fluxos executados |
| Build da imagem frontend | Aprovado após declarar TypeScript no workspace e isolar suas dependências |
| Nginx em container, frontend de produção e API no host | SPA, proxy e login pelo navegador aprovados; não equivale ao Compose completo |
| Compose completo | Bloqueado pela cota de disco de 7,9 GB com driver vfs |
| Impressão física e LAN da unidade | Dependem dos equipamentos e da rede de implantação |

## Correções encontradas

O build isolado do frontend dependia do TypeScript instalado na raiz. O frontend agora declara essa ferramenta como dependência de desenvolvimento e a imagem instala somente seu workspace. Seu estágio de compilação usa Node 22 Alpine; o servidor final permanece Nginx unprivileged.

O arquivo nginx.conf da origem tinha modo 600. O COPY original mantinha essa permissão como root e impedia o Nginx sem privilégios de iniciar. A imagem agora força modo 644 para esse arquivo, sem alterar o usuário de execução do servidor.

Os builds usam cache npm em montagem temporária, reduzindo resíduos no disco. O Dockerfile da API preserva a base Debian e instala os workspaces necessários, incluindo a raiz para migrations/Prisma. Não foi homologada uma troca do runtime da API para Alpine.

O filtro de turma recebido pelo atalho podia ser aplicado à consulta enquanto o seletor mostrava a opção vazia após carregar seus itens. Os seletores agora são controlados pelo valor do formulário. Uma asserção real no navegador reproduziu o erro antes da correção e passou depois.

## Evidências

- [Painel desktop](evidence/operational/dashboard-desktop.png)
- [Painel celular](evidence/operational/dashboard-mobile.png)
- [Formulário de recorrência](evidence/operational/recorrencia-desktop.png)
- [Visualizador PDF](evidence/operational/report-viewer.png)
- Resultados estruturados em evidence/operational/*.json.

## Limites

Os ensaios de navegador em desenvolvimento usaram API compilada e banco PostgreSQL restaurado. Também foi executado o frontend de produção em container Nginx, com API compilada no host como upstream temporário: SPA, healthcheck via proxy e login foram aprovados. Esse arranjo é um teste parcial e não homologa a execução dos quatro serviços pelo Compose. Abrir o visualizador e baixar um PDF não comprova impressão física. O fluxo de criação/confirmação de recorrência está coberto pelos testes de integração e HTTP existentes; nesta rodada visual foi conferida a abertura do formulário, sem declarar validada toda interação possível.

A tentativa de subir um projeto Compose separado foi interrompida por ENOSPC antes de iniciar todos os serviços. Nenhum volume ou banco anterior foi removido. Mesmo uma tentativa com imagens menores não permitiu homologar toda a pilha dentro desta cota. O build experimental da API Alpine não é a imagem homologada do projeto e foi removido.

O reboot do computador inteiro, HTTPS/certificado institucional, firewall, acesso a partir de outras máquinas da LAN e impressão física precisam ser concluídos no equipamento final. A aprovação desta rodada não declara o sistema homologado para produção.

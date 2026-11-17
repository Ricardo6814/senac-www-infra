# Validação — v0.4.0

| Verificação | Resultado |
|---|---|
| TypeScript frontend/API/backend/testes | Aprovado |
| Build local dos três pacotes | Aprovado |
| Testes unitários/API/validadores/sessão HTTP | 48 aprovados |
| Integração: autenticação/usuários/escopo | 29 aprovados |
| Integração: cadastros acadêmicos | 24 aprovados |
| Integração: disponibilidade/solicitações/notificações | 22 aprovados |
| Integração: integridade e conflitos PostgreSQL | 12 aprovados |
| Total automatizado | 135 aprovados |
| API compilada por HTTP real | Grade, solicitação com aula afetada, aprovação, preservação da aula, notificação/leitura e logout aprovados |
| Migrations aditivas 002/003 | Aplicadas no PostgreSQL existente; nenhuma perda de registros |
| Compose config --quiet | Aprovado |
| Navegador desktop/mobile | Pendente: ferramenta de navegador/cua_repl.js indisponível na sessão |
| Imagens/Compose completo de produção | Pendente: build anterior atingiu cota de 7,9 GB com driver vfs |
| Instalação na LAN, HTTPS/firewall/reboot | Dependem do computador/infraestrutura da unidade |

Nova integração cobre vínculo da conta do instrutor, consulta/edição no escopo, períodos múltiplos/consecutivos, rollback em sobreposição, grade vazia com alerta, meia-noite em America/Sao_Paulo, cadastro/turma inativos, criação sempre PENDING, motivos/observações restritos, revisão explícita, concorrência com uma decisão, limites exclusivos de interseção, aulas canceladas excluídas dos avisos e preservação completa das aulas após aprovação. Notificações são privadas por conta e leitura é idempotente.

A revisão independente encontrou dois pontos corrigidos: cadastro inativo retorna 422 após validar escopo; sucessos HTTP de geração antiga são rejeitados antes de callbacks de cache. Foram adicionados testes desse comportamento e o projeto passou no typecheck/build após a correção.

A retomada do ambiente deixou o contêiner de teste PostgreSQL parado, causando uma tentativa de integração sem conexão. O mesmo contêiner foi iniciado novamente e a suíte completa foi aprovada com os dados preservados. Não foi necessário alterar o código para recuperar a conexão.

Ensaio com Node 24.22.1 e PostgreSQL 17 real em Docker; imagens de produção declaram Node 22. O fluxo HTTP usou a API compilada, sem runner Supertest. Os dados e credenciais usados nos ensaios são fictícios, em banco descartável senac_www_test. Não houve publicação externa.

Histórico: [etapa 1](validation-etapa-1.md), [etapa 2](validation-etapa-2.md) e [etapa 3](validation-etapa-3.md). O MVP acadêmico continua incompleto: criação de aulas, calendário/bloqueios, validação de agendamentos contra disponibilidade aprovada, reagendamento, apuração de horas realizadas e PDF/CSV ainda serão implementados.

# Validação — v0.3.0

| Verificação | Resultado |
|---|---|
| TypeScript frontend/API/backend/testes | Aprovado |
| Build local dos três pacotes | Aprovado |
| Testes unitários/API/validadores | 26 aprovados |
| Integração: autenticação/usuários/escopo | 29 aprovados |
| Integração: cadastros acadêmicos | 24 aprovados |
| Integração: integridade e conflitos PostgreSQL | 12 aprovados |
| Total automatizado | 91 aprovados |
| HTTP real com API compilada | Login, criação dos 5 cadastros com vínculos, listagens, detalhe, inativação, logout e revogação aprovados |
| Compose config --quiet | Aprovado |
| Migrations novas | Nenhuma: modelo existente atende à etapa |
| UI em navegador | Não executada: ferramenta de navegador/cua_repl.js indisponível na sessão |
| Build Docker completo | Continua pendente: cota de 7,9 GB/driver vfs atingiu ENOSPC na etapa 1 |
| LAN/firewall/TLS/reboot final | Dependem da implantação na unidade |

Os novos testes cobrem criação, edição e inativação dos cinco cadastros; pesquisa/paginação/status; normalização e duplicação; datas inexistentes e PATCH parcial inválido; arrays/ordens duplicadas; permissão de vínculo de contas/coordenadores; cursoUC, habilitação do instrutor, carga e escopo de turmas; auditoria transacional; preservação de vínculos com aulas inclusive canceladas; manutenção de coordenador inativo já vinculado e bloqueio de troca de perfil de conta vinculada.

Foram executados testes contra PostgreSQL 17 real em Docker. Backend compilado foi iniciado como processo Node 24.22.1 e exercitado por HTTP real, sem depender do runner Supertest. Imagens de produção declaram Node 22 e ainda precisam ser construídas/testadas na instalação com espaço suficiente. As rotas de frontend foram compiladas, mas interação/renderização não foi validada em navegador.

Histórico: [etapa 1](validation-etapa-1.md) registra backup/restauração e persistência; [etapa 2](validation-etapa-2.md) registra autenticação e gestão de contas. Os dados dos ensaios são fictícios e permanecem somente no banco descartável senac_www_test.

O MVP acadêmico completo continua pendente: disponibilidade, calendário, aulas, reagendamento, apuração de carga realizada e exportações. Não há publicação externa ou implantação na LAN do SENAC nesta sessão.

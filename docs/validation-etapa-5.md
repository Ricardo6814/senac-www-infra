# Validação — v0.5.0

| Verificação | Resultado |
|---|---|
| TypeScript e build frontend/API/backend | Aprovados |
| Testes unitários/API/validadores | 76 aprovados |
| Integração: autenticação | 29 aprovados |
| Integração: cadastros | 24 aprovados |
| Integração: disponibilidade | 22 aprovados |
| Integração: aulas/calendário acadêmico | 32 aprovados |
| Integração: integridade PostgreSQL | 12 aprovados |
| Total automatizado | 195 aprovados |
| API compilada por HTTP real | Rascunho, publicação, conflito 409, consulta, bloqueio com alerta e preservação aprovados |
| Revisão independente | Nenhuma falha bloqueante de acesso, concorrência, carga ou privacidade encontrada |
| Migrations novas | Nenhuma: schema existente atende à etapa |
| Compose config --quiet | Aprovado |
| FullCalendar em navegador desktop/mobile | Pendente: ferramenta de navegador/cua_repl.js indisponível na sessão |
| Imagens/Compose completo de produção | Pendente: build anterior excedeu cota de 7,9 GB/driver vfs |
| LAN, HTTPS, firewall e reboot da máquina final | Dependem da implantação na unidade |

Os novos 32 testes de integração cobrem leitura no escopo, privacidade de rascunhos/conflitos, criação/publicação, revalidação e versão, recursos simultâneos, aulas consecutivas, disponibilidade, exceções aprovadas, datas/horários, dia especial, bloqueio prevalente e excesso de carga concorrente. A manutenção de bloqueios alerta aulas futuras sem modificá-las. Novos 28 testes unitários verificam os contratos e períodos.

O fluxo HTTP foi executado com a API compilada contra PostgreSQL 17 real: cadastros e disponibilidade, criação de rascunho, publicação, segunda gravação conflitante 409, consulta do período, bloqueio institucional com alerta e verificação da aula preservada. Somente fixtures fictícias foram usadas no banco descartável senac_www_test.

Na revisão da interface, o código foi ajustado para não ocultar aulas entre 00–06h e para mostrar bloqueios do dia inteiro nas visões semana/dia. O projeto compilou após essas mudanças. A interação e renderização não foram verificadas em navegador; não se considera essa verificação concluída.

Node 24.22.1 no ensaio; imagens declaram Node 22. Histórico de backup/restauração, fases anteriores e limitações em validation-etapa-1.md até validation-etapa-4.md. Não houve publicação externa.

O MVP completo permanece pendente: reagendamento, cancelamento/conclusão pela interface, recorrência, apuração de horas realizadas, PDF/CSV e geração automática serão implementados e testados nas etapas seguintes.

# Validação — v0.8.0

| Verificação | Resultado |
|---|---|
| TypeScript e build frontend/API/backend | Aprovados |
| Testes unitários/API/validadores | 146 aprovados |
| Integração: autenticação | 29 aprovados |
| Integração: cadastros | 24 aprovados |
| Integração: disponibilidade | 22 aprovados |
| Integração: aulas/calendário | 32 aprovados |
| Integração: ciclo da aula/pedidos/carga | 30 aprovados |
| Integração: relatórios | 31 aprovados |
| Integração: sequências recorrentes | 22 aprovados |
| Integração: painel | 12 aprovados |
| Integração: integridade PostgreSQL | 12 aprovados |
| Total automatizado | 360 aprovados (146 unitários + 214 de integração) |
| API compilada por HTTP real | Sequência, rollback, anti-replay, painel por perfil, publicação e PDF aprovados; 54 caminhos OpenAPI |
| Revisão independente | Sem falha bloqueante de escopo, privacidade, atomicidade ou compatibilidade encontrada |
| Compose config --quiet | Aprovado |
| Navegador desktop/mobile e impressão | Pendentes: ferramentas de controle de navegador não oferecidas na sessão |
| Imagens/Compose completo de produção | Pendente: build anterior excedeu cota de 7,9 GB com driver vfs |
| LAN, HTTPS, firewall, backup/restauração e reboot final | Dependem da validação de implantação na unidade |

A suíte completa passou com PostgreSQL real e os dados das etapas anteriores preservados. Os novos testes acrescentam 14 unidades de validação de sequências, 10 de consulta do painel, 22 integrações de recorrência e 12 de painel. Não houve nova migration: permanecem as quatro migrations aplicadas e as 20 tabelas existentes.

## Sequências recorrentes

A cobertura verifica dias escolhidos e ordem cronológica, prévia sem gravação/auditoria, carga adicional e última aula encurtada, ano bissexto, meia-noite e horário de Brasília. Testa bloqueios, indisponibilidade aprovada, reservas existentes, cancelamentos que liberam recursos, motivos sem informações privadas, limite de 100 ocorrências e prévia incompleta sem token confirmável.

A confirmação foi testada com rascunho e publicação explícita. Bloqueio inserido na segunda data depois da prévia reverte todo o lote, inclusive a primeira aula e sua auditoria. Mudanças de disponibilidade, carga e instrutor do vínculo são revalidadas; token adulterado, expirado ou de outro usuário é recusado. Sessões revogadas não confirmam. Duas confirmações concorrentes produzem um único lote; cancelar depois todas as aulas não permite reutilizar o mesmo token.

## Painel acadêmico

Os testes conferem semana de segunda a domingo por data civil de Brasília, datas inválidas, padrão de hoje no fuso correto e contagens reais por perfil. Instrutor não recebe rascunhos, cancelamentos privados, UCs de outro docente na mesma turma nem diagnóstico administrativo. Coordenador sem turma e instrutor sem vínculo recebem dados vazios do próprio escopo, com orientação de vínculo quando aplicável.

Solicitações recentes não incluem motivos pessoais, observações, contatos, hashes ou tokens. A autorização de indisponibilidades pendentes segue os vínculos de turmas ativas. Bloqueio posterior aparece como impedimento sem alterar aula, histórico ou auditoria. Um caso com 101 aulas mantém contagens exatas e informa que a varredura de regras examinou somente 100. Esse diagnóstico aponta o impedimento retornado pela validação de cada aula examinada; não afirma ter analisado todo o planejamento.

## API compilada

O ensaio HTTP criou cadastros fictícios pelos endpoints e vinculou uma turma a um coordenador exclusivo. A prévia propôs 180 + 20 minutos. Inserir um bloqueio na segunda data impediu confirmar e deixou zero aulas do lote. Após retirar apenas esse bloqueio de teste e gerar outra prévia, a confirmação criou os dois rascunhos e recusou repetição.

O painel do coordenador mostrou exatamente um curso, turma, instrutor e UC, com duas aulas e nenhum impedimento nas verificadas. O painel do instrutor mostrou zero rascunhos e passou a mostrar as duas aulas após publicação explícita. Uma solicitação de indisponibilidade apareceu como pendente, sem expor observações no resumo. CSRF, sessão ausente/revogada, Swagger com 54 caminhos e PDF real A4 com as aulas públicas foram conferidos. A API do ensaio foi encerrada; suas contas foram desativadas, auditoria preservada e o bloqueio temporário removido.

## Limites

O frontend passou na verificação TypeScript e no build. A revisão de código verificou filtros, atalhos, estados de carregamento/erro, invalidação de consultas, expiração e descarte de respostas antigas. Isso não substitui navegação visual, teclado, layout desktop/mobile e impressão em navegador. O ambiente informou desktop habilitado com estado unknown, mas não forneceu cua_repl.js nem open_in_codex; não houve teste interativo da interface.

Os ensaios usam somente registros fictícios no banco senac_www_test. Node 24.22.1 no ambiente; imagens de produção declaram Node 22. A execução completa do Compose e a validação da unidade continuam pendentes pelo limite de armazenamento já documentado e por dependerem da instalação final. Não houve publicação externa.

Histórico em validation-etapa-1.md até validation-etapa-7.md. A versão implementa [painel e recorrência em janela fixa](planning.md). Busca automática de horários/salas em janelas alternativas, relatórios administrativos adicionais e os critérios de implantação/recuperação do MVP permanecem pendentes.

> Atualização v0.9.0: [busca automática de horários e salas](automation.md) e [relatórios administrativos](reports.md) implementados. As descrições de versões anteriores abaixo devem ser lidas com esse complemento. Ensaios atuais em [validação v0.9.0](validation-etapa-9.md); instalação real em [aceite](acceptance.md).

# API — v0.8.0
Base /api/v1. Swagger /api/docs; especificação /api/v1/openapi.json. Somente rotas implementadas são documentadas.

| Método | Caminho | Permissão |
|---|---|---|
| GET | /health/live | Público: processo/versão |
| GET | /health/ready | Público: conectividade PostgreSQL |
| GET | /system/status | Administrador |
| POST | /auth/login | Público com Origin autorizado |
| GET | /auth/me | Sessão válida |
| POST | /auth/logout | Sessão válida + Origin |
| GET | /users?page=1&pageSize=20 | Administrador |
| POST | /users | Administrador + Origin |
| PATCH | /users/:id | Administrador + Origin |

Login recebe {email,password}, retorna {user:{id,name,email,role},expiresAt} e define cookie HttpOnly senac_session. Não retorna JWT no JSON. Logout retorna 204 e revoga todas as sessões da conta. /me consulta estado e perfil atuais no banco. Não há renovação automática ou cadastro público.

POST /users recebe {name,email,password,role}; senha de 14–128 caracteres. Perfis: ADMIN, COORDINATOR, INSTRUCTOR. Retorno 201 {user}. PATCH permite name, role, active e password opcional; exige ao menos um campo, não aceita e-mail nem campos internos. Retorno 200 {user}. UUID inválido: 422; inexistente: 404; duplicação de e-mail: 409; desativar/rebaixar a própria conta: 409. Listagem traz items,total,page,pageSize; limite de 100 por página.

Todos os endpoints de usuários exigem ADMIN no servidor. DTOs nunca retornam hash, senha ou tokenVersion. Mudança de senha/perfil/ativação invalida sessões anteriores. Escritas e auditoria ocorrem na mesma transação; a sessão do administrador é revalidada após adquirir lock.

CSRF: POST/PATCH exigem cabeçalho Origin exatamente igual a APP_ORIGIN. Navegadores o enviam automaticamente. Clientes de API precisam fornecê-lo explicitamente, além do cookie. Cookies SameSite Strict e CORS restrito complementam essa regra. Respostas de API usam Cache-Control:no-store.

Falhas: 401 sessão/credenciais,403 permissão/origem,404 inexistente,409 conflito,422 validação,429 limite,500 falha interna. Login usa mensagem genérica para inexistente/senha errada/inativo. Limite de 10 tentativas falhas de login por IP a cada 15 minutos; limite global de 120 requisições/min. NODE_ENV=test amplia somente o limite de login para 100; teste unitário verifica o limitador real em instância controlada.

No Compose, a API confia em exatamente um salto (`TRUST_PROXY_HOPS=1`) e o Nginx sobrescreve `X-Forwarded-For` com o endereço da conexão. A API não publica porta; somente o Nginx pode ser a entrada dos clientes. Na execução direta, o padrão é zero. Não publicar a API nem acrescentar outro proxy sem revisar a topologia e seus limites.

## Cadastros acadêmicos
Para cada recurso instructors, courses, curricular-units, classes e rooms:

| Método | Caminho | Resposta |
|---|---|---|
| GET | /RECURSO?page=1&pageSize=20&q=texto&status=ACTIVE | {items,total,page,pageSize} |
| GET | /RECURSO/:id | {item} |
| POST | /RECURSO | 201 {item} |
| PATCH | /RECURSO/:id | 200 {item} |

Limite de 100 itens por página; q até 160 caracteres. GET classes aceita também courseId. Administrador e coordenador consultam catálogos; instrutor recebe 403. Coordenadores escrevem instrutores/cursos/UCs, mas salas são apenas leitura. Turmas são restritas ao escopo do coordenador. Somente administrador envia instructor.userId ou class.coordinatorIds (até mesmo null/[] enviado por coordenador é proibido).

Schemas strict rejeitam campos desconhecidos e IDs/datas inválidos. PATCH é parcial, com ao menos um campo. Códigos novos/alterados são normalizados para maiúsculas; e-mails de instrutor para minúsculas. Dados legados inseridos diretamente no SQL não são normalizados retroativamente. Erros 409 indicam duplicação/vínculo em uso; 422 dados/relações/carga inválidos. Não há DELETE físico.

Detalhes de campos, vínculos e exemplos em [catalogs.md](catalogs.md). OpenAPI inclui os 20 novos métodos, gerando os schemas de entrada a partir dos validadores Zod para evitar divergência. Retorno de turmas usa datas YYYY-MM-DD e unidades com ID persistente; UI exibe datas brasileiras.

## Disponibilidade, solicitações e notificações

| Método | Caminho | Resultado |
|---|---|---|
| GET | /availability/instructors | Página de instrutores e permissões canManage/canReview |
| GET | /instructors/:id/availability | {instructor,periods} |
| PUT | /instructors/:id/availability | Grade substituída + affectedLessons/affectedCount |
| POST | /instructors/:id/unavailability | 201 {item,affectedLessons,affectedCount} |
| GET | /unavailability | Página de solicitações no escopo |
| GET | /unavailability/:id | Solicitação e avisos no escopo |
| POST | /unavailability/:id/review | Decisão explícita com metadados e avisos |
| GET | /notifications | Página própria + unreadCount |
| PATCH | /notifications/:id/read | {item}, operação idempotente |

Instrutor acessa somente cadastro vinculado. Coordenador consulta grades semanais globalmente, mas edita e vê solicitações apenas de instrutores atribuídos às suas turmas ativas. Administrador tem acesso global. Notificações são sempre da própria conta. Escritas exigem Origin autorizado, incluindo PUT. Requisições usam datetime ISO com segundos e fuso explícito entre 2020–2200; grade semanal usa minutos locais e dia 0–6.

Solicitações começam PENDING, sem permitir status no payload de criação. Apenas administrador/coordenador autorizado confirma APPROVED/REJECTED. Uma segunda decisão retorna 409; inclusive concorrência permite somente uma. Dados de revisão são aditivos e autoria legada pode ser null. Alertas usam interseção estrita, excluem canceladas/passadas e não modificam aulas. Retorno detalha até 100 aulas, com contagem total apenas do escopo visível. Motivos e observações pessoais não são incluídos nas notificações.

Contratos e exemplos completos em [availability.md](availability.md). A etapa de disponibilidade acrescentou 9 operações, alcançando 26 caminhos OpenAPI naquela versão.

## Calendário e aulas manuais

| Método | Caminho | Resultado |
|---|---|---|
| GET | /calendar/options | Turmas e vínculos no escopo, paginados |
| GET | /lessons?start=ISO&end=ISO | Página de aulas com interseção no intervalo |
| GET | /lessons/:id | {item} com identificações, duração, status e versão |
| POST | /lessons | 201 {item} criada e auditada |
| POST | /lessons/:id/publish | {item} publicada com nova versão |
| GET | /academic-calendar | Página de feriados/bloqueios/dias especiais |
| POST | /academic-calendar | 201 {item,affectedLessons,affectedCount} |
| PATCH | /academic-calendar/:id | {item,affectedLessons,affectedCount} |

Aula recebe assignmentId, roomId, startsAt, endsAt e status opcional DRAFT/PUBLISHED. Turma/instrutor são derivados do vínculo; não podem ser trocados por campos arbitrários no payload. Início/fim precisam de segundos, fuso explícito e minutos inteiros entre 2020–2200. Uma aula ocupa um dia civil de Brasília, podendo encerrar à meia-noite exclusiva. Publicação recebe version e revalida todas as regras; rascunho já reserva recursos.

Consulta exige start/end com intervalo positivo de até 93 dias, pageSize até 500; aceita classId, instructorId, courseId, roomId e status. Administrador consulta tudo, coordenador somente suas turmas e instrutor apenas suas aulas não DRAFT. Conflitos fora do escopo do coordenador não expõem detalhes identificáveis.

Conflitos 409 retornam {message,details:{conflicts:[{type,message,lesson?}]}}. Casos incluem instrutor/turma/sala ocupados, indisponibilidade aprovada, grade semanal insuficiente, data bloqueada, dia/horário fora do permitido, período da turma, habilitação e carga. Aulas consecutivas são permitidas. Todas as aulas não canceladas contam na reserva e carga, incluindo rascunhos; publicação exclui o próprio registro ao recalcular. Transações compartilham locks com cadastros, disponibilidade e bloqueios; constraints GiST são defesa adicional no PostgreSQL.

Calendário acadêmico: datas inclusivas startsOn/endsOn, name, kind e allowsScheduling explícito. Administrador escreve, todos os perfis autenticados consultam. false bloqueia novas aulas; true permite dia excepcional sem ignorar outras regras. Um false sobreposto prevalece sobre qualquer true. Criação/edição pode alertar aulas futuras existentes, sem modificá-las.

Mais exemplos do calendário em [calendar.md](calendar.md).

## Reagendamento, pedidos e carga

| Método | Caminho | Retorno |
|---|---|---|
| POST | /lessons/:id/reschedule | {item} atualizada com mesmo ID |
| POST | /lessons/:id/cancel | {item} cancelada sem exclusão |
| POST | /lessons/:id/complete | {item} realizada após seu horário final |
| GET | /lessons/:id/history | Página de antes/depois, motivo, ator e data |
| POST | /lessons/:id/change-requests | 201 {item} proposta pelo instrutor |
| GET | /lesson-change-requests | Página de propostas no escopo |
| GET | /lesson-change-requests/:id | {item} |
| POST | /lesson-change-requests/:id/review | {item,lesson} decisão e aula atual |
| GET | /workload | Página de métricas por vínculo com lessonHourMinutes |
| GET | /settings/academic | {lessonHourMinutes,timezone} |
| PATCH | /settings/academic | Configuração persistida, somente ADMIN |

Reagendamento recebe version, startsAt, endsAt, roomId opcional e reason de 3–1000 caracteres. Reutiliza todas as regras de agendamento, excluindo o próprio registro da ocupação/carga. Mantém vínculo de UC/instrutor e estado DRAFT/PUBLISHED, incrementa version e rescheduleCount. Sem mudanças reais retorna 409. Cancelamento/conclusão recebem version e reason. COMPLETED/CANCELED são terminais nesta versão. Conclusão só é aceita para PUBLISHED após endsAt; não revalida feriados/indisponibilidades atuais para registrar aula que já foi ministrada.

Histórico é imutável e usa o mesmo escopo da aula. Snapshot registra data/horário, sala, status, versão e demais identificações; nenhuma ação apaga histórico. Cancelar rascunho mantém sua origem privada, inclusive nas métricas e avisos do instrutor.

Instrutor propõe version, reason, proposedStart e proposedEnd para aula própria publicada ainda não encerrada. Proposta precisa estar no futuro e começa PENDING; uma pendência por aula/solicitante. ADMIN/COORD autorizado revisa APPROVED/REJECTED com reviewNote opcional. Aprovação exige a versão-base atual e grava reagendamento, histórico, decisão, auditoria e avisos na mesma transação. Conflito mantém PENDING sem alterar aula. Proposta obsoleta ainda pode ser rejeitada.

Carga aceita filtros classId/courseId/instructorId/curricularUnitId, paginação até 100 e escopo por perfil. Retorna expectedMinutes, plannedMinutes (todos não cancelados), draftMinutes, publishedMinutes (publicadas+realizadas), completedMinutes, canceledMinutes separado, remainingMinutes (prevista−realizada), unallocatedMinutes (prevista−planejada) e completionPercent. INSTRUCTOR exclui rascunhos e rascunhos cancelados. Equivalência acadêmica aceita 1–120 minutos inteiros, permanece no PostgreSQL e não altera duração ou histórico das aulas.

Contratos e manual em [rescheduling.md](rescheduling.md). A etapa de reagendamento alcançou 42 caminhos OpenAPI na v0.6.0.

## Relatórios e exportações — v0.7.0

Todas as rotas abaixo são GET autenticadas. Administrador consulta todos os dados; coordenador, apenas suas turmas autorizadas; instrutor, apenas o próprio cadastro acadêmico vinculado à conta. Filtros são combinados com esse escopo. Instrutor sem vínculo ou seleção de turma/instrutor fora do escopo retorna `403`; turma/instrutor explicitamente selecionado e inexistente retorna `404`.

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/reports/preview` | Documento JSON com colunas, linhas, resumos e observações |
| GET | `/reports/export/pdf` | PDF de qualquer tipo de relatório |
| GET | `/reports/export/csv` | CSV de qualquer tipo de relatório |
| GET | `/reports/classes/:id/schedule/pdf` | Horário semanal da turma do caminho |
| GET | `/reports/instructors/:id/schedule/pdf` | Horário individual do instrutor do caminho |
| GET | `/reports/workload/pdf` | Carga horária |
| GET | `/reports/calendar/pdf` | Calendário mensal |
| GET | `/reports/changes/pdf` | Alterações de aulas |
| GET | `/reports/planning/pdf` | Planejamento de aulas publicadas |

As rotas unificadas exigem `type`, `startsOn` e `endsOn`. Tipos aceitos: `class-weekly`, `instructor-schedule`, `monthly-calendar`, `workload`, `changes` e `planning`. Os atalhos fixam o tipo e os IDs do caminho prevalecem sobre filtros de mesmo nome na consulta.

Datas usam `AAAA-MM-DD`, entre 2020 e 2200, com primeiro e último dia inclusivos em `America/Sao_Paulo`. O período geral permite 1–366 dias; `class-weekly` exige `classId` e até 7 dias; `monthly-calendar` exige datas no mesmo mês. `instructor-schedule` exige `instructorId`, preenchido pelo servidor quando omitido por um instrutor autenticado com cadastro vinculado. Administrador e coordenador precisam selecioná-lo.

Filtros opcionais são UUIDs `classId`, `instructorId`, `courseId`, `curricularUnitId` e `roomId`. `orientation` aceita `portrait` ou `landscape`; o padrão do backend é paisagem para horário semanal, calendário mensal, alterações e planejamento, e retrato para horário individual e carga. `includeCanceled` recebe a string `true` ou `false`, com padrão `false`. Nas rotas de exportação, `download` também recebe `true` ou `false` e tem padrão `false`. Schemas strict rejeitam campos desconhecidos, datas inválidas, UUIDs inválidos e combinações incompatíveis com `422`.

Nenhum perfil recebe aulas `DRAFT` ou cancelamentos originados de rascunho (`canceledFromDraft`). Por padrão entram somente `PUBLISHED` e `COMPLETED`; `includeCanceled=true` acrescenta cancelamentos de aulas anteriormente publicadas. A regra vale para prévia, PDF e CSV. No histórico, alterações exclusivas de rascunho são omitidas e os dados anteriores ainda não publicados são ocultados.

Cada consulta lê o PostgreSQL em transação consistente. A prévia e os arquivos usam o mesmo serviço de seleção e filtros, com limite de 2.000 linhas: ultrapassá-lo retorna `422`, sem truncamento. São consultas independentes; alterações no banco entre a prévia e a exportação podem atualizar o resultado. A prévia inclui `type`, `title`, `periodLabel`, `emittedAt`, `orientation`, `columns`, `rows`, `summaries` e `notes`; o calendário mensal acrescenta `calendar`.

Consultas de aulas consideram interseção com o período e exibem sua duração integral. Em `changes`, o período considera a data do registro da alteração. Em `workload`, a carga prevista é a total do vínculo; publicada/realizada considera somente o período, sem rascunhos para nenhum perfil. Filtrar sala limita as aulas somadas à sala selecionada. Esses valores podem diferir do painel interno `/workload`, que inclui rascunhos administrativos e não tem o recorte de datas da exportação.

O PDF usa PDFKit local, papel A4, quebra de células/páginas, cabeçalho institucional e rodapé numerado. O calendário mensal inclui grade e relação tabular completa. A resposta é `application/pdf`, com `Content-Disposition: inline` por padrão ou `attachment` quando `download=true`. CSV é sempre anexo, com `text/csv; charset=utf-8`, UTF-8 com BOM, separador `;`, linhas CRLF e campos escapados/neutralizados contra fórmulas de planilha. Ambos usam nome de arquivo controlado pelo servidor e `Cache-Control: no-store`.

Após gerar o arquivo, a API registra `REPORT_EXPORTED` com ator, tipo, formato, período, quantidade de linhas, IDs dos filtros de turma/instrutor/curso/UC/sala, orientação e inclusão de canceladas. A prévia não cria esse evento. O conteúdo dos arquivos não é armazenado na auditoria nem enviado a serviço externo; nenhuma aula ou histórico é modificado. A etapa reutiliza o schema existente, sem nova migration.

Contratos, exemplos e uso em [reports.md](reports.md). A v0.7.0 acrescentou 9 caminhos de relatórios, alcançando 51 caminhos OpenAPI.

## Painel e sequências semanais — v0.8.0

| Método | Caminho | Resultado e permissão |
|---|---|---|
| GET | `/dashboard?date=AAAA-MM-DD` | Indicadores e resumos do escopo de qualquer perfil autenticado |
| POST | `/lessons/series/preview` | Prévia sem gravação; ADMIN ou COORDINATOR da turma + Origin |
| POST | `/lessons/series/confirm` | 201 com sequência gravada integralmente; mesmo autor autorizado + Origin |

O painel aceita apenas `date` opcional, uma data civil real entre 2020 e 2200; o padrão é a data atual em America/Sao_Paulo. A resposta contém `generatedAt`, `referenceDate`, `timeZone`, `week`, `scope`, `counts`, `weekDays`, `nextLessons`, `recentRequests`, `conflicts` e `alerts`. Contagens vêm do PostgreSQL: ADMIN global, COORDINATOR nas próprias turmas e INSTRUCTOR no próprio cadastro. Instrutor sem vínculo recebe dados zerados e alerta, sem dados alheios; rascunhos e cancelamentos originados de rascunho são excluídos da sua visão.

`weekDays` contém sete dias, de segunda a domingo. As contagens de aula usam sua data de início local; `lessonsToday` refere-se à data de referência, e `lessonsWeek` à semana dela. Administração/coordenação incluem DRAFT/PUBLISHED/COMPLETED nas agendadas; instrutor inclui PUBLISHED/COMPLETED. Canceladas e reagendadas são indicadores separados. `nextLessons` traz até oito aulas não encerradas, com início nos 30 dias a partir da referência; `recentRequests` reúne até seis solicitações recentes de indisponibilidade/alteração no escopo, sem motivos ou observações pessoais.

O diagnóstico `conflicts` é somente de consulta e restrito à administração/coordenação. Examina as primeiras 100 aulas DRAFT/PUBLISHED da semana que ainda não terminaram e registra o primeiro impedimento acadêmico encontrado por aula. `count` é o número de aulas com impedimento entre as verificadas; `checked`, `totalCandidates` e `limited` tornam o recorte explícito. Não é uma contagem global de todos os pares de conflito. Instrutor recebe `count: null` e lista vazia. Nenhuma aula é alterada pelo painel.

A prévia de sequência recebe objeto strict com `assignmentId`, `roomId`, `startsOn`, `endsOn`, `weekdays`, `startMinute`, `endMinute` e `targetMinutes`. IDs são UUIDs; período civil inclusivo de 1–366 dias entre 2020 e 2200; `weekdays` contém de 1 a 7 números distintos de 0 (domingo) a 6 (sábado). Minutos são inteiros locais: início de 0 a 1439, fim de 1 a 1440, sempre posterior ao início no mesmo dia. `targetMinutes` é a carga **adicional** de 1 a 144.000 minutos de relógio e não pode exceder a carga ainda não planejada do vínculo.

O serviço percorre os dias escolhidos em ordem, reutiliza as regras de agendamento e identifica datas incompatíveis em `skipped`; não procura outros horários ou salas. Propõe até 100 aulas e encurta a última para atingir exatamente a carga. Retorna `previewId`, `expiresAt`, `input`, `occurrences`, `skipped`, `requestedMinutes`, `proposedMinutes`, `missingMinutes`, `complete`, `canConfirm` e `planToken`. Proposta incompleta tem `canConfirm: false` e token nulo. A prévia não cria aulas nem reserva recursos.

A confirmação recebe somente `{planToken,status}`, com `status` DRAFT ou PUBLISHED. O plano é assinado, expira em dez minutos e está vinculado ao UUID da prévia, autor, versão da sessão e vínculo acadêmico. Todas as aulas são revalidadas e inseridas na mesma transação, ou nenhuma é gravada. Auditoria `LESSON_CREATED` por aula e `LESSON_SERIES_CREATED` da sequência participa dessa transação e impede reutilizar a mesma prévia confirmada, sem nova tabela/migration.

Token inválido/adulterado retorna 422; expirado ou já utilizado, 409; de outro usuário, 403; sessão revogada, 401. Mudança do vínculo ou conflito novo entre prévia e confirmação recusa a gravação integral. O sucesso retorna `{items,count,totalMinutes,previewId}`. Mais detalhes e exemplos em [planning.md](planning.md).

A v0.8.0 acrescenta três caminhos, totalizando 54 caminhos OpenAPI. Busca automática e relatórios administrativos estão disponíveis na v0.9.0. Navegador/Compose/HTTPS possuem ensaios documentados; impressão física e instalação final dependem do aceite local; esta versão não declara o MVP operacional.

## Exclusão de cadastros — v0.9.1

DELETE em `/instructors/:id`, `/courses/:id`, `/curricular-units/:id`, `/classes/:id`, `/rooms/:id` e `/users/:id`. Exige sessão e Origin autorizado; retorna 204 sem corpo ou 409 se houver vínculo/histórico protegido. Permissões seguem a edição, com usuários/salas restritos a administrador. A própria conta não pode ser excluída. Auditoria é preservada e a exclusão é auditada. Detalhes em [deletion.md](deletion.md).

## Cadastro conjunto de curso e UCs — v0.9.2

POST/PATCH de cursos aceitam `newUnits` com código, nome, carga em minutos, ordem e descrição. Salva curso, UCs, vínculos e auditorias atomicamente. GET de UCs inclui cursos/ordens e aceita `courseId` UUID ou `unlinked`. Consulte [contratos e regras](course-units.md).

## Operação e app — v1.0.0

OpenAPI possui 77 caminhos, incluindo setup/status e setup/complete, auth/mobile/login, operations/audit/options, operations/audit, operations/backups com run/verify/download, imports com template/preview/confirm e planning/batch com preview/confirm. Cookies web exigem Origin nas escritas; app usa Bearer com audiência própria e sem cookie. Token web como Bearer e token móvel como cookie são recusados. Logout/revogação valem para ambos. Inclui também `/push/status` e `/push/devices` (POST/DELETE), registro restrito ao Bearer nativo e push opcional. Prévia de importação aceita `classes` e `rooms` (salas somente ADMIN) e retorna avisos de duplicidade; planejamento retorna motivos/sugestões por UC. O painel possui `instructorFocus` para instrutores vinculados. Contratos completos em `/api/docs` e detalhes em [painel, importação e push](instructor-planning-push.md).

`PATCH /workload/{id}` e `DELETE /workload/{id}` corrigem/removem vínculos autorizados, com valores anteriores para detectar edição obsoleta. Exclusão é bloqueada se houver qualquer aula. [Contrato e regras](workload-edit.md).

# Alterações de aulas e carga horária — etapa 6

A versão 0.6.0 acrescenta reagendamento, cancelamento, registro de aula realizada, histórico permanente, propostas de alteração pelo instrutor e consulta de carga horária. As operações usam os registros reais do PostgreSQL e são integradas ao calendário.

## Permissões e estados

O administrador gerencia todas as aulas. O coordenador gerencia somente aulas de suas turmas autorizadas. O instrutor consulta suas aulas publicadas e pode propor uma alteração; ele não altera, cancela, conclui ou aprova diretamente uma aula.

| Situação atual | Ações disponíveis à administração/coordenação autorizada |
|---|---|
| Rascunho (`DRAFT`) | Publicar, reagendar ou cancelar |
| Publicada (`PUBLISHED`) | Reagendar ou cancelar; registrar como realizada após o fim |
| Realizada (`COMPLETED`) | Consulta e histórico |
| Cancelada (`CANCELED`) | Consulta e histórico |

Realizada e cancelada são estados finais nesta versão. Não há restauração, desfazer automático, reabertura ou exclusão física de aula.

Um rascunho cancelado continua privado. O campo interno `canceled_from_draft` impede que a mudança para `CANCELED` o faça aparecer na agenda, no histórico acessível ao instrutor ou nos seus indicadores. Avisos de disponibilidade para o instrutor também não revelam rascunhos.

## Alterar uma aula pelo calendário

Abra **Calendário de aulas**, selecione uma aula e consulte seus detalhes. As ações aparecem conforme as permissões e o estado retornados pelo backend.

### Reagendar

Escolha **Reagendar**, informe a nova data, os horários, a sala e um motivo entre 3 e 1.000 caracteres. Confirme o reagendamento.

A aula mantém o mesmo ID, vínculo de turma/UC e instrutor responsável. O reagendamento pode alterar data, horário e sala; não troca o vínculo curricular nem o instrutor diretamente. A situação permanece rascunho ou publicada, a versão aumenta e `rescheduleCount` registra mais um reagendamento.

Antes de gravar, o backend executa a mesma validação da criação/publicação: recursos ativos, habilitação, vínculo com o curso, período e horário da turma, dia letivo, disponibilidade semanal, exceções aprovadas, bloqueios acadêmicos, ocupação de instrutor/turma/sala e carga horária. A própria aula é excluída da verificação de sobreposição e da soma a que sua nova duração será adicionada.

Uma mudança sem efeito — mesmos instantes e mesma sala — é recusada. Se houver conflito, os dados anteriores permanecem intactos e nenhum histórico parcial é criado. Detalhes de uma aula conflitante só são retornados a quem tem permissão para consultá-la.

### Cancelar

Escolha **Cancelar aula**, informe o motivo e confirme. A aula é mantida com situação cancelada e motivo registrado. Ela deixa de reservar instrutor, turma e sala e não entra nas horas planejadas, publicadas ou realizadas.

O cancelamento não apaga a aula, suas solicitações ou seu histórico. Aulas já realizadas não podem ser canceladas por esse fluxo.

### Registrar realização

A opção **Registrar aula realizada** fica disponível somente para aula publicada cujo horário final já passou. Informe o motivo ou observação do registro e confirme.

O backend registra `COMPLETED`, o instante do lançamento em `completedAt`, a nova versão e o histórico. Não revalida a disponibilidade ou bloqueios atuais para essa ação: uma alteração posterior de calendário ou disponibilidade não desfaz uma aula que foi efetivamente ministrada.

Rascunhos, aulas futuras e aulas canceladas não podem ser concluídos. O registro de realização é reservado à administração/coordenação autorizada.

## Versão e histórico permanente

As ações recebem a versão que o usuário consultou. Se outro usuário alterou a aula nesse intervalo, a tentativa retorna `409`; atualize os detalhes e confira os dados antes de confirmar novamente. Duas ações concorrentes sobre a mesma versão não podem confirmar duas alterações como se fossem independentes.

**Ver histórico de alterações** mostra os registros paginados com responsável, data, motivo e snapshots **Antes** e **Depois**. Os snapshots preservam os horários, sala, situação, versão e demais dados necessários para compreender a mudança, mesmo quando o cadastro atual foi atualizado depois.

Publicação, reagendamento, cancelamento e realização acrescentam registros a `lesson_change_history`. Os registros anteriores não são sobrescritos. Os triggers já existentes no banco rejeitam `UPDATE` e `DELETE` do histórico e da auditoria.

A alteração da aula, o novo histórico, a auditoria e as notificações são confirmados na mesma transação. O ator, seu perfil, sua ativação e sua versão de sessão são revalidados após os locks compartilhados com os demais módulos acadêmicos.

## Pedido de alteração pelo instrutor

Na própria aula publicada ainda não encerrada, o instrutor pode escolher **Solicitar alteração**. Informe motivo e novo início/fim. O início proposto precisa estar no futuro; os instantes usam o mesmo dia civil de Brasília, admitindo término à meia-noite exclusiva.

O pedido começa `PENDING` e guarda a versão da aula no momento do envio. A aula não muda nessa etapa. Só é permitido um pedido pendente do mesmo solicitante para a mesma aula. A proposta trata de data e horário; a sala atual é mantida na aprovação.

Em **Alterações de aulas**, cada perfil consulta os pedidos autorizados:

| Perfil | Pedidos visíveis | Pode avaliar |
|---|---|---|
| Administrador | Todos | Sim |
| Coordenador | Aulas de suas turmas autorizadas | Sim, nesse escopo |
| Instrutor | Pedidos feitos por ele para suas próprias aulas acessíveis | Não |

A avaliação apresenta horário atual, proposta, motivo, solicitante, situação e metadados da decisão. A observação da avaliação é opcional, com até 1.000 caracteres.

**Aprovar e reagendar** exige pedido pendente, aula ainda publicada e versão-base igual à versão atual. A aprovação reutiliza a validação de reagendamento na mesma transação da decisão. Se houver conflito, a resposta é `409`, o pedido continua pendente e aula, histórico e metadados de decisão permanecem como antes.

Se a aula mudou desde o pedido, a aprovação retorna `409`; o pedido obsoleto pode ser rejeitado e o instrutor pode enviar outra proposta quando a aula atender aos requisitos. A rejeição continua possível mesmo se a aula foi alterada ou cancelada: ela registra a decisão sem alterar o horário atual. Pedidos já analisados não recebem uma segunda decisão.

## Carga horária e equivalência de hora-aula

O menu **Carga horária** apresenta um registro por vínculo de UC/turma, com filtros por turma, curso, instrutor e UC. A consulta aplica o mesmo escopo: administrador vê todos os vínculos, coordenador vê os de suas turmas e instrutor vê somente os próprios.

| Indicador | Cálculo em minutos de relógio |
|---|---|
| Previstas | Carga do vínculo de UC na turma |
| Planejadas | Rascunhos + publicadas + realizadas |
| Publicadas | Publicadas + realizadas |
| Realizadas | Somente aulas `COMPLETED` |
| Canceladas | Duração das canceladas, exibida separadamente |
| Restantes | Previstas − realizadas, com mínimo zero |
| Não planejadas | Previstas − planejadas, com mínimo zero |
| Conclusão | Realizadas / previstas, entre 0% e 100% |

A visão do instrutor exclui rascunhos e rascunhos cancelados de todos os indicadores. Por isso, seus totais de planejamento podem ser diferentes dos totais administrativos. Vínculos sem aulas aparecem com valores zerados.

Os totais usam os registros atuais de aula, não os snapshots históricos. Reagendar mantém o mesmo registro e não duplica horas; cancelar retira sua duração dos totais não cancelados. Uma aula só entra nas realizadas após o registro explícito de conclusão.

A duração real é `ends_at − starts_at`, em minutos. A interface mostra horas de relógio (`minutos / 60`) e horas-aula (`minutos / lessonHourMinutes`). O administrador pode ajustar a equivalência entre 1 e 120 minutos por hora-aula na própria tela. Essa configuração é persistida e auditada; alterá-la não reescreve horários, durações reais ou históricos.

Não existe valor fictício de configuração em substituição ao banco. Se o singleton acadêmico estiver ausente, a consulta retorna `503` e orienta a execução das migrations.

## Contratos da API

Base `/api/v1`. Escritas exigem sessão válida e `Origin` autorizado. Schemas estritos rejeitam campos desconhecidos. Instantes usam ISO com segundos, fuso explícito e minutos inteiros entre 2020 e 2200. Datas e horários da interface seguem o fuso `America/Sao_Paulo`, padrão brasileiro e formato de 24 horas.

| Método | Caminho | Corpo ou resultado principal |
|---|---|---|
| POST | `/lessons/:id/reschedule` | `{version, startsAt, endsAt, roomId?, reason}` → `{item}` |
| POST | `/lessons/:id/cancel` | `{version, reason}` → `{item}` |
| POST | `/lessons/:id/complete` | `{version, reason}` → `{item}` |
| GET | `/lessons/:id/history` | Página de registros antes/depois e ator |
| POST | `/lessons/:id/change-requests` | `{version, reason, proposedStart, proposedEnd}` → `201 {item}` |
| GET | `/lesson-change-requests` | Página de pedidos no escopo |
| GET | `/lesson-change-requests/:id` | `{item}` |
| POST | `/lesson-change-requests/:id/review` | `{status, reviewNote?}` → `{item, lesson}` |
| GET | `/workload` | Página de indicadores e `lessonHourMinutes` |
| GET | `/settings/academic` | `{lessonHourMinutes, timezone}` |
| PATCH | `/settings/academic` | `{lessonHourMinutes}` → configuração persistida |

Listagens recebem `page` e `pageSize`, com até 100 itens por página. Pedidos aceitam filtros `lessonId` e `status`. Carga aceita `classId`, `courseId`, `instructorId` e `curricularUnitId`; esses filtros são combinados ao escopo, nunca o substituem.

A resposta de aula inclui os dados anteriores mais `completedAt`, `canceledReason`, `rescheduleCount` e permissões `canReschedule`, `canCancel`, `canComplete` e `canRequestChange`. O campo interno de privacidade não é exposto no DTO de aula.

Respostas usuais: `401` para sessão inválida; `403` para ação fora do perfil/escopo; `404` para registro inexistente; `409` para versão, estado, concorrência ou conflito de agenda; `422` para dados inválidos. As falhas de agendamento mantêm o formato de detalhes de conflito já usado na criação/publicação.

## Persistência e notificações

A migration aditiva `202611120004_lesson_lifecycle` acrescenta `reschedule_count` e `canceled_from_draft` a `lessons`; `lesson_version` e `review_note` a `lesson_change_requests`; checks de integridade; e o singleton acadêmico inicial, apenas quando ainda não existe. As 20 tabelas de domínio são preservadas.

Solicitações legadas podem ter versão-base nula. Elas continuam consultáveis e podem ser rejeitadas, mas não aprovadas sem uma proposta completa e uma versão-base válida. Reagendamentos novos têm seu contador atualizado transacionalmente; o histórico permanece a fonte dos detalhes de cada alteração.

Notificações internas são genéricas e não incluem o motivo da alteração ou observações pessoais. Rascunhos e suas alterações não geram avisos ao instrutor como se fossem aulas publicadas. Destinatários administrativos recebem avisos conforme o perfil e o vínculo; a leitura das notificações continua restrita à própria conta.

Na v0.7.0, a central de [relatórios](reports.md) exporta carga do período, histórico de alterações e outros documentos em PDF/CSV. Rascunhos e rascunhos cancelados são excluídos para todos os perfis. A carga exportada considera somente as aulas públicas do período e pode diferir do painel interno descrito acima. Na v0.8.0, [sequências semanais e painel](planning.md) acrescentam criação recorrente revisável e indicadores reais. As aulas criadas em sequência seguem os mesmos fluxos individuais descritos neste documento. Busca automática de janelas alternativas e relatórios administrativos adicionais continuam pendentes. Os estados finais não recebem ações de desfazer apresentadas como disponíveis nesta versão.

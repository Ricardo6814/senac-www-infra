> Atualização v0.9.0: [busca automática de horários e salas](automation.md) e [relatórios administrativos](reports.md) implementados. As descrições de versões anteriores abaixo devem ser lidas com esse complemento. Ensaios atuais em [validação v0.9.0](validation-etapa-9.md); instalação real em [aceite](acceptance.md).

# Disponibilidade e solicitações — etapa 4

A versão 0.4.0 permite manter a disponibilidade semanal dos instrutores, registrar exceções, acompanhar sua análise e consultar notificações internas. Grades, solicitações, decisões e avisos usam o PostgreSQL local.

A interface oferece os menus **Disponibilidade**, **Solicitações** e **Notificações** para os perfis autenticados. O backend aplica as permissões e o escopo de cada operação.

## Permissões e vínculo de conta

| Operação | Administrador | Coordenador | Instrutor |
|---|---|---|---|
| Consultar grade semanal | Todos os instrutores | Todos os instrutores | Somente o próprio cadastro |
| Alterar grade semanal | Instrutores ativos | Instrutores ativos atribuídos às suas turmas ativas | Próprio cadastro ativo |
| Criar solicitação excepcional | Instrutores ativos | Instrutores ativos atribuídos às suas turmas ativas | Próprio cadastro ativo |
| Consultar solicitações e observações | Todas | Instrutores atribuídos às suas turmas ativas | Somente o próprio cadastro |
| Aprovar ou rejeitar | Permitido | Dentro do mesmo escopo | Bloqueado |
| Consultar e marcar notificações | Somente a própria conta | Somente a própria conta | Somente a própria conta |

O escopo do coordenador é estabelecido pelos vínculos de UC/instrutor em uma turma com status `ACTIVE` e pelos coordenadores autorizados dessa turma. A consulta global da grade semanal não concede acesso global aos motivos pessoais das solicitações.

A conta com perfil Instrutor precisa estar vinculada a um cadastro acadêmico de instrutor. O administrador define esse vínculo em **Instrutores → Editar → Conta de acesso vinculada**. Uma conta sem vínculo recebe uma lista vazia e a orientação para procurar a administração; não pode escolher outro cadastro.

Um cadastro inativo pode ser consultado, mas não recebe novas grades ou solicitações. Solicitações já existentes podem continuar sendo analisadas por administrador ou coordenador autorizado. A inativação não apaga os registros.

## Grade semanal

Em **Disponibilidade**, selecione o instrutor. Quando houver permissão de edição, adicione os dias e horários habituais e clique em **Salvar disponibilidade**.

- Dias usam `0` para domingo até `6` para sábado.
- Cada período tem início e fim em minutos locais desde a meia-noite.
- São permitidos até 100 períodos, incluindo vários períodos no mesmo dia.
- O fim deve ser posterior ao início; horários sobrepostos no mesmo dia são recusados.
- Períodos consecutivos são permitidos. Por exemplo, 08:00–10:00 e 10:00–12:00 cobrem uma aula de 09:00–11:00.
- `24:00` pode ser usado como fim do dia, equivalente a 1440 minutos. Um período individual não atravessa a meia-noite; divida-o entre os dois dias.
- Um dia sem períodos indica ausência de disponibilidade. Salvar `periods: []` remove a grade semanal; a interface exige a confirmação explícita dessa ação.

O `PUT` substitui a grade inteira em uma única transação. Uma entrada inválida não deixa uma grade parcialmente gravada. A auditoria registra o autor e os períodos antes e depois da alteração.

A cobertura de aulas considera o fuso `America/Sao_Paulo`, os limites exatos dos intervalos, a travessia de dia e transições históricas de horário de verão. A grade é habitual e recorrente; viagens, férias e outras exceções pertencem ao módulo de solicitações.

## Solicitações excepcionais

Em **Solicitações**, clique em **Nova solicitação**, escolha o instrutor autorizado, informe início, fim, motivo e observação opcional. Os motivos disponíveis são:

| Código da API | Texto apresentado |
|---|---|
| `TRAVEL` | Viagem |
| `MEDICAL` | Consulta médica |
| `PERSONAL` | Compromisso pessoal |
| `VACATION` | Férias |
| `LEAVE` | Licença |
| `OTHER` | Outro motivo |

A observação da solicitação aceita até 3.000 caracteres. Informe somente os detalhes necessários à organização acadêmica. O motivo e a observação ficam restritos aos perfis e escopos que podem consultar aquela solicitação; não são copiados para notificações ou para a auditoria.

As datas da interface usam o horário de Brasília, com apresentação brasileira e relógio de 24 horas. Os campos de criação aceitam datas entre 2020 e 2200. A conversão do formulário envia instantes ISO com segundos e offset explícito, por exemplo `2090-06-01T19:00:00-03:00`, sem depender do fuso configurado no navegador. A API também aceita instantes ISO em UTC (`Z`) dentro da faixa permitida. O término deve ser posterior ao início.

Toda solicitação nasce com status `PENDING`, inclusive quando registrada pela administração. Exceções sobrepostas são permitidas; nenhuma solicitação é aprovada automaticamente.

## Análise e histórico da decisão

A lista permite filtrar por instrutor autorizado e status. Abra **Detalhes** para consultar observações, aulas afetadas e, quando autorizado, registrar a decisão.

| Estado | Significado |
|---|---|
| `PENDING` | Aguardando análise |
| `APPROVED` | Indisponibilidade aprovada |
| `REJECTED` | Solicitação rejeitada |

Administrador ou coordenador dentro do escopo escolhe **Aprovar** ou **Rejeitar** e confirma a decisão. A observação da análise é opcional e aceita até 1.000 caracteres. Um usuário administrativo autorizado pode confirmar um lançamento que ele próprio registrou; não há exigência de uma segunda pessoa. O perfil Instrutor nunca pode aprovar ou rejeitar.

A decisão registra o usuário responsável, o instante da análise e sua observação. Somente uma solicitação pendente pode ser analisada: uma repetição ou a segunda decisão concorrente retorna `409`. Esta versão não oferece reabertura, edição ou exclusão de solicitações já analisadas.

A aprovação registra uma exceção para a futura validação de agendamentos. Solicitações pendentes ou rejeitadas não representam um bloqueio aprovado.

## Aulas afetadas

Ao alterar a grade semanal, o sistema procura aulas que deixariam de estar cobertas pelos novos períodos. Ao criar, detalhar ou analisar uma exceção, procura aulas com sobreposição no período solicitado.

Os avisos consideram aulas não canceladas cujo término ainda está no futuro. A regra de sobreposição é `inícioA < fimB` e `fimA > inícioB`: intervalos consecutivos sem interseção não geram conflito.

Os detalhes respeitam o perfil:

- Administrador vê as aulas pertinentes ao instrutor.
- Coordenador vê somente aulas das suas turmas ativas.
- Instrutor vê somente suas próprias aulas.

`affectedCount` informa o total dentro desse escopo. `affectedLessons` contém até 100 registros, com turma, UC, sala, início, fim e status. Quando a contagem exceder a lista, a interface informa que há mais aulas para verificar; não apresenta detalhes de turmas fora do escopo.

**Nenhuma dessas operações cancela, modifica ou reagenda aulas automaticamente.** Os registros e o histórico das aulas são preservados, inclusive quando a indisponibilidade é aprovada. Os avisos em uma solicitação rejeitada continuam sendo uma consulta da sobreposição daquele período; não significam bloqueio aprovado.

## Notificações internas

Administradores ativos e coordenadores das turmas ativas do instrutor recebem avisos de novas solicitações. O resultado da análise também é comunicado à conta ativa do instrutor e ao solicitante ativo. Uma alteração semanal que afete aulas gera aviso aos responsáveis autorizados, mesmo quando parte das aulas não é visível ao autor da alteração.

As mensagens são genéricas e não incluem motivo, observações pessoais ou detalhes de aulas fora do escopo. Elas ficam na tabela `notifications`; não há envio por e-mail, mensageiros ou serviços externos.

O menu mostra a quantidade de notificações não lidas da própria conta. Em **Notificações**, é possível paginar a lista, filtrar as não lidas e usar **Marcar como lida**. A operação é idempotente: repetir a marcação mantém o registro já lido. Tentar marcar uma notificação alheia retorna `404`.

## Contrato da API

Base: `/api/v1`. Todas as rotas exigem sessão válida. Escritas exigem `Origin` igual a `APP_ORIGIN`, como nos demais módulos. O navegador envia esse cabeçalho automaticamente.

| Método | Caminho | Resultado |
|---|---|---|
| `GET` | `/availability/instructors` | `{items,total,page,pageSize}` com os instrutores e as permissões `canManage`/`canReview` |
| `GET` | `/instructors/:id/availability` | `{instructor,periods}` |
| `PUT` | `/instructors/:id/availability` | `{instructor,periods,affectedLessons,affectedCount}` |
| `POST` | `/instructors/:id/unavailability` | `201` e `{item,affectedLessons,affectedCount}` |
| `GET` | `/unavailability` | `{items,total,page,pageSize}` |
| `GET` | `/unavailability/:id` | `{item,affectedLessons,affectedCount}` |
| `POST` | `/unavailability/:id/review` | `{item,affectedLessons,affectedCount}` |
| `GET` | `/notifications` | `{items,total,page,pageSize,unreadCount}` |
| `PATCH` | `/notifications/:id/read` | `{item}` |

A paginação aceita `page` a partir de 1 e `pageSize` de 1 a 100. A lista de instrutores aceita pesquisa `q`; solicitações aceitam `instructorId` e `status`; notificações aceitam `unreadOnly=true` ou `false`.

Exemplo de substituição semanal:

```json
{
  "periods": [
    {"weekday": 1, "startMinute": 480, "endMinute": 720},
    {"weekday": 1, "startMinute": 780, "endMinute": 1080}
  ]
}
```

Exemplo de solicitação:

```json
{
  "startsAt": "2090-06-01T19:00:00-03:00",
  "endsAt": "2090-06-01T22:00:00-03:00",
  "reason": "TRAVEL",
  "notes": "Ausência informada para planejamento."
}
```

Exemplo de análise:

```json
{"status": "APPROVED", "reviewNote": "Período confirmado pela coordenação."}
```

Schemas estritos rejeitam campos desconhecidos. Respostas usuais: `401` para sessão inválida, `403` para falta de permissão, `404` para registro inexistente ou notificação alheia, `409` para solicitação já analisada e `422` para dados ou estado incompatíveis. Swagger acompanha as rotas implementadas em `/api/docs`.

## Persistência e migrations

A etapa mantém as 20 tabelas de domínio existentes. A migration `202611120002_availability_review` acrescenta a `instructor_unavailability` os campos `requested_by_id`, `reviewed_by_id`, `reviewed_at` e `review_note`, suas relações e índices. Os campos de autoria/revisão são anuláveis para preservar solicitações legadas cuja autoria é desconhecida; o serviço preenche a autoria dos novos registros e os metadados de novas decisões.

A migration `202611120003_administrative_review` mantém a possibilidade de revisão administrativa explícita do próprio lançamento. Nenhuma dessas alterações remove dados de solicitações ou aulas. Use `prisma migrate deploy` pelo comando documentado do projeto; não substitua as migrations por `db push`.

Escritas compartilham os locks transacionais dos cadastros e da gestão de contas. O ator, sua ativação, o perfil e a versão da sessão são revalidados antes de gravar. Solicitação, auditoria e notificações são confirmadas na mesma transação.

## Próxima integração

Disponibilidades e exceções já estão persistidas e podem ser consultadas pelos serviços seguintes. Na v0.5.0, a criação/publicação manual de aulas e o calendário interativo passaram a consultar a grade e exceções aprovadas para impedir novos horários incompatíveis. Reagendamento e confirmação de aula ministrada estão implementados na v0.6.0; a v0.7.0 acrescenta [relatórios PDF/CSV](reports.md) de aulas públicas, sem exportar observações pessoais de disponibilidade. Na v0.8.0, [sequências semanais e painel](planning.md) reutilizam as regras atuais: a sequência identifica datas incompatíveis e o diagnóstico administrativo apenas orienta revisão. Busca automática e relatórios administrativos foram acrescentados na v0.9.0. Aprovar uma indisponibilidade nesta versão não altera aulas existentes.

Rascunhos não são apresentados ao instrutor nos avisos de disponibilidade, e rascunhos cancelados também permanecem privados. Avisos administrativos continuam considerando reservas em rascunho, sem expor seus detalhes ao instrutor.

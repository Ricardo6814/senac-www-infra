> Atualização v0.9.0: [busca automática de horários e salas](automation.md) e [relatórios administrativos](reports.md) implementados. As descrições de versões anteriores abaixo devem ser lidas com esse complemento. Ensaios atuais em [validação v0.9.0](validation-etapa-9.md); instalação real em [aceite](acceptance.md).

# Calendário de aulas e calendário acadêmico — etapa 5

Esta etapa apresenta as aulas persistidas no PostgreSQL em um calendário FullCalendar e permite criar aulas individuais ou publicar rascunhos. Um segundo módulo mantém feriados, recessos, eventos, dias letivos especiais e bloqueios acadêmicos. Os dois módulos compartilham as regras e as transações do backend.

## Permissões

| Operação | Administrador | Coordenador | Instrutor |
|---|---|---|---|
| Consultar aulas | Todas | Turmas autorizadas | Próprio cadastro, exceto rascunhos |
| Criar aula | Permitido | Turmas autorizadas e ativas | Bloqueado |
| Publicar rascunho | Permitido | Turmas autorizadas | Bloqueado |
| Consultar calendário acadêmico | Permitido | Permitido | Permitido |
| Criar ou editar período acadêmico | Permitido | Bloqueado | Bloqueado |

A autorização definitiva ocorre no servidor. A conta de instrutor precisa estar vinculada ao cadastro acadêmico para consultar a agenda própria. Ocultar um filtro ou um botão não concede permissão de acesso.

## Calendário de aulas

O calendário oferece mês, semana e dia, com horários no fuso America/Sao_Paulo e interface em português. Os filtros de turma, instrutor, curso, sala e status restringem os registros consultados. A consulta usa interseção de intervalos, com início inclusivo e fim exclusivo, e paginação; o frontend busca todas as páginas necessárias ao período exibido.

Os estados são:

- **Rascunho (DRAFT):** planejamento salvo, que já reserva instrutor, turma, sala e carga. Não aparece na agenda do instrutor.
- **Publicada (PUBLISHED):** aula disponível na agenda autorizada.
- **Realizada (COMPLETED)** e **cancelada (CANCELED):** estados finais registrados pelos fluxos da etapa 6, conforme perfil e situação da aula.

Selecionar uma aula abre seus detalhes: turma, curso, UC, instrutor, sala, horário, duração e status. Na v0.6.0, reagendamento, cancelamento e confirmação de realização passaram a estar disponíveis nos detalhes conforme situação/perfil. A v0.8.0 acrescenta criação de sequências semanais com prévia e confirmação. O calendário não habilita arrastar/redimensionar eventos sem um fluxo validado de alteração.

### Criação manual

1. Selecionar uma turma ativa autorizada.
2. Selecionar o vínculo da UC com o instrutor responsável. Instrutor e turma são derivados desse vínculo, evitando combinações arbitrárias.
3. Selecionar sala, data e horários no fuso institucional.
4. Escolher salvar como rascunho ou publicar explicitamente.
5. Confirmar o formulário e avaliar qualquer conflito informado pelo servidor.

A data e os horários devem respeitar o período, os dias habituais e o horário padrão da turma. O fim `24:00` representa a meia-noite seguinte, exclusiva; uma aula individual não atravessa o dia civil de São Paulo. O backend também exige duração positiva em minutos inteiros.

Publicar um rascunho executa novamente todas as validações, pois disponibilidade ou bloqueios podem ter mudado desde sua criação. A versão do registro enviada pelo cliente impede publicar uma versão desatualizada.

### Conflitos e carga

Antes de salvar ou publicar, o backend verifica:

- Estado ativo da turma, curso, UC, instrutor e sala.
- Pertencimento da UC ao curso e habilitação do instrutor.
- Datas, dia letivo e horário permitido da turma.
- Cobertura integral pela disponibilidade semanal, inclusive períodos consecutivos.
- Indisponibilidade excepcional com estado APPROVED. Solicitações PENDING ou REJECTED não bloqueiam por si só.
- Bloqueios e dias especiais do calendário acadêmico.
- Sobreposição de instrutor, turma ou sala: `inicioA < fimB && fimA > inicioB`. Aulas consecutivas são permitidas.
- Carga do vínculo turma/UC, somando aulas não canceladas, inclusive rascunhos. Aulas canceladas liberam carga e recursos, mantendo seus registros.

A validação e a gravação usam transação e os mesmos locks das alterações de cadastros/disponibilidade. As constraints GiST do PostgreSQL continuam como defesa contra sobreposição concorrente. Duas gravações concorrentes não podem reservar o mesmo recurso nem exceder conjuntamente a carga disponível.

Conflitos retornam `409` com mensagem e, quando disponível, uma lista em `details.conflicts`. Referências e horários inválidos retornam `422`; falta de permissão retorna `403`. Dados de uma aula de outra coordenação não são expostos no detalhe do conflito: a mensagem pode indicar recurso ocupado sem revelar turma ou UC de outro escopo.

## Calendário acadêmico

Cada registro possui nome, tipo, data inicial, data final e a opção **permite agendamentos**. As datas são civis e inclusivas no fuso institucional; por exemplo, 10/06 a 12/06 abrange integralmente os três dias.

Tipos disponíveis:

- Feriado nacional, estadual ou municipal.
- Recesso.
- Evento institucional.
- Dia letivo especial.
- Bloqueio.

A permissão explícita controla o agendamento; o nome do tipo sozinho não bloqueia nem libera datas.

### Prioridade das regras

Um registro com `allowsScheduling=false` impede novos agendamentos nos dias abrangidos. Qualquer bloqueio false prevalece sobre registros true sobrepostos.

Um registro com `allowsScheduling=true` pode permitir um dia fora dos dias habituais da turma. Ele não dispensa horário padrão, disponibilidade do instrutor, habilitação, carga ou validação dos recursos.

Editar um registro para permitir agendamentos mantém seu histórico auditado. Não existe exclusão física de períodos nesta etapa. Antes de considerar uma data liberada, verificar se existe outro bloqueio false no mesmo dia.

### Aulas já existentes

Criar ou editar um bloqueio não cancela, remove ou reagenda aulas. O serviço retorna até 100 detalhes de aulas futuras não canceladas sobrepostas, com a contagem total de aulas afetadas. A lista é apresentada somente ao administrador que executa a alteração.

Administradores e responsáveis pelas aulas recebem notificações internas genéricas para consultar o calendário e avaliar as aulas. Motivos pessoais, observações de indisponibilidade e detalhes de aulas de outros escopos não aparecem no texto dessas notificações. Aulas de turmas inativas também são preservadas e podem gerar alerta administrativo quando ainda estão no futuro.

## Contrato da API

Base `/api/v1`.

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/calendar/options` | Turmas/vínculos disponíveis no escopo, paginados |
| GET | `/lessons` | Página de aulas no intervalo e filtros autorizados |
| GET | `/lessons/:id` | `{item}` com detalhes da aula |
| POST | `/lessons` | `201 {item}` após validação e auditoria |
| POST | `/lessons/:id/publish` | `{item}` após revalidação e controle de versão |
| GET | `/academic-calendar` | Página de registros acadêmicos |
| POST | `/academic-calendar` | `201 {item,affectedLessons,affectedCount}` |
| PATCH | `/academic-calendar/:id` | `{item,affectedLessons,affectedCount}` |

A consulta de aulas recebe `start` e `end` ISO com fuso explícito e um intervalo máximo de 93 dias. Pode filtrar `classId`, `instructorId`, `roomId`, `courseId` e `status`, com até 500 itens por página. As consultas de calendário acadêmico aceitam pesquisa por nome, intervalo de datas e `allowsScheduling`.

Exemplo de criação individual:

```json
{
  "assignmentId": "UUID-DO-VINCULO-TURMA-UC",
  "roomId": "UUID-DA-SALA",
  "startsAt": "2090-06-01T19:00:00-03:00",
  "endsAt": "2090-06-01T22:00:00-03:00",
  "status": "DRAFT"
}
```

Exemplo de bloqueio institucional:

```json
{
  "name": "Recesso institucional",
  "kind": "RECESS",
  "startsOn": "2090-07-01",
  "endsOn": "2090-07-10",
  "allowsScheduling": false
}
```

Os UUIDs dos exemplos são descritivos e devem ser substituídos por identificadores reais. Escritas exigem sessão válida e Origin autorizado. Swagger acompanha as rotas implementadas em `/api/docs`.

## Sequências semanais — v0.8.0

**Criar sequência** permite à administração/coordenação autorizada escolher vínculo de UC/instrutor, sala, período inclusivo de até 366 dias, dias da semana e uma janela fixa. A carga informada é **adicional**, em minutos de relógio; as aulas existentes não canceladas, inclusive rascunhos, já reservam parte da carga prevista.

A prévia percorre as datas escolhidas em ordem, reutiliza todas as validações de agendamento e informa datas incompatíveis sem gravar aulas ou reservar recursos. Propõe até 100 aulas; a última pode ser mais curta para atingir a carga exata. Uma proposta incompleta mostra minutos faltantes e não pode ser confirmada. Não há tentativa automática de outros horários ou salas.

Após revisar, o usuário escolhe **Salvar sequência em rascunho** ou **Publicar sequência**. O plano assinado expira em dez minutos e só pode ser confirmado pelo autor autorizado. O servidor revalida as condições atuais e grava toda a sequência na mesma transação, com auditoria e proteção contra confirmação repetida. Um conflito novo recusa todas as aulas da tentativa. Aulas criadas seguem os fluxos individuais de alteração; não há edição coletiva da sequência.

Contratos: `POST /lessons/series/preview` e `POST /lessons/series/confirm`. Regras, campos, painel inicial e exemplos em [planning.md](planning.md). A visão de painel é somente de consulta; o diagnóstico de até 100 aulas não modifica o calendário.

## Persistência e próximas etapas

Esta etapa utiliza `lessons`, `academic_calendar`, relacionamentos e constraints já existentes, sem nova migration de schema. Criação/publicação de aula e manutenção de períodos são auditadas dentro da transação. O calendário acadêmico compartilha a ordem dos locks do agendamento, evitando aprovar uma aula ao mesmo tempo que um bloqueio conflitante é confirmado sem revalidação.

Reagendamento com histórico, cancelamento, conclusão e pedidos do instrutor foram implementados na v0.6.0. Na v0.7.0, **Exportar PDF** abre a central de [relatórios](reports.md) com período e filtros do calendário, inclusive sala. Prévia, PDF e CSV excluem rascunhos para todos os perfis; canceladas anteriormente públicas são opcionais. A v0.8.0 acrescenta painel e recorrência em janela fixa, sem nova migration. Propostas automáticas e relatórios administrativos estão disponíveis na v0.9.0. Consulte os ensaios posteriores de navegador/Compose/HTTPS em validation.md; impressão física e implantação final ainda precisam do aceite local; não considerar o MVP acadêmico completo apenas pela visualização do calendário.

# Cadastros acadêmicos — etapa 3

Os módulos de instrutores, cursos, Unidades Curriculares (UCs), turmas e salas utilizam PostgreSQL e são acessados pela API REST. As regras ficam nos serviços do backend; o frontend apresenta formulários, consulta listas e comunica os erros retornados pelo servidor. Esta etapa utiliza o modelo relacional e as constraints já existentes, sem mudança de schema ou nova migration.

## Permissões

| Operação | Administrador | Coordenador | Instrutor |
|---|---|---|---|
| Consultar instrutores, cursos e UCs | Permitida | Permitida | Indisponível nesta etapa |
| Criar ou editar instrutores, cursos e UCs | Permitida | Permitida | Bloqueada |
| Consultar salas e laboratórios | Permitida | Permitida | Bloqueada |
| Criar ou editar salas e laboratórios | Permitida | Bloqueada | Bloqueada |
| Consultar ou editar turmas | Todas | Somente turmas sob sua coordenação | Bloqueada |
| Criar turma | Permitida | Permitida, com vínculo automático à própria conta | Bloqueada |
| Definir coordenadores de turma | Permitida | Bloqueada | Bloqueada |
| Vincular conta de acesso a instrutor | Permitida | Bloqueada | Bloqueada |

A autorização definitiva ocorre no backend. Ocultar um menu não concede nem substitui permissões. Todas as operações de escrita exigem sessão válida e origem autorizada; perfil, ativação e versão da sessão são revalidados dentro da transação.

A leitura de cadastros por instrutores será integrada à agenda própria nas etapas seguintes. Um perfil Instrutor não recebe acesso administrativo mesmo que exista um vínculo incorreto na tabela de coordenadores de turma.

## Contrato da API

Base: `/api/v1`. Recursos: `instructors`, `courses`, `curricular-units`, `classes` e `rooms`.

| Método | Caminho | Resultado |
|---|---|---|
| GET | `/{recurso}` | Lista paginada com filtros |
| GET | `/{recurso}/:id` | Registro e seus vínculos |
| POST | `/{recurso}` | Registro criado, status 201 |
| PATCH | `/{recurso}/:id` | Registro atualizado, status 200 |

A listagem retorna:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "pageSize": 20
}
```

Consulta individual, criação e edição retornam `{ "item": { ... } }`. Os filtros comuns são `q`, `status`, `page` e `pageSize`; turmas aceitam também `courseId`. `q` pesquisa campos de identificação sem distinguir maiúsculas e minúsculas. `status` usa `ACTIVE` ou `INACTIVE`. A paginação aceita até 100 registros por página. O coordenador recebe apenas suas turmas, inclusive nas consultas filtradas.

Não há rota DELETE para esses cadastros. A desativação usa PATCH com `status: "INACTIVE"`. PATCH preserva campos omitidos e exige ao menos um campo. Campos desconhecidos, tipos inválidos, identificadores incorretos e vínculos repetidos são rejeitados.

## Campos e relações

### Instrutores

Campos principais: `name`, `email`, `phone`, `internalCode`, `expertise`, `notes`, `status`, `qualifiedUnitIds` e `userId`.

`qualifiedUnitIds` é uma lista de IDs de UCs para as quais o instrutor está habilitado. A habilitação por UC pode ser utilizada nos diferentes cursos que contêm aquela UC. Novas habilitações exigem UCs ativas. Uma habilitação já utilizada por um vínculo de turma não pode ser removida.

`userId` associa o cadastro acadêmico a uma conta de acesso ativa com perfil INSTRUCTOR. Apenas administradores podem fornecer esse campo, inclusive para desvincular com `null`. Uma conta não pode estar vinculada a dois instrutores. A associação não altera automaticamente o nome, e-mail ou senha da conta de acesso.

O e-mail é normalizado para minúsculas; matrícula/código interno é normalizado para maiúsculas quando informado. Campos opcionais anuláveis podem ser limpos com `null`.

### Cursos

Campos: `code`, `name`, `modality`, `workloadMinutes`, `description`, `status` e `units`.

`units` contém linhas no formato:

```json
{
  "curricularUnitId": "UUID-DA-UC",
  "executionOrder": 1
}
```

Cada UC aparece uma vez por curso e cada ordem de execução é única naquele curso. Uma UC pode pertencer a vários cursos. A soma das cargas das UCs não pode superar a carga total do curso. Uma UC utilizada por uma turma daquele curso não pode ser retirada do curso.

### Unidades Curriculares

Campos: `code`, `name`, `workloadMinutes`, `description` e `status`.

A carga da UC limita o valor atribuído a ela em cada turma. Reduzir a carga não pode invalidar vínculos já existentes. Aumentar a carga também não pode fazer a soma das UCs superar a carga de qualquer curso vinculado. As associações com cursos e a ordem de execução são mantidas no cadastro de cursos.

### Salas e laboratórios

Campos: `name`, `identification`, `type`, `capacity`, `resources` e `status`.

`type` usa `CLASSROOM` ou `LABORATORY`; `resources` é uma lista de textos e `capacity` deve ser positiva. Administradores mantêm esses dados e coordenadores podem consultá-los para definir a sala padrão da turma. A sala padrão ainda não constitui uma reserva de horário: a reserva será validada na criação de aulas.

### Turmas

Campos principais: `code`, `name`, `courseId`, `startDate`, `endDate`, `shift`, `weekdays`, `defaultStartMinute`, `defaultEndMinute`, `roomId`, `status`, `notes`, `units` e `coordinatorIds`.

Datas trafegam como `AAAA-MM-DD` e representam datas acadêmicas, sem conversão do dia pelo fuso do navegador. A apresentação ao usuário utiliza o padrão brasileiro. `weekdays` usa 0 para domingo até 6 para sábado, sem repetição. Horários padrão são minutos desde a meia-noite; o final deve ser posterior ao inicial e pode chegar a 1440, que representa o fim do dia.

Cada linha de `units` contém:

```json
{
  "curricularUnitId": "UUID-DA-UC",
  "instructorId": "UUID-DO-INSTRUTOR",
  "workloadMinutes": 3600
}
```

A UC deve pertencer ao curso; o instrutor precisa estar habilitado para ela. Novos vínculos exigem registros ativos. A carga da linha não pode exceder a carga da UC, e a soma das linhas da turma não pode exceder a carga do curso. A mesma UC não aparece duas vezes na turma. As respostas incluem também o ID persistente de cada vínculo.

`coordinatorIds` define as contas autorizadas a gerenciar a turma. Somente administradores podem fornecer esse campo; novas inclusões exigem contas ativas com perfil COORDINATOR. Na criação por coordenador, o serviço cria automaticamente o vínculo com a conta solicitante. Um coordenador não pode atribuir ou remover coordenadores, mesmo em sua própria turma.

Um administrador pode preservar um coordenador já vinculado cuja conta foi desativada, sem precisar removê-lo para editar outro campo da turma. A conta inativa continua sem acesso ao sistema. A reativação da conta é uma operação administrativa separada.

## Carga horária

A API e o banco armazenam cargas em minutos inteiros de relógio. A interface apresenta as cargas em horas-relógio e converte o valor antes da gravação; por exemplo, 60 horas correspondem a `workloadMinutes: 3600`. Isso evita confundir a unidade interna com a equivalência configurável de hora-aula.

Esta etapa valida a coerência das cargas dos cadastros e vínculos. O acompanhamento completo de horas planejadas, publicadas, realizadas e restantes será implementado com os módulos de aulas e relatórios. Não há carga realizada fictícia apresentada como dado operacional.

## Preservação de registros e histórico

Inativar um cadastro não apaga seus vínculos, aulas ou auditoria e não cancela aulas automaticamente. Relações existentes com registros inativos podem ser preservadas durante a edição; novas relações exigem registros ativos conforme as regras do módulo.

A edição de turma preserva os IDs dos vínculos de UC que permanecem. Se um vínculo possui qualquer aula, inclusive cancelada, ele não pode ser removido nem ter seu instrutor substituído por meio do cadastro. Sua carga não pode ser reduzida abaixo da soma dos minutos de aulas não canceladas. A alteração de curso é bloqueada quando a turma já possui vínculos de UC ou aulas.

O período da turma não pode ser reduzido de modo a excluir aulas registradas, inclusive canceladas. Essa verificação considera as datas das aulas em America/Sao_Paulo e o fim exclusivo do intervalo. Alterar dias e horários padrão não altera aulas existentes: esses campos orientam futuros agendamentos.

Operações de escrita e auditoria são atômicas. Bloqueios transacionais compartilhados serializam mudanças de cadastros e alterações administrativas de contas, evitando que a validação de um vínculo concorra com uma mudança de perfil incompatível. Histórico de aulas e auditoria continuam protegidos pelas constraints e triggers já existentes.

## Alteração de perfil de contas vinculadas

A gestão de usuários impede mudar uma conta vinculada a instrutor para um perfil diferente de INSTRUCTOR. Também impede mudar uma conta vinculada à coordenação de turmas para um perfil diferente de COORDINATOR. O administrador deve remover os vínculos correspondentes antes de alterar o perfil. Desativar a conta é permitido e revoga suas sessões, preservando o cadastro acadêmico e seus vínculos.

## Erros e sequência recomendada

| Status | Situação |
|---|---|
| 401 | Sessão ausente, expirada ou revogada |
| 403 | Perfil, turma ou origem sem autorização |
| 404 | Registro principal não encontrado |
| 409 | Duplicidade ou alteração incompatível com vínculos/aulas existentes |
| 422 | Campos inválidos, nova relação inexistente/inativa, habilitação ausente ou carga incompatível |

Uma sequência prática é cadastrar UCs, associá-las aos cursos, cadastrar instrutores e suas habilitações, cadastrar salas e então criar turmas com os vínculos necessários. Administradores podem vincular previamente as contas de acesso dos instrutores e definir os coordenadores responsáveis por cada turma.

Disponibilidade e exceções foram acrescentadas na v0.4.0, calendário manual na v0.5.0, reagendamento na v0.6.0 e [relatórios PDF/CSV](reports.md) na v0.7.0. Os atalhos de exportação dos cadastros abrem a central com filtros preenchidos; somente aulas públicas podem ser distribuídas. A v0.8.0 acrescenta [painel e sequências semanais revisáveis](planning.md); busca automática de janelas alternativas e relatórios administrativos adicionais seguem pendentes. Os cadastros não publicam aulas nem geram reservas automaticamente.

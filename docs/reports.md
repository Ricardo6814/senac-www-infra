# Relatórios e exportações — etapa 7

A central **Relatórios** consulta o PostgreSQL e gera documentos localmente. A mesma regra de seleção de dados alimenta a prévia, o PDF e o CSV. Cada consulta usa uma leitura consistente; se os dados mudarem entre a prévia e a exportação, o arquivo refletirá a consulta mais recente. Não há API externa, CDN ou serviço de conversão: o backend usa PDFKit para o PDF e codificação UTF-8 para o CSV.

## Documentos disponíveis

| Tipo na API | Documento | Período permitido | Seleção obrigatória |
|---|---|---|---|
| `class-weekly` | Horário semanal por turma | De 1 a 7 dias inclusivos | Turma |
| `instructor-schedule` | Horário individual do instrutor | De 1 a 366 dias inclusivos | Instrutor |
| `monthly-calendar` | Calendário mensal de aulas | Datas dentro de um único mês | Nenhuma além do período |
| `workload` | Carga horária | De 1 a 366 dias inclusivos | Nenhuma além do período |
| `changes` | Alterações de aulas | De 1 a 366 dias inclusivos | Nenhuma além do período |
| `planning` | Planejamento de aulas publicadas | De 1 a 366 dias inclusivos | Nenhuma além do período |

Datas de consulta usam `AAAA-MM-DD`, entre 2020 e 2200. O primeiro e o último dia são inclusivos no fuso `America/Sao_Paulo`. A consulta de aulas usa interseção com esse período: se apenas parte de uma aula estiver no intervalo, a duração integral é apresentada, com essa regra indicada nas observações do documento.

O limite é de **2.000 registros por relatório**. Quando excedido, o servidor retorna `422` e orienta reduzir o período ou aplicar filtros. Não há truncamento silencioso. No relatório de alterações, a leitura de muitos eventos exclusivos de rascunho também pode exigir um período menor.

## Permissões e publicação

- **Administrador:** dados de todas as turmas.
- **Coordenador:** somente suas turmas autorizadas, inclusive ao filtrar por curso ou instrutor.
- **Instrutor:** somente dados do próprio cadastro acadêmico vinculado à conta.

Um instrutor sem vínculo recebe orientação para procurar a administração; o servidor recusa a exportação com `403`. Selecionar turma ou instrutor fora do escopo também retorna `403`. Turma ou instrutor explicitamente selecionados e inexistentes retornam `404`. Filtros nunca ampliam as permissões.

**Nenhum perfil exporta rascunhos.** Por padrão entram aulas `PUBLISHED` e `COMPLETED`. A opção **Incluir aulas canceladas que já foram publicadas** acrescenta cancelamentos de aulas anteriormente públicas. Um rascunho cancelado continua excluído, mesmo para administração ou coordenação.

Essa regra vale para prévia, PDF e CSV. O fato de um administrador conseguir consultar rascunhos no calendário interno não permite distribuí-los por estes relatórios.

## Filtros e orientação

Além de tipo e período, podem ser usados:

- Turma: `classId`.
- Instrutor: `instructorId`.
- Curso: `courseId`.
- Unidade curricular: `curricularUnitId`.
- Sala: `roomId`.
- Orientação do PDF: `portrait` ou `landscape`.
- Inclusão de canceladas públicas: `includeCanceled=true` ou `false`.

A orientação padrão do backend é paisagem para horário semanal, calendário mensal, alterações e planejamento; os demais usam retrato. A interface permite escolher explicitamente a orientação.

No horário individual, o instrutor autenticado pode ter seu cadastro preenchido automaticamente pelo servidor quando o filtro é omitido. Um usuário administrativo precisa selecionar o instrutor. O relatório semanal sempre exige turma.

Os atalhos **Exportar PDF** do calendário, carga horária, turmas, instrutores, cursos e UCs abrem a central com contexto pré-preenchido. Quando originado do calendário, o período e os filtros correntes, inclusive sala, são preservados. O servidor valida todos os parâmetros novamente; um rótulo recebido da navegação não concede acesso nem substitui o UUID autorizado.

## Consultar, visualizar, baixar e imprimir

1. Abra **Relatórios** ou use um atalho de exportação.
2. Selecione documento, período, filtros e orientação.
3. Clique em **Gerar prévia**. A tabela permite consultar todos os registros, com paginação de 20 linhas na interface.
4. Use **Visualizar PDF**, **Baixar PDF** ou **Exportar CSV**.
5. Na visualização do PDF, use **Imprimir PDF**. Se o navegador não permitir impressão incorporada, use **Abrir em nova aba** e o controle de impressão do visualizador ou `Ctrl+P`.

Os arquivos incluem todos os registros do relatório, independentemente da página da prévia. Alterar um filtro limpa a prévia e os arquivos anteriores: é necessário gerar a seleção atual antes de exportar. Consultas e downloads anteriores são cancelados ou descartados quando a seleção ou a sessão muda.

O visualizador PDF depende dos recursos do navegador. Compilação e testes do backend não comprovam interação visual, impressão em dispositivos reais ou compatibilidade de todos os visualizadores. Esses ensaios devem ser feitos na instalação final.

## Carga horária exportada

O relatório compara a carga total prevista do vínculo de UC/turma com as aulas públicas no **período selecionado**:

| Coluna | Cálculo |
|---|---|
| Prevista | Carga total prevista para a UC naquela turma |
| Publicada | Duração das aulas publicadas e realizadas no período |
| Realizada | Duração apenas das aulas `COMPLETED` no período |
| Restante | Prevista menos realizada no período, com mínimo zero |
| Conclusão | Realizada no período dividida pela carga total prevista |

As horas são horas de relógio, com 60 minutos. A equivalência atual de minutos por hora-aula, persistida no PostgreSQL, é informada separadamente. Cancelamentos são apresentados separadamente quando solicitados e não compõem a carga publicada/realizada.

A conclusão deste documento **não é o acumulado histórico fora do período**. Os resultados também podem diferir do painel interno de carga horária: esse painel administrativo inclui rascunhos e não limita os totais ao período de exportação. O documento informa essas diferenças em suas observações.

## Relatório de alterações

Neste tipo, `startsOn` e `endsOn` filtram a **data em que a alteração foi registrada**, não a data da aula. As linhas identificam turma, UC, instrutor, antes/depois, motivo, responsável e momento da alteração.

Somente histórico de aulas públicas no escopo pode ser distribuído. Mudanças exclusivas de rascunho são omitidas. Ao publicar uma aula, o lado anterior é identificado como rascunho sem expor horários ainda não publicados; os demais dados são apresentados conforme sua visibilidade.

Snapshots legados sem data ou sala são identificados como não registrados. A exportação não altera o histórico imutável. Motivos aparecem apenas neste relatório restrito ao escopo autorizado; dados de contato, hashes e tokens não são incluídos.

## Formato do PDF

- Papel A4 em retrato ou paisagem.
- Cabeçalho com **SENAC WWW**, **SENAC Caldas Novas – GO**, título, período e emissão no horário de Brasília.
- Tipografia legível, cores discretas, margens para impressão e cabeçalhos de tabela repetidos.
- Quebra de páginas e de células longas preservando o conteúdo completo.
- Rodapé com identificação local e **Página X de Y**.
- Documento vazio informa claramente a ausência de registros.
- Sem logotipo oficial: sua aplicação depende do arquivo e da autorização institucional.

O calendário mensal contém uma grade de segunda a domingo. Aulas com reagendamento registrado são identificadas como **Reagendada**, mantendo também sua situação atual. Se muitas aulas não couberem numa célula, ela aponta para a relação detalhada. A relação completa é incluída em seguida, preservando todos os registros que pertencem ao período e aos filtros.

A emissão é local e não depende de acesso à internet. Foram usados instrumentos de leitura e extração de PDF no ensaio técnico; isso não substitui a verificação do visualizador no navegador da unidade.

## Formato do CSV

CSV em UTF-8 com BOM, separador `;` e linhas `CRLF`, adequado ao uso com planilhas em português brasileiro. A primeira linha contém os nomes das colunas. Aspas, separadores e quebras de linha dos campos são escapados; valores com possível fórmula de planilha recebem prefixo de texto, inclusive quando precedidos de espaços ou controles.

O calendário mensal usa no CSV a relação tabular completa das aulas. O arquivo não incorpora a grade gráfica do PDF. Não são inseridas linhas de metadados antes do cabeçalho, para manter a estrutura tabular estável.

## API REST

Base: `/api/v1`. Todas as rotas exigem autenticação.

| Método | Caminho | Uso |
|---|---|---|
| GET | `/reports/preview` | Documento de prévia em JSON |
| GET | `/reports/export/pdf` | PDF de qualquer tipo |
| GET | `/reports/export/csv` | CSV de qualquer tipo |
| GET | `/reports/classes/:id/schedule/pdf` | Atalho para horário semanal da turma |
| GET | `/reports/instructors/:id/schedule/pdf` | Atalho para horário individual |
| GET | `/reports/workload/pdf` | Atalho para carga horária |
| GET | `/reports/calendar/pdf` | Atalho para calendário mensal |
| GET | `/reports/changes/pdf` | Atalho para alterações |
| GET | `/reports/planning/pdf` | Atalho para planejamento publicado |

Nas três rotas unificadas, `type`, `startsOn` e `endsOn` definem o documento. Os atalhos fixam seu tipo e, quando houver ID no caminho, esse ID é o filtro autoritativo. As demais regras e filtros são os mesmos.

Nas exportações, `download=true` solicita o PDF como anexo; o padrão é `inline`. CSV é sempre anexo. O servidor retorna `application/pdf` ou `text/csv; charset=utf-8`, nome de arquivo seguro e `Cache-Control: no-store`.

Exemplo de prévia semanal:

```text
GET /api/v1/reports/preview?type=class-weekly&startsOn=2090-06-01&endsOn=2090-06-07&classId=UUID_DA_TURMA
```

Exemplo de download:

```text
GET /api/v1/reports/export/pdf?type=planning&startsOn=2090-06-01&endsOn=2090-06-30&orientation=landscape&includeCanceled=false&download=true
```

UUIDs devem corresponder aos registros reais do ambiente. Campos desconhecidos, datas inválidas e combinações incompatíveis retornam `422`. Swagger documenta os contratos em `/api/docs`.

## Persistência e auditoria

Esta etapa usa o modelo existente, sem migration de schema. Os dados do relatório são lidos numa transação consistente. Cada exportação concluída registra `REPORT_EXPORTED` com usuário, tipo, formato, período, filtros identificadores e quantidade de linhas. A prévia não cria esse evento de exportação.

O conteúdo integral do PDF/CSV não é armazenado em `audit_logs` nem enviado a serviços externos. Os arquivos são gerados em memória e entregues ao navegador, que controla o salvamento ou a impressão. A geração não altera aulas, cargas, decisões ou históricos.

Na v0.8.0, o [painel e as sequências semanais](planning.md) acrescentam indicadores reais e criação recorrente revisável. Aulas de uma sequência entram nestes documentos somente depois de publicadas, conforme as mesmas regras de escopo e cancelamento. Na v0.9.0, os relatórios complementares e a busca automática foram implementados; o diagnóstico do painel continua somente de consulta.

## Complementos da v0.9.0

| Tipo | Conteúdo | Acesso |
|---|---|---|
| `availability` | Grade semanal vigente dos instrutores nos dias presentes no período | Administrador/coordenador no escopo |
| `unavailability` | Solicitações que interceptam o período, com situação | Administrador/coordenador no escopo |
| `conflicts` | Revalidação das aulas publicadas, com primeiro impedimento atual | Administrador/coordenador no escopo |
| `cancellations` | Somente cancelamentos de aulas anteriormente públicas | Mesmo escopo das aulas |
| `rescheduled` | Aulas públicas com histórico de reagendamento | Mesmo escopo das aulas |
| `workload-instructor` | Carga agrupada pela identidade do instrutor | Mesmo escopo das aulas |

Todos possuem prévia, PDF e CSV pelas rotas unificadas e atalhos `/reports/TIPO/pdf`. O período é de até 366 dias. Os filtros de turma/curso/UC restringem os instrutores por vínculos autorizados. Contatos, motivos pessoais e observações de solicitações não são exportados.

Disponibilidade é a grade vigente na emissão, e não histórico ou lista de horários livres. Disponibilidade/indisponibilidade recusam filtro de sala e inclusão de cancelamentos, pois não se aplicam a esses registros. Somente indisponibilidades aprovadas impedem agendamentos; pendentes/rejeitadas são identificadas por situação.

Conflitos examina até 200 aulas publicadas no período/filtros; se houver mais, retorna 422 sem relatório parcial. Informa o primeiro impedimento retornado pelas regras atuais, sem garantir a ausência de todos os problemas. Não exporta dados da aula conflitante de outra coordenação, não altera aulas e não inclui rascunhos, canceladas ou realizadas.

Carga por instrutor soma os vínculos no escopo e preserva as definições do relatório de carga: prevista total, publicação/realização no período. Agrupamento usa o identificador, preservando instrutores diferentes com nomes iguais. Cancelamentos seleciona somente canceladas públicas, independentemente da opção genérica de inclusão de canceladas. Reagendadas inclui publicadas/realizadas e, por opção, canceladas públicas.

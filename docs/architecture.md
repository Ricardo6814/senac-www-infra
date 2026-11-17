# Arquitetura

```mermaid
flowchart LR
 C[Navegadores na LAN] -->|porta 3000| F[frontend: Nginx + React]
 F -->|/api| A[api: Express]
 A --> B[backend: módulo interno TypeScript]
 B -->|Prisma| P[(PostgreSQL)]
 D[backup: pg_dump] --> P
 D --> V[Destino local separado]
```

Frontend contém apresentação e HTTP, sem acesso ao banco. API é o único servidor HTTP de aplicação. Backend reúne domínio e persistência; não abre servidor. Database mantém schema, migrations e seed. Docker contém imagens/scripts. Docs contém procedimentos.

API, PostgreSQL e backup usam exclusivamente a rede Docker `internal: true`. Nginx pertence também à rede edge. Apenas sua porta é publicada. Há volume persistente, healthchecks, logs com rotação e reinicialização `unless-stopped`.

## Decisões
- Instantes de aula: timestamptz(3), datas acadêmicas: date. Fuso America/Sao_Paulo.
- Disponibilidade semanal: dia 0–6 (domingo–sábado), minutos desde meia-noite; múltiplos períodos.
- Carga em minutos inteiros de relógio; equivalência hora-aula em system_settings.
- UC pode integrar vários cursos. Habilitação é por UC.
- Um responsável por UC/turma. FK composta garante que aula corresponde ao vínculo turma/UC/instrutor.
- DRAFT/PUBLISHED/COMPLETED reservam recursos; CANCELED libera sem apagar registro.
- Reagendamento mantém ID e acrescenta snapshots antes/depois, motivo, ator e instante.
- Histórico e auditoria rejeitam UPDATE/DELETE por trigger. Cadastros serão desativados, não apagados.

## Serviços de domínio
A validação de criação/publicação verifica habilitação, disponibilidade, bloqueios, datas da turma e excesso de carga em serviço transacional. As escritas acadêmicas compartilham locks consultivos de transação e bloqueiam o registro do ator antes de revalidar a sessão, as permissões e os recursos. Isso serializa as confirmações concorrentes sem depender de retentativas automáticas. Constraints GiST impedem sobreposição, mesmo em gravações fora do serviço. Exceções de disponibilidade não cancelam aulas automaticamente. Propostas automáticas em janelas alternativas continuam previstas para uma etapa posterior, com confirmação antes da publicação.

## Segurança
Esta base inclui Helmet, rate limiting, CORS configurável, limite JSON, validação de ambiente e erros sem credenciais. Endpoints acadêmicos exigem autenticação, autorização por perfil/escopo e validação; escritas exigem Origin autorizado. Seed usa Argon2id, sem senha padrão.

JWT/cookie HttpOnly, revogação, RBAC e guard de escopo de turmas estão implementados na v0.2.0. Na v0.3.0, o escopo já protege consulta e edição de turmas. Serviços de catálogo e turmas validam vínculos/cargas dentro da transação e os formulários usam APIs reais. Antes de uso real, separar usuário owner/migrations do usuário runtime de menor privilégio e configurar TLS confiável da TI. POSTGRES_USER nesta base cria o owner, não representa a configuração definitiva de privilégios.

## Cadastros — v0.3.0
CatalogRepository centraliza leitura/DTOs de instrutores, cursos, UCs e salas; CatalogService mantém vínculos e cargas. ClassService aplica regras das turmas e preserva IDs de vínculos que já possuem aulas. common.ts centraliza transação, locks, revalidação de sessão e auditoria acadêmica. API expõe 20 métodos e valida Zod; frontend concentra formulários e seleções em components/academic. Esta etapa utiliza o schema existente, sem nova migration.

## Disponibilidade — v0.4.0
AvailabilityService centraliza grade semanal, solicitações, revisão transacional e avisos de aulas afetadas. A cobertura usa o fuso institucional, inclui períodos consecutivos e aulas que cruzam meia-noite; warnings mostram somente aulas futuras não canceladas e visíveis ao ator. NotificationService aplica propriedade da conta para listagem/leitura. Não há comunicação externa.

A aprovação é explícita, inclusive para lançamentos administrativos próprios, e só PENDING pode ser revisada. Autoria/decisão, auditoria e notificações são gravadas na mesma transação com revalidação do ator. Aulas nunca são alteradas por esses serviços. Na v0.5.0, a criação/publicação manual já consome a grade e exceções aprovadas; propostas automáticas ainda serão implementadas.

Callbacks HTTP de sessões anteriores são descartados antes de preencher o cache, além da propagação de AbortSignal nas consultas. Migrations 002/003 acrescentam metadados de solicitação sem remover dados existentes.

## Agendamento manual — v0.5.0
LessonService centraliza a validação reutilizada por criação e publicação. A transação compartilha os locks acadêmicos; enquanto revalida os recursos e soma minutos de aulas não canceladas, outras escritas não podem confirmar disponibilidade/bloqueios/carga em paralelo com uma visão obsoleta. GiST impede sobreposições no banco mesmo em gravações fora desse serviço. O vínculo class_curricular_units determina turma e instrutor.

AcademicCalendarService usa as mesmas transações para feriados e períodos institucionais. As datas são dias civis inclusivos, enquanto aulas usam instantes e fim exclusivo. O FullCalendar usa plugin Luxon3 com America/Sao_Paulo e é carregado em rota sob demanda, separado do login. As consultas de aulas são limitadas a 93 dias e 500 itens por página, carregando todas as páginas do intervalo sem truncamento silencioso.

Criação/publicação e alterações de bloqueio têm auditoria transacional. Na v0.6.0, a API passou a oferecer reagendamento, cancelamento e conclusão com histórico permanente. A v0.8.0 acrescenta sequências semanais revisáveis; busca automática de janelas alternativas continua pendente.

## Ciclo da aula — v0.6.0
A validação de horários é reutilizada por criação, publicação, reagendamento direto e aprovação de proposta. rescheduleInTransaction opera sob os mesmos locks de withAcademicWrite; a decisão do pedido e as alterações de aula/histórico são confirmadas ou revertidas juntas. Versões impedem sobrescrever alterações que ocorreram entre consulta e confirmação.

Cancelamento e conclusão não removem registros; são estados terminais nesta versão. LessonChangeHistory e AuditLog têm triggers de imutabilidade. rescheduleCount acompanha alterações de horário/sala e canceledFromDraft conserva privacidade ao cancelar um planejamento não publicado. WorkloadService calcula minutos a partir do estado atual das aulas, sem somar snapshots e sem incluir canceladas nas horas planejadas/realizadas. SystemSettings persistido controla apenas conversão de unidades.

A origem privada também é respeitada na agenda, histórico, pedidos, carga e avisos do instrutor; notificações de aulas usam textos genéricos sem motivos pessoais. A migration 004 é aditiva e mantém metadados legados desconhecidos como NULL.

## Relatórios e exportações — v0.7.0

ReportDataService consulta as relações existentes do PostgreSQL numa transação RepeatableRead e produz um ReportDocument comum à prévia JSON e aos renderizadores PDF/CSV. Os seis tipos são horário semanal da turma, agenda do instrutor, calendário mensal, carga horária, alterações e planejamento publicado. A etapa não acrescenta migration, tabelas de totais ou cópias dos arquivos.

Filtros de turma, instrutor, curso, UC e sala são combinados ao escopo do ator. Administradores consultam todos os dados; coordenadores, suas turmas; instrutores, o próprio cadastro vinculado. A seleção exportável exclui DRAFT e canceledFromDraft para todos os perfis. PUBLISHED e COMPLETED entram por padrão; CANCELED de origem pública depende de includeCanceled. No histórico de alterações, eventos exclusivos de rascunho são omitidos e snapshots ainda privados têm seus dados ocultados.

Períodos usam dias civis inclusivos de Brasília, entre 2020 e 2200, com até 366 dias; semanal exige turma e até sete dias, e mensal exige um único mês. A seleção de aulas considera interseção, mantendo a duração integral. Acima de 2.000 linhas o serviço retorna 422 em vez de truncar. O relatório de carga soma apenas aulas públicas do período, enquanto WorkloadService mantém o painel interno com as regras da etapa 6. O filtro de sala também limita as aulas somadas nesse documento.

O renderizador PDFKit gera A4 em memória, com cabeçalho institucional, quebra de células/páginas, cabeçalhos de tabela repetidos e paginação total. A grade mensal aponta para a relação completa quando a célula não comporta todas as aulas. O CSV usa UTF-8 com BOM, separador ponto e vírgula, escape de campos e prefixo de texto para neutralizar fórmulas de planilha. Não há conversão por serviço externo.

A API entrega os arquivos com tipo de conteúdo e nome controlados, Cache-Control no-store e registro REPORT_EXPORTED contendo metadados, sem o conteúdo integral. O frontend aplica filtros explicitamente antes da consulta, pagina a prévia e consome os arquivos como Blob. Mudança de filtro, sessão ou desmontagem cancela/descarta respostas anteriores e revoga URLs locais. O visualizador permite abrir o PDF e solicitar impressão, dependendo do suporte do navegador. Os ensaios de interface e impressão e a execução do Compose na instalação final permanecem pendentes. Contratos completos em [reports.md](reports.md).

## Painel e sequências — v0.8.0

DashboardService lê indicadores do PostgreSQL numa transação RepeatableRead. A referência é um dia civil de Brasília, com semana de segunda a domingo. As consultas combinam escopo do ator com cadastros, aulas e solicitações; instrutor sem cadastro vinculado recebe resultado vazio e alerta. Instrutor nunca recebe rascunhos ou cancelamentos originados de rascunhos. A resposta limita próximas aulas e solicitações, sem expor motivos pessoais no resumo.

O diagnóstico administrativo reutiliza validateLesson em modo de consulta, excluindo o ID da aula examinada. Verifica até 100 aulas DRAFT/PUBLISHED da semana ainda não encerradas, informa aulas com impedimento entre as verificadas e explicita checked/totalCandidates/limited. Não altera aulas, histórico ou auditoria e não pretende enumerar todos os impedimentos de cada aula. O count é nulo para instrutor.

SeriesService prepara recorrência apenas na janela e nos dias escolhidos. A prévia lê um snapshot RepeatableRead, valida cada data com validateLesson e identifica datas incompatíveis sem escrita. A carga adicional é limitada ao saldo não planejado; a última aula pode ser encurtada. Períodos têm até 366 dias e propostas têm até 100 ocorrências; carga incompleta não produz plano confirmável.

O plano é assinado localmente com HMAC-SHA256, possui UUID e validade de dez minutos e vincula autor, tokenVersion, parâmetros, ocorrências e identidade de turma/curso/UC/instrutor. Não há armazenamento de reservas de prévia. A confirmação recebe somente token e situação DRAFT/PUBLISHED; withAcademicWrite revalida sessão/escopo e todas as aulas sob os locks acadêmicos antes de confirmar a transação integral.

Cada aula registra LESSON_CREATED e a sequência registra LESSON_SERIES_CREATED usando o UUID da prévia. A auditoria imutável, consultada sob os mesmos locks, impede reutilização do plano confirmado sem nova tabela ou migration. Qualquer falha reverte aulas e auditorias da tentativa. As aulas resultantes usam os fluxos individuais já existentes; não existe edição coletiva de sequência.

A interface separa gerar prévia, salvar em rascunho e publicar, limpa a proposta quando parâmetros/sessão mudam e orienta a conferir o calendário se a resposta de confirmação for perdida. Painel e sequências acrescentam três caminhos de API, chegando a 54; não criam novo servidor, serviço externo ou schema. Busca automática de janelas alternativas e relatórios administrativos adicionais continuam pendentes. Contratos em [planning.md](planning.md); execução de navegador/Compose e implantação final ainda precisam de validação.

## Empacotamento operacional

O runtime da API usa Node 22 Alpine, UID 1000 e dependências de produção, incluindo Prisma CLI/tsx para migrations e seed. Sua raiz de arquivos é consolidada e não incorpora montagens de secrets. O backup usa cliente PostgreSQL 17 com tzdata e healthcheck de dump recente. O frontend usa Nginx UID 101; o perfil HTTPS substitui a porta HTTP, mantém certificado/chave em montagem somente leitura e usa healthcheck de loopback não publicado. [Evidências](full-compose-validation.md).

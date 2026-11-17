# Banco de dados
Schema em database/prisma/schema.prisma; migration SQL inclui CHECK, EXCLUDE e triggers que Prisma não representa integralmente. Não substituir migrate deploy por db push.

```mermaid
erDiagram
 roles ||--o{ users : autoriza
 users ||--o| instructors : identifica
 users ||--o{ class_coordinators : gerencia
 classes ||--o{ class_coordinators : escopo
 courses ||--o{ classes : oferece
 courses ||--o{ course_curricular_units : contem
 curricular_units ||--o{ course_curricular_units : integra
 instructors ||--o{ instructor_qualifications : habilitado
 curricular_units ||--o{ instructor_qualifications : exige
 instructors ||--o{ instructor_availability : disponivel
 instructors ||--o{ instructor_unavailability : solicita
 classes ||--o{ class_curricular_units : planeja
 curricular_units ||--o{ class_curricular_units : vincula
 instructors ||--o{ class_curricular_units : responsavel
 class_curricular_units ||--o{ lessons : agenda
 rooms ||--o{ lessons : recebe
 lessons ||--o{ lesson_change_requests : solicita
 lessons ||--o{ lesson_change_history : preserva
 users ||--o{ audit_logs : executa
 users ||--o{ notifications : recebe
```

## Dicionário
| Tabela | Finalidade |
|---|---|
| roles, users | Perfil, hash, estado e versão de token |
| instructors | Contato, área e status |
| courses, curricular_units | Cursos/UCs e cargas |
| course_curricular_units | Associação N:N e ordem por curso |
| instructor_qualifications | Habilitação N:N por UC |
| classes | Datas, turno, dias e horário padrão |
| class_coordinators | Turmas autorizadas |
| class_curricular_units | Responsável e carga da UC naquela turma |
| rooms | Tipo, capacidade e recursos |
| instructor_availability | Períodos semanais |
| instructor_unavailability | Exceções com aprovação |
| lessons | Instantes, recursos, estado e versão |
| lesson_change_requests | Solicitante, proposta e decisão |
| lesson_change_history | Snapshots imutáveis |
| academic_calendar | Bloqueios e dias especiais |
| notifications | Notificações por usuário |
| audit_logs | Ações de auditoria imutáveis |
| system_settings | Equivalência hora-aula e fuso |

São 20 tabelas de domínio além de _prisma_migrations. Entidades principais usam UUID; associações usam chaves compostas e configuração usa singleton.

GiST/btree_gist aplica exclusões de sobreposição por instrutor, turma e sala, usando intervalo [início,fim). Aulas consecutivas são permitidas. Canceladas não reservam recursos. CHECKs validam períodos positivos, capacidade, cargas, dias e horários, cancelamento com motivo e conclusão com timestamp. FKs usam RESTRICT.

Carga futura: duração em minutos; realizadas incluem apenas COMPLETED; publicadas incluem PUBLISHED e COMPLETED; canceladas não entram. Excesso de carga ainda exigirá serviço transacional.

Seed contém somente dados fictícios e e-mail example.invalid. Não redefine senha existente nem gera aulas publicadas.

## Metadados de indisponibilidade — v0.4.0
instructor_unavailability acrescenta requested_by_id, reviewed_by_id, reviewed_at e review_note. FKs RESTRICT preservam autoria e decisões; campos nulos mantêm compatibilidade com registros legados. A aplicação preenche autor em novas solicitações e avaliador/instante em decisões. CHECKs preservam par avaliador/data e impedem metadados de revisão em PENDING. Aprovação administrativa própria é permitida quando autorizada.

O número de tabelas de domínio permanece 20. notifications existente é usado para avisos genéricos transacionais por conta. Não inclui motivos/observações pessoais. A leitura é marcada por read_at e não exclui o registro.

## Ciclo de aulas — v0.6.0
A migration 004 acrescenta lessons.reschedule_count (zero inicial) e canceled_from_draft (false inicial), com CHECKs de versão/contador/estado. lesson_change_requests ganha lesson_version e review_note anuláveis para legados; a versão-base é obrigatória nas novas propostas e verificada na aprovação. Nenhuma tabela nova ou exclusão de dados foi necessária. Configuração acadêmica singleton recebe o valor 60 persistido somente se ainda não existir.

LessonChangeHistory recebe snapshots antes/depois para publicação, reagendamento, cancelamento e realização. Atores, motivo e instante permanecem protegidos pelos triggers existentes. A carga é calculada pelas aulas atuais, sem duplicar horas do histórico. Dados legados com versão-base desconhecida podem ser consultados/rejeitados, mas não aprovados automaticamente.

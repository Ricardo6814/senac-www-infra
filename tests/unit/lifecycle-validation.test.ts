import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { rescheduleLessonSchema, lessonActionSchema, lessonHistoryQuerySchema, lessonChangeRequestSchema, lessonChangeReviewSchema, lessonChangeQuerySchema, workloadQuerySchema, academicSettingsSchema } from '../../api/src/validators/lifecycle';
const dates = { startsAt: '2090-06-10T19:00:00-03:00', endsAt: '2090-06-10T22:00:00-03:00' };
const reschedule = { version: 2, reason: 'Viagem do instrutor', ...dates };
const request = { version: 2, reason: 'Solicitação de alteração de aula', proposedStart: dates.startsAt, proposedEnd: dates.endsAt };

describe('Reagendamento e ações administrativas da aula', () => {
  it('aceita reagendamento com versão e motivo sem mudar vínculos omitidos', () => {
    expect(rescheduleLessonSchema.parse(reschedule)).toEqual(reschedule);
    expect(rescheduleLessonSchema.parse(reschedule)).not.toHaveProperty('roomId');
    const roomId = randomUUID();
    expect(rescheduleLessonSchema.parse({ ...reschedule, roomId }).roomId).toBe(roomId);
  });
  it('normaliza o motivo antes de verificar seu tamanho', () => {
    expect(rescheduleLessonSchema.parse({ ...reschedule, reason: '  Ajuste de sala  ' }).reason).toBe('Ajuste de sala');
    for (const reason of ['', '  ', 'ab', 'x'.repeat(1001)]) expect(rescheduleLessonSchema.safeParse({ ...reschedule, reason }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, reason: 'x'.repeat(1000) }).success).toBe(true);
  });
  it('exige versão positiva inteira e não converte a versão enviada no corpo', () => {
    for (const version of [0, -1, 1.5, '2', null, true]) expect(rescheduleLessonSchema.safeParse({ ...reschedule, version }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ reason: reschedule.reason, ...dates }).success).toBe(false);
  });
  it('impede alterar turma, instrutor ou campos internos no reagendamento', () => {
    for (const extra of [{ assignmentId: randomUUID() }, { classId: randomUUID() }, { instructorId: randomUUID() }, { status: 'COMPLETED' }, { completedAt: dates.endsAt }, { rescheduleCount: 999 }, { actorId: randomUUID() }]) expect(rescheduleLessonSchema.safeParse({ ...reschedule, ...extra }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, roomId: 'sala-inválida' }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, roomId: null }).success).toBe(false);
  });
  it.each(['2090-06-10T19:00:00', '2090-06-10T19:00-03:00', '2090-02-29T19:00:00-03:00', '2019-12-31T23:00:00Z', '2201-01-01T00:00:00Z'])('recusa instante inexistente, incompleto, sem fuso ou fora da faixa: %s', startsAt => {
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt }).success).toBe(false);
  });
  it('recusa segundos ou frações que não correspondem a minutos inteiros', () => {
    for (const startsAt of ['2090-06-10T19:00:01-03:00', '2090-06-10T19:00:00.001-03:00']) expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt: '2090-06-10T19:00:00.000-03:00' }).success).toBe(true);
  });
  it('compara os instantes reais quando os offsets são diferentes', () => {
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt: '2090-06-10T22:00:00Z', endsAt: '2090-06-10T20:00:00-03:00' }).success).toBe(true);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt: '2090-06-10T20:00:00-03:00', endsAt: '2090-06-10T22:00:00Z' }).success).toBe(false);
  });
  it('recusa período vazio, invertido ou acima de um dia', () => {
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, endsAt: dates.startsAt }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, endsAt: '2090-06-10T18:00:00-03:00' }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt: '2090-06-10T00:00:00-03:00', endsAt: '2090-06-11T00:01:00-03:00' }).success).toBe(false);
    expect(rescheduleLessonSchema.safeParse({ ...reschedule, startsAt: '2090-06-10T00:00:00-03:00', endsAt: '2090-06-11T00:00:00-03:00' }).success).toBe(true);
  });
  it('cancelamento e conclusão exigem somente versão e motivo válido', () => {
    expect(lessonActionSchema.parse({ version: 1, reason: '  Aula ministrada  ' })).toEqual({ version: 1, reason: 'Aula ministrada' });
    for (const body of [{ version: 1 }, { reason: 'Aula ministrada' }, { version: 0, reason: 'Motivo' }, { version: 1, reason: '  ' }, { version: 1, reason: 'Motivo', status: 'CANCELED' }, { version: 1, reason: 'Motivo', actorId: randomUUID() }]) expect(lessonActionSchema.safeParse(body).success).toBe(false);
  });
});

describe('Solicitação de alteração de aula e avaliação', () => {
  it('captura a versão da aula e os dois instantes propostos', () => {
    expect(lessonChangeRequestSchema.parse(request)).toEqual(request);
    expect(lessonChangeRequestSchema.safeParse({ version: request.version, reason: request.reason, proposedStart: request.proposedStart }).success).toBe(false);
  });
  it('rejeita proposta sem fuso, invertida ou excessivamente longa', () => {
    for (const fields of [{ proposedStart: '2090-06-10T19:00:00' }, { proposedStart: '2090-06-10T19:00:01-03:00' }, { proposedEnd: request.proposedStart }, { proposedEnd: '2090-06-10T18:00:00-03:00' }, { proposedEnd: '2090-06-11T22:01:00-03:00' }]) expect(lessonChangeRequestSchema.safeParse({ ...request, ...fields }).success).toBe(false);
  });
  it('não permite ao solicitante definir decisão, autoria ou dados de revisão', () => {
    for (const fields of [{ status: 'APPROVED' }, { requesterId: randomUUID() }, { reviewerId: randomUUID() }, { reviewedAt: dates.endsAt }, { lessonVersion: 99 }]) expect(lessonChangeRequestSchema.safeParse({ ...request, ...fields }).success).toBe(false);
  });
  it('valida motivo e versão também na solicitação', () => {
    expect(lessonChangeRequestSchema.parse({ ...request, reason: '  Troca de horário  ' }).reason).toBe('Troca de horário');
    for (const fields of [{ version: '2' }, { version: -1 }, { reason: 'ab' }, { reason: 'x'.repeat(1001) }]) expect(lessonChangeRequestSchema.safeParse({ ...request, ...fields }).success).toBe(false);
  });
  it('avaliação aceita somente aprovar ou rejeitar, sem preencher notas omitidas', () => {
    expect(lessonChangeReviewSchema.parse({ status: 'APPROVED' })).toEqual({ status: 'APPROVED' });
    expect(lessonChangeReviewSchema.parse({ status: 'REJECTED', reviewNote: null })).toMatchObject({ status: 'REJECTED', reviewNote: null });
    for (const status of ['PENDING', 'CANCELED', '', 'approved']) expect(lessonChangeReviewSchema.safeParse({ status }).success).toBe(false);
  });
  it('limita a observação da avaliação e impede metadados controlados pelo servidor', () => {
    expect(lessonChangeReviewSchema.safeParse({ status: 'APPROVED', reviewNote: 'x'.repeat(1000) }).success).toBe(true);
    expect(lessonChangeReviewSchema.safeParse({ status: 'APPROVED', reviewNote: 'x'.repeat(1001) }).success).toBe(false);
    expect(lessonChangeReviewSchema.safeParse({ status: 'APPROVED', reviewerId: randomUUID() }).success).toBe(false);
    expect(lessonChangeReviewSchema.safeParse({ status: 'REJECTED', lessonId: randomUUID() }).success).toBe(false);
  });
});

describe('Histórico, filtros, paginação e equivalência de horas', () => {
  it('converte a paginação da URL sem aceitar outros filtros no histórico', () => {
    expect(lessonHistoryQuerySchema.parse({ page: '2', pageSize: '100' })).toMatchObject({ page: 2, pageSize: 100 });
    expect(lessonHistoryQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
    for (const value of [{ page: '0' }, { pageSize: '101' }, { page: '1.5' }, { actorId: randomUUID() }]) expect(lessonHistoryQuerySchema.safeParse(value).success).toBe(false);
  });
  it('preserva filtros válidos da lista de solicitações e rejeita filtros internos', () => {
    const lessonId = randomUUID();
    expect(lessonChangeQuerySchema.parse({ lessonId, status: 'PENDING', page: '2' })).toMatchObject({ lessonId, status: 'PENDING', page: 2 });
    for (const value of [{ lessonId: 'inválido' }, { status: 'DRAFT' }, { requesterId: randomUUID() }, { pageSize: '101' }]) expect(lessonChangeQuerySchema.safeParse(value).success).toBe(false);
  });
  it('valida os filtros acadêmicos de carga sem permitir selecionar outro usuário', () => {
    const classId = randomUUID(), courseId = randomUUID(), instructorId = randomUUID(), curricularUnitId = randomUUID();
    expect(workloadQuerySchema.parse({ classId, courseId, instructorId, curricularUnitId, pageSize: '100' })).toMatchObject({ classId, courseId, instructorId, curricularUnitId, pageSize: 100 });
    for (const value of [{ instructorId: 'inválido' }, { curricularUnitId: 'inválido' }, { pageSize: '101' }, { userId: randomUUID() }]) expect(workloadQuerySchema.safeParse(value).success).toBe(false);
  });
  it('aceita equivalência em minutos inteiros dentro da faixa e rejeita configuração arbitrária', () => {
    expect(academicSettingsSchema.parse({ lessonHourMinutes: 1 })).toEqual({ lessonHourMinutes: 1 });
    expect(academicSettingsSchema.parse({ lessonHourMinutes: 50 })).toEqual({ lessonHourMinutes: 50 });
    expect(academicSettingsSchema.parse({ lessonHourMinutes: 120 })).toEqual({ lessonHourMinutes: 120 });
    for (const value of [{}, { lessonHourMinutes: 0 }, { lessonHourMinutes: 121 }, { lessonHourMinutes: 50.5 }, { lessonHourMinutes: '50' }, { lessonHourMinutes: 60, timezone: 'UTC' }]) expect(academicSettingsSchema.safeParse(value).success).toBe(false);
  });
});

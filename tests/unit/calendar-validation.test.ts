import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { lessonSchema, lessonQuerySchema, publishLessonSchema, academicCalendarSchema, academicCalendarPatchSchema, academicCalendarQuerySchema, calendarOptionsQuerySchema } from '../../api/src/validators/calendar';
const lesson = { assignmentId: randomUUID(), roomId: randomUUID(), startsAt: '2090-06-10T19:00:00-03:00', endsAt: '2090-06-10T22:00:00-03:00' };
const window = { start: '2090-06-01T00:00:00-03:00', end: '2090-07-01T00:00:00-03:00' };
const academicDay = { name: 'Bloqueio fictício', kind: 'BLOCK', startsOn: '2088-02-29', endsOn: '2088-02-29', allowsScheduling: false };

describe('Contratos de criação e publicação de aulas', () => {
  it('aceita status explícito válido sem atribuir publicação quando omitido', () => {
    expect(lessonSchema.parse(lesson)).not.toHaveProperty('status');
    expect(lessonSchema.parse({ ...lesson, status: 'PUBLISHED' }).status).toBe('PUBLISHED');
    for (const status of ['COMPLETED', 'CANCELED', 'APPROVED']) expect(lessonSchema.safeParse({ ...lesson, status }).success).toBe(false);
  });
  it('compara instantes com fuso, sem comparar somente seus textos locais', () => {
    expect(lessonSchema.safeParse({ ...lesson, startsAt: '2090-06-10T22:00:00Z', endsAt: '2090-06-10T20:00:00-03:00' }).success).toBe(true);
    expect(lessonSchema.safeParse({ ...lesson, startsAt: '2090-06-10T20:00:00-03:00', endsAt: '2090-06-10T22:00:00Z' }).success).toBe(false);
  });
  it.each(['2090-06-10T19:00:00', '2090-06-10T19:00-03:00', '2090-02-29T19:00:00-03:00', '2090-02-30T19:00:00-03:00', '2019-12-31T23:00:00Z', '2201-01-01T00:00:00Z'])('recusa data inexistente, incompleta, sem fuso ou fora da faixa: %s', startsAt => {
    expect(lessonSchema.safeParse({ ...lesson, startsAt }).success).toBe(false);
  });
  it('recusa segundos ou frações que não formam minutos inteiros', () => {
    for (const startsAt of ['2090-06-10T19:00:01-03:00', '2090-06-10T19:00:00.001-03:00']) expect(lessonSchema.safeParse({ ...lesson, startsAt }).success).toBe(false);
  });
  it('recusa duração vazia, invertida ou acima de vinte e quatro horas', () => {
    expect(lessonSchema.safeParse({ ...lesson, endsAt: lesson.startsAt }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...lesson, endsAt: '2090-06-10T18:00:00-03:00' }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...lesson, startsAt: '2090-06-10T00:00:00-03:00', endsAt: '2090-06-11T00:01:00-03:00' }).success).toBe(false);
  });
  it('aceita fim exclusivo à meia-noite e intervalo inteiro de um dia', () => {
    expect(lessonSchema.safeParse({ ...lesson, startsAt: '2090-06-10T00:00:00-03:00', endsAt: '2090-06-11T00:00:00-03:00' }).success).toBe(true);
  });
  it('mantém turma, instrutor, versão e metadados derivados no servidor', () => {
    for (const extra of [{ classId: randomUUID() }, { instructorId: randomUUID() }, { durationMinutes: 180 }, { version: 99 }, { createdAt: '2090-06-10T22:00:00Z' }]) expect(lessonSchema.safeParse({ ...lesson, ...extra }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...lesson, assignmentId: 'inválido' }).success).toBe(false);
    expect(lessonSchema.safeParse({ ...lesson, roomId: 'inválido' }).success).toBe(false);
  });
  it('exige versão inteira positiva e não aceita metadados no pedido de publicação', () => {
    expect(publishLessonSchema.parse({ version: 1 })).toEqual({ version: 1 });
    for (const value of [{}, { version: 0 }, { version: -1 }, { version: 1.5 }, { version: '1' }, { version: 1, actorId: randomUUID() }]) expect(publishLessonSchema.safeParse(value).success).toBe(false);
  });
});

describe('Janelas, filtros e paginação do calendário de aulas', () => {
  it('exige início e fim explícitos e intervalo positivo', () => {
    expect(lessonQuerySchema.safeParse({}).success).toBe(false);
    expect(lessonQuerySchema.safeParse({ start: window.start }).success).toBe(false);
    expect(lessonQuerySchema.safeParse({ ...window, end: window.start }).success).toBe(false);
    expect(lessonQuerySchema.safeParse({ start: window.end, end: window.start }).success).toBe(false);
  });
  it('permite a janela máxima de noventa e três dias e rejeita um minuto a mais', () => {
    const start = '2090-01-01T00:00:00Z';
    const edge = Date.parse(start) + 93 * 86400000;
    expect(lessonQuerySchema.safeParse({ start, end: new Date(edge).toISOString() }).success).toBe(true);
    expect(lessonQuerySchema.safeParse({ start, end: new Date(edge + 60000).toISOString() }).success).toBe(false);
  });
  it('converte paginação da URL e preserva os filtros válidos', () => {
    const classId = randomUUID(), instructorId = randomUUID(), roomId = randomUUID(), courseId = randomUUID();
    expect(lessonQuerySchema.parse({ ...window, page: '2', pageSize: '500', classId, instructorId, roomId, courseId, status: 'DRAFT' })).toMatchObject({ page: 2, pageSize: 500, classId, instructorId, roomId, courseId, status: 'DRAFT' });
  });
  it('rejeita paginação excessiva, filtros inválidos e parâmetros desconhecidos', () => {
    for (const extra of [{ pageSize: '501' }, { page: '0' }, { classId: 'inválido' }, { status: 'APPROVED' }, { userId: randomUUID() }]) expect(lessonQuerySchema.safeParse({ ...window, ...extra }).success).toBe(false);
  });
  it('limita a seleção paginada de turmas sem aceitar outro usuário no filtro', () => {
    expect(calendarOptionsQuerySchema.parse({ page: '2', pageSize: '100' })).toMatchObject({ page: 2, pageSize: 100 });
    expect(calendarOptionsQuerySchema.safeParse({ pageSize: '101' }).success).toBe(false);
    expect(calendarOptionsQuerySchema.safeParse({ userId: randomUUID() }).success).toBe(false);
  });
});

describe('Contratos de calendário acadêmico', () => {
  it('aceita data bissexta real e término inclusivo no mesmo dia', () => {
    expect(academicCalendarSchema.parse(academicDay)).toMatchObject(academicDay);
    expect(academicCalendarSchema.parse({ ...academicDay, kind: 'SPECIAL_DAY', allowsScheduling: true }).allowsScheduling).toBe(true);
  });
  it.each(['2089-02-29', '2090-02-30', '31/12/2090', '2019-12-31', '2201-01-01'])('recusa data acadêmica inexistente ou fora da faixa: %s', startsOn => {
    expect(academicCalendarSchema.safeParse({ ...academicDay, startsOn }).success).toBe(false);
  });
  it('recusa período invertido, tipo inválido e booleano textual no corpo', () => {
    expect(academicCalendarSchema.safeParse({ ...academicDay, endsOn: '2088-02-28' }).success).toBe(false);
    expect(academicCalendarSchema.safeParse({ ...academicDay, kind: 'UNKNOWN' }).success).toBe(false);
    expect(academicCalendarSchema.safeParse({ ...academicDay, allowsScheduling: 'false' }).success).toBe(false);
  });
  it('aceita PATCH parcial sem criar privilégios omitidos e rejeita alterações vazias ou desconhecidas', () => {
    expect(academicCalendarPatchSchema.parse({ name: 'Nome atualizado' })).toEqual({ name: 'Nome atualizado' });
    expect(academicCalendarPatchSchema.safeParse({}).success).toBe(false);
    expect(academicCalendarPatchSchema.safeParse({ startsOn: '2090-12-31', endsOn: '2090-01-01' }).success).toBe(false);
    expect(academicCalendarPatchSchema.safeParse({ reviewedById: randomUUID() }).success).toBe(false);
  });
  it('converte explicitamente filtros booleanos sem tratar false como true', () => {
    expect(academicCalendarQuerySchema.parse({ allowsScheduling: 'false' }).allowsScheduling).toBe(false);
    expect(academicCalendarQuerySchema.parse({ allowsScheduling: 'true' }).allowsScheduling).toBe(true);
    expect(academicCalendarQuerySchema.parse({})).not.toHaveProperty('allowsScheduling');
    expect(academicCalendarQuerySchema.safeParse({ allowsScheduling: '1' }).success).toBe(false);
  });
  it('valida janela acadêmica, limite da paginação e comprimento de pesquisa', () => {
    expect(academicCalendarQuerySchema.parse({ page: '2', pageSize: '100', q: '  Feriado  ', startsOn: '2090-01-01', endsOn: '2090-12-31' })).toMatchObject({ page: 2, pageSize: 100, q: 'Feriado' });
    for (const extra of [{ pageSize: '101' }, { q: 'x'.repeat(161) }, { startsOn: '2090-12-31', endsOn: '2090-01-01' }]) expect(academicCalendarQuerySchema.safeParse(extra).success).toBe(false);
  });
});

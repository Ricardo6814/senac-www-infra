import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { availabilityQuerySchema, notificationsQuerySchema, periodSchema, reviewUnavailabilitySchema, unavailabilityQuerySchema, unavailabilitySchema, weeklyAvailabilitySchema } from '../../api/src/validators/availability';
const requestInput = { startsAt: '2090-06-10T19:00:00-03:00', endsAt: '2090-06-10T22:00:00-03:00', reason: 'TRAVEL' };

describe('Contratos de disponibilidade semanal', () => {
  it('aceita grade vazia, dias distintos e períodos consecutivos no mesmo dia', () => {
    expect(weeklyAvailabilitySchema.safeParse({ periods: [] }).success).toBe(true);
    expect(weeklyAvailabilitySchema.safeParse({ periods: [{ weekday: 1, startMinute: 480, endMinute: 720 }, { weekday: 1, startMinute: 720, endMinute: 900 }, { weekday: 2, startMinute: 480, endMinute: 720 }] }).success).toBe(true);
  });
  it('recusa sobreposição independentemente da ordem dos períodos', () => {
    const periods = [{ weekday: 1, startMinute: 600, endMinute: 900 }, { weekday: 1, startMinute: 480, endMinute: 720 }];
    expect(weeklyAvailabilitySchema.safeParse({ periods }).success).toBe(false);
    expect(weeklyAvailabilitySchema.safeParse({ periods: [periods[0], periods[0]] }).success).toBe(false);
  });
  it.each([{ weekday: -1, startMinute: 480, endMinute: 720 }, { weekday: 7, startMinute: 480, endMinute: 720 }, { weekday: 1, startMinute: -1, endMinute: 720 }, { weekday: 1, startMinute: 480, endMinute: 1441 }, { weekday: 1, startMinute: 720, endMinute: 720 }, { weekday: 1, startMinute: 480.5, endMinute: 720 }])('recusa dia, limite ou duração inválida: %j', period => {
    expect(periodSchema.safeParse(period).success).toBe(false);
  });
  it('aceita o término exclusivo de um dia em 1440 e recusa campos persistidos no payload', () => {
    expect(periodSchema.safeParse({ weekday: 5, startMinute: 1380, endMinute: 1440 }).success).toBe(true);
    expect(weeklyAvailabilitySchema.safeParse({ periods: [{ id: randomUUID(), weekday: 0, startMinute: 1380, endMinute: 1440 }] }).success).toBe(false);
    expect(weeklyAvailabilitySchema.safeParse({ periods: [], instructorId: randomUUID() }).success).toBe(false);
  });
  it('limita a grade a cem períodos sem truncar os dados', () => {
    const periods = Array.from({ length: 101 }, (_, index) => ({ weekday: 1, startMinute: index, endMinute: index + 1 }));
    expect(weeklyAvailabilitySchema.safeParse({ periods }).success).toBe(false);
    expect(weeklyAvailabilitySchema.safeParse({ periods: periods.slice(0, 100) }).success).toBe(true);
  });
});

describe('Contratos de solicitação e decisão', () => {
  it('aceita fuso explícito e compara instantes em vez de texto local', () => {
    expect(unavailabilitySchema.safeParse(requestInput).success).toBe(true);
    expect(unavailabilitySchema.safeParse({ ...requestInput, startsAt: '2090-06-10T22:00:00Z', endsAt: '2090-06-10T20:00:00-03:00' }).success).toBe(true);
    expect(unavailabilitySchema.safeParse({ ...requestInput, startsAt: '2090-06-10T20:00:00-03:00', endsAt: '2090-06-10T22:00:00Z' }).success).toBe(false);
  });
  it.each(['2090-06-10T19:00:00', '2090-02-30T19:00:00-03:00', '2019-12-31T23:00:00Z', '2201-01-01T00:00:00Z'])('recusa data inexistente, sem fuso ou fora da faixa: %s', startsAt => {
    expect(unavailabilitySchema.safeParse({ ...requestInput, startsAt }).success).toBe(false);
  });
  it('não permite que o cliente atribua estado, autoria ou decisão ao criar', () => {
    for (const fields of [{ status: 'APPROVED' }, { requestedById: randomUUID() }, { reviewedById: randomUUID() }, { reviewedAt: '2090-06-10T19:00:00Z' }]) {
      expect(unavailabilitySchema.safeParse({ ...requestInput, ...fields }).success).toBe(false);
    }
  });
  it('limita observações e aceita somente decisão final explícita', () => {
    expect(unavailabilitySchema.safeParse({ ...requestInput, notes: 'x'.repeat(3001) }).success).toBe(false);
    expect(reviewUnavailabilitySchema.safeParse({ status: 'APPROVED', reviewNote: '  Revisado  ' }).success).toBe(true);
    expect(reviewUnavailabilitySchema.parse({ status: 'APPROVED', reviewNote: '  Revisado  ' }).reviewNote).toBe('Revisado');
    expect(reviewUnavailabilitySchema.safeParse({ status: 'PENDING' }).success).toBe(false);
    expect(reviewUnavailabilitySchema.safeParse({ status: 'REJECTED', reviewNote: 'x'.repeat(1001) }).success).toBe(false);
  });
  it('mantém autoria e metadados de revisão exclusivamente no backend', () => {
    expect(reviewUnavailabilitySchema.safeParse({ status: 'APPROVED', reviewedById: randomUUID() }).success).toBe(false);
    expect(reviewUnavailabilitySchema.safeParse({ status: 'APPROVED', reviewedAt: '2090-06-10T19:00:00Z' }).success).toBe(false);
  });
});

describe('Filtros e paginação de solicitações e notificações', () => {
  it('converte booleanos textuais sem interpretar false como verdadeiro', () => {
    expect(notificationsQuerySchema.parse({}).unreadOnly).toBe(false);
    expect(notificationsQuerySchema.parse({ unreadOnly: 'false' }).unreadOnly).toBe(false);
    expect(notificationsQuerySchema.parse({ unreadOnly: 'true' }).unreadOnly).toBe(true);
    expect(notificationsQuerySchema.safeParse({ unreadOnly: '1' }).success).toBe(false);
  });
  it('aceita filtros explícitos, remove espaços da pesquisa e rejeita paginação excessiva', () => {
    expect(availabilityQuerySchema.parse({ q: '  Fictício  ', page: '2', pageSize: '100' })).toMatchObject({ q: 'Fictício', page: 2, pageSize: 100 });
    expect(unavailabilityQuerySchema.parse({ instructorId: randomUUID(), status: 'PENDING' }).status).toBe('PENDING');
    expect(unavailabilityQuerySchema.safeParse({ status: 'CANCELED' }).success).toBe(false);
    expect(notificationsQuerySchema.safeParse({ pageSize: '101' }).success).toBe(false);
  });
});

import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { academicQuerySchema, classPatchSchema, classSchema, courseSchema, instructorSchema, roomPatchSchema } from '../../api/src/validators/academic';
const classInput = { code: 'TI-FICTICIO', name: 'Turma fictícia', courseId: randomUUID(), startDate: '2024-02-29', endDate: '2024-12-31', shift: 'Noturno', weekdays: [1,3,5], defaultStartMinute: 1140, defaultEndMinute: 1320 };

describe('Validação de contratos acadêmicos', () => {
  it('aceita dia bissexto real e horários consecutivos válidos', () => {
    expect(classSchema.safeParse(classInput).success).toBe(true);
  });
  it.each(['2026-02-29','2026-02-30','31/12/2026','1800-01-01','2201-01-01'])('recusa data inexistente ou fora do padrão permitido: %s', startDate => {
    expect(classSchema.safeParse({ ...classInput, startDate }).success).toBe(false);
  });
  it('recusa dias e UCs repetidas na turma', () => {
    const unit = { curricularUnitId: randomUUID(), instructorId: randomUUID(), workloadMinutes: 3600 };
    expect(classSchema.safeParse({ ...classInput, weekdays: [1,1] }).success).toBe(false);
    expect(classSchema.safeParse({ ...classInput, units: [unit,unit] }).success).toBe(false);
  });
  it('recusa ordem duplicada mesmo para UCs diferentes de um curso', () => {
    expect(courseSchema.safeParse({ code: 'FICTICIO', name: 'Curso fictício', modality: 'Presencial', workloadMinutes: 7200, units: [{ curricularUnitId: randomUUID(), executionOrder: 1 }, { curricularUnitId: randomUUID(), executionOrder: 1 }] }).success).toBe(false);
  });
  it('recusa campos internos e campos desconhecidos em vínculos', () => {
    expect(instructorSchema.safeParse({ name: 'Instrutor fictício', email: 'ficticio@example.invalid', expertise: 'Teste', passwordHash: 'interno' }).success).toBe(false);
    expect(classSchema.safeParse({ ...classInput, units: [{ curricularUnitId: randomUUID(), instructorId: randomUUID(), workloadMinutes: 3600, id: randomUUID() }] }).success).toBe(false);
  });
  it('não injeta campos de permissão omitidos pelos coordenadores', () => {
    const instructor = instructorSchema.parse({ name: 'Instrutor fictício', email: 'ficticio@example.invalid', expertise: 'Teste' });
    expect(instructor).not.toHaveProperty('userId');
    expect(classSchema.parse(classInput)).not.toHaveProperty('coordinatorIds');
  });
  it('normaliza e-mail antes de validá-lo', () => {
    expect(instructorSchema.parse({ name: 'Instrutor fictício', email: '  FICTICIO@EXAMPLE.INVALID  ', expertise: 'Teste' }).email).toBe('ficticio@example.invalid');
  });
  it('não aceita PATCH vazio nem cronologia invertida informada no PATCH', () => {
    expect(roomPatchSchema.safeParse({}).success).toBe(false);
    expect(classPatchSchema.safeParse({ startDate: '2026-12-31', endDate: '2026-01-01' }).success).toBe(false);
    expect(classPatchSchema.safeParse({ defaultStartMinute: 1320, defaultEndMinute: 1140 }).success).toBe(false);
  });
  it('converte paginação da URL e preserva limite superior', () => {
    expect(academicQuerySchema.parse({ page: '2', pageSize: '100', q: '  redes  ' })).toMatchObject({ page: 2, pageSize: 100, q: 'redes' });
    expect(academicQuerySchema.safeParse({ pageSize: '101' }).success).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { dashboardQuerySchema } from '../../api/src/validators/dashboard';

describe('Contrato de consulta do painel', () => {
  it('permite omitir a data para usar o dia corrente em Brasília', () => {
    expect(dashboardQuerySchema.parse({})).toEqual({});
  });
  it('aceita datas limites e um dia bissexto existente', () => {
    for (const date of ['2020-01-01', '2200-12-31', '2180-02-29']) expect(dashboardQuerySchema.parse({ date })).toEqual({ date });
  });
  it.each(['2020-02-30', '2100-02-29', '2019-12-31', '2201-01-01', '13/11/2026', '2026-1-01', '2026-11-13T00:00:00Z'])('rejeita data inválida, formato ou intervalo: %s', date => {
    expect(dashboardQuerySchema.safeParse({ date }).success).toBe(false);
  });
  it('recusa parâmetros extras que poderiam ampliar o escopo da sessão', () => {
    for (const extra of [{ userId: 'alheio' }, { role: 'ADMIN' }, { classId: 'alheia' }, { includeDrafts: 'true' }]) {
      expect(dashboardQuerySchema.safeParse({ date: '2180-06-12', ...extra }).success).toBe(false);
    }
  });
});

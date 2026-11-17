import { describe, expect, it } from 'vitest';
import { overlaps, validatePeriod } from '../../backend/src/modules/conflicts/overlap';
const p = (a: string, b: string) => ({ start: new Date(`2026-11-11T${a}:00-03:00`), end: new Date(`2026-11-11T${b}:00-03:00`) });
describe('Regra de sobreposição', () => {
 it('detecta interseção parcial', () => expect(overlaps(p('19:00','22:00'), p('21:00','23:00'))).toBe(true));
 it('detecta intervalo contido e idêntico', () => { expect(overlaps(p('19:00','22:00'),p('20:00','21:00'))).toBe(true); expect(overlaps(p('19:00','22:00'),p('19:00','22:00'))).toBe(true); });
 it('permite aulas consecutivas', () => expect(overlaps(p('19:00','20:00'),p('20:00','21:00'))).toBe(false));
 it('permite períodos distintos', () => expect(overlaps(p('08:00','10:00'),p('19:00','22:00'))).toBe(false));
 it('rejeita intervalo vazio ou invertido', () => { expect(() => validatePeriod(p('20:00','20:00'))).toThrow(); expect(() => validatePeriod(p('22:00','19:00'))).toThrow(); });
 it('rejeita data inválida', () => expect(() => validatePeriod({ start: new Date('invalid'), end: new Date() })).toThrow());
});

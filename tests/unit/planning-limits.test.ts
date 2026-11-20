import {describe,it,expect} from 'vitest';
import {planningLimit} from '../../backend/src/modules/schedules/planning-limits';
import {seriesInputSchema} from '../../backend/src/modules/schedules/series-types';
import {normalizeUnitName} from '../../backend/src/modules/academic/unit-identity';
describe('Limites técnicos e identidade acadêmica',()=>{
 it('usa limite operacional configurável acima de cem',()=>{expect(planningLimit('')).toBe(1000);expect(planningLimit('120')).toBe(120);expect(planningLimit('5000')).toBe(5000);});
 it.each(['0','-1','1.5','5001','invalid','Infinity'])('rejeita configuração inválida %s',value=>expect(()=>planningLimit(value)).toThrow());
 it('normaliza caixa, espaços internos e bordas sem retirar acentos',()=>{expect(normalizeUnitName('  BANCO\t DE   Dados  ')).toBe('banco de dados');expect(normalizeUnitName('Ação')).not.toBe(normalizeUnitName('Acao'));});
 it('retorna mensagem explícita quando a UC está ausente',()=>{const result=seriesInputSchema.safeParse({assignmentId:''});expect(result.success).toBe(false);if(!result.success)expect(result.error.issues.find(i=>i.path[0]==='assignmentId')?.message).toBe('Selecione uma unidade curricular antes de gerar a sequência de aulas.');});
});

import {afterEach,describe,it,expect,vi} from 'vitest';
import {outsideSchedule} from '../../backend/src/modules/academic/class-workspace';
import {MobileApi,IndeterminateWriteError} from '../../mobile/src/client';
import {lessonFormFields} from '../../mobile/src/lesson-focus';
afterEach(()=>vi.unstubAllGlobals());
describe('Conferência de janela da turma',()=>{
 const window={weekdays:[1,2,3,4,5],startMinute:1080,endMinute:1260};
 it('identifica término fora da nova janela e inclui histórico',()=>{expect(outsideSchedule({startsAt:new Date('2096-06-04T19:00:00-03:00'),endsAt:new Date('2096-06-04T22:00:00-03:00'),status:'PUBLISHED'},window)).toBe(true);expect(outsideSchedule({startsAt:new Date('2026-11-16T17:00:00-03:00'),endsAt:new Date('2026-11-16T18:00:00-03:00'),status:'COMPLETED'},window)).toBe(true);});
 it('permite exatamente os limites de início/fim',()=>expect(outsideSchedule({startsAt:new Date('2027-03-01T18:00:00-03:00'),endsAt:new Date('2027-03-01T21:00:00-03:00'),status:'DRAFT'},window)).toBe(false));
 it('preserva exceção de histórico realizado no fim de semana',()=>expect(outsideSchedule({startsAt:new Date('2026-11-21T19:00:00-03:00'),endsAt:new Date('2026-11-21T22:00:00-03:00'),status:'COMPLETED'},window)).toBe(false));
});
describe('App: foco de aula e resposta incerta',()=>{
 it('preenche campos em Brasília e mantém encerramento 24:00',()=>expect(lessonFormFields({startsAt:'2027-03-01T22:00:00-03:00',endsAt:'2027-03-02T00:00:00-03:00'})).toEqual({date:'2027-03-01',start:'22:00',end:'24:00'}));
 it('não repete gravação com erro de rede',async()=>{const fetch=vi.fn().mockRejectedValue(new Error('offline'));vi.stubGlobal('fetch',fetch);await expect(new MobileApi('https://example.invalid').request('/classes','POST',{})).rejects.toBeInstanceOf(IndeterminateWriteError);expect(fetch).toHaveBeenCalledTimes(1);});
 it('não declara sucesso em resposta inválida de gravação',async()=>{vi.stubGlobal('fetch',vi.fn().mockResolvedValue({status:200,ok:true,json:async()=>{throw Error('invalid');}}));await expect(new MobileApi('https://example.invalid').request('/classes','POST',{})).rejects.toBeInstanceOf(IndeterminateWriteError);});
});

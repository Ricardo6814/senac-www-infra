import { describe,it,expect } from 'vitest';
import { parseCsv } from '../../backend/src/modules/imports/csv';
import { batchSchema } from '../../backend/src/modules/schedules/batch';
import { serverOrigin,civilInstant,MobileApi,ApiError,dateInput,displayDate } from '../../mobile/src/client';
import { randomUUID } from 'node:crypto';
import { vi } from 'vitest';
describe('Planilha CSV sem execução de conteúdo',()=>{
 it('lê BOM, ponto e vírgula, aspas escapadas e campos multilinha',()=>{expect(parseCsv('\uFEFFcode;name\r\nUC1;"Rede; \"\"A\"\"\nB"\r\n')).toEqual([{code:'UC1',name:'Rede; "A"\nB'}]);});
 it('lê separador vírgula e preserva conteúdo sem avaliar fórmulas',()=>{expect(parseCsv('code,name\nUC1,=SOMA(1)')).toEqual([{code:'UC1',name:'=SOMA(1)'}]);});
 it.each(['a;a\n1;2','a;b\n1','a;b\n"x;y','a;b\n"x"y;z','a;b\n'])('recusa CSV inválido: %s',text=>{expect(()=>parseCsv(text)).toThrow();});
 it('limita arquivo e quantidade de registros',()=>{expect(()=>parseCsv('a\n'+Array(101).fill('x').join('\n'))).toThrow();expect(()=>parseCsv('a\n'+'x'.repeat(50001))).toThrow();});
});
describe('Cliente móvel e limites de planejamento',()=>{
 it('exige HTTPS sem caminho, credenciais ou consulta em produção',()=>{expect(serverOrigin('https://horarios.local:3443/')).toBe('https://horarios.local:3443');for(const url of ['http://host.local','https://user:pass@host.local','https://host.local/api','https://host.local?a=1','https://host.local/#a'])expect(()=>serverOrigin(url)).toThrow();expect(serverOrigin('http://localhost:4000',true)).toBe('http://localhost:4000');});
 it('mantém datas de Brasília sem conversão pelo fuso do aparelho',()=>{expect(dateInput('01/06/2099')).toBe('2099-06-01');expect(displayDate('2099-06-01')).toBe('01/06/2099');expect(civilInstant('2099-06-01','19:00')).toBe('2099-06-01T19:00:00-03:00');expect(civilInstant('2099-06-01','24:00')).toBe('2099-06-02T00:00:00-03:00');expect(()=>civilInstant('2099-02-29','08:00')).toThrow();});
 it('envia Bearer sem cookie e rejeita erro de autenticação',async()=>{const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(new Response(JSON.stringify({user:{id:'ok'}}),{status:200}));await new MobileApi('https://host.local','secret').request('/auth/me');expect(fetcher).toHaveBeenCalledWith('https://host.local/api/v1/auth/me',expect.objectContaining({credentials:'omit',redirect:'error',headers:expect.objectContaining({Authorization:'Bearer secret'})}));fetcher.mockResolvedValueOnce(new Response(JSON.stringify({message:'Sessão inválida'}),{status:401}));await expect(new MobileApi('https://host.local').request('/auth/me')).rejects.toBeInstanceOf(ApiError);fetcher.mockRestore();});
 it('valida duração, salas e intervalo do lote',()=>{const input={classId:randomUUID(),roomIds:[randomUUID()],startsOn:'2099-01-01',endsOn:'2099-01-31',weekdays:[1,2],startMinute:480,endMinute:1020,sessionMinutes:60,dailyMinutes:180,breakMinutes:15};expect(batchSchema.safeParse(input).success).toBe(true);for(const patch of [{roomIds:[]},{endsOn:'2098-12-01'},{sessionMinutes:600},{breakMinutes:-1},{dailyMinutes:900}])expect(batchSchema.safeParse({...input,...patch}).success).toBe(false);});
});

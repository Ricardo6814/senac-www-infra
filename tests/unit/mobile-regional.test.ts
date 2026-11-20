import { afterEach,expect,it,vi } from 'vitest';
import { MobileApi } from '../../mobile/src/client';
afterEach(()=>vi.unstubAllGlobals());
it('envia a unidade ativa nas consultas acadêmicas do aplicativo',async()=>{
 const fetcher=vi.fn().mockResolvedValue(new Response('{"items":[]}',{status:200}));vi.stubGlobal('fetch',fetcher);
 await new MobileApi('https://senac.example','native-token','unit-selected').request('/lessons');
 expect(fetcher.mock.calls[0][1].headers['X-Unit-Id']).toBe('unit-selected');
 expect(fetcher.mock.calls[0][1].headers.Authorization).toBe('Bearer native-token');
});
it('mantém autenticação e recuperação do contexto sem seleção obrigatória',async()=>{
 const fetcher=vi.fn().mockImplementation(()=>Promise.resolve(new Response('{}',{status:200})));vi.stubGlobal('fetch',fetcher);
 const api=new MobileApi('https://senac.example','native-token','stale-unit');
 await api.request('/auth/me');await api.request('/regional/context');
 for(const call of fetcher.mock.calls)expect(call[1].headers).not.toHaveProperty('X-Unit-Id');
});

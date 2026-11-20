import axios, { type AxiosAdapter, type AxiosResponse } from 'axios';
import { afterEach, expect, it } from 'vitest';
import { http, advanceSessionGeneration, selectUnit } from '../../frontend/src/services/http';
const original = http.defaults.adapter;
afterEach(() => { http.defaults.adapter = original; });
it('descarta uma resposta bem-sucedida da sessão anterior antes dos callbacks de cache', async () => {
  let release: () => void = () => {};
  const adapter: AxiosAdapter = config => new Promise<AxiosResponse>(resolve => {
    release = () => resolve({ data: { privateNotes: 'dados da sessão antiga' }, status: 200, statusText: 'OK', headers: {}, config });
  });
  http.defaults.adapter = adapter;
  const request = http.get('/unavailability/private');
  advanceSessionGeneration();
  release();
  await expect(request).rejects.toSatisfy(axios.isCancel);
});
it('permite resposta da sessão atual, inclusive no login', async () => {
  http.defaults.adapter = async config => ({ data: { user: { id: 'atual' } }, status: 200, statusText: 'OK', headers: {}, config });
  expect((await http.post('/auth/login', {})).data.user.id).toBe('atual');
});

it('descarta uma resposta da unidade anterior antes de atualizar as telas',async()=>{
 let release:()=>void=()=>{};selectUnit('unidade-a');http.defaults.adapter=config=>new Promise<AxiosResponse>(resolve=>{release=()=>resolve({data:{privateClass:'dados da unidade A'},status:200,statusText:'OK',headers:{},config});});
 const pending=http.get('/classes');selectUnit('unidade-b');release();await expect(pending).rejects.toSatisfy(axios.isCancel);selectUnit();
});

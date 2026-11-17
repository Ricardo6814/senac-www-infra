import axios, { type AxiosAdapter, type AxiosResponse } from 'axios';
import { afterEach, expect, it } from 'vitest';
import { http, advanceSessionGeneration } from '../../frontend/src/services/http';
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

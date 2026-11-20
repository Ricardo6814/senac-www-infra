import { beforeAll, afterAll, it, expect } from 'vitest';
import request from 'supertest';
process.env.DATABASE_URL = 'postgresql://invalid:invalid@127.0.0.1:1/invalid?connect_timeout=1';
process.env.JWT_SECRET = 'segredo-exclusivo-de-teste-com-mais-de-32-caracteres';
process.env.NODE_ENV = 'test';
process.env.TRUST_PROXY_HOPS = '1';
let app: typeof import('../../api/src/app').app;
beforeAll(async () => { app = (await import('../../api/src/app')).app; });
afterAll(async () => { await (await import('../../backend/src/database/client')).prisma.$disconnect(); });
it('responde liveness sem depender do banco', async () => { const r = await request(app).get('/api/v1/health/live'); expect(r.status).toBe(200); expect(r.body.stage).toBe('operations'); });
it('retorna 503 quando banco indisponível sem vazar conexão', async () => { const r = await request(app).get('/api/v1/health/ready'); expect(r.status).toBe(503); expect(JSON.stringify(r.body)).not.toContain('invalid'); });
it('documenta contratos acadêmicos, rascunhos e concessões regionais', async () => { const r=await request(app).get('/api/v1/openapi.json');expect(r.body.openapi).toBe('3.0.3');for(const path of ['/lessons','/courses','/classes','/regional/context','/regional/users/{id}/units','/experience/drafts/{key}','/experience/alternatives'])expect(r.body.paths).toHaveProperty(path);expect(r.body.paths['/experience/drafts/{key}'].put.requestBody.content['application/json'].schema.required).toContain('revision'); });
it('protege cadastros acadêmicos sem autenticação', async () => { expect((await request(app).get('/api/v1/instructors')).status).toBe(401); });
it('não revela cabeçalho Express', async () => { expect((await request(app).get('/api/v1/health/live')).headers['x-powered-by']).toBeUndefined(); });

it('confia somente no proxy mais próximo da topologia fechada do Compose', () => { expect(app.get('trust proxy')).toBe(1); });

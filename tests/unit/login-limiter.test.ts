import express from 'express';
import request from 'supertest';
import { beforeAll, afterAll, expect, it } from 'vitest';

process.env.DATABASE_URL = 'postgresql://invalid:invalid@127.0.0.1:1/invalid?connect_timeout=1';
process.env.JWT_SECRET = 'segredo-exclusivo-de-teste-com-mais-de-32-caracteres';
process.env.NODE_ENV = 'test';
let createLoginLimiter: typeof import('../../api/src/routes/auth').createLoginLimiter;
beforeAll(async () => { createLoginLimiter = (await import('../../api/src/routes/auth')).createLoginLimiter; });
afterAll(async () => { await (await import('../../backend/src/database/client')).prisma.$disconnect(); });

it('bloqueia a terceira falha de login com 429 e informa espera', async () => {
  const app = express();
  app.post('/login', createLoginLimiter(2), (_req, res) => { res.status(401).json({ message: 'Credenciais inválidas.' }); });
  expect((await request(app).post('/login')).status).toBe(401);
  expect((await request(app).post('/login')).status).toBe(401);
  const blocked = await request(app).post('/login');
  expect(blocked.status).toBe(429);
  expect(blocked.body.message).toContain('Muitas tentativas');
  expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
});
it('logins bem-sucedidos não consomem o limite de falhas', async () => {
  const app = express();
  app.post('/login', createLoginLimiter(1), (req, res) => { res.status(req.headers['x-fail'] ? 401 : 200).json({}); });
  for (let n = 0; n < 3; n++) expect((await request(app).post('/login')).status).toBe(200);
  expect((await request(app).post('/login').set('X-Fail', 'yes')).status).toBe(401);
  expect((await request(app).post('/login')).status).toBe(429);
});
it('isola limites por cliente atrás de um salto e usa somente o IP mais próximo', async () => {
 const app=express();app.set('trust proxy',1);
 app.post('/login',createLoginLimiter(1),(req,res)=>res.status(401).json({ip:req.ip}));
 const first=await request(app).post('/login').set('X-Forwarded-For','198.51.100.9, 192.0.2.1');expect(first.body.ip).toBe('192.0.2.1');
 expect((await request(app).post('/login').set('X-Forwarded-For','198.51.100.10, 192.0.2.1')).status).toBe(429);
 expect((await request(app).post('/login').set('X-Forwarded-For','192.0.2.2')).status).toBe(401);
});
it('ignora cabeçalhos de cliente ao executar sem proxy confiável', async () => {
 const app=express();app.set('trust proxy',0);
 app.post('/login',createLoginLimiter(1),(_req,res)=>res.status(401).json({}));
 expect((await request(app).post('/login').set('X-Forwarded-For','192.0.2.3')).status).toBe(401);
 expect((await request(app).post('/login').set('X-Forwarded-For','192.0.2.4')).status).toBe(429);
});

import { PrismaClient, RoleCode, User } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertClassManagement } from '../../backend/src/modules/auth/authorization';
import { UserService } from '../../backend/src/modules/users/service';

if (!process.env.DATABASE_URL?.includes('/senac_www_test')) {
  throw new Error('Use o banco descartável senac_www_test para os testes de autenticação.');
}
process.env.JWT_SECRET = 'segredo-exclusivo-de-integracao-com-mais-de-32-caracteres';
process.env.NODE_ENV = 'test';
process.env.APP_ORIGIN = 'http://localhost:3000';
const origin = process.env.APP_ORIGIN;
const secret = process.env.JWT_SECRET;
const password = 'Senha-ficticia-segura-2026!';
const db = new PrismaClient();
const createdUsers: string[] = [];
let app: typeof import('../../api/src/app').app;
let passwordHash: string;
let admin: User;
let adminCookie: string;

async function createUser(role: RoleCode = 'INSTRUCTOR', active = true) {
  const record = await db.role.upsert({ where: { code: role }, update: {}, create: { code: role } });
  const user = await db.user.create({ data: {
    name: 'Usuário fictício de integração',
    email: `${randomUUID()}@example.invalid`,
    passwordHash,
    roleId: record.id,
    active,
  } });
  createdUsers.push(user.id);
  return user;
}
function login(email: string, value = password) {
  return request(app).post('/api/v1/auth/login').set('Origin', origin).send({ email, password: value });
}
function cookieHeaders(response: request.Response): string[] {
  const value: unknown = response.headers['set-cookie'];
  return Array.isArray(value) ? value.map(String) : typeof value === 'string' ? [value] : [];
}
function sessionCookie(response: request.Response): string {
  const cookie = cookieHeaders(response).find(value => value.startsWith('senac_session='));
  expect(cookie, 'O login deve definir cookie de sessão').toBeDefined();
  return cookie!.split(';', 1)[0];
}
function expectSafeUser(value: Record<string, unknown>) {
  expect(value).not.toHaveProperty('passwordHash');
  expect(value).not.toHaveProperty('password');
  expect(value).not.toHaveProperty('tokenVersion');
}
function signedCookie(user: User, overrides: jwt.SignOptions = {}) {
  return `senac_session=${jwt.sign({ ver: user.tokenVersion }, secret, {
    algorithm: 'HS256', issuer: 'senac-www', audience: 'senac-www-web', subject: user.id, expiresIn: '30m', ...overrides,
  })}`;
}
beforeAll(async () => {
  passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  app = (await import('../../api/src/app')).app;
  admin = await createUser('ADMIN');
  const response = await login(admin.email);
  expect(response.status).toBe(200);
  adminCookie = sessionCookie(response);
});
afterAll(async () => {
  // Mantém registros de auditoria e suas FKs; contas fictícias apenas são desativadas.
  await db.user.updateMany({ where: { id: { in: createdUsers } }, data: { active: false, tokenVersion: { increment: 1 } } });
  await db.$disconnect();
  await (await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Autenticação persistida e cookies', () => {
  it('autentica com Argon2id, cookie HttpOnly e validade limitada', async () => {
    const user = await createUser('COORDINATOR');
    const response = await login(user.email);
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: user.id, name: user.name, email: user.email, role: 'COORDINATOR' });
    expectSafeUser(response.body.user);
    expect(response.body).not.toHaveProperty('token');
    const cookie = sessionCookie(response);
    expect(cookieHeaders(response).join(';')).toMatch(/HttpOnly/i);
    expect(cookieHeaders(response).join(';')).toMatch(/SameSite=(Lax|Strict)/i);
    const expiresAt = new Date(response.body.expiresAt).getTime();
    expect(expiresAt).toBeGreaterThan(Date.now());
    expect(expiresAt).toBeLessThanOrEqual(Date.now() + 31 * 60_000);
    const me = await request(app).get('/api/v1/auth/me').set('Cookie', cookie);
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(user.id);
    expectSafeUser(me.body.user);
  });
  it('normaliza e-mail no login', async () => {
    const response = await login(`  ${admin.email.toUpperCase()}  `);
    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(admin.id);
  });
  it('usa a mesma mensagem para senha errada e e-mail inexistente', async () => {
    const wrongPassword = await login(admin.email, 'Outra-senha-incorreta');
    const unknownEmail = await login(`${randomUUID()}@example.invalid`);
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    expect(wrongPassword.headers['set-cookie']).toBeUndefined();
  });
  it('não autentica usuário inativo nem revela esse estado', async () => {
    const inactive = await createUser('INSTRUCTOR', false);
    const response = await login(inactive.email);
    const unknown = await login(`${randomUUID()}@example.invalid`);
    expect(response.status).toBe(401);
    expect(response.body.message).toBe(unknown.body.message);
  });
  it('valida o corpo do login', async () => {
    const response = await request(app).post('/api/v1/auth/login').set('Origin', origin).send({ email: 'inválido', password: '' });
    expect(response.status).toBe(422);
  });
  it('exige sessão para consultar o usuário', async () => {
    expect((await request(app).get('/api/v1/auth/me')).status).toBe(401);
  });
  it('rejeita JWT adulterado, expirado, emissor/audiência errados e algoritmo diferente', async () => {
    for (const cookie of ['senac_session=token-adulterado', signedCookie(admin, { expiresIn: -1 }), signedCookie(admin, { issuer: 'outro-sistema' }), signedCookie(admin, { audience: 'outro-cliente' }), signedCookie(admin, { algorithm: 'HS384' })]) {
      expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
    }
  });
  it('rejeita sessão quando a conta é desativada após login', async () => {
    const user = await createUser();
    const cookie = sessionCookie(await login(user.email));
    await db.user.update({ where: { id: user.id }, data: { active: false } });
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
  });
  it('revoga o JWT no logout e limpa o cookie', async () => {
    const user = await createUser();
    const cookie = sessionCookie(await login(user.email));
    const response = await request(app).post('/api/v1/auth/logout').set('Origin', origin).set('Cookie', cookie);
    expect(response.status).toBe(204);
    expect(cookieHeaders(response).join(';')).toContain('senac_session=;');
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await db.user.findUniqueOrThrow({ where: { id: user.id } })).tokenVersion).toBeGreaterThan(user.tokenVersion);
  });
  it('logout revoga todas as sessões anteriores do usuário', async () => {
    const user = await createUser();
    const first = sessionCookie(await login(user.email));
    const second = sessionCookie(await login(user.email));
    await request(app).post('/api/v1/auth/logout').set('Origin', origin).set('Cookie', first).expect(204);
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', second)).status).toBe(401);
    expect((await login(user.email)).status).toBe(200);
  });
  it('registra login/logout sem expor senha ou JWT nos detalhes', async () => {
    const user = await createUser();
    const cookie = sessionCookie(await login(user.email));
    await request(app).post('/api/v1/auth/logout').set('Origin', origin).set('Cookie', cookie).expect(204);
    const logs = await db.auditLog.findMany({ where: { actorId: user.id } });
    expect(logs.some(log => /LOGIN/i.test(log.action))).toBe(true);
    expect(logs.some(log => /LOGOUT/i.test(log.action))).toBe(true);
    const serialized = JSON.stringify(logs);
    expect(serialized).not.toContain(password);
    expect(serialized).not.toContain(passwordHash);
    expect(serialized).not.toContain(cookie.split('=')[1]);
  });
});

describe('Origem e autorização no backend', () => {
  it('recusa login sem Origin ou com origem externa', async () => {
    const body = { email: admin.email, password };
    expect((await request(app).post('/api/v1/auth/login').send(body)).status).toBe(403);
    expect((await request(app).post('/api/v1/auth/login').set('Origin', 'https://externo.example').send(body)).status).toBe(403);
  });
  it('recusa logout e escrita de usuário com origem externa', async () => {
    const badOrigin = 'https://externo.example';
    expect((await request(app).post('/api/v1/auth/logout').set('Origin', badOrigin).set('Cookie', adminCookie)).status).toBe(403);
    expect((await request(app).post('/api/v1/users').set('Origin', badOrigin).set('Cookie', adminCookie).send({})).status).toBe(403);
  });
  it('recusa listagem de usuários sem autenticação', async () => {
    expect((await request(app).get('/api/v1/users')).status).toBe(401);
  });
  it.each(['COORDINATOR', 'INSTRUCTOR'] as const)('impede %s de administrar usuários e infraestrutura', async role => {
    const user = await createUser(role);
    const cookie = sessionCookie(await login(user.email));
    expect((await request(app).get('/api/v1/users').set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).get('/api/v1/system/status').set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).post('/api/v1/users').set('Origin', origin).set('Cookie', cookie).send({ name: 'Novo', email: `${randomUUID()}@example.invalid`, password, role: 'ADMIN' })).status).toBe(403);
    expect((await request(app).patch(`/api/v1/users/${admin.id}`).set('Origin', origin).set('Cookie', cookie).send({ role: 'INSTRUCTOR' })).status).toBe(403);
  });
  it('não confia em papel antigo quando o perfil muda no banco', async () => {
    const user = await createUser('ADMIN');
    const cookie = sessionCookie(await login(user.email));
    const role = await db.role.findUniqueOrThrow({ where: { code: 'INSTRUCTOR' } });
    await db.user.update({ where: { id: user.id }, data: { roleId: role.id } });
    expect((await request(app).get('/api/v1/users').set('Cookie', cookie)).status).toBe(403);
  });
});

describe('Gestão administrativa de usuários', () => {
  it('lista usuários com paginação e sem credenciais', async () => {
    const response = await request(app).get('/api/v1/users?page=1&pageSize=2').set('Cookie', adminCookie);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, pageSize: 2 });
    expect(response.body.total).toBeGreaterThan(0);
    expect(response.body.items).toHaveLength(2);
    for (const item of response.body.items) expectSafeUser(item);
  });
  it('permite somente paginação válida e limitada', async () => {
    const response = await request(app).get('/api/v1/users?page=0&pageSize=100000').set('Cookie', adminCookie);
    expect(response.status).toBe(422);
  });
  it('cria usuário com senha Argon2id e bloqueia duplicação de e-mail', async () => {
    const email = `${randomUUID()}@example.invalid`;
    const body = { name: 'Novo usuário fictício', email, password, role: 'COORDINATOR' };
    const response = await request(app).post('/api/v1/users').set('Origin', origin).set('Cookie', adminCookie).send(body);
    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ name: body.name, email, role: 'COORDINATOR', active: true });
    expectSafeUser(response.body.user);
    const saved = await db.user.findUniqueOrThrow({ where: { email } });
    createdUsers.push(saved.id);
    expect(saved.passwordHash).toMatch(/^\$argon2id\$/);
    expect(await argon2.verify(saved.passwordHash, password)).toBe(true);
    const duplicate = await request(app).post('/api/v1/users').set('Origin', origin).set('Cookie', adminCookie).send({ ...body, email: email.toUpperCase() });
    expect(duplicate.status).toBe(409);
  });
  it('recusa senha curta, perfil inválido e campo desconhecido', async () => {
    const base = { name: 'Usuário fictício', email: `${randomUUID()}@example.invalid`, password, role: 'INSTRUCTOR' };
    for (const body of [{ ...base, password: 'curta' }, { ...base, role: 'ROOT' }, { ...base, tokenVersion: 999 }]) {
      expect((await request(app).post('/api/v1/users').set('Origin', origin).set('Cookie', adminCookie).send(body)).status).toBe(422);
    }
  });
  it('recusa desativar ou rebaixar a própria conta', async () => {
    for (const body of [{ active: false }, { role: 'INSTRUCTOR' }]) {
      expect((await request(app).patch(`/api/v1/users/${admin.id}`).set('Origin', origin).set('Cookie', adminCookie).send(body)).status).toBe(409);
    }
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', adminCookie)).status).toBe(200);
  });
  it('alteração de perfil revoga sessões anteriores e permite novo login', async () => {
    const user = await createUser('INSTRUCTOR');
    const cookie = sessionCookie(await login(user.email));
    const response = await request(app).patch(`/api/v1/users/${user.id}`).set('Origin', origin).set('Cookie', adminCookie).send({ role: 'COORDINATOR', name: 'Nome atualizado' });
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ role: 'COORDINATOR', name: 'Nome atualizado' });
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await login(user.email)).body.user.role).toBe('COORDINATOR');
  });
  it('redefinição de senha revoga sessão e invalida senha antiga', async () => {
    const user = await createUser();
    const cookie = sessionCookie(await login(user.email));
    const newPassword = 'Nova-senha-ficticia-forte-2026!';
    expect((await request(app).patch(`/api/v1/users/${user.id}`).set('Origin', origin).set('Cookie', adminCookie).send({ password: newPassword })).status).toBe(200);
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await login(user.email)).status).toBe(401);
    expect((await login(user.email, newPassword)).status).toBe(200);
  });
  it('desativação administrativa impede sessão atual e próximo login', async () => {
    const user = await createUser();
    const cookie = sessionCookie(await login(user.email));
    expect((await request(app).patch(`/api/v1/users/${user.id}`).set('Origin', origin).set('Cookie', adminCookie).send({ active: false })).status).toBe(200);
    expect((await request(app).get('/api/v1/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect((await login(user.email)).status).toBe(401);
  });
  it('retorna 404 para usuário inexistente e 422 para ID inválido', async () => {
    expect((await request(app).patch(`/api/v1/users/${randomUUID()}`).set('Origin', origin).set('Cookie', adminCookie).send({ name: 'Novo nome' })).status).toBe(404);
    expect((await request(app).patch('/api/v1/users/id-invalido').set('Origin', origin).set('Cookie', adminCookie).send({ name: 'Novo nome' })).status).toBe(422);
  });
});


describe('Escopo de gerenciamento de turmas no serviço', () => {
  it('restringe coordenador à turma atribuída e bloqueia instrutor mesmo com vínculo', async () => {
    const coordinator = await createUser('COORDINATOR');
    const instructor = await createUser('INSTRUCTOR');
    const code = randomUUID();
    const course = await db.course.create({ data: { code, name: 'Curso fictício de escopo', modality: 'Presencial', workloadMinutes: 3600 } });
    const group = await db.class.create({ data: {
      code, name: 'Turma fictícia de escopo', courseId: course.id,
      startDate: new Date('2026-01-01Z'), endDate: new Date('2026-12-31Z'), shift: 'Noturno',
      weekdays: [1], defaultStartMinute: 1140, defaultEndMinute: 1320,
    } });
    const coordinatorSession = { id: coordinator.id, name: coordinator.name, email: coordinator.email, role: 'COORDINATOR' as const };
    await expect(assertClassManagement(db, coordinatorSession, group.id)).rejects.toMatchObject({ status: 403 });
    await db.classCoordinator.create({ data: { classId: group.id, userId: coordinator.id } });
    await expect(assertClassManagement(db, coordinatorSession, group.id)).resolves.toBeUndefined();
    await expect(assertClassManagement(db, coordinatorSession, randomUUID())).rejects.toMatchObject({ status: 403 });
    await db.classCoordinator.create({ data: { classId: group.id, userId: instructor.id } });
    await expect(assertClassManagement(db, { id: instructor.id, name: instructor.name, email: instructor.email, role: 'INSTRUCTOR' }, group.id)).rejects.toMatchObject({ status: 403 });
    await expect(assertClassManagement(db, { id: admin.id, name: admin.name, email: admin.email, role: 'ADMIN' }, group.id)).resolves.toBeUndefined();
  });
});


describe('Revalidação transacional de sessão administrativa', () => {
  it.each(['create', 'patch'] as const)('impede %s após a versão da sessão ser revogada', async operation => {
    const actor = await createUser('ADMIN');
    const target = await createUser('INSTRUCTOR');
    const staleActor = { id: actor.id, tokenVersion: actor.tokenVersion };
    const service = new UserService(db);
    const newEmail = `${randomUUID()}@example.invalid`;
    const beforeTarget = await db.user.findUniqueOrThrow({ where: { id: target.id } });
    const beforeAudits = await db.auditLog.count({ where: { actorId: actor.id } });
    // Simula a sessão validada antes de um logout/reset concorrente; o serviço
    // precisa revalidá-la sob o lock, mesmo sem passar novamente pelo middleware.
    await db.user.update({ where: { id: actor.id }, data: { tokenVersion: { increment: 1 } } });
    const operationPromise = operation === 'create'
      ? service.create({ name: 'Não deve ser criado', email: newEmail, password, role: 'COORDINATOR' }, staleActor)
      : service.patch(target.id, { name: 'Não deve ser alterado', active: false, role: 'COORDINATOR' }, staleActor);
    await expect(operationPromise).rejects.toMatchObject({ status: 401 });
    expect(await db.user.findUnique({ where: { email: newEmail } })).toBeNull();
    expect(await db.user.findUniqueOrThrow({ where: { id: target.id } })).toEqual(beforeTarget);
    expect(await db.auditLog.count({ where: { actorId: actor.id } })).toBe(beforeAudits);
  });
});

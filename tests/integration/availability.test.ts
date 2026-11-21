import { PrismaClient, RoleCode, User } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use o banco descartável senac_www_test para integração de disponibilidade.');
process.env.JWT_SECRET = 'segredo-de-disponibilidade-de-integracao-com-mais-de-32-caracteres';
process.env.NODE_ENV = 'test';
process.env.APP_ORIGIN = 'http://localhost:3000';
const origin = process.env.APP_ORIGIN;
const password = 'Senha-ficticia-disponibilidade-2026!';
const db = new PrismaClient();
const createdUsers: string[] = [];
let app: typeof import('../../api/src/app').app;
let hash: string;
let admin: User, otherAdmin: User, coordinator: User, outsider: User, instructorUser: User, unlinked: User;
let adminCookie: string, otherAdminCookie: string, coordinatorCookie: string, outsiderCookie: string, instructorCookie: string, unlinkedCookie: string;
let graph: Awaited<ReturnType<typeof createGraph>>;
const startsAt = '2090-06-08T18:30:00-03:00';
const endsAt = '2090-06-08T21:30:00-03:00';
const secretNote = 'Observação clínica fictícia reservada para o teste de privacidade';
const weekday = new Date('2090-06-08T12:00:00Z').getUTCDay();
const weeklyPath = () => `instructors/${graph.instructor.id}/availability`;
function get(path: string, cookie = adminCookie) { return request(app).get(`/api/v1/${path}`).set('Cookie', cookie); }
function post(path: string, body: object, cookie = adminCookie) { return request(app).post(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(body); }
function put(path: string, body: object, cookie = adminCookie) { return request(app).put(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(body); }
function patch(path: string, body: object, cookie = adminCookie) { return request(app).patch(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(body); }
const requestInput = (fields: object = {}) => ({ startsAt, endsAt, reason: 'MEDICAL', notes: secretNote, ...fields });
async function createUser(role: RoleCode) {
  const record = await db.role.upsert({ where: { code: role }, update: {}, create: { code: role } });
  const user = await db.user.create({ data: { name: 'Pessoa fictícia de disponibilidade', email: `${randomUUID()}@example.invalid`, passwordHash: hash, roleId: record.id } });
  createdUsers.push(user.id); return user;
}
async function login(user: User) {
  const response = await post('auth/login', { email: user.email, password }, '');
  expect(response.status).toBe(200);
  const value: unknown = response.headers['set-cookie'];
  const cookies = Array.isArray(value) ? value.map(String) : typeof value === 'string' ? [value] : [];
  const cookie = cookies.find(value => value.startsWith('senac_session='));
  expect(cookie).toBeDefined(); return cookie!.split(';', 1)[0];
}
async function createGraph(accountId?: string, coordinatorId?: string, date = '2090-06-08', overnight = false) {
  const tag = randomUUID();
  const course = await db.course.create({ data: { code: tag, name: 'Curso fictício de disponibilidade', modality: 'Presencial', workloadMinutes: 7200 } });
  const unit = await db.curricularUnit.create({ data: { code: tag, name: 'UC fictícia de disponibilidade', workloadMinutes: 3600 } });
  await db.courseCurricularUnit.create({ data: { courseId: course.id, curricularUnitId: unit.id, executionOrder: 1 } });
  const instructor = await db.instructor.create({ data: { name: `Instrutor fictício ${tag}`, email: `${tag}@example.invalid`, expertise: 'Teste', userId: accountId, qualifications: { create: { curricularUnitId: unit.id } } } });
  const room = await db.room.create({ data: { name: 'Sala fictícia de disponibilidade', identification: tag, type: 'CLASSROOM', capacity: 20, resources: [] } });
  const classes = await Promise.all([0, 1].map(n => db.class.create({ data: { code: `${tag}-${n}`, name: `Turma fictícia ${n}`, courseId: course.id, startDate: new Date('2089-01-01Z'), endDate: new Date('2091-12-31Z'), shift: 'Noturno', weekdays: [weekday], defaultStartMinute: 1140, defaultEndMinute: 1320, roomId: room.id, ...(coordinatorId && n === 0 ? { coordinators: { create: { userId: coordinatorId } } } : {}) } })));
  const assignments = await Promise.all(classes.map(group => db.classCurricularUnit.create({ data: { classId: group.id, curricularUnitId: unit.id, instructorId: instructor.id, workloadMinutes: 3600 } })));
  const times = overnight ? [[`${date}T23:00:00-03:00`, `${new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10)}T01:00:00-03:00`]] : [[`${date}T19:00:00-03:00`, `${date}T20:00:00-03:00`], [`${date}T20:00:00-03:00`, `${date}T21:00:00-03:00`]];
  const lessons = await Promise.all(times.map(([start, end], index) => db.lesson.create({ data: { assignmentId: assignments[index].id, classId: classes[index].id, instructorId: instructor.id, roomId: room.id, startsAt: new Date(start), endsAt: new Date(end), status: 'PUBLISHED' } })));
  const canceled = await db.lesson.create({ data: { assignmentId: assignments[0].id, classId: classes[0].id, instructorId: instructor.id, roomId: room.id, startsAt: new Date(`${date}T19:15:00-03:00`), endsAt: new Date(`${date}T19:30:00-03:00`), status: 'CANCELED', canceledReason: 'Teste fictício' } });
  const historical = await db.lesson.create({ data: { assignmentId: assignments[0].id, classId: classes[0].id, instructorId: instructor.id, roomId: room.id, startsAt: new Date('2020-06-10T19:00:00-03:00'), endsAt: new Date('2020-06-10T20:00:00-03:00'), status: 'PUBLISHED' } });
  return { course, unit, instructor, room, classes, assignments, lessons, canceled, historical };
}
async function pending(instructorId = graph.instructor.id, requestedById = instructorUser.id) {
  return db.instructorUnavailability.create({ data: { instructorId, startsAt: new Date(startsAt), endsAt: new Date(endsAt), reason: 'MEDICAL', notes: secretNote, requestedById } });
}
beforeAll(async () => {
  hash = await argon2.hash(password, { type: argon2.argon2id });
  app = (await import('../../api/src/app')).app;
  [admin, otherAdmin, coordinator, outsider, instructorUser, unlinked] = await Promise.all(['ADMIN', 'ADMIN', 'COORDINATOR', 'COORDINATOR', 'INSTRUCTOR', 'INSTRUCTOR'].map(role => createUser(role as RoleCode)));
  [adminCookie, otherAdminCookie, coordinatorCookie, outsiderCookie, instructorCookie, unlinkedCookie] = await Promise.all([admin, otherAdmin, coordinator, outsider, instructorUser, unlinked].map(login));
  graph = await createGraph(instructorUser.id, coordinator.id);
});
afterAll(async () => {
  await db.user.updateMany({ where: { id: { in: createdUsers } }, data: { active: false, tokenVersion: { increment: 1 } } });
  await db.$disconnect();
  await (await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Disponibilidade semanal e autorização', () => {
  it('exige autenticação e protege alterações por Origin', async () => {
    expect((await request(app).get('/api/v1/availability/instructors')).status).toBe(401);
    expect((await request(app).put(`/api/v1/${weeklyPath()}`).set('Cookie', instructorCookie).send({ periods: [] })).status).toBe(403);
    expect((await request(app).post(`/api/v1/instructors/${graph.instructor.id}/unavailability`).set('Origin', 'https://externo.example').set('Cookie', instructorCookie).send(requestInput())).status).toBe(403);
  });
  it('limita a seleção do instrutor à própria conta vinculada', async () => {
    const result = await get('availability/instructors?pageSize=100', instructorCookie);
    expect(result.status).toBe(200);
    expect(result.body.items).toHaveLength(1);
    expect(result.body.items[0]).toMatchObject({ id: graph.instructor.id, canManage: true, canReview: false });
    expect((await get('availability/instructors', unlinkedCookie)).body.items).toEqual([]);
    expect((await get(weeklyPath(), unlinkedCookie)).status).toBe(403);
  });
  it('permite consulta global ao coordenador, mas escrita apenas sob seu escopo', async () => {
    const listing = await get(`availability/instructors?q=${graph.instructor.id}`, coordinatorCookie);
    expect(listing.status).toBe(200);
    const read = await get(weeklyPath(), outsiderCookie);
    expect(read.status).toBe(200);
    expect(read.body.instructor).toMatchObject({ canManage: false, canReview: false });
    expect((await put(weeklyPath(), { periods: [] }, outsiderCookie)).status).toBe(403);
    expect((await get(weeklyPath(), coordinatorCookie)).body.instructor.canManage).toBe(true);
  });
  it('salva múltiplos períodos consecutivos sem marcar aula coberta como conflito', async () => {
    const response = await put(weeklyPath(), { periods: [{ weekday, startMinute: 1140, endMinute: 1170 }, { weekday, startMinute: 1170, endMinute: 1200 }] }, instructorCookie);
    expect(response.status).toBe(200);
    expect(response.body.periods).toHaveLength(2);
    expect(response.body.affectedCount).toBe(1);
    expect(response.body.affectedLessons[0].id).toBe(graph.lessons[1].id);
    expect(response.body.affectedLessons.map((lesson: { id: string }) => lesson.id)).not.toContain(graph.canceled.id);
  });
  it('recusa períodos sobrepostos preservando a grade anterior', async () => {
    const before = await db.instructorAvailability.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { startMinute: 'asc' } });
    const response = await put(weeklyPath(), { periods: [{ weekday, startMinute: 1140, endMinute: 1210 }, { weekday, startMinute: 1200, endMinute: 1320 }] }, instructorCookie);
    expect(response.status).toBe(422);
    expect(await db.instructorAvailability.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { startMinute: 'asc' } })).toEqual(before);
  });
  it('zerar a disponibilidade alerta somente aulas visíveis ao coordenador e não as cancela', async () => {
    const before = await db.lesson.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { id: 'asc' } });
    const response = await put(weeklyPath(), { periods: [] }, coordinatorCookie);
    expect(response.status).toBe(200);
    expect(response.body.periods).toEqual([]);
    expect(response.body.affectedCount).toBe(1);
    expect(response.body.affectedLessons.map((lesson: { id: string }) => lesson.id)).toEqual([graph.lessons[0].id]);
    expect(await db.lesson.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { id: 'asc' } })).toEqual(before);
  });
  it('cobre corretamente uma aula que atravessa meia-noite no fuso de São Paulo', async () => {
    const g = await createGraph(undefined, undefined, '2090-06-08', true);
    const day = new Date('2090-06-08T12:00:00Z').getUTCDay();
    const complete = [{ weekday: day, startMinute: 1380, endMinute: 1440 }, { weekday: (day + 1) % 7, startMinute: 0, endMinute: 60 }];
    const covered = await put(`instructors/${g.instructor.id}/availability`, { periods: complete });
    expect(covered.status).toBe(200);
    expect(covered.body.affectedCount).toBe(0);
    const uncovered = await put(`instructors/${g.instructor.id}/availability`, { periods: [complete[0]] });
    expect(uncovered.status).toBe(200);
    expect(uncovered.body.affectedCount).toBe(1);
  });
  it('não permite nova grade ou solicitação em cadastro de instrutor inativo', async () => {
    await db.instructor.update({ where: { id: graph.instructor.id }, data: { status: 'INACTIVE' } });
    try {
      expect((await get(weeklyPath(), instructorCookie)).body.instructor.canManage).toBe(false);
      expect((await put(weeklyPath(), { periods: [] }, instructorCookie)).status).toBe(422);
      expect((await post(`instructors/${graph.instructor.id}/unavailability`, requestInput(), instructorCookie)).status).toBe(422);
    } finally { await db.instructor.update({ where: { id: graph.instructor.id }, data: { status: 'ACTIVE' } }); }
  });
  it('não concede escopo ao coordenador por uma turma inativa', async () => {
    await db.class.update({ where: { id: graph.classes[0].id }, data: { status: 'INACTIVE' } });
    const row = await pending();
    try {
      expect((await get(weeklyPath(), coordinatorCookie)).body.instructor.canManage).toBe(false);
      expect((await put(weeklyPath(), { periods: [] }, coordinatorCookie)).status).toBe(403);
      expect((await get(`unavailability/${row.id}`, coordinatorCookie)).status).toBe(403);
    } finally { await db.class.update({ where: { id: graph.classes[0].id }, data: { status: 'ACTIVE' } }); }
  });
  it('retorna 404 para instrutor inexistente sem alterar outros dados', async () => {
    expect((await get(`instructors/${randomUUID()}/availability`)).status).toBe(404);
  });
});

describe('Solicitações de indisponibilidade e revisão', () => {
  it('cria solicitação pendente com autor e alerta de aulas sem cancelamento automático', async () => {
    const before = await db.lesson.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { id: 'asc' } });
    const response = await post(`instructors/${graph.instructor.id}/unavailability`, requestInput(), instructorCookie);
    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({ instructorId: graph.instructor.id, status: 'PENDING', requestedById: instructorUser.id, reviewedById: null, reviewedAt: null, notes: secretNote, canReview: false });
    expect(response.body.affectedCount).toBe(2);
    expect(response.body.affectedLessons.map((lesson: { id: string }) => lesson.id).sort()).toEqual(graph.lessons.map(lesson => lesson.id).sort());
    expect(await db.lesson.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { id: 'asc' } })).toEqual(before);
    const notifications = await db.notification.findMany({ where: { userId: { in: [admin.id, coordinator.id] } } });
    expect(notifications.some(notification => notification.userId === admin.id)).toBe(true);
    expect(notifications.some(notification => notification.userId === coordinator.id)).toBe(true);
    expect(JSON.stringify(notifications)).not.toContain(secretNote);
    expect(JSON.stringify(notifications)).not.toContain('MEDICAL');
  });
  it('recusa criar solicitação para instrutor alheio ou fora do escopo', async () => {
    expect((await post(`instructors/${graph.instructor.id}/unavailability`, requestInput(), unlinkedCookie)).status).toBe(403);
    expect((await post(`instructors/${graph.instructor.id}/unavailability`, requestInput(), outsiderCookie)).status).toBe(403);
  });
  it('mantém razões, observações e alertas restritos à conta própria e coordenação autorizada', async () => {
    const row = await pending();
    expect((await get(`unavailability/${row.id}`, unlinkedCookie)).status).toBe(403);
    expect((await get(`unavailability/${row.id}`, outsiderCookie)).status).toBe(403);
    const detail = await get(`unavailability/${row.id}`, coordinatorCookie);
    expect(detail.status).toBe(200);
    expect(detail.body.item.notes).toBe(secretNote);
    expect(detail.body.affectedCount).toBe(1);
    expect(detail.body.affectedLessons.map((lesson: { id: string }) => lesson.id)).toEqual([graph.lessons[0].id]);
    const own = await get(`unavailability?instructorId=${graph.instructor.id}`, instructorCookie);
    expect(own.status).toBe(200);
    expect(own.body.items.every((item: { instructorId: string }) => item.instructorId === graph.instructor.id)).toBe(true);
    expect((await get(`unavailability?instructorId=${graph.instructor.id}`, outsiderCookie)).status).toBe(403);
    expect((await get('unavailability', unlinkedCookie)).body.items).toEqual([]);
  });
  it('recusa revisão por instrutor e fora do escopo, mas permite decisão explícita do administrador', async () => {
    const row = await pending();
    expect((await post(`unavailability/${row.id}/review`, { status: 'APPROVED' }, instructorCookie)).status).toBe(403);
    expect((await post(`unavailability/${row.id}/review`, { status: 'APPROVED' }, outsiderCookie)).status).toBe(403);
    const ownAdminRequest = await pending(graph.instructor.id, admin.id);
    expect((await post(`unavailability/${ownAdminRequest.id}/review`, { status: 'APPROVED' })).status).toBe(200);
    expect((await db.instructorUnavailability.findUniqueOrThrow({ where: { id: ownAdminRequest.id } })).status).toBe('APPROVED');
  });
  it('aprova com metadados e preserva integralmente as aulas e o histórico', async () => {
    const row = await pending();
    const before = await db.lesson.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { id: 'asc' } });
    const response = await post(`unavailability/${row.id}/review`, { status: 'APPROVED', reviewNote: 'Aprovado no ensaio fictício' }, coordinatorCookie);
    expect(response.status).toBe(200);
    expect(response.body.item).toMatchObject({ status: 'APPROVED', reviewedById: coordinator.id, reviewNote: 'Aprovado no ensaio fictício' });
    expect(Number.isFinite(new Date(response.body.item.reviewedAt).getTime())).toBe(true);
    expect(response.body.affectedCount).toBe(1);
    expect(await db.lesson.findMany({ where: { instructorId: graph.instructor.id }, orderBy: { id: 'asc' } })).toEqual(before);
    const notified = await db.notification.findMany({ where: { userId: instructorUser.id } });
    expect(notified.length).toBeGreaterThan(0);
    expect(JSON.stringify(notified)).not.toContain(secretNote);
    const audit = await db.auditLog.findMany({ where: { entityId: row.id } });
    expect(audit.length).toBeGreaterThan(0);
    expect(JSON.stringify(audit)).not.toContain(secretNote);
  });
  it('rejeita solicitação e não permite uma segunda decisão', async () => {
    const row = await pending();
    const rejected = await post(`unavailability/${row.id}/review`, { status: 'REJECTED', reviewNote: 'Revisão fictícia' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.item.status).toBe('REJECTED');
    expect((await post(`unavailability/${row.id}/review`, { status: 'APPROVED' }, otherAdminCookie)).status).toBe(409);
    expect((await db.instructorUnavailability.findUniqueOrThrow({ where: { id: row.id } })).status).toBe('REJECTED');
  });
  it('duas revisões simultâneas confirmam somente uma decisão', async () => {
    const row = await pending();
    const results = await Promise.all([post(`unavailability/${row.id}/review`, { status: 'APPROVED' }), post(`unavailability/${row.id}/review`, { status: 'REJECTED' }, otherAdminCookie)]);
    expect(results.map(response => response.status).sort()).toEqual([200, 409]);
    const saved = await db.instructorUnavailability.findUniqueOrThrow({ where: { id: row.id } });
    expect(saved.reviewedById).toBeTruthy();
    expect(saved.reviewedAt).not.toBeNull();
  });
  it('considera os limites exclusivos de sobreposição', async () => {
    const endsBefore = await post(`instructors/${graph.instructor.id}/unavailability`, requestInput({ startsAt: '2090-06-08T18:00:00-03:00', endsAt: '2090-06-08T19:00:00-03:00' }), instructorCookie);
    const startsAfter = await post(`instructors/${graph.instructor.id}/unavailability`, requestInput({ startsAt: '2090-06-08T21:00:00-03:00', endsAt: '2090-06-08T22:00:00-03:00' }), instructorCookie);
    expect(endsBefore.status).toBe(201); expect(startsAfter.status).toBe(201);
    expect(endsBefore.body.affectedCount).toBe(0); expect(startsAfter.body.affectedCount).toBe(0);
  });
  it('filtra solicitações por status e limita os metadados de resposta', async () => {
    const response = await get(`unavailability?instructorId=${graph.instructor.id}&status=APPROVED&pageSize=2`, instructorCookie);
    expect(response.status).toBe(200);
    expect(response.body.items.length).toBeLessThanOrEqual(2);
    expect(response.body.items.every((item: { status: string; instructorId: string }) => item.status === 'APPROVED' && item.instructorId === graph.instructor.id)).toBe(true);
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|tokenVersion/);
  });
  it('rejeita payload com autoaprovação, timestamps sem fuso ou motivo inválido', async () => {
    for (const body of [requestInput({ status: 'APPROVED' }), requestInput({ requestedById: admin.id }), requestInput({ startsAt: '2090-06-08T18:30:00' }), requestInput({ endsAt: '2090-06-08T17:00:00-03:00' }), requestInput({ reason: 'INVALID' })]) {
      expect((await post(`instructors/${graph.instructor.id}/unavailability`, body, instructorCookie)).status).toBe(422);
    }
    expect((await get(`unavailability/${randomUUID()}`)).status).toBe(404);
  });
});

describe('Notificações internas por usuário', () => {
  it('lista apenas notificações próprias e calcula contagem de não lidas', async () => {
    const own = await db.notification.create({ data: { userId: instructorUser.id, title: 'Aviso fictício próprio', message: 'Teste sem dados sensíveis.' } });
    const other = await db.notification.create({ data: { userId: outsider.id, title: 'Aviso privado de outro usuário', message: 'Não deve vazar.' } });
    const response = await get('notifications?pageSize=100&unreadOnly=true', instructorCookie);
    expect(response.status).toBe(200);
    expect(response.body.items.some((item: { id: string }) => item.id === own.id)).toBe(true);
    expect(response.body.items.some((item: { id: string }) => item.id === other.id)).toBe(false);
    expect(response.body.items.every((item: { readAt: string | null }) => item.readAt === null)).toBe(true);
    expect(response.body.unreadCount).toBe(await db.notification.count({ where: { userId: instructorUser.id, readAt: null } }));
  });
  it('oferece ação apenas quando o registro relacionado ainda é autorizado', async () => {
    const lesson=graph.lessons[0];
    const own=await db.notification.create({data:{userId:instructorUser.id,title:'Aula alterada',message:`Aula: ${lesson.id}.`}});
    const denied=await db.notification.create({data:{userId:outsider.id,title:'Aula alterada',message:`Aula: ${lesson.id}.`}});
    const malformed=await db.notification.create({data:{userId:instructorUser.id,title:'Legado',message:'Aula: ------------------------------------.'}});
    const response=await get('notifications?pageSize=100',instructorCookie);
    expect(response.status).toBe(200);
    expect(response.body.items.find((item:{id:string})=>item.id===own.id).action).toMatchObject({kind:'lesson',id:lesson.id});
    expect(response.body.items.find((item:{id:string})=>item.id===malformed.id).action).toBeNull();
    const other=await get('notifications?pageSize=100',outsiderCookie);
    expect(other.status).toBe(200);
    expect(other.body.items.find((item:{id:string})=>item.id===denied.id).action).toBeNull();
  });
  it('marca como lida de forma idempotente e não altera notificações alheias', async () => {
    const own = await db.notification.create({ data: { userId: instructorUser.id, title: 'Leitura fictícia', message: 'Teste de leitura.' } });
    const other = await db.notification.create({ data: { userId: outsider.id, title: 'Alheia fictícia', message: 'Privada.' } });
    const first = await patch(`notifications/${own.id}/read`, {}, instructorCookie);
    expect(first.status).toBe(200);
    expect(first.body.item.readAt).toBeTruthy();
    const repeated = await patch(`notifications/${own.id}/read`, {}, instructorCookie);
    expect(repeated.status).toBe(200);
    expect(repeated.body.item.readAt).toBe(first.body.item.readAt);
    expect((await patch(`notifications/${other.id}/read`, {}, instructorCookie)).status).toBe(404);
    expect((await db.notification.findUniqueOrThrow({ where: { id: other.id } })).readAt).toBeNull();
  });
});

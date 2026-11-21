import { PrismaClient, type LessonStatus, type RoleCode, type User } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use o banco descartável senac_www_test para testar o painel.');
process.env.JWT_SECRET = 'segredo-exclusivo-do-dashboard-com-mais-de-32-caracteres';
process.env.NODE_ENV = 'test';
process.env.APP_ORIGIN = 'http://localhost:3000';
const origin = process.env.APP_ORIGIN, password = 'Senha-ficticia-dashboard-2026!';
const referenceDate = '2180-06-12'; // Segunda-feira no calendário civil.
const db = new PrismaClient();
const userIds: string[] = [];
let app: typeof import('../../api/src/app').app;
let hash: string;
let admin: User, coordinator: User, outsider: User, teacherUser: User, foreignUser: User, unlinked: User;
let adminCookie: string, coordinatorCookie: string, outsiderCookie: string, teacherCookie: string, unlinkedCookie: string;
let own: Awaited<ReturnType<typeof graph>>, foreign: Awaited<ReturnType<typeof graph>>;
let published: Awaited<ReturnType<typeof lesson>>;
async function account(role: RoleCode) {
  const savedRole = await db.role.upsert({ where: { code: role }, create: { code: role }, update: {} });
  const user = await db.user.create({ data: { name: 'Pessoa fictícia do painel', email: `${randomUUID()}@example.invalid`, passwordHash: hash, roleId: savedRole.id } });
  userIds.push(user.id); return user;
}
async function login(user: User) {
  const response = await request(app).post('/api/v1/auth/login').set('Origin', origin).send({ email: user.email, password });
  expect(response.status).toBe(200);
  const raw: unknown = response.headers['set-cookie'];
  const values = Array.isArray(raw) ? raw.map(String) : typeof raw === 'string' ? [raw] : [];
  return values.find(value => value.startsWith('senac_session='))!.split(';', 1)[0];
}
async function graph(userId?: string, coordinatorId?: string, name = 'PRÓPRIO') {
  const tag = randomUUID();
  const course = await db.course.create({ data: { code: tag, name: `Curso ${name} painel`, modality: 'Presencial', workloadMinutes: 12000 } });
  const unit = await db.curricularUnit.create({ data: { code: tag, name: `UC ${name} painel`, workloadMinutes: 6000 } });
  await db.courseCurricularUnit.create({ data: { courseId: course.id, curricularUnitId: unit.id, executionOrder: 1 } });
  const teacher = await db.instructor.create({ data: { name: `Instrutor ${name} painel`, email: `${tag}@example.invalid`, expertise: 'Teste', notes: 'NOTA_PRIVADA_DASHBOARD', userId, qualifications: { create: { curricularUnitId: unit.id } }, availability: { create: Array.from({ length: 7 }, (_, weekday) => ({ weekday, startMinute: 0, endMinute: 1440 })) } } });
  const room = await db.room.create({ data: { name: `Sala ${name} painel`, identification: tag, type: 'CLASSROOM', capacity: 20, resources: [] } });
  const group = await db.class.create({ data: { code: `DASH-${tag}`, name: `Turma ${name} painel`, courseId: course.id, startDate: new Date('2020-01-01Z'), endDate: new Date('2200-12-31Z'), shift: 'Integral', weekdays: [0, 1, 2, 3, 4, 5, 6], defaultStartMinute: 0, defaultEndMinute: 1440, roomId: room.id, ...(coordinatorId ? { coordinators: { create: { userId: coordinatorId } } } : {}) } });
  const assignment = await db.classCurricularUnit.create({ data: { classId: group.id, curricularUnitId: unit.id, instructorId: teacher.id, workloadMinutes: 6000 } });
  return { course, unit, teacher, room, group, assignment };
}
type Graph = Awaited<ReturnType<typeof graph>>;
async function lesson(g: Graph, status: LessonStatus, startsAt: string, endsAt: string, extra: object = {}) {
  return db.lesson.create({ data: { assignmentId: g.assignment.id, classId: g.group.id, instructorId: g.teacher.id, roomId: g.room.id, startsAt: new Date(startsAt), endsAt: new Date(endsAt), status, ...(status === 'CANCELED' ? { canceledReason: 'MOTIVO_PRIVADO_CANCELAMENTO' } : {}), ...(status === 'COMPLETED' ? { completedAt: new Date() } : {}), ...extra } });
}
function get(cookie = coordinatorCookie, date: string | undefined = referenceDate) {
  return request(app).get('/api/v1/dashboard').set('Cookie', cookie).query(date === undefined ? {} : { date });
}
beforeAll(async () => {
  hash = await argon2.hash(password, { type: argon2.argon2id });
  app = (await import('../../api/src/app')).app;
  [admin, coordinator, outsider, teacherUser, foreignUser, unlinked] = await Promise.all(['ADMIN', 'COORDINATOR', 'COORDINATOR', 'INSTRUCTOR', 'INSTRUCTOR', 'INSTRUCTOR'].map(role => account(role as RoleCode)));
  [adminCookie, coordinatorCookie, outsiderCookie, teacherCookie, unlinkedCookie] = await Promise.all([admin, coordinator, outsider, teacherUser, unlinked].map(login));
  own = await graph(teacherUser.id, coordinator.id); foreign = await graph(foreignUser.id, undefined, 'ALHEIO_SIGILOSO');
  published = await lesson(own, 'PUBLISHED', '2180-06-12T19:00:00-03:00', '2180-06-12T20:00:00-03:00', { rescheduleCount: 2 });
  await lesson(own, 'DRAFT', '2180-06-12T20:00:00-03:00', '2180-06-12T21:00:00-03:00');
  await lesson(own, 'COMPLETED', '2180-06-12T21:00:00-03:00', '2180-06-12T22:00:00-03:00');
  await lesson(own, 'CANCELED', '2180-06-12T22:00:00-03:00', '2180-06-12T23:00:00-03:00', { rescheduleCount: 1 });
  await lesson(own, 'CANCELED', '2180-06-12T23:00:00-03:00', '2180-06-13T00:00:00-03:00', { canceledFromDraft: true, rescheduleCount: 5 });
  await lesson(own, 'PUBLISHED', '2180-06-12T02:00:00Z', '2180-06-12T03:00:00Z'); // Domingo civil anterior.
  await lesson(own, 'PUBLISHED', '2180-06-19T02:00:00Z', '2180-06-19T03:00:00Z'); // Domingo civil da semana.
  await lesson(foreign, 'PUBLISHED', '2180-06-12T19:00:00-03:00', '2180-06-12T20:00:00-03:00');
  await db.instructorUnavailability.createMany({ data: [own, foreign].map(g => ({ instructorId: g.teacher.id, startsAt: new Date('2180-07-01T19:00:00-03:00'), endsAt: new Date('2180-07-01T20:00:00-03:00'), reason: 'PERSONAL', notes: 'OBSERVAÇÃO_PESSOAL_SECRETA', status: 'PENDING' })) });
  await db.lessonChangeRequest.create({ data: { lessonId: published.id, requesterId: teacherUser.id, reason: 'MOTIVO_PESSOAL_SECRETO', reviewNote: 'PARECER_PESSOAL_SECRETO', proposedStart: new Date('2180-06-13T19:00:00-03:00'), proposedEnd: new Date('2180-06-13T20:00:00-03:00'), lessonVersion: 1 } });
});
afterAll(async () => {
  await db.user.updateMany({ where: { id: { in: userIds } }, data: { active: false, tokenVersion: { increment: 1 } } });
  await db.$disconnect(); await (await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Painel real e contagens no escopo da sessão', () => {
  it('exige autenticação e recusa filtros de outro contrato', async () => {
    expect((await request(app).get('/api/v1/dashboard')).status).toBe(401);
    const response = await request(app).get('/api/v1/dashboard').set('Cookie', coordinatorCookie).query({ date: referenceDate, userId: admin.id });
    expect(response.status).toBe(422);
  });
  it('consulta semana de segunda a sexta-feira e conta aulas por início civil em Brasília', async () => {
    const response = await get(); expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ referenceDate, timeZone: 'America/Sao_Paulo', week: { startsOn: '2180-06-12', endsOn: '2180-06-16' } });
    expect(response.body.counts).toMatchObject({ instructors: 1, instructorsActive: 1, coursesActive: 1, classesActive: 1, curricularUnits: 1, lessonsToday: 3, lessonsWeek: 3, canceledWeek: 2, rescheduledWeek: 3, pendingUnavailability: 1, pendingChanges: 1 });
    expect(response.body.weekDays).toHaveLength(5);
    expect(response.body.weekDays[0]).toEqual({ date: '2180-06-12', scheduled: 3, canceled: 2, rescheduled: 3 });
    expect(response.body.weekDays[4]).toEqual({ date: '2180-06-16', scheduled: 0, canceled: 0, rescheduled: 0 });
    expect(response.body.conflicts).toMatchObject({ count: 0, checked: 2, totalCandidates: 2, limited: false });
    expect(JSON.stringify(response.body)).not.toContain('ALHEIO_SIGILOSO');
    expect(response.headers['cache-control']).toContain('no-store');
  });
  it('oculta rascunhos, cancelamentos privados e verificação administrativa do instrutor', async () => {
    const response = await get(teacherCookie); expect(response.status).toBe(200);
    expect(response.body.counts).toMatchObject({ instructors: 1, coursesActive: 1, classesActive: 1, curricularUnits: 1, lessonsToday: 2, lessonsWeek: 2, canceledWeek: 1, rescheduledWeek: 2, pendingUnavailability: 1, pendingChanges: 1 });
    expect(response.body.conflicts).toEqual({ count: null, checked: 0, totalCandidates: 0, limited: false, issues: [] });
    expect(response.body.nextLessons.every((item: { status: string }) => item.status !== 'DRAFT' && item.status !== 'CANCELED')).toBe(true);
    expect(JSON.stringify(response.body)).not.toMatch(/DRAFT|canceledFromDraft|ALHEIO_SIGILOSO/);
  });
  it('não envia observações, motivos, contatos, hashes ou tokens nas listas resumidas', async () => {
    const response = await get(); expect(response.status).toBe(200);
    expect(response.body.recentRequests).toHaveLength(2);
    expect(response.body.recentRequests.map((item: { kind: string }) => item.kind).sort()).toEqual(['LESSON_CHANGE', 'UNAVAILABILITY']);
    const text = JSON.stringify(response.body);
    for (const secret of ['NOTA_PRIVADA_DASHBOARD', 'MOTIVO_PESSOAL_SECRETO', 'PARECER_PESSOAL_SECRETO', 'OBSERVAÇÃO_PESSOAL_SECRETA', 'MOTIVO_PRIVADO_CANCELAMENTO', own.teacher.email, password, 'passwordHash', 'tokenVersion']) expect(text).not.toContain(secret);
  });
  it('devolve valores reais vazios para coordenador sem turmas e instrutor sem vínculo', async () => {
    for (const cookie of [outsiderCookie, unlinkedCookie]) {
      const response = await get(cookie); expect(response.status).toBe(200);
      expect(Object.values(response.body.counts).every(value => value === 0)).toBe(true);
      expect(response.body.nextLessons).toEqual([]); expect(response.body.recentRequests).toEqual([]);
    }
    const response = await get(unlinkedCookie); expect(response.body.scope.instructorLinked).toBe(false);
    expect(response.body.alerts.some((item: { code: string }) => item.code === 'INSTRUCTOR_UNLINKED')).toBe(true);
  });
  it('administrador consulta cadastros e aulas reais globais', async () => {
    const response = await get(adminCookie); expect(response.status).toBe(200);
    expect(response.body.counts.classesActive).toBeGreaterThanOrEqual(2);
    // Três aulas úteis próprias e uma alheia; a aula legada de domingo não compõe a semana.
    expect(response.body.counts.lessonsWeek).toBeGreaterThanOrEqual(4);
    expect(response.body.counts.lessonsWeek).toBeGreaterThan((await get(coordinatorCookie)).body.counts.lessonsWeek);
  });
  it('usa hoje em Brasília quando a data é omitida', async () => {
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const response = await request(app).get('/api/v1/dashboard').set('Cookie', outsiderCookie); expect(response.status).toBe(200);
    expect(response.body.referenceDate).toBe(date);
  });
  it('catálogo do instrutor não inclui UCs de outro docente na mesma turma', async () => {
    const unit = await db.curricularUnit.create({ data: { code: randomUUID(), name: 'UC de outro instrutor', workloadMinutes: 600 } });
    await db.classCurricularUnit.create({ data: { classId: own.group.id, curricularUnitId: unit.id, instructorId: foreign.teacher.id, workloadMinutes: 600 } });
    const ownResponse = await get(teacherCookie); expect(ownResponse.status).toBe(200); expect(ownResponse.body.counts.curricularUnits).toBe(1); expect(ownResponse.body.counts.instructors).toBe(1);
    const coordinated = await get(); expect(coordinated.status).toBe(200); expect(coordinated.body.counts.curricularUnits).toBe(2); expect(coordinated.body.counts.instructors).toBe(2);
  });
  it('indisponibilidade pendente segue o escopo de turmas ativas da revisão', async () => {
    await db.class.update({ where: { id: own.group.id }, data: { status: 'INACTIVE' } });
    try {
      const response = await get(); expect(response.status).toBe(200);
      expect(response.body.counts.pendingUnavailability).toBe(0);
      expect(response.body.recentRequests.some((item: { kind: string }) => item.kind === 'UNAVAILABILITY')).toBe(false);
      expect(response.body.counts.pendingChanges).toBe(1);
    } finally { await db.class.update({ where: { id: own.group.id }, data: { status: 'ACTIVE' } }); }
  });
  it('detecta bloqueio posterior sem alterar aula, auditoria ou histórico', async () => {
    const block = await db.academicCalendar.create({ data: { name: 'Bloqueio fictício do painel', kind: 'BLOCK', startsOn: new Date('2180-06-12Z'), endsOn: new Date('2180-06-12Z'), allowsScheduling: false } });
    const auditBefore = await db.auditLog.count({ where: { actorId: coordinator.id } });
    try {
      const response = await get(); expect(response.status).toBe(200);
      expect(response.body.conflicts).toMatchObject({ count: 2, checked: 2, totalCandidates: 2, limited: false });
      expect(response.body.conflicts.issues.every((item: { types: string[] }) => item.types.includes('ACADEMIC_BLOCK'))).toBe(true);
      expect(response.body.conflicts.issues.every((item: object) => !('lesson' in item))).toBe(true);
      expect((await db.lesson.findUniqueOrThrow({ where: { id: published.id } })).status).toBe('PUBLISHED');
      expect(await db.auditLog.count({ where: { actorId: coordinator.id } })).toBe(auditBefore);
      expect(await db.lessonChangeHistory.count({ where: { lessonId: published.id } })).toBe(0);
    } finally { await db.academicCalendar.delete({ where: { id: block.id } }); }
  });
  it('informa o limite da verificação e preserva contagens exatas acima de cem aulas', async () => {
    const user = await account('COORDINATOR'), cookie = await login(user), g = await graph(undefined, user.id, 'LIMITE');
    const anchor = Date.parse('2180-07-03T00:00:00-03:00');
    await db.lesson.createMany({ data: Array.from({ length: 101 }, (_, index) => ({ assignmentId: g.assignment.id, classId: g.group.id, instructorId: g.teacher.id, roomId: g.room.id, status: 'PUBLISHED' as const, startsAt: new Date(anchor + index * 600000), endsAt: new Date(anchor + (index + 1) * 600000) })) });
    await db.instructorAvailability.deleteMany({ where: { instructorId: g.teacher.id } });
    const response = await get(cookie, '2180-07-03'); expect(response.status).toBe(200);
    expect(response.body.counts.lessonsToday).toBe(101); expect(response.body.counts.lessonsWeek).toBe(101);
    expect(response.body.nextLessons).toHaveLength(8);
    expect(response.body.conflicts).toMatchObject({ count: 100, checked: 100, totalCandidates: 101, limited: true });
    expect(response.body.conflicts.issues).toHaveLength(100);
    expect(response.body.alerts.some((item: { code: string }) => item.code === 'CONFLICT_SCAN_LIMIT')).toBe(true);
  });
  it('destaca próxima aula atual, pedidos pendentes e mudanças próprias sem motivos privados', async () => {
    const foreignLesson = await db.lesson.findFirstOrThrow({ where: { classId: foreign.group.id } });
    await Promise.all([published.id, foreignLesson.id].map(lessonId => db.lessonChangeHistory.create({ data: { lessonId, actorId: admin.id, reason: 'MOTIVO_PRIVADO_FOCO', before: { nota: 'SNAPSHOT_PRIVADO' }, after: {} } })));
    {
      const response = await get(teacherCookie, '2020-01-01'); expect(response.status).toBe(200);
      const focus = response.body.instructorFocus;
      expect(focus.nextLesson).toMatchObject({ instructorId: own.teacher.id, status: 'PUBLISHED' });
      expect(focus.pendingRequests).toHaveLength(2);
      expect(focus.recentChanges).toHaveLength(1); expect(focus.recentChanges[0].lessonId).toBe(published.id);
      expect(JSON.stringify(focus)).not.toContain('MOTIVO_PRIVADO_FOCO'); expect(JSON.stringify(focus)).not.toContain('SNAPSHOT_PRIVADO');
      expect((await get(adminCookie)).body.instructorFocus).toBeNull();
    }
  });
  it('sessão revogada deixa de consultar o painel', async () => {
    await db.user.update({ where: { id: unlinked.id }, data: { tokenVersion: { increment: 1 } } });
    expect((await get(unlinkedCookie)).status).toBe(401);
  });
});

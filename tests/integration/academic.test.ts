import { PrismaClient, RoleCode, User } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use o banco descartável senac_www_test para integração acadêmica.');
process.env.JWT_SECRET = 'segredo-academico-de-integracao-com-mais-de-32-caracteres';
process.env.NODE_ENV = 'test';
process.env.APP_ORIGIN = 'http://localhost:3000';
const origin = process.env.APP_ORIGIN;
const password = 'Senha-ficticia-academica-2026!';
const db = new PrismaClient();
const createdUsers: string[] = [];
const paths = ['instructors', 'courses', 'curricular-units', 'classes', 'rooms'] as const;
let app: typeof import('../../api/src/app').app;
let hash: string;
let admin: User;
let coordinator: User;
let accountInstructor: User;
let adminCookie: string;
let coordinatorCookie: string;
let instructorCookie: string;

async function createUser(role: RoleCode) {
  const record = await db.role.upsert({ where: { code: role }, update: {}, create: { code: role } });
  const user = await db.user.create({ data: { name: 'Pessoa fictícia acadêmica', email: `${randomUUID()}@example.invalid`, passwordHash: hash, roleId: record.id } });
  createdUsers.push(user.id);
  return user;
}
async function login(user: User) {
  const response = await request(app).post('/api/v1/auth/login').set('Origin', origin).send({ email: user.email, password });
  expect(response.status).toBe(200);
  const raw: unknown = response.headers['set-cookie'];
  const cookies = Array.isArray(raw) ? raw.map(String) : typeof raw === 'string' ? [raw] : [];
  const cookie = cookies.find(value => value.startsWith('senac_session='));
  expect(cookie).toBeDefined();
  return cookie!.split(';', 1)[0];
}
function get(path: string, cookie = adminCookie) { return request(app).get(`/api/v1/${path}`).set('Cookie', cookie); }
function post(path: string, body: object, cookie = adminCookie) { return request(app).post(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(body); }
function patch(path: string, body: object, cookie = adminCookie) { return request(app).patch(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(body); }
const tag = () => randomUUID();

async function graph(withCanceledLesson = false) {
  const key = tag();
  const course = await db.course.create({ data: { code: key, name: `Curso fictício ${key}`, modality: 'Presencial', workloadMinutes: 7200 } });
  const unit = await db.curricularUnit.create({ data: { code: key, name: `UC fictícia ${key}`, workloadMinutes: 3600 } });
  await db.courseCurricularUnit.create({ data: { courseId: course.id, curricularUnitId: unit.id, executionOrder: 1 } });
  const instructor = await db.instructor.create({ data: { name: 'Instrutor fictício acadêmico', email: `${key}@example.invalid`, expertise: 'Informática', qualifications: { create: { curricularUnitId: unit.id } } } });
  const room = await db.room.create({ data: { name: 'Sala fictícia', identification: key, type: 'CLASSROOM', capacity: 25, resources: ['Quadro'] } });
  const group = await db.class.create({ data: { code: key, name: `Turma fictícia ${key}`, courseId: course.id, startDate: new Date('2026-01-01T00:00:00Z'), endDate: new Date('2026-12-31T00:00:00Z'), shift: 'Noturno', weekdays: [1,3,5], defaultStartMinute: 1140, defaultEndMinute: 1320, roomId: room.id } });
  const assignment = await db.classCurricularUnit.create({ data: { classId: group.id, curricularUnitId: unit.id, instructorId: instructor.id, workloadMinutes: 3600 } });
  if (withCanceledLesson) await db.lesson.create({ data: { assignmentId: assignment.id, classId: group.id, instructorId: instructor.id, roomId: room.id, startsAt: new Date('2026-06-10T19:00:00-03:00'), endsAt: new Date('2026-06-10T22:00:00-03:00'), status: 'CANCELED', canceledReason: 'Ensaio fictício de preservação' } });
  return { course, unit, instructor, room, group, assignment };
}
function classInput(courseId: string, extra: Record<string, unknown> = {}) {
  const key = tag();
  return { code: key, name: `Turma fictícia ${key}`, courseId, startDate: '2026-01-01', endDate: '2026-12-31', shift: 'Noturno', weekdays: [1,3,5], defaultStartMinute: 1140, defaultEndMinute: 1320, ...extra };
}

beforeAll(async () => {
  hash = await argon2.hash(password, { type: argon2.argon2id });
  app = (await import('../../api/src/app')).app;
  admin = await createUser('ADMIN');
  coordinator = await createUser('COORDINATOR');
  accountInstructor = await createUser('INSTRUCTOR');
  adminCookie = await login(admin);
  coordinatorCookie = await login(coordinator);
  instructorCookie = await login(accountInstructor);
});
afterAll(async () => {
  // Preserva FKs, históricos e auditoria: somente desativa as contas fictícias deste arquivo.
  await db.user.updateMany({ where: { id: { in: createdUsers } }, data: { active: false, tokenVersion: { increment: 1 } } });
  await db.$disconnect();
  await (await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Cadastros persistidos e edição', () => {
  it.each(paths)('cria, consulta e desativa %s sem exclusão física', async path => {
    const key = tag();
    const g = path === 'classes' ? await graph() : undefined;
    const inputs: Record<typeof paths[number], object> = {
      instructors: { name: `Instrutor fictício ${key}`, email: `${key}@example.invalid`, phone: '(00) 00000-0000', internalCode: key, expertise: 'Redes', notes: 'Dados fictícios' },
      courses: { code: key, name: `Curso fictício ${key}`, modality: 'Presencial', workloadMinutes: 7200, description: 'Demonstração' },
      'curricular-units': { code: key, name: `UC fictícia ${key}`, workloadMinutes: 3600, description: 'Demonstração' },
      classes: classInput(g?.course.id ?? tag()),
      rooms: { name: `Laboratório fictício ${key}`, identification: key, type: 'LABORATORY', capacity: 25, resources: ['Computadores', 'Projetor'] },
    };
    const created = await post(path, inputs[path]);
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const id: string = created.body.item.id;
    expect(created.body.item.status).toBe('ACTIVE');
    const detail = await get(`${path}/${id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.item.id).toBe(id);
    const edited = await patch(`${path}/${id}`, { status: 'INACTIVE' });
    expect(edited.status, JSON.stringify(edited.body)).toBe(200);
    expect(edited.body.item.status).toBe('INACTIVE');
    const persisted = await get(`${path}/${id}`);
    expect(persisted.status).toBe(200);
    expect(persisted.body.item.status).toBe('INACTIVE');
    const logs = await db.auditLog.findMany({ where: { entityId: id, actorId: admin.id } });
    expect(logs.length).toBeGreaterThanOrEqual(2);
  });
  it('pesquisa sem diferenciar maiúsculas, filtra status e pagina resultados', async () => {
    const key = tag();
    await db.course.createMany({ data: [
      { code: key+'a', name: `PesquisaAcad-${key} ativo`, modality: 'Presencial', workloadMinutes: 3600 },
      { code: key+'b', name: `PesquisaAcad-${key} inativo`, modality: 'Presencial', workloadMinutes: 3600, status: 'INACTIVE' },
    ] });
    const page = await get(`courses?q=${encodeURIComponent(`PESQUISAACAD-${key}`)}&page=1&pageSize=1`);
    expect(page.status).toBe(200);
    expect(page.body).toMatchObject({ total: 2, page: 1, pageSize: 1 });
    expect(page.body.items).toHaveLength(1);
    const active = await get(`courses?q=${encodeURIComponent(key)}&status=ACTIVE`);
    expect(active.status).toBe(200);
    expect(active.body.total).toBe(1);
    expect(active.body.items[0].status).toBe('ACTIVE');
  });
  it('rejeita identificador inválido, registro inexistente e paginação inválida', async () => {
    expect((await get('rooms/id-invalido')).status).toBe(422);
    expect((await get(`rooms/${tag()}`)).status).toBe(404);
    expect((await get('rooms?page=0&pageSize=10000')).status).toBe(422);
  });
  it('rejeita duplicidade de código e e-mail normalizado', async () => {
    const g = await graph();
    const code = tag();
    expect((await post('courses', { code, name: 'Curso fictício para duplicação', modality: 'Presencial', workloadMinutes: 7200 })).status).toBe(201);
    expect((await post('courses', { code: code.toUpperCase(), name: 'Curso duplicado fictício', modality: 'Presencial', workloadMinutes: 7200 })).status).toBe(409);
    expect((await post('instructors', { name: 'Instrutor duplicado fictício', email: `  ${g.instructor.email.toUpperCase()}  `, expertise: 'Teste' })).status).toBe(409);
  });
  it('rejeita campos internos, cargas inválidas, ordens e vínculos repetidos', async () => {
    const g = await graph();
    expect((await patch(`curricular-units/${g.unit.id}`, { workloadMinutes: -1 })).status).toBe(422);
    expect((await patch(`instructors/${g.instructor.id}`, { passwordHash: 'proibido' })).status).toBe(422);
    expect((await patch(`courses/${g.course.id}`, { units: [{ curricularUnitId: g.unit.id, executionOrder: 1 }, { curricularUnitId: g.unit.id, executionOrder: 2 }] })).status).toBe(422);
    expect((await patch(`courses/${g.course.id}`, { units: [{ curricularUnitId: g.unit.id, executionOrder: 0 }] })).status).toBe(422);
  });
});

describe('Permissões e vínculos de acesso', () => {
  it('exige sessão e impede instrutor de acessar todos os catálogos', async () => {
    expect((await request(app).get('/api/v1/instructors')).status).toBe(401);
    for (const path of paths) expect((await get(path, instructorCookie)).status).toBe(403);
  });
  it('permite coordenador criar instrutor, mas não sala nem alterar vínculo de conta', async () => {
    const key = tag();
    const created = await post('instructors', { name: 'Instrutor fictício da coordenação', email: `${key}@example.invalid`, expertise: 'Informática' }, coordinatorCookie);
    expect(created.status).toBe(201);
    expect((await patch(`instructors/${created.body.item.id}`, { userId: null }, coordinatorCookie)).status).toBe(403);
    expect((await post('rooms', { name: 'Sala fictícia', identification: key, type: 'CLASSROOM', capacity: 20 }, coordinatorCookie)).status).toBe(403);
  });
  it('vincula somente conta ativa de instrutor e não divulga sua senha', async () => {
    const linked = await createUser('INSTRUCTOR');
    const key = tag();
    const created = await post('instructors', { name: 'Instrutor vinculado fictício', email: `${key}@example.invalid`, expertise: 'Teste', userId: linked.id });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.item.userId).toBe(linked.id);
    expect(created.body.item).not.toHaveProperty('user');
    expect(JSON.stringify(created.body)).not.toContain(hash);
    expect((await patch(`instructors/${created.body.item.id}`, { userId: admin.id })).status).toBe(422);
    expect((await patch(`users/${linked.id}`, { role: 'COORDINATOR' })).status).toBe(409);
  });
  it('coordenador só consulta e altera suas turmas e ganha escopo ao criar', async () => {
    const g = await graph();
    const created = await post('classes', classInput(g.course.id), coordinatorCookie);
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.item.coordinatorIds).toContain(coordinator.id);
    expect(created.body.item.code).toBe(created.body.item.code.trim().toUpperCase());
    expect((await get(`classes/${created.body.item.id}`, coordinatorCookie)).status).toBe(200);
    expect((await patch(`classes/${created.body.item.id}`, { notes: 'Observação fictícia' }, coordinatorCookie)).status).toBe(200);
    expect((await get(`classes/${g.group.id}`, coordinatorCookie)).status).toBe(403);
    expect((await patch(`classes/${g.group.id}`, { name: 'Tentativa fora do escopo' }, coordinatorCookie)).status).toBe(403);
    const scoped = await get(`classes?q=${encodeURIComponent(g.group.code)}`, coordinatorCookie);
    expect(scoped.status).toBe(200);
    expect(scoped.body.items.some((item: { id: string }) => item.id === g.group.id)).toBe(false);
  });
  it('não permite coordenador autoatribuir turma via coordinatorIds', async () => {
    const g = await graph();
    expect((await post('classes', classInput(g.course.id, { coordinatorIds: [] }), coordinatorCookie)).status).toBe(403);
    expect((await patch(`classes/${g.group.id}`, { coordinatorIds: [coordinator.id] }, coordinatorCookie)).status).toBe(403);
  });
  it('administrador atribui coordenação somente a contas ativas do perfil correto', async () => {
    const g = await graph();
    expect((await patch(`classes/${g.group.id}`, { coordinatorIds: [accountInstructor.id] })).status).toBe(422);
    const saved = await patch(`classes/${g.group.id}`, { coordinatorIds: [coordinator.id] });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body.item.coordinatorIds).toContain(coordinator.id);
    expect((await get(`classes/${g.group.id}`, coordinatorCookie)).status).toBe(200);
    expect((await patch(`users/${coordinator.id}`, { role: 'INSTRUCTOR' })).status).toBe(409);
  });
  it('preserva coordenador já vinculado mesmo após sua desativação', async () => {
    const g = await graph();
    const inactiveCoordinator = await createUser('COORDINATOR');
    await db.classCoordinator.create({ data: { classId: g.group.id, userId: inactiveCoordinator.id } });
    await db.user.update({ where: { id: inactiveCoordinator.id }, data: { active: false } });
    const response = await patch(`classes/${g.group.id}`, { notes: 'Edição sem remover vínculo existente', coordinatorIds: [inactiveCoordinator.id] });
    expect(response.status, JSON.stringify(response.body)).toBe(200);
    expect(response.body.item.coordinatorIds).toContain(inactiveCoordinator.id);
  });
});

describe('Integridade acadêmica e preservação de planejamento', () => {
  it('permite reordenar UCs sem colisão temporária de ordem', async () => {
    const g = await graph();
    const second = await db.curricularUnit.create({ data: { code: tag(), name: 'UC adicional fictícia', workloadMinutes: 2400 } });
    expect((await patch(`courses/${g.course.id}`, { units: [{ curricularUnitId: g.unit.id, executionOrder: 1 }, { curricularUnitId: second.id, executionOrder: 2 }] })).status).toBe(200);
    const reordered = await patch(`courses/${g.course.id}`, { units: [{ curricularUnitId: g.unit.id, executionOrder: 2 }, { curricularUnitId: second.id, executionOrder: 1 }] });
    expect(reordered.status, JSON.stringify(reordered.body)).toBe(200);
    expect(reordered.body.item.units).toEqual(expect.arrayContaining([expect.objectContaining({ curricularUnitId: g.unit.id, executionOrder: 2 }), expect.objectContaining({ curricularUnitId: second.id, executionOrder: 1 })]));
  });
  it('vincula curso, UC, instrutor habilitado e turma preservando ID do vínculo', async () => {
    const g = await graph();
    const changed = await patch(`classes/${g.group.id}`, { units: [{ curricularUnitId: g.unit.id, instructorId: g.instructor.id, workloadMinutes: 3000 }] });
    expect(changed.status, JSON.stringify(changed.body)).toBe(200);
    expect(changed.body.item.units).toEqual(expect.arrayContaining([expect.objectContaining({ id: g.assignment.id, curricularUnitId: g.unit.id, instructorId: g.instructor.id, workloadMinutes: 3000 })]));
    expect(changed.body.item.startDate).toBe('2026-01-01');
    expect(changed.body.item.endDate).toBe('2026-12-31');
  });
  it('rejeita UC fora do curso, instrutor não habilitado e relação inativa', async () => {
    const g = await graph();
    const other = await db.curricularUnit.create({ data: { code: tag(), name: 'Outra UC fictícia', workloadMinutes: 3600 } });
    expect((await patch(`classes/${g.group.id}`, { units: [{ curricularUnitId: other.id, instructorId: g.instructor.id, workloadMinutes: 3600 }] })).status).toBe(422);
    const unqualified = await db.instructor.create({ data: { name: 'Não habilitado fictício', email: `${tag()}@example.invalid`, expertise: 'Outra área' } });
    expect((await patch(`classes/${g.group.id}`, { units: [{ curricularUnitId: g.unit.id, instructorId: unqualified.id, workloadMinutes: 3600 }] })).status).toBe(422);
    await db.room.update({ where: { id: g.room.id }, data: { status: 'INACTIVE' } });
    expect((await post('classes', classInput(g.course.id, { roomId: g.room.id }))).status).toBe(422);
  });
  it('rejeita carga da turma acima da UC e carga de curso abaixo de suas UCs', async () => {
    const g = await graph();
    expect((await patch(`classes/${g.group.id}`, { units: [{ curricularUnitId: g.unit.id, instructorId: g.instructor.id, workloadMinutes: 3601 }] })).status).toBe(422);
    expect((await patch(`courses/${g.course.id}`, { workloadMinutes: 3000 })).status).toBe(422);
  });
  it('rejeita datas inexistentes, período invertido, dias e horários inválidos', async () => {
    const g = await graph();
    for (const fields of [{ startDate: '2026-02-30' }, { endDate: '2025-12-31' }, { weekdays: [] }, { defaultStartMinute: 1320, defaultEndMinute: 1140 }]) {
      expect((await post('classes', classInput(g.course.id, fields))).status).toBe(422);
    }
  });
  it('revalida cronologia após mesclar PATCH parcial com o cadastro existente', async () => {
    const g = await graph();
    expect((await patch(`classes/${g.group.id}`, { startDate: '2027-01-01' })).status).toBe(422);
    expect((await patch(`classes/${g.group.id}`, { defaultStartMinute: 1400 })).status).toBe(422);
    expect((await db.class.findUniqueOrThrow({ where: { id: g.group.id } })).defaultStartMinute).toBe(1140);
  });
  it('não remove UC de curso nem habilitação de instrutor usados por turma', async () => {
    const g = await graph();
    expect((await patch(`courses/${g.course.id}`, { units: [] })).status).toBe(409);
    expect((await patch(`instructors/${g.instructor.id}`, { qualifiedUnitIds: [] })).status).toBe(409);
    expect(await db.courseCurricularUnit.count({ where: { courseId: g.course.id, curricularUnitId: g.unit.id } })).toBe(1);
    expect(await db.instructorQualification.count({ where: { instructorId: g.instructor.id, curricularUnitId: g.unit.id } })).toBe(1);
  });
  it('preserva vínculo, instrutor, curso e datas que já possuem aula, mesmo cancelada', async () => {
    const g = await graph(true);
    const second = await db.instructor.create({ data: { name: 'Segundo instrutor fictício', email: `${tag()}@example.invalid`, expertise: 'Teste', qualifications: { create: { curricularUnitId: g.unit.id } } } });
    expect((await patch(`classes/${g.group.id}`, { units: [] })).status).toBe(409);
    expect((await patch(`classes/${g.group.id}`, { units: [{ curricularUnitId: g.unit.id, instructorId: second.id, workloadMinutes: 3600 }] })).status).toBe(409);
    const other = await db.course.create({ data: { code: tag(), name: 'Outro curso fictício', modality: 'Presencial', workloadMinutes: 7200 } });
    expect((await patch(`classes/${g.group.id}`, { courseId: other.id })).status).toBe(409);
    expect((await patch(`classes/${g.group.id}`, { startDate: '2026-07-01' })).status).toBe(409);
    expect((await db.classCurricularUnit.findUniqueOrThrow({ where: { id: g.assignment.id } })).instructorId).toBe(g.instructor.id);
    expect(await db.lesson.count({ where: { assignmentId: g.assignment.id, status: 'CANCELED' } })).toBe(1);
  });
});

describe('Adoção da semana útil em turmas legadas',()=>{
 it.each(['COMPLETED','PUBLISHED'] as const)('preserva aula %s e distingue histórico de reserva ativa',async status=>{
  const g=await graph();await db.class.update({where:{id:g.group.id},data:{weekdays:[1,3,5,6]}});
  const old=await db.lesson.create({data:{assignmentId:g.assignment.id,classId:g.group.id,instructorId:g.instructor.id,roomId:g.room.id,startsAt:new Date('2026-06-13T19:00:00-03:00'),endsAt:new Date('2026-06-13T22:00:00-03:00'),status,...(status==='COMPLETED'?{completedAt:new Date('2026-06-14T01:00:00Z')}:{})}});
  expect((await patch(`classes/${g.group.id}`,{notes:'Revisão administrativa sem alterar a grade antiga'})).status).toBe(200);
  expect((await patch(`classes/${g.group.id}`,{weekdays:[1,3,5]})).status).toBe(status==='COMPLETED'?200:409);
  expect(await db.lesson.findUniqueOrThrow({where:{id:old.id}})).toEqual(old);
  expect((await db.class.findUniqueOrThrow({where:{id:g.group.id}})).weekdays).toEqual(status==='COMPLETED'?[1,3,5]:[1,3,5,6]);
 });
});

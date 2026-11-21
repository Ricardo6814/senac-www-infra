import { PrismaClient, type RoleCode, type User, type LessonStatus } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use o banco descartável senac_www_test para integração do calendário.');
process.env.JWT_SECRET = 'segredo-exclusivo-de-calendario-integracao-2026-com-32-caracteres';
process.env.NODE_ENV = 'test';
process.env.APP_ORIGIN = 'http://localhost:3000';
const origin = process.env.APP_ORIGIN;
const password = 'Senha-ficticia-calendario-2026!';
const db = new PrismaClient();
const userIds: string[] = [];
let app: typeof import('../../api/src/app').app;
let hash: string;
let admin: User, coordinator: User, outsider: User, instructorUser: User, unlinkedUser: User;
let adminCookie: string, coordinatorCookie: string, outsiderCookie: string, instructorCookie: string, unlinkedCookie: string;
let scoped: Awaited<ReturnType<typeof graph>>;
const start = '2090-06-09T19:00:00-03:00';
const end = '2090-06-09T20:00:00-03:00';
const date = '2090-06-09';
const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
const range = 'start=2090-06-01T00%3A00%3A00-03%3A00&end=2090-07-01T00%3A00%3A00-03%3A00';
function get(path: string, cookie = adminCookie) { return request(app).get(`/api/v1/${path}`).set('Cookie', cookie); }
function post(path: string, data: object, cookie = adminCookie) { return request(app).post(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(data); }
function patch(path: string, data: object, cookie = adminCookie) { return request(app).patch(`/api/v1/${path}`).set('Origin', origin).set('Cookie', cookie).send(data); }
async function user(role: RoleCode) {
  const r = await db.role.upsert({ where: { code: role }, create: { code: role }, update: {} });
  const value = await db.user.create({ data: { name: 'Pessoa fictícia do calendário', email: `${randomUUID()}@example.invalid`, passwordHash: hash, roleId: r.id } });
  userIds.push(value.id); return value;
}
async function login(value: User) {
  const response = await post('auth/login', { email: value.email, password }, '');
  expect(response.status).toBe(200);
  const raw: unknown = response.headers['set-cookie'];
  const headers = Array.isArray(raw) ? raw.map(String) : typeof raw === 'string' ? [raw] : [];
  const cookie = headers.find(value => value.startsWith('senac_session='));
  expect(cookie).toBeDefined(); return cookie!.split(';', 1)[0];
}
async function graph(accountId?: string, coordinatorId?: string) {
  const tag = randomUUID();
  const course = await db.course.create({ data: { code: tag, name: 'Curso fictício do calendário', modality: 'Presencial', workloadMinutes: 7200 } });
  const units = await Promise.all([0,1].map(n => db.curricularUnit.create({ data: { code: `${tag}-${n}`, name: `UC fictícia ${n}`, workloadMinutes: 1800 } })));
  await db.courseCurricularUnit.createMany({ data: units.map((unit,n) => ({ courseId: course.id, curricularUnitId: unit.id, executionOrder: n+1 })) });
  const instructors = await Promise.all([0,1].map(n => db.instructor.create({ data: { name: `Instrutor fictício ${n}`, email: `${tag}-${n}@example.invalid`, expertise: 'Teste', userId: n===0 ? accountId : undefined, qualifications: { create: { curricularUnitId: units[n].id } }, availability: { create: Array.from({ length: 7 }, (_,weekday) => ({ weekday, startMinute: 0, endMinute: 1440 })) } } })));
  const rooms = await Promise.all([0,1].map(n => db.room.create({ data: { name: `Sala fictícia ${n}`, identification: `${tag}-${n}`, type: 'CLASSROOM', capacity: 20, resources: [] } })));
  const classes = await Promise.all([0,1].map(n => db.class.create({ data: { code: `${tag}-${n}`, name: `Turma fictícia ${n}`, courseId: course.id, startDate: new Date('2089-01-01Z'), endDate: new Date('2091-12-31Z'), shift: 'Integral', weekdays: [0,1,2,3,4,5,6], defaultStartMinute: 0, defaultEndMinute: 1440, roomId: rooms[n].id, ...(n===0 && coordinatorId ? { coordinators: { create: { userId: coordinatorId } } } : {}) } })));
  const assignments = await Promise.all(classes.map(group => Promise.all(instructors.map((i,n) => db.classCurricularUnit.create({ data: { classId: group.id, curricularUnitId: units[n].id, instructorId: i.id, workloadMinutes: 1200 } })))));
  return { course, units, instructors, rooms, classes, assignments };
}
type Graph = Awaited<ReturnType<typeof graph>>;
function lessonInput(g: Graph, c=0, i=0, r=0, fields: object={}) { return { assignmentId: g.assignments[c][i].id, roomId: g.rooms[r].id, startsAt: start, endsAt: end, ...fields }; }
async function persisted(g: Graph, c=0, i=0, r=0, status: LessonStatus='PUBLISHED', startsAt=start, endsAt=end) {
  return db.lesson.create({ data: { assignmentId: g.assignments[c][i].id, classId: g.classes[c].id, instructorId: g.instructors[i].id, roomId: g.rooms[r].id, startsAt: new Date(startsAt), endsAt: new Date(endsAt), status, ...(status==='CANCELED' ? { canceledReason: 'Cancelamento fictício de teste' } : {}), ...(status==='COMPLETED' ? { completedAt: new Date() } : {}) } });
}
async function block(allowsScheduling=false, day=date) {
  return db.academicCalendar.create({ data: { name: 'Bloqueio fictício de teste', kind: allowsScheduling ? 'SPECIAL_DAY' : 'BLOCK', startsOn: new Date(`${day}T00:00:00Z`), endsOn: new Date(`${day}T00:00:00Z`), allowsScheduling } });
}
function conflict(response: request.Response, type?: string) {
  expect(response.status).toBe(409);
  expect(response.body.message).toBeTruthy();
  expect(Array.isArray(response.body.details?.conflicts)).toBe(true);
  if (type) expect(response.body.details.conflicts.some((item: {type:string}) => item.type===type)).toBe(true);
}
beforeAll(async () => {
  hash = await argon2.hash(password, { type: argon2.argon2id });
  app = (await import('../../api/src/app')).app;
  [admin, coordinator, outsider, instructorUser, unlinkedUser] = await Promise.all(['ADMIN','COORDINATOR','COORDINATOR','INSTRUCTOR','INSTRUCTOR'].map(role => user(role as RoleCode)));
  [adminCookie, coordinatorCookie, outsiderCookie, instructorCookie, unlinkedCookie] = await Promise.all([admin,coordinator,outsider,instructorUser,unlinkedUser].map(login));
  scoped = await graph(instructorUser.id, coordinator.id);
});
afterAll(async () => {
  await db.user.updateMany({ where: { id: { in: userIds } }, data: { active: false, tokenVersion: { increment: 1 } } });
  await db.$disconnect();
  await (await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Calendário e publicação de aulas', () => {
  it('exige sessão, Origin autorizado e impede instrutor de criar aulas', async () => {
    expect((await request(app).get(`/api/v1/lessons?${range}`)).status).toBe(401);
    expect((await request(app).post('/api/v1/lessons').set('Cookie',adminCookie).send(lessonInput(scoped))).status).toBe(403);
    expect((await post('lessons',lessonInput(scoped),instructorCookie)).status).toBe(403);
  });
  it('cria rascunho com recursos derivados e DTO sem dados de contato', async () => {
    const g=await graph(); const response=await post('lessons',lessonInput(g));
    expect(response.status).toBe(201);
    expect(response.body.item).toMatchObject({ assignmentId:g.assignments[0][0].id,classId:g.classes[0].id,instructorId:g.instructors[0].id,roomId:g.rooms[0].id,status:'DRAFT',durationMinutes:60,version:1,canPublish:true });
    expect(response.body.item).toHaveProperty('unitName');expect(response.body.item).toHaveProperty('courseName');
    expect(JSON.stringify(response.body)).not.toContain(g.instructors[0].email);
    const logs=await db.auditLog.findMany({ where:{ entityId:response.body.item.id } });expect(logs.length).toBeGreaterThan(0);
  });
  it('publica rascunho com incremento da versão e recusa revisão de versão antiga', async () => {
    const g=await graph(); const draft=await persisted(g,0,0,0,'DRAFT');
    expect((await post(`lessons/${draft.id}/publish`,{version:99})).status).toBe(409);
    const response=await post(`lessons/${draft.id}/publish`,{version:draft.version});
    expect(response.status).toBe(200);expect(response.body.item.status).toBe('PUBLISHED');expect(response.body.item.version).toBe(draft.version+1);
    expect((await post(`lessons/${draft.id}/publish`,{version:response.body.item.version})).status).toBe(409);
  });
  it('permite criar uma aula publicada por confirmação explícita', async () => {
    const g=await graph(); const response=await post('lessons',lessonInput(g,0,0,0,{status:'PUBLISHED'}));
    expect(response.status).toBe(201);expect(response.body.item.status).toBe('PUBLISHED');
  });
  it('lista por interseção e filtros, incluindo aula iniciada antes do intervalo', async () => {
    const g=await graph(); const l=await persisted(g);
    const response=await get(`lessons?start=2090-06-09T19%3A30%3A00-03%3A00&end=2090-06-09T20%3A30%3A00-03%3A00&classId=${g.classes[0].id}&courseId=${g.course.id}&instructorId=${g.instructors[0].id}&roomId=${g.rooms[0].id}&pageSize=1`);
    expect(response.status).toBe(200);expect(response.body.total).toBe(1);expect(response.body.items[0].id).toBe(l.id);
    expect((await get(`lessons/${l.id}`)).body.item.id).toBe(l.id);
  });
  it('restringe a leitura de aulas e opções ao escopo do coordenador', async () => {
    const own=await persisted(scoped,0,0,0); const foreign=await persisted(scoped,1,1,1);
    const response=await get(`lessons?${range}&courseId=${scoped.course.id}`,coordinatorCookie);
    expect(response.status).toBe(200);expect(response.body.items.map((i:{id:string})=>i.id)).toContain(own.id);expect(response.body.items.map((i:{id:string})=>i.id)).not.toContain(foreign.id);
    expect((await get(`lessons/${foreign.id}`,coordinatorCookie)).status).toBe(403);
    const options=await get('calendar/options?pageSize=100',coordinatorCookie);expect(options.status).toBe(200);
    expect(options.body.items.some((i:{id:string})=>i.id===scoped.classes[0].id)).toBe(true);expect(options.body.items.some((i:{id:string})=>i.id===scoped.classes[1].id)).toBe(false);
  });
  it('agenda própria do instrutor não exibe rascunhos nem outros instrutores', async () => {
    const draft=await persisted(scoped,0,0,0,'DRAFT','2090-06-10T19:00:00-03:00','2090-06-10T20:00:00-03:00');
    const response=await get(`lessons?${range}&courseId=${scoped.course.id}`,instructorCookie);
    expect(response.status).toBe(200);expect(response.body.items.length).toBeGreaterThan(0);
    for(const item of response.body.items){expect(item.instructorId).toBe(scoped.instructors[0].id);expect(item.status).not.toBe('DRAFT');expect(item.canPublish).toBe(false);}
    expect((await get(`lessons?${range}&status=DRAFT`,instructorCookie)).body.items).toEqual([]);
    expect((await get(`lessons/${draft.id}`,instructorCookie)).status).toBe(403);
    const options=await get('calendar/options?pageSize=100',instructorCookie);expect(options.status).toBe(200);
    for(const item of options.body.items)for(const assignment of item.assignments)expect(assignment.instructorId).toBe(scoped.instructors[0].id);
    expect((await get(`lessons?${range}`,unlinkedCookie)).body.items).toEqual([]);
  });
  it('não permite coordenador criar aula de turma alheia', async () => {
    expect((await post('lessons',lessonInput(scoped,1,0,0,{startsAt:'2090-06-12T19:00:00-03:00',endsAt:'2090-06-12T20:00:00-03:00'}),coordinatorCookie)).status).toBe(403);
  });
  it('retorna 404 para aula inexistente e recusa corpos que tentam definir recursos derivados', async () => {
    expect((await get(`lessons/${randomUUID()}`)).status).toBe(404);
    expect((await post('lessons',{...lessonInput(scoped),instructorId:scoped.instructors[1].id})).status).toBe(422);
    expect((await post('lessons',{...lessonInput(scoped),status:'COMPLETED'})).status).toBe(422);
  });
});

describe('Validação transacional de agendamentos', () => {
  it.each(['INSTRUCTOR','CLASS','ROOM'])('recusa sobreposição pelo recurso %s', async type => {
    const g=await graph();await persisted(g);
    const candidate=type==='INSTRUCTOR'?lessonInput(g,1,0,1):type==='CLASS'?lessonInput(g,0,1,1):lessonInput(g,1,1,0);
    conflict(await post('lessons',candidate),type);
  });
  it('permite aulas consecutivas e libera o horário de uma aula cancelada', async () => {
    const g=await graph();await persisted(g);
    expect((await post('lessons',lessonInput(g,0,0,0,{startsAt:end,endsAt:'2090-06-09T21:00:00-03:00'}))).status).toBe(201);
    const h=await graph();await persisted(h,0,0,0,'CANCELED');expect((await post('lessons',lessonInput(h))).status).toBe(201);
  });
  it('uma reserva concorrente de recurso confirma apenas uma aula', async () => {
    const g=await graph();const results=await Promise.all([post('lessons',lessonInput(g)),post('lessons',lessonInput(g,1,0,1))]);
    expect(results.map(r=>r.status).sort()).toEqual([201,409]);expect(await db.lesson.count({where:{instructorId:g.instructors[0].id}})).toBe(1);
  });
  it('a carga horária também é protegida em concorrência entre horários diferentes', async () => {
    const g=await graph();await db.classCurricularUnit.update({where:{id:g.assignments[0][0].id},data:{workloadMinutes:60}});
    const results=await Promise.all([post('lessons',lessonInput(g)),post('lessons',lessonInput(g,0,0,0,{startsAt:'2090-06-09T20:00:00-03:00',endsAt:'2090-06-09T21:00:00-03:00'}))]);
    expect(results.map(r=>r.status).sort()).toEqual([201,409]);expect(await db.lesson.count({where:{assignmentId:g.assignments[0][0].id}})).toBe(1);
  });
  it('não revela turma ou aula conflitante fora do escopo do coordenador', async () => {
    const g=await graph(undefined,coordinator.id);const foreign=await persisted(g,1,0,1);
    const response=await post('lessons',lessonInput(g),coordinatorCookie);conflict(response,'INSTRUCTOR');
    expect(JSON.stringify(response.body)).not.toContain(g.classes[1].code);expect(JSON.stringify(response.body)).not.toContain(foreign.id);
  });
  it('exige disponibilidade e considera períodos consecutivos como cobertura contínua', async () => {
    const g=await graph();await db.instructorAvailability.deleteMany({where:{instructorId:g.instructors[0].id}});
    conflict(await post('lessons',lessonInput(g)),'AVAILABILITY');
    await db.instructorAvailability.createMany({data:[{instructorId:g.instructors[0].id,weekday,startMinute:1140,endMinute:1170},{instructorId:g.instructors[0].id,weekday,startMinute:1170,endMinute:1200}]});
    expect((await post('lessons',lessonInput(g))).status).toBe(201);
  });
  it('indisponibilidade aprovada bloqueia, enquanto pendente não bloqueia', async () => {
    const g=await graph();const exception=await db.instructorUnavailability.create({data:{instructorId:g.instructors[0].id,startsAt:new Date(start),endsAt:new Date(end),reason:'OTHER'}});
    expect((await post('lessons',lessonInput(g))).status).toBe(201);
    const h=await graph();await db.instructorUnavailability.create({data:{instructorId:h.instructors[0].id,startsAt:new Date(start),endsAt:new Date(end),reason:'MEDICAL',notes:'Motivo reservado fictício',status:'APPROVED'}});
    const response=await post('lessons',lessonInput(h));conflict(response,'UNAVAILABILITY');expect(JSON.stringify(response.body)).not.toContain('Motivo reservado fictício');expect(exception.status).toBe('PENDING');
  });
  it.each(['class','course','unit','instructor','room'])('impede novo agendamento com cadastro %s inativo', async kind => {
    const g=await graph();
    if(kind==='class')await db.class.update({where:{id:g.classes[0].id},data:{status:'INACTIVE'}});
    if(kind==='course')await db.course.update({where:{id:g.course.id},data:{status:'INACTIVE'}});
    if(kind==='unit')await db.curricularUnit.update({where:{id:g.units[0].id},data:{status:'INACTIVE'}});
    if(kind==='instructor')await db.instructor.update({where:{id:g.instructors[0].id},data:{status:'INACTIVE'}});
    if(kind==='room')await db.room.update({where:{id:g.rooms[0].id},data:{status:'INACTIVE'}});
    conflict(await post('lessons',lessonInput(g)),'INACTIVE');
  });
  it('exige habilitação e vínculo da UC no curso', async () => {
    const g=await graph();await db.instructorQualification.deleteMany({where:{instructorId:g.instructors[0].id,curricularUnitId:g.units[0].id}});conflict(await post('lessons',lessonInput(g)),'QUALIFICATION');
    const h=await graph();await db.courseCurricularUnit.deleteMany({where:{courseId:h.course.id,curricularUnitId:h.units[0].id}});expect((await post('lessons',lessonInput(h))).status).toBe(409);
  });
  it('valida datas, dias e horário da turma no fuso institucional', async () => {
    const g=await graph();await db.class.update({where:{id:g.classes[0].id},data:{startDate:new Date('2090-06-10Z')}});conflict(await post('lessons',lessonInput(g)),'CLASS_DATES');
    const h=await graph();await db.class.update({where:{id:h.classes[0].id},data:{weekdays:[(weekday+1)%7]}});conflict(await post('lessons',lessonInput(h)),'WEEKDAY');
    const j=await graph();await db.class.update({where:{id:j.classes[0].id},data:{defaultStartMinute:1200}});conflict(await post('lessons',lessonInput(j)),'HOURS');
  });
  it('permite fim à meia-noite, mas recusa aula que atravessa o dia local', async () => {
    const g=await graph();expect((await post('lessons',lessonInput(g,0,0,0,{startsAt:'2090-06-09T23:00:00-03:00',endsAt:'2090-06-10T00:00:00-03:00'}))).status).toBe(201);
    const h=await graph();expect((await post('lessons',lessonInput(h,0,0,0,{startsAt:'2090-06-09T23:00:00-03:00',endsAt:'2090-06-10T01:00:00-03:00'}))).status).toBe(422);
  });
  it('revalida o rascunho antes de publicar após alteração da disponibilidade', async () => {
    const g=await graph();const draft=await persisted(g,0,0,0,'DRAFT');await db.instructorAvailability.deleteMany({where:{instructorId:g.instructors[0].id}});
    conflict(await post(`lessons/${draft.id}/publish`,{version:draft.version}),'AVAILABILITY');expect((await db.lesson.findUniqueOrThrow({where:{id:draft.id}})).status).toBe('DRAFT');
  });
});

describe('Calendário acadêmico e preservação das aulas', () => {
  it('todos consultam e somente administrador cria ou edita bloqueios', async () => {
    const body={name:'Feriado fictício',kind:'NATIONAL_HOLIDAY',startsOn:'2090-08-01',endsOn:'2090-08-01',allowsScheduling:false};
    expect((await get('academic-calendar?pageSize=100',instructorCookie)).status).toBe(200);
    expect((await post('academic-calendar',body,coordinatorCookie)).status).toBe(403);
    const response=await post('academic-calendar',body);expect(response.status).toBe(201);expect(response.body.item.startsOn).toBe(body.startsOn);
    const id=response.body.item.id;
    try { expect((await patch(`academic-calendar/${id}`,{name:'Recesso fictício atualizado',allowsScheduling:true})).status).toBe(200);expect((await get('academic-calendar?q=Recesso%20fictício%20atualizado&allowsScheduling=true')).body.items.some((item:{id:string})=>item.id===id)).toBe(true); }
    finally {await db.academicCalendar.delete({where:{id}});}
  });
  it('um bloqueio prevalece sobre dia especial liberado e preserva aulas existentes', async () => {
    const g=await graph();const existing=await persisted(g);const special=await block(true);const blocked=await block(false);
    try { conflict(await post('lessons',lessonInput(g,0,0,0,{startsAt:end,endsAt:'2090-06-09T21:00:00-03:00'})),'ACADEMIC_BLOCK');expect(await db.lesson.findUniqueOrThrow({where:{id:existing.id}})).toEqual(existing); }
    finally {await db.academicCalendar.deleteMany({where:{id:{in:[special.id,blocked.id]}}});}
  });
  it('dia especial permite atividade fora dos dias habituais, sem ignorar horários', async () => {
    const g=await graph();await db.class.update({where:{id:g.classes[0].id},data:{weekdays:[(weekday+1)%7],defaultStartMinute:1140,defaultEndMinute:1200}});const special=await block(true);
    try { expect((await post('lessons',lessonInput(g))).status).toBe(201);conflict(await post('lessons',lessonInput(g,0,0,0,{startsAt:end,endsAt:'2090-06-09T21:00:00-03:00'})),'HOURS'); }
    finally {await db.academicCalendar.delete({where:{id:special.id}});}
  });
  it('salvar bloqueio alerta e não cancela aula futura', async () => {
    const g=await graph();const warningDay='2090-08-22';const existing=await persisted(g,0,0,0,'PUBLISHED',`${warningDay}T19:00:00-03:00`,`${warningDay}T20:00:00-03:00`);const response=await post('academic-calendar',{name:'Bloqueio fictício sobre aulas',kind:'BLOCK',startsOn:warningDay,endsOn:warningDay,allowsScheduling:false});expect(response.status).toBe(201);
    const id=response.body.item?.id;
    try { expect(response.body.affectedCount).toBeGreaterThan(0);expect(response.body.affectedLessons.some((lesson:{id:string})=>lesson.id===existing.id)).toBe(true);expect(await db.lesson.findUniqueOrThrow({where:{id:existing.id}})).toEqual(existing); }
    finally {if(id)await db.academicCalendar.delete({where:{id}});}
  });
  it('publicação também respeita bloqueio criado depois do rascunho', async () => {
    const g=await graph();const draft=await persisted(g,0,0,0,'DRAFT');const blocked=await block(false);
    try {conflict(await post(`lessons/${draft.id}/publish`,{version:draft.version}),'ACADEMIC_BLOCK');expect((await db.lesson.findUniqueOrThrow({where:{id:draft.id}})).status).toBe('DRAFT');}
    finally {await db.academicCalendar.delete({where:{id:blocked.id}});}
  });
});

// Os gráficos deste arquivo incluem grades legadas com sete dias, de propósito.
describe('Unidade fechada no fim de semana',()=>{
 it.each(['2090-06-10','2090-06-11'])('recusa nova aula em %s sem alterar dados legados',async day=>{
  const g=await graph();const before=await db.instructorAvailability.findMany({where:{instructorId:g.instructors[0].id}});const special=await block(true,day);
  try{
  const response=await post('lessons',lessonInput(g,0,0,0,{startsAt:day+'T19:00:00-03:00',endsAt:day+'T20:00:00-03:00'}));
  expect(response.status).toBe(422);expect(JSON.stringify(response.body)).toContain('segunda a sexta');
  expect(await db.lesson.count({where:{classId:g.classes[0].id}})).toBe(0);expect(await db.instructorAvailability.findMany({where:{instructorId:g.instructors[0].id}})).toEqual(before);
  }finally{await db.academicCalendar.delete({where:{id:special.id}});}
 });
 it('usa o dia civil de Brasília, não o dia UTC, para recusar o domingo',async()=>{
  const g=await graph();expect((await post('lessons',lessonInput(g,0,0,0,{startsAt:'2090-06-12T02:00:00Z',endsAt:'2090-06-12T02:30:00Z'}))).status).toBe(422);
 });
 it('mantém a consulta de aulas antigas no fim de semana e bloqueia nova publicação',async()=>{
  const g=await graph();const old=await persisted(g,0,0,0,'DRAFT','2090-06-10T19:00:00-03:00','2090-06-10T20:00:00-03:00');
  const listed=await get(`lessons?${range}&classId=${g.classes[0].id}`);expect(listed.status).toBe(200);expect(listed.body.items.some((item:{id:string})=>item.id===old.id)).toBe(true);
  expect((await post(`lessons/${old.id}/publish`,{version:old.version})).status).toBe(422);expect(await db.lesson.findUniqueOrThrow({where:{id:old.id}})).toEqual(old);
 });

});

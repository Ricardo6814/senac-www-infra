import { PrismaClient, type RoleCode, type User } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
if (!process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname !== '/senac_www_test') throw Error('Use somente banco descartável senac_www_test.');
process.env.JWT_SECRET='segredo-ficticio-integracao-exclusao-com-mais-32-caracteres';
process.env.NODE_ENV='test';process.env.APP_ORIGIN='http://localhost:3000';
const db=new PrismaClient(),ids:string[]=[],origin=process.env.APP_ORIGIN,password='Senha-ficticia-exclusao-2026!';
let app:typeof import('../../api/src/app').app,hash:string,admin:User,coordinator:User,instructorUser:User,adminCookie:string,coordinatorCookie:string,instructorCookie:string;
async function user(role:RoleCode='INSTRUCTOR') {const r=await db.role.upsert({where:{code:role},create:{code:role},update:{}});const u=await db.user.create({data:{name:'Pessoa fictícia de exclusão',email:randomUUID()+'@example.invalid',passwordHash:hash,roleId:r.id}});ids.push(u.id);return u;}
async function login(u:User){const r=await request(app).post('/api/v1/auth/login').set('Origin',origin).send({email:u.email,password});expect(r.status).toBe(200);const cookies=r.headers['set-cookie'] as unknown as string[];return cookies.find(c=>c.startsWith('senac_session='))!.split(';')[0];}
function remove(path:string,cookie=adminCookie){return request(app).delete('/api/v1/'+path).set('Origin',origin).set('Cookie',cookie);}
async function graph(hasLesson=false,coordinatorId?:string){
 const tag=randomUUID();const unit=await db.curricularUnit.create({data:{code:tag,name:'UC fictícia a excluir',workloadMinutes:600}});
 const course=await db.course.create({data:{code:tag,name:'Curso fictício a excluir',modality:'Presencial',workloadMinutes:600,units:{create:{curricularUnitId:unit.id,executionOrder:1}}}});
 const instructor=await db.instructor.create({data:{name:'Instrutor fictício a excluir',email:tag+'@example.invalid',expertise:'Teste',qualifications:{create:{curricularUnitId:unit.id}},availability:{create:{weekday:1,startMinute:600,endMinute:660}}}});
 const room=await db.room.create({data:{name:'Sala fictícia a excluir',identification:tag,type:'CLASSROOM',capacity:20,resources:[]}});
 const group=await db.class.create({data:{code:tag,name:'Turma fictícia a excluir',courseId:course.id,startDate:new Date('2097-01-01Z'),endDate:new Date('2097-12-31Z'),weekdays:[1],shift:'Diurno',defaultStartMinute:600,defaultEndMinute:660,roomId:room.id,...(coordinatorId?{coordinators:{create:{userId:coordinatorId}}}:{})}});
 const assignment=await db.classCurricularUnit.create({data:{classId:group.id,curricularUnitId:unit.id,instructorId:instructor.id,workloadMinutes:600}});
 if(hasLesson)await db.lesson.create({data:{assignmentId:assignment.id,classId:group.id,instructorId:instructor.id,roomId:room.id,startsAt:new Date('2097-01-07T10:00:00-03:00'),endsAt:new Date('2097-01-07T11:00:00-03:00'),status:'CANCELED',canceledReason:'Preservação de histórico fictício'}});
 return{unit,course,instructor,room,group,assignment};
}
beforeAll(async()=>{hash=await argon2.hash(password);app=(await import('../../api/src/app')).app;[admin,coordinator,instructorUser]=await Promise.all([user('ADMIN'),user('COORDINATOR'),user('INSTRUCTOR')]);[adminCookie,coordinatorCookie,instructorCookie]=await Promise.all([admin,coordinator,instructorUser].map(login));});
afterAll(async()=>{await db.user.updateMany({where:{id:{in:ids}},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();});

describe('Exclusão definitiva com integridade e auditoria',()=>{
 it('exclui turma sem aulas e seus vínculos de configuração, depois os cadastros liberados',async()=>{
  const g=await graph(false,coordinator.id);
  expect((await remove('classes/'+g.group.id,coordinatorCookie)).status).toBe(204);expect(await db.class.findUnique({where:{id:g.group.id}})).toBeNull();expect(await db.classCurricularUnit.count({where:{classId:g.group.id}})).toBe(0);expect(await db.classCoordinator.count({where:{classId:g.group.id}})).toBe(0);
  expect((await remove('courses/'+g.course.id,coordinatorCookie)).status).toBe(204);expect(await db.courseCurricularUnit.count({where:{courseId:g.course.id}})).toBe(0);
  expect((await remove('instructors/'+g.instructor.id,coordinatorCookie)).status).toBe(204);expect(await db.instructorQualification.count({where:{instructorId:g.instructor.id}})).toBe(0);expect(await db.instructorAvailability.count({where:{instructorId:g.instructor.id}})).toBe(0);
  expect((await remove('curricular-units/'+g.unit.id,coordinatorCookie)).status).toBe(204);expect((await remove('rooms/'+g.room.id)).status).toBe(204);
  expect(await db.auditLog.count({where:{entityId:{in:[g.group.id,g.course.id,g.instructor.id,g.unit.id,g.room.id]},action:{in:['CLASS_DELETED','ACADEMIC_DELETED']}}})).toBe(5);
 });
 it('preserva todos os cadastros quando existem aulas, inclusive canceladas',async()=>{
  const g=await graph(true),before=await db.lesson.findMany({where:{classId:g.group.id}});
  for(const [kind,id] of [['classes',g.group.id],['courses',g.course.id],['instructors',g.instructor.id],['curricular-units',g.unit.id],['rooms',g.room.id]])expect((await remove(kind+'/'+id)).status).toBe(409);
  expect(await db.lesson.findMany({where:{classId:g.group.id}})).toEqual(before);expect(await db.classCurricularUnit.findUnique({where:{id:g.assignment.id}})).not.toBeNull();
  expect(await db.auditLog.count({where:{entityId:{in:[g.group.id,g.course.id,g.instructor.id,g.unit.id,g.room.id]},action:{in:['CLASS_DELETED','ACADEMIC_DELETED']}}})).toBe(0);
 });
 it.each(['CLASSROOM','LABORATORY'] as const)('exclui espaço %s sem uso e audita',async type=>{
  const room=await db.room.create({data:{name:'Espaço fictício isolado',identification:randomUUID(),type,capacity:10,resources:[]}});
  expect((await remove('rooms/'+room.id)).status).toBe(204);expect(await db.room.findUnique({where:{id:room.id}})).toBeNull();
 });
 it('preserva solicitações e habilitações ao recusar a exclusão de instrutor com histórico',async()=>{
  const g=await graph();expect((await remove('classes/'+g.group.id)).status).toBe(204);
  const absence=await db.instructorUnavailability.create({data:{instructorId:g.instructor.id,startsAt:new Date('2097-01-01T12:00:00Z'),endsAt:new Date('2097-01-01T13:00:00Z'),reason:'PERSONAL',status:'REJECTED'}});
  expect((await remove('instructors/'+g.instructor.id)).status).toBe(409);expect(await db.instructorUnavailability.findUnique({where:{id:absence.id}})).not.toBeNull();expect(await db.instructorQualification.count({where:{instructorId:g.instructor.id}})).toBe(1);
 });
 it('bloqueia instrutor vinculado a usuário e UC vinculada a curso ou habilitação',async()=>{
  const g=await graph();expect((await remove('classes/'+g.group.id)).status).toBe(204);await db.instructor.update({where:{id:g.instructor.id},data:{userId:instructorUser.id}});
  expect((await remove('instructors/'+g.instructor.id)).status).toBe(409);expect((await remove('curricular-units/'+g.unit.id)).status).toBe(409);
 });
 it('coordenador não exclui salas nem turmas alheias; instrutor não exclui catálogos',async()=>{
  const g=await graph();expect((await remove('classes/'+g.group.id,coordinatorCookie)).status).toBe(403);expect((await remove('rooms/'+g.room.id,coordinatorCookie)).status).toBe(403);
  expect((await remove('courses/'+g.course.id,instructorCookie)).status).toBe(403);expect(await db.class.findUnique({where:{id:g.group.id}})).not.toBeNull();
 });
 it('retorna 404/422 para alvo inexistente/inválido e exige origem/sessão',async()=>{
  expect((await remove('courses/'+randomUUID())).status).toBe(404);expect((await remove('courses/invalido')).status).toBe(422);
  expect((await request(app).delete('/api/v1/courses/'+randomUUID()).set('Cookie',adminCookie)).status).toBe(403);
  expect((await request(app).delete('/api/v1/courses/'+randomUUID()).set('Origin',origin)).status).toBe(401);
 });
 it('duas exclusões concorrentes geram um sucesso, um 404 e uma única auditoria',async()=>{
  const room=await db.room.create({data:{name:'Espaço concorrente fictício',identification:randomUUID(),type:'LABORATORY',capacity:10,resources:[]}});
  expect((await Promise.all([remove('rooms/'+room.id),remove('rooms/'+room.id)])).map(r=>r.status).sort()).toEqual([204,404]);expect(await db.auditLog.count({where:{entityId:room.id,action:'ACADEMIC_DELETED'}})).toBe(1);
 });
});

describe('Exclusão administrativa de usuários',()=>{
 it('exclui conta sem vínculos/uso e preserva auditoria da criação e exclusão',async()=>{
  const created=await request(app).post('/api/v1/users').set('Origin',origin).set('Cookie',adminCookie).send({name:'Conta fictícia sem uso',email:randomUUID()+'@example.invalid',password,role:'INSTRUCTOR'});expect(created.status).toBe(201);const id=created.body.user.id;
  await db.notification.create({data:{userId:id,title:'Aviso fictício',message:'Teste'}});
  expect((await remove('users/'+id)).status).toBe(204);expect(await db.user.findUnique({where:{id}})).toBeNull();expect(await db.notification.count({where:{userId:id}})).toBe(0);
  expect((await db.auditLog.findMany({where:{entity:'users',entityId:id},orderBy:{createdAt:'asc'}})).map(log=>log.action)).toEqual(['USER_CREATED','USER_DELETED']);
 });
 it('não exclui a própria conta nem usuário com histórico de acesso',async()=>{
  expect((await remove('users/'+admin.id)).status).toBe(409);expect((await remove('users/'+instructorUser.id)).status).toBe(409);
  expect(await db.user.findUnique({where:{id:admin.id}})).not.toBeNull();expect(await db.auditLog.count({where:{actorId:instructorUser.id,action:'AUTH_LOGIN'}})).toBe(1);
 });
 it('não exclui usuário com vínculo acadêmico sem histórico de login',async()=>{
  const u=await user(),g=await graph();await db.instructor.update({where:{id:g.instructor.id},data:{userId:u.id}});expect((await remove('users/'+u.id)).status).toBe(409);
  const coord=await user('COORDINATOR');await db.classCoordinator.create({data:{userId:coord.id,classId:g.group.id}});expect((await remove('users/'+coord.id)).status).toBe(409);
 });
 it('exige administrador, UUID válido e usuário existente',async()=>{
  const id=randomUUID();expect((await remove('users/'+id,coordinatorCookie)).status).toBe(403);expect((await remove('users/'+id,instructorCookie)).status).toBe(403);expect((await remove('users/'+id)).status).toBe(404);expect((await remove('users/invalido')).status).toBe(422);
 });
 it('revalida sessão revogada antes da exclusão',async()=>{
  const u=await user('ADMIN'),cookie=await login(u),target=await user();await db.user.update({where:{id:u.id},data:{tokenVersion:{increment:1}}});
  expect((await remove('users/'+target.id,cookie)).status).toBe(401);expect(await db.user.findUnique({where:{id:target.id}})).not.toBeNull();
 });
});

import { PrismaClient, type RoleCode, type User, type LessonStatus } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use o banco descartável senac_www_test para testar alterações de aulas.');
process.env.JWT_SECRET='segredo-exclusivo-de-lifecycle-integracao-com-32-caracteres';
process.env.NODE_ENV='test';
process.env.APP_ORIGIN='http://localhost:3000';
const origin=process.env.APP_ORIGIN;
const password='Senha-ficticia-lifecycle-2026!';
const db=new PrismaClient();
const userIds:string[]=[];
let app:typeof import('../../api/src/app').app;
let hash:string;
let admin:User,coordinator:User,outsider:User,instructorUser:User,otherInstructorUser:User;
let adminCookie:string,coordinatorCookie:string,outsiderCookie:string,instructorCookie:string,otherInstructorCookie:string;
let sequence=0;
let initialHourMinutes=60;
const reason='Alteração fictícia para teste de integridade';
function get(path:string,cookie=adminCookie){return request(app).get(`/api/v1/${path}`).set('Cookie',cookie);}
function post(path:string,data:object,cookie=adminCookie){return request(app).post(`/api/v1/${path}`).set('Origin',origin).set('Cookie',cookie).send(data);}
function patch(path:string,data:object,cookie=adminCookie){return request(app).patch(`/api/v1/${path}`).set('Origin',origin).set('Cookie',cookie).send(data);}
async function account(role:RoleCode){
 const r=await db.role.upsert({where:{code:role},create:{code:role},update:{}});
 const value=await db.user.create({data:{name:'Pessoa fictícia de alterações',email:`${randomUUID()}@example.invalid`,passwordHash:hash,roleId:r.id}});
 userIds.push(value.id);return value;
}
async function login(user:User){
 const response=await post('auth/login',{email:user.email,password},'');expect(response.status).toBe(200);
 const values:unknown=response.headers['set-cookie'];const cookies=Array.isArray(values)?values.map(String):typeof values==='string'?[values]:[];
 const found=cookies.find(v=>v.startsWith('senac_session='));expect(found).toBeDefined();return found!.split(';',1)[0];
}
async function graph(linkedUserId?:string,coordId?:string,workloadMinutes=600){
 const tag=randomUUID();
 let candidate:Date;do{candidate=new Date(Date.UTC(2092,0,1+sequence++));}while(candidate.getUTCDay()===0||candidate.getUTCDay()===6);
 const day=candidate.toISOString().slice(0,10);
 const course=await db.course.create({data:{code:tag,name:'Curso fictício de alterações',modality:'Presencial',workloadMinutes:7200}});
 const unit=await db.curricularUnit.create({data:{code:tag,name:'UC fictícia de alterações',workloadMinutes:3600}});
 await db.courseCurricularUnit.create({data:{courseId:course.id,curricularUnitId:unit.id,executionOrder:1}});
 let instructor=linkedUserId?await db.instructor.findUnique({where:{userId:linkedUserId}}):null;
 if(!instructor)instructor=await db.instructor.create({data:{name:'Instrutor fictício de alterações',email:`${tag}@example.invalid`,expertise:'Teste',userId:linkedUserId,availability:{create:Array.from({length:7},(_,weekday)=>({weekday,startMinute:0,endMinute:1440}))}}});
 await db.instructorQualification.create({data:{instructorId:instructor.id,curricularUnitId:unit.id}});
 const rooms=await Promise.all([0,1].map(n=>db.room.create({data:{name:`Sala fictícia ${n}`,identification:`${tag}-${n}`,type:'CLASSROOM',capacity:20,resources:[]}})));
 const group=await db.class.create({data:{code:tag,name:'Turma fictícia de alterações',courseId:course.id,startDate:new Date('2020-01-01Z'),endDate:new Date('2095-12-31Z'),shift:'Integral',weekdays:[0,1,2,3,4,5,6],defaultStartMinute:0,defaultEndMinute:1440,roomId:rooms[0].id,...(coordId?{coordinators:{create:{userId:coordId}}}:{})}});
 const assignment=await db.classCurricularUnit.create({data:{classId:group.id,curricularUnitId:unit.id,instructorId:instructor.id,workloadMinutes}});
 return {course,unit,instructor,rooms,group,assignment,day};
}
type Graph=Awaited<ReturnType<typeof graph>>;
const at=(g:Graph,time:string)=>`${g.day}T${time}:00-03:00`;
async function persisted(g:Graph,status:LessonStatus='PUBLISHED',startTime='19:00',endTime='20:00',extra:object={}){
 return db.lesson.create({data:{assignmentId:g.assignment.id,classId:g.group.id,instructorId:g.instructor.id,roomId:g.rooms[0].id,startsAt:new Date(at(g,startTime)),endsAt:new Date(at(g,endTime)),status,...(status==='CANCELED'?{canceledReason:'Cancelamento fictício'}:{}),...(status==='COMPLETED'?{completedAt:new Date()}:{}),...extra}});
}
const change=(g:Graph,version=1,extra:object={})=>({version,startsAt:at(g,'20:00'),endsAt:at(g,'21:00'),reason,...extra});
const proposal=(g:Graph,version=1,extra:object={})=>({version,proposedStart:at(g,'20:00'),proposedEnd:at(g,'21:00'),reason,...extra});
const action=(version=1)=>({version,reason});
function range(g:Graph){const next=new Date(`${g.day}T00:00:00Z`);next.setUTCDate(next.getUTCDate()+1);return `start=${encodeURIComponent(at(g,'00:00'))}&end=${encodeURIComponent(next.toISOString().slice(0,10)+'T00:00:00-03:00')}`;}
async function pending(g:Graph,lessonId:string){const response=await post(`lessons/${lessonId}/change-requests`,proposal(g),instructorCookie);expect(response.status).toBe(201);return response.body.item;}
beforeAll(async()=>{
 hash=await argon2.hash(password,{type:argon2.argon2id});
 app=(await import('../../api/src/app')).app;
 [admin,coordinator,outsider,instructorUser,otherInstructorUser]=await (async()=>{const accounts:User[]=[];for(const role of ['ADMIN','COORDINATOR','COORDINATOR','INSTRUCTOR','INSTRUCTOR'] as RoleCode[])accounts.push(await account(role));return accounts as [User,User,User,User,User];})();
 [adminCookie,coordinatorCookie,outsiderCookie,instructorCookie,otherInstructorCookie]=await Promise.all([admin,coordinator,outsider,instructorUser,otherInstructorUser].map(login));
 initialHourMinutes=(await db.systemSettings.findUnique({where:{id:1}}))?.lessonHourMinutes??60;
});
afterAll(async()=>{
 await db.systemSettings.updateMany({where:{id:1},data:{lessonHourMinutes:initialHourMinutes}});
 await db.user.updateMany({where:{id:{in:userIds}},data:{active:false,tokenVersion:{increment:1}}});
 await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Reagendamento e histórico permanente',()=>{
 it('exige sessão e origem e impede instrutor/coordenação alheia de alterar',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g);
  expect((await request(app).post(`/api/v1/lessons/${l.id}/reschedule`).send(change(g))).status).toBe(403);
  expect((await request(app).post(`/api/v1/lessons/${l.id}/reschedule`).set('Origin',origin).send(change(g))).status).toBe(401);
  expect((await post(`lessons/${l.id}/reschedule`,change(g),instructorCookie)).status).toBe(403);
  expect((await post(`lessons/${l.id}/reschedule`,change(g),outsiderCookie)).status).toBe(403);
 });
 it('reagenda mantendo ID/status e registra antes/depois, motivo, ator e versão',async()=>{
  const g=await graph(undefined,coordinator.id);const l=await persisted(g);
  const response=await post(`lessons/${l.id}/reschedule`,change(g,1,{roomId:g.rooms[1].id}),coordinatorCookie);
  expect(response.status).toBe(200);expect(response.body.item).toMatchObject({id:l.id,status:'PUBLISHED',version:2,rescheduleCount:1,roomId:g.rooms[1].id});
  const logs=await db.lessonChangeHistory.findMany({where:{lessonId:l.id}});expect(logs).toHaveLength(1);expect(logs[0]).toMatchObject({actorId:coordinator.id,reason});
  expect(logs[0].before).toMatchObject({startsAt:l.startsAt.toISOString(),endsAt:l.endsAt.toISOString(),roomId:g.rooms[0].id,version:1});
  expect(logs[0].after).toMatchObject({startsAt:new Date(at(g,'20:00')).toISOString(),roomId:g.rooms[1].id,version:2});
 });
 it('mantém rascunho como rascunho ao reagendar',async()=>{
  const g=await graph();const l=await persisted(g,'DRAFT');const r=await post(`lessons/${l.id}/reschedule`,change(g));expect(r.status).toBe(200);expect(r.body.item.status).toBe('DRAFT');
 });
 it('recusa versão antiga ou alteração sem efeito sem gerar histórico',async()=>{
  const g=await graph();const l=await persisted(g);
  expect((await post(`lessons/${l.id}/reschedule`,change(g,99))).status).toBe(409);
  expect((await post(`lessons/${l.id}/reschedule`,change(g,1,{startsAt:at(g,'19:00'),endsAt:at(g,'20:00')}))).status).toBe(409);
  expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(0);expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).version).toBe(1);
 });
 it('revalida recursos e faz rollback de aula/histórico quando há conflito',async()=>{
  const g=await graph();const l=await persisted(g);const otherClass=await db.class.create({data:{code:randomUUID(),name:'Outra turma fictícia',courseId:g.course.id,startDate:g.group.startDate,endDate:g.group.endDate,shift:'Integral',weekdays:[0,1,2,3,4,5,6],defaultStartMinute:0,defaultEndMinute:1440}});
  const assignment=await db.classCurricularUnit.create({data:{classId:otherClass.id,curricularUnitId:g.unit.id,instructorId:g.instructor.id,workloadMinutes:600}});
  await db.lesson.create({data:{assignmentId:assignment.id,classId:otherClass.id,instructorId:g.instructor.id,roomId:g.rooms[1].id,startsAt:new Date(at(g,'20:00')),endsAt:new Date(at(g,'21:00')),status:'PUBLISHED'}});
  const r=await post(`lessons/${l.id}/reschedule`,change(g));expect(r.status).toBe(409);expect(r.body.details.conflicts.some((c:{type:string})=>c.type==='INSTRUCTOR')).toBe(true);
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).startsAt).toEqual(l.startsAt);expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(0);
 });
 it('revalida disponibilidade aprovada e bloqueio acadêmico antes de reagendar',async()=>{
  const g=await graph();const l=await persisted(g);
  const unavailability=await db.instructorUnavailability.create({data:{instructorId:g.instructor.id,startsAt:new Date(at(g,'20:00')),endsAt:new Date(at(g,'21:00')),reason:'OTHER',status:'APPROVED'}});
  expect((await post(`lessons/${l.id}/reschedule`,change(g))).status).toBe(409);
  await db.instructorUnavailability.delete({where:{id:unavailability.id}});
  const block=await db.academicCalendar.create({data:{name:'Bloqueio fictício lifecycle',kind:'BLOCK',startsOn:new Date(`${g.day}T00:00:00Z`),endsOn:new Date(`${g.day}T00:00:00Z`),allowsScheduling:false}});
  try{expect((await post(`lessons/${l.id}/reschedule`,change(g))).status).toBe(409);}finally{await db.academicCalendar.delete({where:{id:block.id}});}
 });
 it('exclui a própria aula da soma mas rejeita reagendamento que excede a carga',async()=>{
  const g=await graph(undefined,undefined,60);const l=await persisted(g);
  expect((await post(`lessons/${l.id}/reschedule`,change(g,1,{endsAt:at(g,'22:00')}))).status).toBe(409);
  expect((await post(`lessons/${l.id}/reschedule`,change(g))).status).toBe(200);
 });
 it('confirma só uma alteração concorrente com a mesma versão',async()=>{
  const g=await graph();const l=await persisted(g);
  const r=await Promise.all([post(`lessons/${l.id}/reschedule`,change(g)),post(`lessons/${l.id}/reschedule`,change(g,1,{startsAt:at(g,'21:00'),endsAt:at(g,'22:00')}))]);
  expect(r.map(item=>item.status).sort()).toEqual([200,409]);expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(1);
 });
});

describe('Cancelamento, realização e privacidade',()=>{
 it('cancela sem excluir registro e libera a reserva e a carga',async()=>{
  const g=await graph(undefined,undefined,60);const l=await persisted(g);
  const r=await post(`lessons/${l.id}/cancel`,action());expect(r.status).toBe(200);expect(r.body.item).toMatchObject({id:l.id,status:'CANCELED',canceledReason:reason,version:2});
  expect(await db.lesson.count({where:{id:l.id}})).toBe(1);
  expect((await post('lessons',{assignmentId:g.assignment.id,roomId:g.rooms[0].id,startsAt:at(g,'19:00'),endsAt:at(g,'20:00'),status:'PUBLISHED'})).status).toBe(201);
 });
 it('não revela rascunho cancelado ao instrutor em detalhe/lista/histórico',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g,'DRAFT');expect((await post(`lessons/${l.id}/cancel`,action())).status).toBe(200);
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).canceledFromDraft).toBe(true);
  expect((await get(`lessons/${l.id}`,instructorCookie)).status).toBe(403);
  const list=await get(`lessons?${range(g)}&classId=${g.group.id}`,instructorCookie);expect(list.body.items).toEqual([]);
  expect((await get(`lessons/${l.id}/history`,instructorCookie)).status).toBe(403);
 });
 it('não expõe rascunhos nos avisos de disponibilidade, exceções ou notificações acadêmicas do instrutor',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);
  const draft=await persisted(g,'DRAFT','19:00','20:00');
  const canceled=await persisted(g,'CANCELED','21:00','22:00',{canceledFromDraft:true});
  const periods=await db.instructorAvailability.findMany({where:{instructorId:g.instructor.id},select:{weekday:true,startMinute:true,endMinute:true}});
  let blockId:string|undefined;
  try {
   const weekly=await request(app).put(`/api/v1/instructors/${g.instructor.id}/availability`).set('Origin',origin).set('Cookie',instructorCookie).send({periods:[]});
   expect(weekly.status).toBe(200);
   expect(weekly.body.affectedLessons.some((item:{id:string})=>item.id===draft.id||item.id===canceled.id)).toBe(false);
   const absence=await post(`instructors/${g.instructor.id}/unavailability`,{startsAt:at(g,'18:00'),endsAt:at(g,'23:00'),reason:'PERSONAL'},instructorCookie);
   expect(absence.status).toBe(201);expect(absence.body.affectedCount).toBe(0);expect(absence.body.affectedLessons).toEqual([]);
   const noticesBefore=await db.notification.count({where:{userId:instructorUser.id}});
   const block=await post('academic-calendar',{name:'Bloqueio fictício sem vazamento de rascunho',kind:'BLOCK',startsOn:g.day,endsOn:g.day,allowsScheduling:false});
   expect(block.status).toBe(201);blockId=block.body.item?.id;
   expect(block.body.affectedLessons.some((item:{id:string})=>item.id===draft.id)).toBe(true);
   expect(await db.notification.count({where:{userId:instructorUser.id}})).toBe(noticesBefore);
  } finally {
   if(blockId)await db.academicCalendar.delete({where:{id:blockId}});
   await db.instructorAvailability.deleteMany({where:{instructorId:g.instructor.id}});
   if(periods.length)await db.instructorAvailability.createMany({data:periods.map(period=>({instructorId:g.instructor.id,...period}))});
  }
 });
 it('mantém aula publicada cancelada visível ao próprio instrutor',async()=>{
  const g=await graph(instructorUser.id);const l=await persisted(g);expect((await post(`lessons/${l.id}/cancel`,action())).status).toBe(200);
  expect((await get(`lessons/${l.id}`,instructorCookie)).body.item.status).toBe('CANCELED');
 });
 it('recusa reagendar, cancelar novamente ou concluir uma aula cancelada',async()=>{
  const g=await graph();const l=await persisted(g,'CANCELED');
  for(const [path,input] of [['reschedule',change(g)],['cancel',action()],['complete',action()]] as const)expect((await post(`lessons/${l.id}/${path}`,input)).status).toBe(409);
 });
 it('não registra realização de aula futura',async()=>{
  const g=await graph();const l=await persisted(g);expect((await post(`lessons/${l.id}/complete`,action())).status).toBe(409);expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(0);
 });
 it('registra conclusão passada mesmo após mudança da disponibilidade',async()=>{
  const g=await graph();const l=await persisted(g,'PUBLISHED','19:00','20:00',{startsAt:new Date('2024-01-20T19:00:00-03:00'),endsAt:new Date('2024-01-20T20:00:00-03:00')});
  await db.instructorAvailability.deleteMany({where:{instructorId:g.instructor.id}});
  const r=await post(`lessons/${l.id}/complete`,action());expect(r.status).toBe(200);expect(r.body.item).toMatchObject({status:'COMPLETED',version:2,canComplete:false});expect(new Date(r.body.item.completedAt).getTime()).toBeLessThanOrEqual(Date.now());
  expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(1);
 });
 it('não altera uma aula já realizada e não apaga seu histórico',async()=>{
  const g=await graph();const l=await persisted(g,'COMPLETED');
  for(const [path,input] of [['reschedule',change(g)],['cancel',action()],['complete',action()]] as const)expect((await post(`lessons/${l.id}/${path}`,input)).status).toBe(409);
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).status).toBe('COMPLETED');
 });
 it('oferece histórico paginado no escopo e impede modificar/apagar trilha',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g);
  expect((await post(`lessons/${l.id}/reschedule`,change(g))).status).toBe(200);
  expect((await post(`lessons/${l.id}/cancel`,action(2))).status).toBe(200);
  const r=await get(`lessons/${l.id}/history?page=1&pageSize=1`,instructorCookie);expect(r.status).toBe(200);expect(r.body.total).toBe(2);expect(r.body.items).toHaveLength(1);expect(r.body.items[0]).toHaveProperty('actorName');expect(JSON.stringify(r.body)).not.toContain('passwordHash');
  expect((await get(`lessons/${l.id}/history`,outsiderCookie)).status).toBe(403);
  const saved=await db.lessonChangeHistory.findFirstOrThrow({where:{lessonId:l.id}});
  await expect(db.lessonChangeHistory.update({where:{id:saved.id},data:{reason:'Apagar evidência'}})).rejects.toThrow();
  await expect(db.lessonChangeHistory.delete({where:{id:saved.id}})).rejects.toThrow();
 });
});

describe('Solicitações de alteração de aulas',()=>{
 it('cria proposta pendente do próprio instrutor sem alterar a aula',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g);const r=await post(`lessons/${l.id}/change-requests`,proposal(g),instructorCookie);
  expect(r.status).toBe(201);expect(r.body.item).toMatchObject({lessonId:l.id,requesterId:instructorUser.id,status:'PENDING',lessonVersion:1});expect(r.body.item.requesterName).toBeTruthy();
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).version).toBe(1);expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(0);
 });
 it('recusa proposta de outro instrutor ou de administrador e protege rascunhos',async()=>{
  const g=await graph(instructorUser.id);const l=await persisted(g);
  expect((await post(`lessons/${l.id}/change-requests`,proposal(g),otherInstructorCookie)).status).toBe(403);
  expect((await post(`lessons/${l.id}/change-requests`,proposal(g))).status).toBe(403);
  const draft=await persisted(g,'DRAFT','21:00','22:00');expect((await post(`lessons/${draft.id}/change-requests`,proposal(g),instructorCookie)).status).toBe(403);
 });
 it('recusa proposta duplicada pendente, versão incorreta e data passada',async()=>{
  const g=await graph(instructorUser.id);const l=await persisted(g);
  expect((await post(`lessons/${l.id}/change-requests`,proposal(g,99),instructorCookie)).status).toBe(409);
  expect((await post(`lessons/${l.id}/change-requests`,proposal(g,1,{proposedStart:'2021-01-01T19:00:00-03:00',proposedEnd:'2021-01-01T20:00:00-03:00'}),instructorCookie)).status).toBe(422);
  await pending(g,l.id);expect((await post(`lessons/${l.id}/change-requests`,proposal(g),instructorCookie)).status).toBe(409);
 });
 it('limita consulta de propostas ao solicitante e à coordenação autorizada',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g);const req=await pending(g,l.id);
  const own=await get(`lesson-change-requests?lessonId=${l.id}`,instructorCookie);expect(own.status).toBe(200);expect(own.body.items.some((v:{id:string})=>v.id===req.id)).toBe(true);
  expect((await get(`lesson-change-requests/${req.id}`,outsiderCookie)).status).toBe(403);expect((await get(`lesson-change-requests/${req.id}`,otherInstructorCookie)).status).toBe(403);
  expect((await get(`lesson-change-requests/${req.id}`,coordinatorCookie)).body.item.id).toBe(req.id);
 });
 it('aprovação reagenda, decide e registra histórico na mesma transação',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g);const req=await pending(g,l.id);
  const r=await post(`lesson-change-requests/${req.id}/review`,{status:'APPROVED',reviewNote:'Coordenação confirmou'},coordinatorCookie);expect(r.status).toBe(200);
  expect(r.body.item).toMatchObject({status:'APPROVED',reviewerId:coordinator.id});expect(r.body.item.reviewedAt).toBeTruthy();expect(r.body.lesson).toMatchObject({id:l.id,version:2,rescheduleCount:1});
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).startsAt).toEqual(new Date(at(g,'20:00')));expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(1);
  const notices=await db.notification.findMany({where:{userId:instructorUser.id}});expect(notices.length).toBeGreaterThan(0);expect(JSON.stringify(notices)).not.toContain(reason);
 });
 it('rejeição mantém agenda e histórico intactos e não permite segunda decisão',async()=>{
  const g=await graph(instructorUser.id);const l=await persisted(g);const req=await pending(g,l.id);
  expect((await post(`lesson-change-requests/${req.id}/review`,{status:'REJECTED'})).status).toBe(200);
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).version).toBe(1);expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(0);
  expect((await post(`lesson-change-requests/${req.id}/review`,{status:'APPROVED'})).status).toBe(409);
 });
 it('aprovação obsoleta falha, mas proposta pode ser rejeitada depois',async()=>{
  const g=await graph(instructorUser.id);const l=await persisted(g);const req=await pending(g,l.id);
  expect((await post(`lessons/${l.id}/reschedule`,change(g,1,{startsAt:at(g,'21:00'),endsAt:at(g,'22:00')}))).status).toBe(200);
  expect((await post(`lesson-change-requests/${req.id}/review`,{status:'APPROVED'})).status).toBe(409);expect((await db.lessonChangeRequest.findUniqueOrThrow({where:{id:req.id}})).status).toBe('PENDING');
  expect((await post(`lesson-change-requests/${req.id}/review`,{status:'REJECTED'})).status).toBe(200);
 });
 it('conflito na aprovação preserva solicitação pendente, aula e histórico',async()=>{
  const g=await graph(instructorUser.id);const l=await persisted(g);const req=await pending(g,l.id);await persisted(g,'PUBLISHED','20:00','21:00');
  const r=await post(`lesson-change-requests/${req.id}/review`,{status:'APPROVED'});expect(r.status).toBe(409);expect((await db.lessonChangeRequest.findUniqueOrThrow({where:{id:req.id}})).status).toBe('PENDING');
  expect((await db.lesson.findUniqueOrThrow({where:{id:l.id}})).version).toBe(1);expect(await db.lessonChangeHistory.count({where:{lessonId:l.id}})).toBe(0);
 });
 it('somente uma revisão concorrente é confirmada e instrutor nunca revisa',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);const l=await persisted(g);const req=await pending(g,l.id);
  expect((await post(`lesson-change-requests/${req.id}/review`,{status:'APPROVED'},instructorCookie)).status).toBe(403);
  const r=await Promise.all([post(`lesson-change-requests/${req.id}/review`,{status:'APPROVED'}),post(`lesson-change-requests/${req.id}/review`,{status:'REJECTED'})]);expect(r.map(v=>v.status).sort()).toEqual([200,409]);
 });
});

describe('Carga horária calculada e equivalência acadêmica',()=>{
 it('soma planejamento, publicação e realização sem contar canceladas',async()=>{
  const g=await graph();await persisted(g,'DRAFT','08:00','09:00');await persisted(g,'PUBLISHED','09:00','10:00');await persisted(g,'COMPLETED','10:00','11:00');await persisted(g,'CANCELED','11:00','12:00');
  const r=await get(`workload?classId=${g.group.id}`);expect(r.status).toBe(200);expect(r.body.items).toHaveLength(1);expect(r.body.items[0]).toMatchObject({id:g.assignment.id,expectedMinutes:600,plannedMinutes:180,draftMinutes:60,publishedMinutes:120,completedMinutes:60,canceledMinutes:60,remainingMinutes:540,unallocatedMinutes:420,completionPercent:10});
 });
 it('não revela rascunhos ou rascunhos cancelados nos indicadores do instrutor',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);await persisted(g,'DRAFT','08:00','09:00');await persisted(g,'PUBLISHED','09:00','10:00');await persisted(g,'COMPLETED','10:00','11:00');await persisted(g,'CANCELED','11:00','12:00',{canceledFromDraft:true});await persisted(g,'CANCELED','12:00','13:00');
  const r=await get(`workload?classId=${g.group.id}`,instructorCookie);expect(r.status).toBe(200);expect(r.body.items[0]).toMatchObject({draftMinutes:0,plannedMinutes:120,publishedMinutes:120,completedMinutes:60,canceledMinutes:60});
 });
 it('aplica escopo de turmas e instrutor aos indicadores',async()=>{
  const g=await graph(instructorUser.id,coordinator.id);await persisted(g);
  expect((await get(`workload?classId=${g.group.id}`,outsiderCookie)).body.items).toEqual([]);
  expect((await get(`workload?classId=${g.group.id}`,otherInstructorCookie)).body.items).toEqual([]);
  expect((await get(`workload?classId=${g.group.id}`,coordinatorCookie)).body.items[0].id).toBe(g.assignment.id);
 });
 it('permite configurar equivalência apenas ao administrador e persiste o valor',async()=>{
  expect((await patch('settings/academic',{lessonHourMinutes:50},coordinatorCookie)).status).toBe(403);
  expect((await patch('settings/academic',{lessonHourMinutes:121})).status).toBe(422);
  const saved=await patch('settings/academic',{lessonHourMinutes:50});expect(saved.status).toBe(200);expect(saved.body.lessonHourMinutes).toBe(50);
  expect((await get('settings/academic',instructorCookie)).body).toMatchObject({lessonHourMinutes:50,timezone:'America/Sao_Paulo'});
  const r=await get('workload?pageSize=1');expect(r.body.lessonHourMinutes).toBe(50);
 });
});

describe('Editar e excluir vínculos pela carga horária',()=>{
 const snapshot=(g:Graph)=>({previousExpectedMinutes:g.assignment.workloadMinutes,previousInstructorId:g.instructor.id});
 const remove=(g:Graph,cookie=adminCookie,body:object=snapshot(g))=>request(app).delete(`/api/v1/workload/${g.assignment.id}`).set('Origin',origin).set('Cookie',cookie).send(body);
 it('corrige vínculo de 1 h para a carga informada sem mudar UC, curso ou aulas',async()=>{
  const g=await graph(undefined,coordinator.id,60),r=await patch(`workload/${g.assignment.id}`,{...snapshot(g),expectedMinutes:1200,instructorId:g.instructor.id},coordinatorCookie);expect(r.status).toBe(200);
  const row=(await get(`workload?classId=${g.group.id}`,coordinatorCookie)).body.items[0];expect(row).toMatchObject({expectedMinutes:1200,plannedMinutes:0,canEdit:true,canDelete:true,maximumMinutes:3600});
  expect((await db.curricularUnit.findUniqueOrThrow({where:{id:g.unit.id}})).workloadMinutes).toBe(3600);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
  expect(await db.auditLog.count({where:{entityId:g.assignment.id,action:'WORKLOAD_UPDATED'}})).toBe(1);
 });
 it('respeita escopo e impede que instrutores editem/excluam',async()=>{
  const g=await graph(instructorUser.id,coordinator.id,60),input={...snapshot(g),expectedMinutes:120,instructorId:g.instructor.id};
  expect((await patch(`workload/${g.assignment.id}`,input,instructorCookie)).status).toBe(403);expect((await remove(g,instructorCookie)).status).toBe(403);
  expect((await patch(`workload/${g.assignment.id}`,input,outsiderCookie)).status).toBe(403);expect((await remove(g,outsiderCookie)).status).toBe(403);
  const row=(await get(`workload?classId=${g.group.id}`,instructorCookie)).body.items[0];expect(row).toMatchObject({canEdit:false,canDelete:false,canChangeInstructor:false});expect(row.maximumMinutes).toBeUndefined();
 });
 it('recusa carga inválida, acima da UC/curso ou menor que a já planejada',async()=>{
  const g=await graph(undefined,undefined,60),input={...snapshot(g),instructorId:g.instructor.id};
  for(const expectedMinutes of [0,-1,1.5,3601])expect((await patch(`workload/${g.assignment.id}`,{...input,expectedMinutes})).status).toBe(422);
  await db.course.update({where:{id:g.course.id},data:{workloadMinutes:90}});expect((await patch(`workload/${g.assignment.id}`,{...input,expectedMinutes:120})).status).toBe(422);
  await db.course.update({where:{id:g.course.id},data:{workloadMinutes:7200}});await persisted(g);expect((await patch(`workload/${g.assignment.id}`,{...input,expectedMinutes:30})).status).toBe(409);
  expect((await db.classCurricularUnit.findUniqueOrThrow({where:{id:g.assignment.id}})).workloadMinutes).toBe(60);
 });
 it('troca instrutor apenas sem aulas e mantém exigência de habilitação',async()=>{
  const g=await graph(undefined,undefined,60),tag=randomUUID(),teacher=await db.instructor.create({data:{name:'Substituto fictício',email:tag+'@example.invalid',expertise:'Teste'}});
  const input={...snapshot(g),expectedMinutes:60,instructorId:teacher.id};expect((await patch(`workload/${g.assignment.id}`,input)).status).toBe(422);
  await db.instructorQualification.create({data:{instructorId:teacher.id,curricularUnitId:g.unit.id}});expect((await patch(`workload/${g.assignment.id}`,input)).status).toBe(200);
  await db.lesson.create({data:{assignmentId:g.assignment.id,classId:g.group.id,instructorId:teacher.id,roomId:g.rooms[0].id,startsAt:new Date(at(g,'19:00')),endsAt:new Date(at(g,'20:00')),status:'CANCELED',canceledReason:'Cancelamento fictício'}});
  expect((await patch(`workload/${g.assignment.id}`,{previousExpectedMinutes:60,previousInstructorId:teacher.id,expectedMinutes:120,instructorId:g.instructor.id})).status).toBe(409);
 });
 it('exclui só o vínculo sem aulas, preserva UC/turma e os demais vínculos',async()=>{
  const g=await graph(undefined,coordinator.id,60),unit=await db.curricularUnit.create({data:{code:randomUUID(),name:'Outra UC preservada',workloadMinutes:120}});
  await db.courseCurricularUnit.create({data:{courseId:g.course.id,curricularUnitId:unit.id,executionOrder:2}});await db.instructorQualification.create({data:{instructorId:g.instructor.id,curricularUnitId:unit.id}});
  const other=await db.classCurricularUnit.create({data:{classId:g.group.id,curricularUnitId:unit.id,instructorId:g.instructor.id,workloadMinutes:120}});
  expect((await remove(g,coordinatorCookie)).status).toBe(204);expect(await db.classCurricularUnit.findUnique({where:{id:g.assignment.id}})).toBeNull();expect(await db.classCurricularUnit.findUnique({where:{id:other.id}})).not.toBeNull();
  expect(await db.curricularUnit.findUnique({where:{id:g.unit.id}})).not.toBeNull();expect(await db.class.findUnique({where:{id:g.group.id}})).not.toBeNull();expect(await db.auditLog.count({where:{entityId:g.assignment.id,action:'WORKLOAD_DELETED'}})).toBe(1);
 });
 it('não apaga vínculos com aulas, inclusive canceladas, e permite corrigir a carga prevista',async()=>{
  const g=await graph(undefined,undefined,60);await persisted(g,'CANCELED');const row=(await get(`workload?classId=${g.group.id}`)).body.items[0];expect(row.canDelete).toBe(false);expect(row.deleteBlockedReason).toContain('aulas registradas');
  expect((await remove(g)).status).toBe(409);expect((await patch(`workload/${g.assignment.id}`,{...snapshot(g),expectedMinutes:120,instructorId:g.instructor.id})).status).toBe(200);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(1);
 });
 it('recusa edição/exclusão obsoleta e serializa alterações concorrentes',async()=>{
  const g=await graph(undefined,undefined,60),input={...snapshot(g),instructorId:g.instructor.id};
  const results=await Promise.all([patch(`workload/${g.assignment.id}`,{...input,expectedMinutes:120}),patch(`workload/${g.assignment.id}`,{...input,expectedMinutes:180})]);expect(results.map(r=>r.status).sort()).toEqual([200,409]);expect((await remove(g)).status).toBe(409);
 });
 it('permite corrigir um vínculo legado sem sobrescrever outro ainda com carga incorreta',async()=>{
  const g=await graph(undefined,undefined,60),unit=await db.curricularUnit.create({data:{code:randomUUID(),name:'UC legada a corrigir depois',workloadMinutes:600}});
  await db.courseCurricularUnit.create({data:{courseId:g.course.id,curricularUnitId:unit.id,executionOrder:2}});await db.instructorQualification.create({data:{instructorId:g.instructor.id,curricularUnitId:unit.id}});
  const other=await db.classCurricularUnit.create({data:{classId:g.group.id,curricularUnitId:unit.id,instructorId:g.instructor.id,workloadMinutes:60}});
  await db.lesson.create({data:{assignmentId:other.id,classId:g.group.id,instructorId:g.instructor.id,roomId:g.rooms[0].id,startsAt:new Date(at(g,'18:00')),endsAt:new Date(at(g,'21:00')),status:'PUBLISHED'}});
  expect((await patch(`workload/${g.assignment.id}`,{...snapshot(g),expectedMinutes:600,instructorId:g.instructor.id})).status).toBe(200);
  expect((await db.classCurricularUnit.findUniqueOrThrow({where:{id:other.id}})).workloadMinutes).toBe(60);
  expect((await patch(`workload/${other.id}`,{previousExpectedMinutes:60,previousInstructorId:g.instructor.id,expectedMinutes:600,instructorId:g.instructor.id})).status).toBe(200);
 });
 it('exige confirmação com valores atuais, Origin e corpo estrito',async()=>{
  const g=await graph(undefined,undefined,60);expect((await remove(g,adminCookie,{})).status).toBe(422);expect((await remove(g,adminCookie,{...snapshot(g),force:true})).status).toBe(422);
  expect((await request(app).delete(`/api/v1/workload/${g.assignment.id}`).set('Cookie',adminCookie).send(snapshot(g))).status).toBe(403);
 });
 it('permite recuperar equivalência ausente com valor explícito do administrador',async()=>{
  const previous=await db.systemSettings.findUniqueOrThrow({where:{id:1}});
  try{await db.systemSettings.delete({where:{id:1}});expect((await get('workload?pageSize=1')).status).toBe(503);expect((await get('settings/academic')).status).toBe(503);
   expect((await patch('settings/academic',{lessonHourMinutes:50})).status).toBe(200);expect((await get('workload?pageSize=1')).body.lessonHourMinutes).toBe(50);
  }finally{await db.systemSettings.upsert({where:{id:1},create:{id:1,lessonHourMinutes:previous.lessonHourMinutes,timezone:previous.timezone},update:{lessonHourMinutes:previous.lessonHourMinutes,timezone:previous.timezone}});}
 });
});

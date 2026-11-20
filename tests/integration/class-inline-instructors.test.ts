import { randomUUID } from 'node:crypto';
import { PrismaClient, type RoleCode } from '@prisma/client';
import argon2 from 'argon2';
import request from 'supertest';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
if (!process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname !== '/senac_www_test') throw Error('Use apenas senac_www_test.');
process.env.NODE_ENV='test';process.env.APP_ORIGIN='http://localhost:3000';process.env.JWT_SECRET='segredo-ficticio-turma-docente-maior-32-caracteres';
const db=new PrismaClient(),tag=randomUUID(),userIds:string[]=[],password='Turma-ficticia-docente-2026!';
let app:typeof import('../../api/src/app').app,adminCookie:string,coordinatorCookie:string,instructorCookie:string,courseId:string,unitId:string,secondUnitId:string,coordinatorId:string;
const teacher=(key='new-1',extra:object={})=>({key,name:'Novo docente da turma',email:randomUUID()+'@example.invalid',expertise:'Informática',...extra});
const assignment=(key='new-1',id=unitId,extra:object={})=>({curricularUnitId:id,newInstructorKey:key,workloadMinutes:90,qualifyInstructor:true,...extra});
const body=(extra:object={})=>({code:randomUUID(),name:'Turma com novo instrutor '+tag,courseId,startDate:'2096-01-01',endDate:'2096-12-31',shift:'Matutino',weekdays:[1,3],defaultStartMinute:435,defaultEndMinute:645,...extra});
const post=(payload:object,cookie=adminCookie)=>request(app).post('/api/v1/classes').set('Origin',process.env.APP_ORIGIN!).set('Cookie',cookie).send(payload);
const patch=(id:string,payload:object)=>request(app).patch('/api/v1/classes/'+id).set('Origin',process.env.APP_ORIGIN!).set('Cookie',adminCookie).send(payload);
beforeAll(async()=>{
 app=(await import('../../api/src/app')).app;const hash=await argon2.hash(password);
 async function login(code:RoleCode){const role=await db.role.upsert({where:{code},create:{code},update:{}});const user=await db.user.create({data:{name:'Pessoa fictícia turma',email:randomUUID()+'@example.invalid',roleId:role.id,passwordHash:hash}});userIds.push(user.id);if(code==='COORDINATOR')coordinatorId=user.id;const r=await request(app).post('/api/v1/auth/login').set('Origin',process.env.APP_ORIGIN!).send({email:user.email,password});expect(r.status).toBe(200);return (r.headers['set-cookie'] as unknown as string[]).find(v=>v.startsWith('senac_session='))!.split(';')[0];}
 [adminCookie,coordinatorCookie,instructorCookie]=await Promise.all([login('ADMIN'),login('COORDINATOR'),login('INSTRUCTOR')]);
 courseId=(await db.course.create({data:{code:randomUUID(),name:'Curso turma docente '+tag,modality:'Presencial',workloadMinutes:6000}})).id;
 for(let i=0;i<2;i++){const unit=await db.curricularUnit.create({data:{code:randomUUID(),name:'UC turma docente '+i+' '+tag,workloadMinutes:210,courses:{create:{courseId,executionOrder:i+1}}}});if(i)secondUnitId=unit.id;else unitId=unit.id;}
});
afterAll(async()=>{await db.user.updateMany({where:{id:{in:userIds}},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();});
describe('Cadastrar instrutores e UCs dentro da turma',()=>{
 it('cria instrutor, habilitação e vínculo da UC existente junto com a turma e escopo do coordenador',async()=>{
  const draft=teacher(),r=await post(body({newInstructors:[draft],newInstructorAssignments:[assignment()]}),coordinatorCookie);expect(r.status).toBe(201);expect(r.body.item.units[0]).toMatchObject({curricularUnitId:unitId,workloadMinutes:90});expect(r.body.item.coordinatorIds).toEqual([coordinatorId]);const saved=await db.instructor.findUniqueOrThrow({where:{email:draft.email},include:{qualifications:true}});expect(saved.userId).toBeNull();expect(saved.qualifications.map(q=>q.curricularUnitId)).toEqual([unitId]);expect(r.body.item.units[0].instructorId).toBe(saved.id);
 });
 it('cadastra UC nova e instrutor novo sem exigir cadastros prévios',async()=>{
  const draft=teacher(),code=randomUUID(),r=await post(body({newInstructors:[draft],newUnits:[{code,name:'Nova UC com docente '+randomUUID(),workloadMinutes:210,newInstructorKey:draft.key,qualifyInstructor:true}]}));expect(r.status).toBe(201);expect(r.body.item.units[0].workloadMinutes).toBe(210);const unit=await db.curricularUnit.findUniqueOrThrow({where:{code:code.toUpperCase()},include:{courses:true,qualifications:true}});expect(unit.courses[0].courseId).toBe(courseId);expect(unit.qualifications[0].instructorId).toBe(r.body.item.units[0].instructorId);
 });
 it('reutiliza um único novo instrutor para UC existente e nova na mesma turma',async()=>{
  const draft=teacher(),r=await post(body({newInstructors:[draft],newInstructorAssignments:[assignment()],newUnits:[{code:randomUUID(),name:'Outra UC nova '+randomUUID(),workloadMinutes:210,newInstructorKey:draft.key,qualifyInstructor:true}]}));expect(r.status).toBe(201);expect(r.body.item.units).toHaveLength(2);expect(new Set(r.body.item.units.map((u:{instructorId:string})=>u.instructorId)).size).toBe(1);expect(await db.instructor.count({where:{email:draft.email}})).toBe(1);
 });
 it('reverte instrutor, habilitações, UC nova, turma e auditorias se a carga da UC existente for inválida',async()=>{
  const draft=teacher(),unitCode=randomUUID(),payload=body({newInstructors:[draft],newInstructorAssignments:[assignment('new-1',unitId,{workloadMinutes:211})],newUnits:[{code:unitCode,name:'UC rollback '+randomUUID(),workloadMinutes:60,newInstructorKey:draft.key,qualifyInstructor:true}]}),count=await db.auditLog.count();expect((await post(payload)).status).toBe(422);expect(await db.instructor.count({where:{email:draft.email}})).toBe(0);expect(await db.curricularUnit.count({where:{code:unitCode.toUpperCase()}})).toBe(0);expect(await db.class.count({where:{code:payload.code.toUpperCase()}})).toBe(0);expect(await db.auditLog.count()).toBe(count);
 });
 it('recusa instrutor sem UC, referência desconhecida e habilitação não confirmada',async()=>{
  for(const extra of [{newInstructors:[teacher()]},{newInstructorAssignments:[assignment()]},{newInstructors:[teacher()],newInstructorAssignments:[assignment('missing')]},{newInstructors:[teacher()],newInstructorAssignments:[assignment('new-1',unitId,{qualifyInstructor:false})]}]){const payload=body(extra);expect((await post(payload)).status).toBe(422);expect(await db.class.count({where:{code:payload.code.toUpperCase()}})).toBe(0);}
 });
 it('recusa UC de outro curso e referências repetidas sem deixar instrutores órfãos',async()=>{
  const foreign=await db.curricularUnit.create({data:{code:randomUUID(),name:'UC externa '+randomUUID(),workloadMinutes:90}});for(const extra of [{newInstructors:[teacher()],newInstructorAssignments:[assignment('new-1',foreign.id)]},{newInstructors:[teacher(),teacher()],newInstructorAssignments:[assignment()]}])expect((await post(body(extra))).status).toBe(422);
 });
 it('não duplica instrutor por e-mail nem deixa o primeiro rascunho gravado',async()=>{
  const existing=teacher();await db.instructor.create({data:{name:existing.name,email:existing.email,expertise:existing.expertise}});const first=teacher(),payload=body({newInstructors:[first,teacher('new-2',{email:existing.email})],newInstructorAssignments:[assignment(),assignment('new-2',secondUnitId)]});expect((await post(payload)).status).toBe(409);expect(await db.instructor.count({where:{email:first.email}})).toBe(0);expect(await db.instructor.count({where:{email:existing.email}})).toBe(1);
 });
 it('acrescenta instrutor e UC na edição sem perder vínculos já existentes',async()=>{
  const initial=await post(body({newInstructors:[teacher()],newInstructorAssignments:[assignment()]}));expect(initial.status).toBe(201);const previous=initial.body.item.units[0],r=await patch(initial.body.item.id,{newInstructors:[teacher('second')],newInstructorAssignments:[assignment('second',secondUnitId)]});expect(r.status).toBe(200);expect(r.body.item.units).toHaveLength(2);expect(r.body.item.units).toEqual(expect.arrayContaining([expect.objectContaining(previous)]));
 });
 it('preserva aulas e reverte o novo perfil ao tentar substituir instrutor com histórico',async()=>{
  const first=await post(body({newInstructors:[teacher()],newInstructorAssignments:[assignment()]}));expect(first.status).toBe(201);const link=first.body.item.units[0];const room=await db.room.create({data:{name:'Sala teste histórico '+tag,identification:randomUUID(),type:'CLASSROOM',capacity:20,resources:[]}});const lesson=await db.lesson.create({data:{assignmentId:link.id,classId:first.body.item.id,instructorId:link.instructorId,roomId:room.id,startsAt:new Date('2096-01-02T10:15:00Z'),endsAt:new Date('2096-01-02T11:15:00Z')}});const draft=teacher();const r=await patch(first.body.item.id,{units:[],newInstructors:[draft],newInstructorAssignments:[assignment()]});expect(r.status).toBe(409);expect(await db.instructor.count({where:{email:draft.email}})).toBe(0);expect((await db.classCurricularUnit.findUniqueOrThrow({where:{id:link.id}})).instructorId).toBe(link.instructorId);expect(await db.lesson.count({where:{id:lesson.id}})).toBe(1);
 });
 it('valida e-mail e rejeita atribuição de conta ou coordenadores por esse caminho',async()=>{
  expect((await post(body({newInstructors:[teacher('new-1',{email:'inválido'})],newInstructorAssignments:[assignment()]}))).status).toBe(422);expect((await post(body({newInstructors:[teacher('new-1',{userId:randomUUID()})],newInstructorAssignments:[assignment()]}))).status).toBe(422);expect((await post(body({newInstructors:[teacher()],newInstructorAssignments:[assignment()]}),instructorCookie)).status).toBe(403);
 });
});

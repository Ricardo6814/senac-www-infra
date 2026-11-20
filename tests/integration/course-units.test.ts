import { PrismaClient, type RoleCode, type User } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
if(!process.env.DATABASE_URL||new URL(process.env.DATABASE_URL).pathname!=='/senac_www_test')throw Error('Use somente senac_www_test.');
process.env.NODE_ENV='test';process.env.JWT_SECRET='segredo-ficticio-curso-uc-integracao-mais-32-caracteres';process.env.APP_ORIGIN='http://localhost:3000';
const db=new PrismaClient(),userIds:string[]=[],origin=process.env.APP_ORIGIN,password='Senha-ficticia-curso-uc-2026!';let app:typeof import('../../api/src/app').app,hash:string,admin:User,coordinator:User,adminCookie:string,coordinatorCookie:string,instructorCookie:string;
async function account(code:RoleCode){const role=await db.role.upsert({where:{code},create:{code},update:{}});const u=await db.user.create({data:{name:'Pessoa fictícia curso UC',email:randomUUID()+'@example.invalid',passwordHash:hash,roleId:role.id}});userIds.push(u.id);return u;}
async function login(u:User){const r=await request(app).post('/api/v1/auth/login').set('Origin',origin).send({email:u.email,password});expect(r.status).toBe(200);return (r.headers['set-cookie'] as unknown as string[]).find(c=>c.startsWith('senac_session='))!.split(';')[0];}
function post(body:object,cookie=adminCookie){return request(app).post('/api/v1/courses').set('Origin',origin).set('Cookie',cookie).send(body);}
function patch(id:string,body:object,cookie=adminCookie){return request(app).patch('/api/v1/courses/'+id).set('Origin',origin).set('Cookie',cookie).send(body);}
function newUnit(extra:object={}){return{code:randomUUID(),name:'UC fictícia integrada '+randomUUID(),workloadMinutes:60,executionOrder:1,...extra};}
function course(extra:object={}){return{code:randomUUID(),name:'Curso fictício integrado',modality:'Presencial',workloadMinutes:600,...extra};}
function list(query:object){return request(app).get('/api/v1/curricular-units').set('Cookie',adminCookie).query(query);}
beforeAll(async()=>{hash=await argon2.hash(password);app=(await import('../../api/src/app')).app;const instructor=await account('INSTRUCTOR');admin=await account('ADMIN');coordinator=await account('COORDINATOR');[adminCookie,coordinatorCookie,instructorCookie]=await Promise.all([admin,coordinator,instructor].map(login));});
afterAll(async()=>{await db.user.updateMany({where:{id:{in:userIds}},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();});

describe('Cadastro de UCs na mesma transação do curso',()=>{
 it('cadastra novas UCs ordenadas, normaliza códigos e audita curso e UCs',async()=>{
  const first=newUnit({code:'uc-'+randomUUID()}),second=newUnit({executionOrder:2,workloadMinutes:120});const r=await post(course({newUnits:[second,first]}),coordinatorCookie);expect(r.status).toBe(201);expect(r.body.item.units.map((u:{executionOrder:number})=>u.executionOrder)).toEqual([1,2]);
  const rows=await db.curricularUnit.findMany({where:{courses:{some:{courseId:r.body.item.id}}}});expect(rows).toHaveLength(2);expect(rows.find(u=>u.code===first.code.toUpperCase())).toMatchObject({workloadMinutes:60,status:'ACTIVE'});
  expect(await db.auditLog.count({where:{actorId:coordinator.id,entity:'curricular-units',entityId:{in:rows.map(u=>u.id)},action:'ACADEMIC_CREATED'}})).toBe(2);
 });
 it('mantém vínculos existentes ao acrescentar novas UCs via PATCH sem units',async()=>{
  const first=await post(course({newUnits:[newUnit()]}));expect(first.status).toBe(201);const oldId=first.body.item.units[0].curricularUnitId;
  const r=await patch(first.body.item.id,{newUnits:[newUnit({executionOrder:2})]});expect(r.status).toBe(200);expect(r.body.item.units).toHaveLength(2);expect(r.body.item.units[0].curricularUnitId).toBe(oldId);
 });
 it('combina UC existente e nova sem duplicar cadastro compartilhado',async()=>{
  const a=await post(course({newUnits:[newUnit()]}));const unitId=a.body.item.units[0].curricularUnitId;
  const b=await post(course({units:[{curricularUnitId:unitId,executionOrder:1}],newUnits:[newUnit({executionOrder:2})]}));expect(b.status).toBe(201);expect(b.body.item.units).toHaveLength(2);expect(await db.courseCurricularUnit.count({where:{curricularUnitId:unitId}})).toBe(2);
 });
 it('reverte curso, primeira UC e auditorias se o código da segunda já existir',async()=>{
  const a=await post(course({newUnits:[newUnit()]})),oldId=a.body.item.units[0].curricularUnitId;const existing=await db.curricularUnit.findUniqueOrThrow({where:{id:oldId}});const draft=newUnit(),body=course({newUnits:[draft,newUnit({code:existing.code,executionOrder:2})]});
  const count=await db.auditLog.count({where:{actorId:admin.id}});const r=await post(body);expect(r.status).toBe(409);expect(await db.course.findUnique({where:{code:body.code.toUpperCase()}})).toBeNull();expect(await db.curricularUnit.findUnique({where:{code:draft.code.toUpperCase()}})).toBeNull();expect(await db.auditLog.count({where:{actorId:admin.id}})).toBe(count);
 });
 it('não deixa UCs órfãs quando o código do curso já existe',async()=>{
  const a=await post(course());const draft=newUnit();expect((await post(course({code:a.body.item.code,newUnits:[draft]}))).status).toBe(409);expect(await db.curricularUnit.findUnique({where:{code:draft.code.toUpperCase()}})).toBeNull();
 });
 it('recusa carga total e ordens duplicadas entre UCs novas/existentes',async()=>{
  expect((await post(course({workloadMinutes:60,newUnits:[newUnit({workloadMinutes:61})]}))).status).toBe(422);
  const a=await post(course({newUnits:[newUnit()]}));const draft=newUnit();expect((await patch(a.body.item.id,{newUnits:[draft]})).status).toBe(422);expect(await db.curricularUnit.findUnique({where:{code:draft.code.toUpperCase()}})).toBeNull();
 });
 it('recusa duplicação de códigos normalizados e ultrapassar 100 UCs combinadas',async()=>{
  const code=randomUUID();expect((await post(course({newUnits:[newUnit({code}),newUnit({code:code.toUpperCase(),executionOrder:2})]}))).status).toBe(422);
  const a=await post(course({newUnits:[newUnit()]}));expect((await patch(a.body.item.id,{workloadMinutes:12000,newUnits:Array.from({length:100},(_,i)=>newUnit({executionOrder:i+2}))})).status).toBe(422);
 });
 it('valida campos das novas UCs e preserva a autorização',async()=>{
  for(const extra of [{code:''},{name:'X'},{workloadMinutes:0},{executionOrder:0},{status:'INACTIVE'}])expect((await post(course({newUnits:[newUnit(extra)]}))).status).toBe(422);
  expect((await post(course({newUnits:[newUnit()]}),instructorCookie)).status).toBe(403);
 });
});

describe('Listagem de UCs por curso',()=>{
 it('retorna cursos e ordem sem duplicar UC na paginação e filtra curso específico',async()=>{
  const prefix=randomUUID(),a=await post(course({newUnits:[newUnit({name:prefix+' A'}),newUnit({name:prefix+' B',executionOrder:2})]}));const unitId=a.body.item.units[0].curricularUnitId;const b=await post(course({units:[{curricularUnitId:unitId,executionOrder:3}]}));
  const filtered=await list({courseId:a.body.item.id,q:prefix,pageSize:1});expect(filtered.status).toBe(200);expect(filtered.body.total).toBe(2);expect(filtered.body.items).toHaveLength(1);expect(filtered.body.items[0].courses).toEqual(expect.arrayContaining([expect.objectContaining({courseId:a.body.item.id,executionOrder:1}),expect.objectContaining({courseId:b.body.item.id,executionOrder:3})]));
  const second=await list({courseId:b.body.item.id,q:prefix});expect(second.body.total).toBe(1);expect(second.body.items[0].id).toBe(unitId);
 });
 it('separa UCs sem curso e combina busca/status sem ampliar o resultado',async()=>{
  const code=randomUUID();const unlinked=await db.curricularUnit.create({data:{code,name:'UC sem curso '+code,workloadMinutes:60,status:'INACTIVE'}});
  const r=await list({courseId:'unlinked',q:code,status:'INACTIVE'});expect(r.status).toBe(200);expect(r.body.items.map((u:{id:string})=>u.id)).toEqual([unlinked.id]);expect(r.body.items[0].courses).toEqual([]);expect((await list({courseId:'unlinked',q:code,status:'ACTIVE'})).body.items).toEqual([]);
 });
 it('recusa filtro inválido e retorna vazio para curso inexistente',async()=>{
  expect((await list({courseId:'invalido'})).status).toBe(422);const r=await list({courseId:randomUUID()});expect(r.status).toBe(200);expect(r.body.total).toBe(0);
 });
});

describe('Curso com instrutores e várias turmas na mesma transação',()=>{
 const teacher=(extra:object={})=>({key:'teacher-1',newInstructor:{name:'Instrutor do curso',email:randomUUID()+'@example.invalid',expertise:'Informática'},unitOrders:[1],confirmQualifications:true,...extra});
 const group=(extra:object={})=>({code:randomUUID(),name:'Técnico de Informática',startDate:'2096-01-01',endDate:'2096-12-31',shift:'Matutino',weekdays:[1,3],defaultStartMinute:435,defaultEndMinute:645,units:[{unitOrder:1,instructorKey:'teacher-1'}],...extra});
 it('persiste UC, docente, habilitação e duas turmas de mesmo nome com matrículas diferentes',async()=>{
  const t=teacher(),a=group(),b=group({shift:'Vespertino',defaultStartMinute:810,defaultEndMinute:1020});
  const r=await post(course({newUnits:[newUnit({workloadMinutes:210})],setup:{instructors:[t],classes:[a,b]}}),coordinatorCookie);expect(r.status).toBe(201);
  const saved=await db.course.findUniqueOrThrow({where:{id:r.body.item.id},include:{classes:{include:{units:true,coordinators:true}}}});expect(saved.classes).toHaveLength(2);expect(new Set(saved.classes.map(row=>row.name)).size).toBe(1);expect(new Set(saved.classes.map(row=>row.code)).size).toBe(2);
  const docente=await db.instructor.findUniqueOrThrow({where:{email:t.newInstructor.email},include:{qualifications:true}});expect(docente.qualifications.map(row=>row.curricularUnitId)).toEqual([r.body.item.units[0].curricularUnitId]);
  for(const row of saved.classes){expect(row.units[0]).toMatchObject({instructorId:docente.id,workloadMinutes:210});expect(row.coordinators.map(c=>c.userId)).toEqual([coordinator.id]);}
  expect(saved.classes.find(row=>row.code===a.code.toUpperCase())).toMatchObject({defaultStartMinute:435,defaultEndMinute:645});
 });
 it('reverte curso, UCs, instrutores, turmas e auditorias se a segunda matrícula duplicar',async()=>{
  const t=teacher(),a=group(),unit=newUnit(),body=course({newUnits:[unit],setup:{instructors:[t],classes:[a,{...a}]}}),count=await db.auditLog.count({where:{actorId:admin.id}});
  const r=await post(body);expect(r.status).toBe(409);expect(await db.course.count({where:{code:body.code.toUpperCase()}})).toBe(0);expect(await db.curricularUnit.count({where:{code:unit.code.toUpperCase()}})).toBe(0);expect(await db.instructor.count({where:{email:t.newInstructor.email}})).toBe(0);expect(await db.class.count({where:{code:a.code.toUpperCase()}})).toBe(0);expect(await db.auditLog.count({where:{actorId:admin.id}})).toBe(count);
 });
 it('acrescenta UC do curso ao docente existente sem remover habilitações de outros cursos',async()=>{
  const first=await post(course({newUnits:[newUnit()],setup:{instructors:[teacher()],classes:[]}}));expect(first.status).toBe(201);const instructorId=first.body.item.setupResult.instructorIds[0],oldUnit=first.body.item.units[0].curricularUnitId;
  const second=await post(course({newUnits:[newUnit()],setup:{instructors:[{key:'existing',instructorId,unitOrders:[1],confirmQualifications:true}],classes:[]}}));expect(second.status).toBe(201);
  const quals=await db.instructorQualification.findMany({where:{instructorId}});expect(quals.map(q=>q.curricularUnitId).sort()).toEqual([oldUnit,second.body.item.units[0].curricularUnitId].sort());
 });
 it('recusa UC de outra composição sem criar cadastro parcial',async()=>{
  const t=teacher({unitOrders:[2]}),body=course({newUnits:[newUnit()],setup:{instructors:[t],classes:[]}});expect((await post(body)).status).toBe(422);expect(await db.course.count({where:{code:body.code.toUpperCase()}})).toBe(0);expect(await db.instructor.count({where:{email:t.newInstructor.email}})).toBe(0);
 });
 it('recusa vínculo da turma com docente sem habilitação naquela UC e reverte tudo',async()=>{
  const t=teacher(),body=course({newUnits:[newUnit(),newUnit({executionOrder:2})],setup:{instructors:[t],classes:[group({units:[{unitOrder:2,instructorKey:t.key}]})]}});expect((await post(body)).status).toBe(422);expect(await db.course.count({where:{code:body.code.toUpperCase()}})).toBe(0);expect(await db.instructor.count({where:{email:t.newInstructor.email}})).toBe(0);
 });
 it('valida confirmação, e-mail, período e referência exclusiva; instrutor não pode cadastrar',async()=>{
  for(const setup of [{instructors:[teacher({confirmQualifications:false})],classes:[]},{instructors:[teacher({newInstructor:{name:'Nome',email:'inválido',expertise:'Teste'}})],classes:[]},{instructors:[teacher({instructorId:randomUUID()})],classes:[]},{instructors:[teacher()],classes:[group({endDate:'2095-01-01'})]}])expect((await post(course({newUnits:[newUnit()],setup}))).status).toBe(422);
  expect((await post(course({newUnits:[newUnit()],setup:{instructors:[teacher()],classes:[]}}),instructorCookie)).status).toBe(403);
 });
 it('permite acrescentar nova turma na edição do curso sem regravar as antigas',async()=>{
  const t=teacher(),a=group(),r=await post(course({newUnits:[newUnit()],setup:{instructors:[t],classes:[a]}}));expect(r.status).toBe(201);const instructorId=r.body.item.setupResult.instructorIds[0];
  const edit=await patch(r.body.item.id,{setup:{instructors:[{key:t.key,instructorId,unitOrders:[1],confirmQualifications:true}],classes:[group()]}});expect(edit.status).toBe(200);expect(await db.class.count({where:{courseId:r.body.item.id}})).toBe(2);expect(await db.class.count({where:{id:r.body.item.setupResult.classIds[0]}})).toBe(1);
 });
 it('preserva contratos anteriores e permite turma sem vínculos para definir depois',async()=>{
  const r=await post(course({setup:{instructors:[],classes:[group({units:[]})]}}));expect(r.status).toBe(201);expect(await db.classCurricularUnit.count({where:{classId:r.body.item.setupResult.classIds[0]}})).toBe(0);
 });
});

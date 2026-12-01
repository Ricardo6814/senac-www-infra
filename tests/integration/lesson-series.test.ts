import { PrismaClient, type RoleCode, type User, type LessonStatus } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SeriesService } from '../../backend/src/modules/schedules/series';

if(!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use banco descartável senac_www_test para sequências de aulas.');
process.env.JWT_SECRET='segredo-exclusivo-series-integracao-2026-com-32-caracteres';
process.env.NODE_ENV='test'; process.env.APP_ORIGIN='http://localhost:3000';
const origin=process.env.APP_ORIGIN, password='Senha-ficticia-series-2026!';
const db=new PrismaClient(), userIds:string[]=[], blockIds:string[]=[];
let app:typeof import('../../api/src/app').app;
let hash:string,admin:User,coordinator:User,outsider:User,instructorUser:User;
let adminCookie:string,coordinatorCookie:string,outsiderCookie:string,instructorCookie:string;
const day='2095-06-01';
const addDay=(date:string,count:number)=>new Date(Date.parse(date+'T00:00:00Z')+count*86400000).toISOString().slice(0,10);
const weekday=(date:string)=>new Date(date+'T00:00:00Z').getUTCDay();
async function account(role:RoleCode){
 const roleRow=await db.role.upsert({where:{code:role},create:{code:role},update:{}});
 const user=await db.user.create({data:{name:'Pessoa fictícia de sequências',email:randomUUID()+'@example.invalid',passwordHash:hash,roleId:roleRow.id}});userIds.push(user.id);return user;
}
function post(path:string,data:object,cookie=adminCookie){return request(app).post('/api/v1/'+path).set('Origin',origin).set('Cookie',cookie).send(data);}
async function login(user:User){
 const r=await post('auth/login',{email:user.email,password},'');expect(r.status).toBe(200);
 const raw:unknown=r.headers['set-cookie'];const all=Array.isArray(raw)?raw.map(String):typeof raw==='string'?[raw]:[];const cookie=all.find(value=>value.startsWith('senac_session='));expect(cookie).toBeDefined();return cookie!.split(';',1)[0];
}
async function graph(workloadMinutes=600,coordId?:string,userId?:string){
 const tag=randomUUID();
 const course=await db.course.create({data:{code:tag,name:'Curso fictício de sequências',modality:'Presencial',workloadMinutes:144000}});
 const unit=await db.curricularUnit.create({data:{code:tag,name:'UC fictícia de sequências',workloadMinutes:144000}});
 await db.courseCurricularUnit.create({data:{courseId:course.id,curricularUnitId:unit.id,executionOrder:1}});
 const instructor=await db.instructor.create({data:{name:'Instrutor fictício de sequências',email:tag+'@example.invalid',expertise:'Teste',userId,qualifications:{create:{curricularUnitId:unit.id}},availability:{create:[0,1,2,3,4,5,6].map(weekday=>({weekday,startMinute:0,endMinute:1440}))}}});
 const room=await db.room.create({data:{name:'Sala fictícia de sequências',identification:tag,type:'CLASSROOM',capacity:20,resources:[]}});
 const group=await db.class.create({data:{code:tag,name:'Turma fictícia de sequências',courseId:course.id,startDate:new Date('2095-01-01Z'),endDate:new Date('2099-12-31Z'),weekdays:[0,1,2,3,4,5,6],shift:'Integral',defaultStartMinute:0,defaultEndMinute:1440,roomId:room.id,...(coordId?{coordinators:{create:{userId:coordId}}}:{})}});
 const assignment=await db.classCurricularUnit.create({data:{classId:group.id,curricularUnitId:unit.id,instructorId:instructor.id,workloadMinutes}});
 return{course,unit,instructor,room,group,assignment};
}
type Graph=Awaited<ReturnType<typeof graph>>;
function input(g:Graph,extra:Record<string,unknown>={}){return {assignmentId:g.assignment.id,roomId:g.room.id,startsOn:day,endsOn:addDay(day,13),weekdays:[1,2,3,4,5],startMinute:1140,endMinute:1320,targetMinutes:360,...extra};}
async function preview(g:Graph,extra:Record<string,unknown>={},cookie=adminCookie){return post('lessons/series/preview',input(g,extra),cookie);}
async function plan(g:Graph,extra:Record<string,unknown>={},cookie=adminCookie){const r=await preview(g,extra,cookie);expect(r.status).toBe(200);expect(r.body.canConfirm).toBe(true);expect(typeof r.body.planToken).toBe('string');return r.body as {previewId:string;planToken:string;occurrences:{date:string;startsAt:string;endsAt:string;durationMinutes:number}[];expiresAt:string};}
function confirm(planToken:string,status:'DRAFT'|'PUBLISHED'='DRAFT',cookie=adminCookie){return post('lessons/series/confirm',{planToken,status},cookie);}
async function persisted(g:Graph,status:LessonStatus='DRAFT',date=day,startMinute=1140,endMinute=1320){
 const begin=Date.parse(date+'T00:00:00-03:00');return db.lesson.create({data:{assignmentId:g.assignment.id,classId:g.group.id,instructorId:g.instructor.id,roomId:g.room.id,startsAt:new Date(begin+startMinute*60000),endsAt:new Date(begin+endMinute*60000),status,...(status==='CANCELED'?{canceledReason:'Cancelamento fictício'}:{})}});
}
async function block(date:string){const item=await db.academicCalendar.create({data:{name:'Bloqueio fictício para sequência '+randomUUID(),kind:'BLOCK',startsOn:new Date(date+'T00:00:00Z'),endsOn:new Date(date+'T00:00:00Z'),allowsScheduling:false}});blockIds.push(item.id);return item;}
async function removeBlock(id:string){await db.academicCalendar.delete({where:{id}});blockIds.splice(blockIds.indexOf(id),1);}
beforeAll(async()=>{
 hash=await argon2.hash(password,{type:argon2.argon2id});app=(await import('../../api/src/app')).app;
 [admin,coordinator,outsider,instructorUser]=await Promise.all(['ADMIN','COORDINATOR','COORDINATOR','INSTRUCTOR'].map(role=>account(role as RoleCode)));
 [adminCookie,coordinatorCookie,outsiderCookie,instructorCookie]=await Promise.all([admin,coordinator,outsider,instructorUser].map(login));
});
afterAll(async()=>{
 if(blockIds.length)await db.academicCalendar.deleteMany({where:{id:{in:blockIds}}});
 await db.user.updateMany({where:{id:{in:userIds}},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();
});

describe('Prévia recorrente consistente e sem gravação',()=>{
 it('exige sessão/origem e limita criação aos responsáveis autorizados pela turma',async()=>{
  const g=await graph(600,coordinator.id);
  expect((await request(app).post('/api/v1/lessons/series/preview').send(input(g))).status).toBe(403);
  expect((await request(app).post('/api/v1/lessons/series/preview').set('Origin',origin).send(input(g))).status).toBe(401);
  expect((await preview(g,{},instructorCookie)).status).toBe(403);expect((await preview(g,{},outsiderCookie)).status).toBe(403);
  expect((await preview(g,{},coordinatorCookie)).status).toBe(200);
 });
 it('propõe apenas dias escolhidos em ordem e não grava aulas ou auditoria',async()=>{
  const g=await graph(),auditBefore=await db.auditLog.count({where:{actorId:admin.id}});
  const r=await preview(g,{weekdays:[weekday(day),weekday(addDay(day,2))],targetMinutes:500});expect(r.status).toBe(200);
  expect(r.body).toMatchObject({requestedMinutes:500,proposedMinutes:500,missingMinutes:0,complete:true,canConfirm:true});
  expect(r.body.occurrences.map((v:{date:string})=>v.date)).toEqual([day,addDay(day,2),addDay(day,7)]);
  expect(r.body.occurrences.map((v:{durationMinutes:number})=>v.durationMinutes)).toEqual([180,180,140]);
  expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);expect(await db.auditLog.count({where:{actorId:admin.id}})).toBe(auditBefore);
 });
 it('atinge a carga exata encurtando apenas a última aula e preserva o fuso de Brasília',async()=>{
  const g=await graph();const p=await plan(g,{targetMinutes:200});expect(p.occurrences).toHaveLength(2);
  expect(p.occurrences[0]).toMatchObject({date:day,durationMinutes:180,startsAt:day+'T22:00:00.000Z',endsAt:addDay(day,1)+'T01:00:00.000Z'});
  expect(p.occurrences[1]).toMatchObject({durationMinutes:20,endsAt:addDay(day,1)+'T22:20:00.000Z'});
 });
 it('gera data bissexta real e fim exclusivo à meia-noite',async()=>{
  const g=await graph();const p=await plan(g,{startsOn:'2096-02-29',endsOn:'2096-02-29',weekdays:[weekday('2096-02-29')],startMinute:1380,endMinute:1440,targetMinutes:60});
  expect(p.occurrences).toEqual([{date:'2096-02-29',startsAt:'2096-03-01T02:00:00.000Z',endsAt:'2096-03-01T03:00:00.000Z',durationMinutes:60}]);
 });
 it('pula bloqueio acadêmico, informa o motivo e não altera aulas existentes',async()=>{
  const g=await graph();const existing=await persisted(g,'PUBLISHED',addDay(day,7));const b=await block(day);
  try{const r=await preview(g);expect(r.status).toBe(200);expect(r.body.occurrences.map((v:{date:string})=>v.date)).toEqual([addDay(day,1),addDay(day,2)]);expect(r.body.skipped.some((v:{date:string;type:string})=>v.date===day&&v.type==='ACADEMIC_BLOCK')).toBe(true);expect((await db.lesson.findUniqueOrThrow({where:{id:existing.id}})).version).toBe(1);}finally{await removeBlock(b.id);}
 });
 it('pula indisponibilidade aprovada sem divulgar sua observação pessoal',async()=>{
  const g=await graph();await db.instructorUnavailability.create({data:{instructorId:g.instructor.id,startsAt:new Date(day+'T18:00:00-03:00'),endsAt:new Date(day+'T23:00:00-03:00'),reason:'PERSONAL',notes:'SEGREDO_PESSOAL_EXCEÇÃO',status:'APPROVED'}});
  const r=await preview(g);expect(r.status).toBe(200);expect(r.body.occurrences[0].date).toBe(addDay(day,1));expect(r.body.skipped.some((v:{type:string})=>v.type==='UNAVAILABILITY')).toBe(true);expect(JSON.stringify(r.body)).not.toContain('SEGREDO_PESSOAL_EXCEÇÃO');
 });
 it('trata aulas existentes como reservas, mas canceladas liberam o horário e a carga',async()=>{
  const g=await graph();const reserved=await persisted(g,'DRAFT');await persisted(g,'CANCELED',addDay(day,1));
  const r=await preview(g);expect(r.status).toBe(200);expect(r.body.occurrences[0].date).toBe(addDay(day,1));expect(r.body.skipped.some((v:{date:string})=>v.date===day)).toBe(true);expect((await db.lesson.findUniqueOrThrow({where:{id:reserved.id}})).status).toBe('DRAFT');
 });
 it('não divulga nome ou identificador de turma alheia que ocupa a sala',async()=>{
  const own=await graph(600,coordinator.id),other=await graph();const foreign=await persisted(other,'PUBLISHED');await db.lesson.update({where:{id:foreign.id},data:{roomId:own.room.id}});
  const r=await preview(own,{},coordinatorCookie);expect(r.status).toBe(200);expect(r.body.occurrences[0].date).toBe(addDay(day,1));expect(r.body.skipped.some((v:{type:string})=>v.type==='ROOM')).toBe(true);
  const text=JSON.stringify(r.body);expect(text).not.toContain(other.group.id);expect(text).not.toContain(other.group.code);expect(text).not.toContain(foreign.id);for(const skipped of r.body.skipped)expect(skipped).not.toHaveProperty('lesson');
 });
 it('retorna sequência incompleta explícita quando o período não comporta a carga',async()=>{
  const g=await graph();const r=await preview(g,{endsOn:day,targetMinutes:360});expect(r.status).toBe(200);expect(r.body).toMatchObject({complete:false,canConfirm:false,planToken:null,proposedMinutes:180,missingMinutes:180});expect(r.body.occurrences).toHaveLength(1);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
 });
 it('confirma 360 horas em 120 aulas atomicamente e impede confirmação repetida',async()=>{
  const g=await graph(21600);
  const p=await plan(g,{startsOn:'2095-01-01',endsOn:'2095-12-31',startMinute:1140,endMinute:1320,targetMinutes:21600});
  expect(p.occurrences).toHaveLength(120);
  const result=await confirm(p.planToken);expect(result.status).toBe(201);expect(result.body.count).toBe(120);expect(result.body.totalMinutes).toBe(21600);
  expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(120);
  expect((await confirm(p.planToken)).status).toBe(409);
  expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(120);
 },60000);
 it('não permite carga adicional superior ao restante, incluindo rascunhos na reserva',async()=>{
  const g=await graph(360);await persisted(g,'DRAFT');const r=await preview(g,{targetMinutes:200});expect(r.status).toBe(422);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(1);
 });
 it('recusa identificadores ausentes e combinações de entrada inválidas antes de gerar plano',async()=>{
  const g=await graph();expect((await preview(g,{assignmentId:randomUUID()})).status).toBe(404);expect((await preview(g,{weekdays:[1,1]})).status).toBe(422);expect((await preview(g,{targetMinutes:0})).status).toBe(422);expect((await preview(g,{endsOn:'2096-06-01'})).status).toBe(422);
 });
});

describe('Confirmação transacional da sequência revisada',()=>{
 it('grava todas as aulas como rascunhos, audita o conjunto e mantém privacidade do instrutor',async()=>{
  const g=await graph(600,coordinator.id,instructorUser.id),p=await plan(g,{},coordinatorCookie);
  const notices=await db.notification.count({where:{userId:instructorUser.id}});const r=await confirm(p.planToken,'DRAFT',coordinatorCookie);expect(r.status).toBe(201);expect(r.body).toMatchObject({count:2,totalMinutes:360,previewId:p.previewId});expect(r.body.items.every((v:{status:string})=>v.status==='DRAFT')).toBe(true);
  const saved=await db.lesson.findMany({where:{assignmentId:g.assignment.id},orderBy:{startsAt:'asc'}});expect(saved).toHaveLength(2);expect(saved.map(v=>v.startsAt.toISOString())).toEqual(p.occurrences.map(v=>v.startsAt));
  expect(await db.auditLog.count({where:{actorId:coordinator.id,entity:'lesson-series',entityId:p.previewId,action:'LESSON_SERIES_CREATED'}})).toBe(1);expect(await db.auditLog.count({where:{actorId:coordinator.id,action:'LESSON_CREATED',entityId:{in:saved.map(v=>v.id)}}})).toBe(2);
  expect(await db.notification.count({where:{userId:instructorUser.id}})).toBe(notices);
  const response=await request(app).get('/api/v1/lessons').set('Cookie',instructorCookie).query({start:day+'T00:00:00-03:00',end:addDay(day,14)+'T00:00:00-03:00',classId:g.group.id});expect(response.status).toBe(200);expect(response.body.items).toEqual([]);
 });
 it('publica explicitamente sem alterar aulas já publicadas e soma a carga exata',async()=>{
  const g=await graph(600);const existing=await persisted(g,'PUBLISHED');const p=await plan(g,{targetMinutes:200});const r=await confirm(p.planToken,'PUBLISHED');expect(r.status).toBe(201);expect(r.body.count).toBe(2);expect(r.body.totalMinutes).toBe(200);expect(r.body.items.every((v:{status:string})=>v.status==='PUBLISHED')).toBe(true);
  expect(await db.lesson.findUniqueOrThrow({where:{id:existing.id}})).toMatchObject({version:1,startsAt:existing.startsAt,status:'PUBLISHED'});
  const load=await request(app).get('/api/v1/workload').set('Cookie',adminCookie).query({classId:g.group.id});expect(load.status).toBe(200);expect(load.body.items[0].plannedMinutes).toBe(380);
 });
 it('revalida todas as datas e reverte inclusive aulas/auditoria anteriores se a segunda falhar',async()=>{
  const g=await graph();const p=await plan(g);const b=await block(p.occurrences[1].date),before=await db.auditLog.count({where:{actorId:admin.id}});
  try{const r=await confirm(p.planToken);expect(r.status).toBe(409);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);expect(await db.auditLog.count({where:{actorId:admin.id}})).toBe(before);}finally{await removeBlock(b.id);}
 });
 it('revalida disponibilidade e identidade do instrutor alteradas após a prévia',async()=>{
  const g=await graph();const p=await plan(g);await db.instructorAvailability.deleteMany({where:{instructorId:g.instructor.id}});
  const r=await confirm(p.planToken);expect(r.status).toBe(409);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
  const changed=await graph(),oldPlan=await plan(changed);
  const replacement=await db.instructor.create({data:{name:'Instrutor substituto fictício',email:randomUUID()+'@example.invalid',expertise:'Teste',qualifications:{create:{curricularUnitId:changed.unit.id}},availability:{create:[0,1,2,3,4,5,6].map(weekday=>({weekday,startMinute:0,endMinute:1440}))}}});
  await db.classCurricularUnit.update({where:{id:changed.assignment.id},data:{instructorId:replacement.id}});
  expect((await confirm(oldPlan.planToken)).status).toBe(409);expect(await db.lesson.count({where:{assignmentId:changed.assignment.id}})).toBe(0);
 });
 it('revalida a carga após nova reserva e mantém intacta a aula criada entre prévia e confirmação',async()=>{
  const g=await graph(360);const p=await plan(g);const newLesson=await persisted(g,'DRAFT',addDay(day,7),600,660);
  const r=await confirm(p.planToken);expect(r.status).toBe(409);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(1);expect((await db.lesson.findUniqueOrThrow({where:{id:newLesson.id}})).version).toBe(1);
 });
 it('recusa token adulterado, confirmação em nome de outra conta e campos que substituam a proposta',async()=>{
  const g=await graph(600,coordinator.id);const p=await plan(g);
  const tampered=p.planToken.slice(0,-1)+(p.planToken.endsWith('A')?'B':'A');expect((await confirm(tampered)).status).toBe(422);expect((await confirm(p.planToken,'DRAFT',coordinatorCookie)).status).toBe(403);
  expect((await post('lessons/series/confirm',{planToken:p.planToken,status:'DRAFT',occurrences:[]})).status).toBe(422);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
 });
 it('recusa prévia expirada sem criar aulas',async()=>{
  const g=await graph();let now=Date.now();const service=new SeriesService(db,process.env.JWT_SECRET,()=>now);
  const actor={user:{id:admin.id,name:admin.name,email:admin.email,role:'ADMIN' as const},tokenVersion:admin.tokenVersion};const p=await service.preview(input(g),actor);expect(p.planToken).toBeTruthy();now+=11*60*1000;
  await expect(service.confirm({planToken:p.planToken!,status:'DRAFT'},actor)).rejects.toMatchObject({status:409});
  expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
 });
 it('recusa sessão revogada depois da prévia',async()=>{
  const user=await account('ADMIN'),cookie=await login(user);const g=await graph();const p=await plan(g,{},cookie);await db.user.update({where:{id:user.id},data:{tokenVersion:{increment:1}}});expect((await confirm(p.planToken,'DRAFT',cookie)).status).toBe(401);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
 });
 it('não reutiliza a proposta confirmada mesmo após cancelar todas as aulas e liberar recursos',async()=>{
  const g=await graph();const p=await plan(g);expect((await confirm(p.planToken)).status).toBe(201);
  await db.lesson.updateMany({where:{assignmentId:g.assignment.id},data:{status:'CANCELED',canceledFromDraft:true,canceledReason:'Encerramento fictício do teste de repetição'}});
  expect((await confirm(p.planToken)).status).toBe(409);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(2);expect(await db.lesson.count({where:{assignmentId:g.assignment.id,status:{not:'CANCELED'}}})).toBe(0);expect(await db.auditLog.count({where:{entityId:p.previewId,action:'LESSON_SERIES_CREATED'}})).toBe(1);
 });
 it('duas confirmações concorrentes resultam em um único conjunto integral',async()=>{
  const g=await graph();const p=await plan(g);const r=await Promise.all([confirm(p.planToken),confirm(p.planToken)]);expect(r.map(v=>v.status).sort()).toEqual([201,409]);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(2);expect(await db.auditLog.count({where:{entityId:p.previewId,action:'LESSON_SERIES_CREATED'}})).toBe(1);
 });
});

describe('Busca automática de horários e salas alternativas', () => {
 it('encontra horário posterior no mesmo dia sem alterar a reserva existente', async () => {
  const g=await graph(600),existing=await persisted(g,'PUBLISHED',day,1140,1200);
  const r=await preview(g,{endsOn:day,targetMinutes:60,alternatives:{roomIds:[],durationMinutes:60,stepMinutes:15}});
  expect(r.status).toBe(200);expect(r.body.canConfirm).toBe(true);
  expect(r.body.occurrences).toHaveLength(1);expect(r.body.occurrences[0]).toMatchObject({roomId:g.room.id,startsAt:day+'T23:00:00.000Z',durationMinutes:60});
  expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(1);
  const saved=await confirm(r.body.planToken,'PUBLISHED');expect(saved.status).toBe(201);expect(saved.body.items[0].roomId).toBe(g.room.id);expect((await db.lesson.findUniqueOrThrow({where:{id:existing.id}})).version).toBe(1);
 });
 it('propõe sala alternativa sem expor a turma alheia e confirma a sala revisada',async()=>{
  const own=await graph(600,coordinator.id),other=await graph();const occupied=await persisted(other,'PUBLISHED');await db.lesson.update({where:{id:occupied.id},data:{roomId:own.room.id}});
  const alternative=await db.room.create({data:{name:'Sala alternativa para busca',identification:randomUUID(),type:'CLASSROOM',capacity:20,resources:[]}});
  const r=await preview(own,{endsOn:day,targetMinutes:60,alternatives:{roomIds:[alternative.id],durationMinutes:60,stepMinutes:15}},coordinatorCookie);
  expect(r.status).toBe(200);expect(r.body.occurrences[0]).toMatchObject({roomId:alternative.id,roomName:alternative.name,startsAt:day+'T22:00:00.000Z'});
  expect(JSON.stringify(r.body)).not.toContain(other.group.id);expect(JSON.stringify(r.body)).not.toContain(occupied.id);
  const saved=await confirm(r.body.planToken,'DRAFT',coordinatorCookie);expect(saved.status).toBe(201);expect(saved.body.items[0].roomId).toBe(alternative.id);
 });
 it('busca dentro da disponibilidade aprovada, pula indisponibilidade e completa o saldo exato',async()=>{
  const g=await graph();await db.instructorAvailability.deleteMany({where:{instructorId:g.instructor.id}});
  await db.instructorAvailability.createMany({data:[0,1,2,3,4,5,6].map(weekday=>({instructorId:g.instructor.id,weekday,startMinute:1200,endMinute:1320}))});
  await db.instructorUnavailability.create({data:{instructorId:g.instructor.id,startsAt:new Date(day+'T20:00:00-03:00'),endsAt:new Date(day+'T21:00:00-03:00'),status:'APPROVED',reason:'PERSONAL',notes:'PRIVADO_BUSCA'}});
  const r=await preview(g,{targetMinutes:80,alternatives:{roomIds:[],durationMinutes:60,stepMinutes:15}});
  expect(r.status).toBe(200);expect(r.body.occurrences.map((item:{durationMinutes:number})=>item.durationMinutes)).toEqual([60,20]);expect(r.body.occurrences[0].startsAt).toBe(addDay(day,1)+'T00:00:00.000Z');expect(JSON.stringify(r.body)).not.toContain('PRIVADO_BUSCA');
 });
 it('não oferece confirmação quando não existe janela e recusa salas inativas/duração inválida',async()=>{
  const g=await graph();await persisted(g,'DRAFT',day,1140,1320);
  const input={endsOn:day,targetMinutes:60,alternatives:{roomIds:[],durationMinutes:60,stepMinutes:15}};
  const r=await preview(g,input);expect(r.status).toBe(200);expect(r.body).toMatchObject({canConfirm:false,planToken:null,missingMinutes:60});
  await db.room.update({where:{id:g.room.id},data:{status:'INACTIVE'}});expect((await preview(g,input)).status).toBe(422);
  expect((await preview(g,{alternatives:{roomIds:[],durationMinutes:181,stepMinutes:15}})).status).toBe(422);
 });
 it('revalida a sala alternativa na confirmação e reverte todo o conjunto',async()=>{
  const g=await graph();const alternative=await db.room.create({data:{name:'Sala a revalidar',identification:randomUUID(),type:'CLASSROOM',capacity:20,resources:[]}});
  const other=await graph();const occupied=await persisted(other,'PUBLISHED');await db.lesson.update({where:{id:occupied.id},data:{roomId:g.room.id}});
  const r=await preview(g,{targetMinutes:120,alternatives:{roomIds:[alternative.id],durationMinutes:60,stepMinutes:15}});expect(r.status).toBe(200);expect(r.body.canConfirm).toBe(true);
  await db.room.update({where:{id:alternative.id},data:{status:'INACTIVE'}});
  expect((await confirm(r.body.planToken)).status).toBe(409);expect(await db.lesson.count({where:{assignmentId:g.assignment.id}})).toBe(0);
 });
});

it('alinha a busca ao passo da janela e ao horário da turma antes de confirmar',async()=>{
 const g=await graph();await db.class.update({where:{id:g.group.id},data:{defaultStartMinute:1142,defaultEndMinute:1260}});
 const r=await preview(g,{endsOn:day,startMinute:0,endMinute:1440,targetMinutes:60,alternatives:{roomIds:[],durationMinutes:60,stepMinutes:15}});
 expect(r.status).toBe(200);expect(r.body.occurrences[0].startsAt).toBe(day+'T22:15:00.000Z');expect((await confirm(r.body.planToken)).status).toBe(201);
});

it('retira uma sequência atomicamente, com histórico, permissões e controle de versão',async()=>{
 const g=await graph();const p=await preview(g,{targetMinutes:240});const result=await confirm(p.body.planToken);expect(result.status).toBe(201);const id=result.body.items[0].id;
 const path='/api/v1/lessons/'+id+'/sequence';
 const summary=await request(app).get(path).set('Cookie',adminCookie);expect(summary.status).toBe(200);expect(summary.body.count).toBeGreaterThan(0);
 expect((await request(app).get(path).set('Cookie',outsiderCookie)).status).toBe(403);
 expect((await request(app).post(path+'/remove').set('Cookie',instructorCookie).set('Origin',origin).send({items:summary.body.items.map(({id,version}:{id:string;version:number})=>({id,version}))})).status).toBe(403);
 const items=summary.body.items.map(({id,version}:{id:string;version:number})=>({id,version}));
 const stale=await request(app).post(path+'/remove').set('Cookie',adminCookie).set('Origin',origin).send({items:items.map((item:{id:string;version:number})=>({...item,version:item.version+1}))});expect(stale.status).toBe(409);
 expect(await db.lesson.count({where:{assignmentId:g.assignment.id,status:'CANCELED'}})).toBe(0);
 const removed=await request(app).post(path+'/remove').set('Cookie',adminCookie).set('Origin',origin).send({items});expect(removed.status).toBe(200);expect(removed.body.count).toBe(items.length);
 expect(await db.lesson.count({where:{assignmentId:g.assignment.id,status:'CANCELED'}})).toBe(items.length);
 expect(await db.lessonChangeHistory.count({where:{lessonId:{in:items.map((item:{id:string})=>item.id)}}})).toBe(items.length);
 expect((await request(app).post(path+'/remove').set('Cookie',adminCookie).set('Origin',origin).send({items})).status).toBe(409);
});
it('não retira parcialmente uma sequência que contém aula realizada',async()=>{
 const g=await graph();const p=await preview(g,{targetMinutes:240});const result=await confirm(p.body.planToken);const id=result.body.items[0].id;await db.lesson.update({where:{id},data:{status:'COMPLETED',completedAt:new Date()}});
 const path='/api/v1/lessons/'+id+'/sequence';const summary=await request(app).get(path).set('Cookie',adminCookie);
 const items=summary.body.items.map(({id,version}:{id:string;version:number})=>({id,version}));
 expect((await request(app).post(path+'/remove').set('Cookie',adminCookie).set('Origin',origin).send({items})).status).toBe(409);expect(await db.lesson.count({where:{assignmentId:g.assignment.id,status:'CANCELED'}})).toBe(0);
});

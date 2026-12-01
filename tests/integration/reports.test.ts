import { PrismaClient, type RoleCode, type User, type LessonStatus } from '@prisma/client';
import argon2 from 'argon2';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ReportType } from '../../backend/src/modules/reports/types';

if(!process.env.DATABASE_URL?.includes('/senac_www_test'))throw new Error('Use banco descartável senac_www_test para relatórios.');
process.env.JWT_SECRET='segredo-exclusivo-relatorios-com-mais-de-32-caracteres-2026';
process.env.NODE_ENV='test';process.env.APP_ORIGIN='http://localhost:3000';
const origin=process.env.APP_ORIGIN,password='Senha-ficticia-relatorios-2026!';
const db=new PrismaClient();const userIds:string[]=[];
let app:typeof import('../../api/src/app').app;
let hash:string;
let admin:User,coordinator:User,outsider:User,instructor:User,otherInstructor:User,unlinked:User;
let adminCookie:string,coordinatorCookie:string,outsiderCookie:string,instructorCookie:string,unlinkedCookie:string;
let own:Awaited<ReturnType<typeof graph>>,foreign:Awaited<ReturnType<typeof graph>>;
let published:Awaited<ReturnType<typeof lesson>>,canceled:Awaited<ReturnType<typeof lesson>>;
const month={startsOn:'2094-06-01',endsOn:'2094-06-30'};
const types:ReportType[]=['class-weekly','instructor-schedule','monthly-calendar','workload','changes','planning'];
async function account(role:RoleCode){
 const r=await db.role.upsert({where:{code:role},create:{code:role},update:{}});
 const value=await db.user.create({data:{name:'Responsável fictício Árvore Ç',email:`${randomUUID()}@example.invalid`,passwordHash:hash,roleId:r.id}});userIds.push(value.id);return value;
}
async function login(user:User){
 const r=await request(app).post('/api/v1/auth/login').set('Origin',origin).send({email:user.email,password});expect(r.status).toBe(200);
 const raw:unknown=r.headers['set-cookie'];const list=Array.isArray(raw)?raw.map(String):typeof raw==='string'?[raw]:[];const cookie=list.find(value=>value.startsWith('senac_session='));expect(cookie).toBeDefined();return cookie!.split(';',1)[0];
}
async function graph(accountId?:string,coordId?:string,label='PÚBLICO'){
 const tag=randomUUID();
 const course=await db.course.create({data:{code:tag,name:`Curso ${label} Árvore Ç`,modality:'Presencial',workloadMinutes:7200}});
 const unit=await db.curricularUnit.create({data:{code:tag,name:`UC ${label} Computação`,workloadMinutes:3600}});
 await db.courseCurricularUnit.create({data:{courseId:course.id,curricularUnitId:unit.id,executionOrder:1}});
 const teacher=await db.instructor.create({data:{name:`Instrutor ${label} João`,email:`${tag}@example.invalid`,expertise:'Teste',userId:accountId,notes:'NOTA_PRIVADA_DE_CONTATO',qualifications:{create:{curricularUnitId:unit.id}}}});
 const room=await db.room.create({data:{name:`Sala ${label} 01`,identification:tag,type:'CLASSROOM',capacity:25,resources:[]}});
 const group=await db.class.create({data:{code:`REL-${tag}`,name:`Turma ${label}`,courseId:course.id,startDate:new Date('2094-01-01Z'),endDate:new Date('2094-12-31Z'),shift:'Integral',weekdays:[0,1,2,3,4,5,6],defaultStartMinute:0,defaultEndMinute:1440,roomId:room.id,...(coordId?{coordinators:{create:{userId:coordId}}}:{})}});
 const assignment=await db.classCurricularUnit.create({data:{classId:group.id,curricularUnitId:unit.id,instructorId:teacher.id,workloadMinutes:600}});
 return{course,unit,teacher,room,group,assignment};
}
type Graph=Awaited<ReturnType<typeof graph>>;
async function lesson(g:Graph,status:LessonStatus='PUBLISHED',day='2094-06-10',start='19:00',end='20:00',privateDraft=false){
 const endDay=end==='24:00'?new Date(Date.parse(`${day}T00:00:00Z`)+86400000).toISOString().slice(0,10):day;
 return db.lesson.create({data:{assignmentId:g.assignment.id,classId:g.group.id,instructorId:g.teacher.id,roomId:g.room.id,startsAt:new Date(`${day}T${start}:00-03:00`),endsAt:new Date(`${endDay}T${end==='24:00'?'00:00':end}:00-03:00`),status,canceledFromDraft:privateDraft,...(status==='COMPLETED'?{completedAt:new Date()}:{ }),...(status==='CANCELED'?{canceledReason:'Cancelamento fictício'}:{})}});
}
function query(type:ReportType='planning',extra:Record<string,string>={}){
 return{type,...month,classId:own.group.id,...(type==='class-weekly'?{startsOn:'2094-06-10',endsOn:'2094-06-16'}:{}),...(type==='instructor-schedule'?{instructorId:own.teacher.id}:{}),...extra};
}
function preview(values:Record<string,string>,cookie=adminCookie){return request(app).get('/api/v1/reports/preview').set('Cookie',cookie).query(values);}
function file(path:string,values:Record<string,string>,cookie=adminCookie){return request(app).get('/api/v1/'+path).set('Cookie',cookie).query(values).buffer(true).parse((res,done)=>{const chunks:Buffer[]=[];res.on('data',(chunk:Buffer|string)=>chunks.push(Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk)));res.on('end',()=>done(null,Buffer.concat(chunks)));res.on('error',(error:Error)=>done(error,null));});}
function text(buffer:Buffer){return execFileSync('pdftotext',['-layout','-','-'],{input:buffer,encoding:'utf8',maxBuffer:16*1024*1024});}
function scheduleRowText(response:request.Response){return JSON.stringify(response.body.rows);}
beforeAll(async()=>{
 hash=await argon2.hash(password,{type:argon2.argon2id});app=(await import('../../api/src/app')).app;
 [admin,coordinator,outsider,instructor,otherInstructor,unlinked]=await Promise.all(['ADMIN','COORDINATOR','COORDINATOR','INSTRUCTOR','INSTRUCTOR','INSTRUCTOR'].map(role=>account(role as RoleCode)));
 [adminCookie,coordinatorCookie,outsiderCookie,instructorCookie,unlinkedCookie]=await Promise.all([admin,coordinator,outsider,instructor,unlinked].map(login));
 own=await graph(instructor.id,coordinator.id);foreign=await graph(otherInstructor.id,undefined,'SIGILOSO_ALHEIO');
 published=await lesson(own);await lesson(own,'COMPLETED','2094-06-10','20:00','21:00');
 await lesson(own,'DRAFT','2094-06-11','07:00','08:00');canceled=await lesson(own,'CANCELED','2094-06-10','22:00','23:00');
 await lesson(own,'CANCELED','2094-06-11','08:00','09:00',true);await lesson(own,'PUBLISHED','2094-07-01','19:00','20:00');await lesson(foreign);
 const snap=(status:string,start='2094-06-10T19:00:00-03:00',end='2094-06-10T20:00:00-03:00')=>({status,startsAt:start,endsAt:end,roomName:own.room.name});
 await db.lessonChangeHistory.createMany({data:[
  {lessonId:published.id,actorId:admin.id,reason:'Motivo visível de alteração Ç',before:snap('PUBLISHED','2094-06-10T18:00:00-03:00','2094-06-10T19:00:00-03:00'),after:snap('PUBLISHED'),createdAt:new Date('2094-06-10T12:00:00-03:00')},
  {lessonId:published.id,actorId:admin.id,reason:'SEGREDO_HISTÓRICO_RASCUNHO',before:snap('DRAFT','2094-06-05T07:00:00-03:00','2094-06-05T08:00:00-03:00'),after:snap('DRAFT'),createdAt:new Date('2094-06-10T12:01:00-03:00')},
  {lessonId:published.id,actorId:admin.id,reason:'Publicação de teste',before:snap('DRAFT','2094-06-05T07:00:00-03:00','2094-06-05T08:00:00-03:00'),after:snap('PUBLISHED'),createdAt:new Date('2094-06-10T12:02:00-03:00')},
  {lessonId:published.id,actorId:admin.id,reason:'Registro legado sem snapshot',before:{},after:{},createdAt:new Date('2094-06-10T12:03:00-03:00')},
  {lessonId:published.id,actorId:admin.id,reason:'HISTÓRICO_FORA_DO_PERÍODO',before:snap('PUBLISHED'),after:snap('PUBLISHED'),createdAt:new Date('2094-07-01T12:00:00-03:00')},
  {lessonId:canceled.id,actorId:admin.id,reason:'ALTERAÇÃO_CANCELADA_PUBLICADA',before:snap('PUBLISHED'),after:snap('CANCELED'),createdAt:new Date('2094-06-10T13:00:00-03:00')},
 ]});
});
afterAll(async()=>{await db.user.updateMany({where:{id:{in:userIds}},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();});

describe('Relatórios reais e privacidade dos dados publicados',()=>{
 it.each(types)('constrói prévia %s com dados persistidos e sem rascunhos',async type=>{
  const r=await preview(query(type));expect(r.status).toBe(200);expect(r.body.type).toBe(type);expect(r.body.columns.length).toBeGreaterThan(0);expect(r.body.rows.length).toBeGreaterThan(0);expect(r.body.periodLabel).toContain('2094');
  const rows=scheduleRowText(r);expect(rows).not.toContain('SIGILOSO_ALHEIO');expect(rows).not.toContain('NOTA_PRIVADA_DE_CONTATO');expect(rows).not.toContain(own.teacher.email);expect(rows).not.toContain('SEGREDO_HISTÓRICO_RASCUNHO');
 });
 it('horários exportados excluem rascunhos para administrador, coordenador e instrutor',async()=>{
  for(const cookie of [adminCookie,coordinatorCookie,instructorCookie]){
   const r=await preview(query(),cookie);expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(2);expect(r.body.rows.map((row:{status:string})=>row.status).sort()).toEqual(['Publicada','Realizada']);expect(scheduleRowText(r)).not.toContain('11/06/2094');
  }
 });
 it('inclui cancelamento publicado somente por opção, preservando rascunho cancelado privado',async()=>{
  const r=await preview(query('planning',{includeCanceled:'true'}));expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(3);expect(r.body.rows.some((row:{status:string})=>row.status==='Cancelada')).toBe(true);expect(scheduleRowText(r)).not.toContain('11/06/2094');
 });
 it('carga exportada usa apenas publicação/realização e não confunde minutos ou horas de rascunho',async()=>{
  const r=await preview(query('workload'));expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(1);expect(r.body.rows[0]).toMatchObject({expected:'10',published:'2',completed:'1',remaining:'9',completion:'10'});
  const withCanceled=await preview(query('workload',{includeCanceled:'true'}));expect(withCanceled.status).toBe(200);expect(withCanceled.body.rows[0]).toMatchObject({published:'2',completed:'1'});expect(withCanceled.body.summaries.some((s:{label:string;value:string})=>s.label.includes('canceladas')&&s.value==='1')).toBe(true);
 });
 it('alterações usam data da modificação, ocultam planos anteriores e aceitam snapshots legados',async()=>{
  const r=await preview(query('changes'));expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(3);const rows=scheduleRowText(r);expect(rows).toContain('Motivo visível');expect(rows).toContain('Registro legado');expect(rows).not.toContain('SEGREDO_HISTÓRICO_RASCUNHO');expect(rows).not.toContain('HISTÓRICO_FORA_DO_PERÍODO');expect(rows).not.toContain('05/06/2094');expect(rows).not.toContain('ALTERAÇÃO_CANCELADA_PUBLICADA');
  const included=await preview(query('changes',{includeCanceled:'true'}));expect(included.status).toBe(200);expect(scheduleRowText(included)).toContain('ALTERAÇÃO_CANCELADA_PUBLICADA');
 });
 it('calendário mensal preenche dias do mês com aulas filtradas em horário de Brasília',async()=>{
  const r=await preview(query('monthly-calendar'));expect(r.status).toBe(200);expect(r.body.calendar.month).toBe('2094-06');expect(r.body.calendar.cells).toHaveLength(30);const populated=r.body.calendar.cells.find((cell:{date:string})=>cell.date==='2094-06-10');expect(populated.lessons).toHaveLength(2);expect(populated.colors).toHaveLength(2);expect(populated.colors.every((value:string)=>/^#[0-9a-f]{6}$/.test(value))).toBe(true);expect(r.body.calendar.instructors.length).toBeGreaterThan(0);expect(JSON.stringify(populated.lessons)).toContain('19:00');expect(r.body.calendar.cells.find((cell:{date:string})=>cell.date==='2094-06-11').lessons).toEqual([]);
  const g=await graph();const moved=await lesson(g);await db.lesson.update({where:{id:moved.id},data:{rescheduleCount:1}});
  const marked=await preview(query('monthly-calendar',{classId:g.group.id}));expect(marked.status).toBe(200);expect(marked.body.rows[0].status).toBe('Publicada · Reagendada');expect(JSON.stringify(marked.body.calendar.cells)).toContain('Reagendada');
 });
 it('intervalo civil inclui aula que cruza a meia-noite e intercepta seu primeiro dia consultado',async()=>{
  const g=await graph();await db.lesson.create({data:{assignmentId:g.assignment.id,classId:g.group.id,instructorId:g.teacher.id,roomId:g.room.id,startsAt:new Date('2094-06-09T23:30:00-03:00'),endsAt:new Date('2094-06-10T00:30:00-03:00'),status:'PUBLISHED'}});
  const r=await preview(query('planning',{classId:g.group.id,startsOn:'2094-06-10',endsOn:'2094-06-10'}));expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(1);expect(r.body.rows[0]).toMatchObject({date:'09/06/2094',time:'23:30–00:30',duration:'1'});
 });
 it('filtros de curso e UC intersectam a seleção em vez de ampliar seu escopo',async()=>{
  const r=await preview(query('planning',{courseId:foreign.course.id}),coordinatorCookie);expect(r.status).toBe(200);expect(r.body.rows).toEqual([]);
  const unit=await preview(query('planning',{curricularUnitId:foreign.unit.id}),instructorCookie);expect(unit.status).toBe(200);expect(unit.body.rows).toEqual([]);
 });
 it('filtro de sala restringe aulas e carga sem incorporar outra sala ou ampliar o escopo',async()=>{
  const ownRoom=await preview(query('planning',{roomId:own.room.id}),coordinatorCookie);expect(ownRoom.status).toBe(200);expect(ownRoom.body.rows).toHaveLength(2);
  const otherRoom=await preview(query('planning',{roomId:foreign.room.id}),coordinatorCookie);expect(otherRoom.status).toBe(200);expect(otherRoom.body.rows).toEqual([]);
  const load=await preview(query('workload',{roomId:foreign.room.id}),instructorCookie);expect(load.status).toBe(200);expect(load.body.rows).toEqual([]);
  const roomUser=await account('INSTRUCTOR'),roomCookie=await login(roomUser);
  const g=await graph(roomUser.id,coordinator.id,'SALAS');
  await db.class.update({where:{id:g.group.id},data:{name:'000 Salas de relatório '+randomUUID()}});
  const extra=await db.room.create({data:{name:'Sala alternativa pública',identification:randomUUID(),type:'CLASSROOM',capacity:20,resources:[]}});
  const secret=await db.room.create({data:{name:'SALA_APENAS_RASCUNHO',identification:randomUUID(),type:'CLASSROOM',capacity:20,resources:[]}});
  await db.lesson.update({where:{id:(await lesson(g)).id},data:{roomId:extra.id}});
  await db.lesson.update({where:{id:(await lesson(g,'DRAFT','2094-06-11')).id},data:{roomId:secret.id}});
  for(const cookie of [adminCookie,coordinatorCookie,roomCookie]){
   const choices=await request(app).get('/api/v1/calendar/options').set('Cookie',cookie).query({pageSize:100});expect(choices.status).toBe(200);
   const row=choices.body.items.find((item:{id:string})=>item.id===g.group.id);expect(row).toBeDefined();expect(row.lessonRooms).toEqual([{id:extra.id,name:extra.name}]);
  }
 });
 it('gera relatório vazio sem substituir o banco por dados demonstrativos',async()=>{
  const r=await preview(query('planning',{startsOn:'2094-08-01',endsOn:'2094-08-31'}));expect(r.status).toBe(200);expect(r.body.rows).toEqual([]);
 });
});

describe('Autorização e limites das exportações',()=>{
 it('exige sessão válida antes de gerar prévia ou documento',async()=>{
  expect((await request(app).get('/api/v1/reports/preview').query(query())).status).toBe(401);
  expect((await request(app).get('/api/v1/reports/export/pdf').query(query())).status).toBe(401);
 });
 it('não deixa coordenador ou instrutor selecionar turma ou instrutor alheios',async()=>{
  for(const cookie of [coordinatorCookie,instructorCookie]){
   expect((await preview(query('planning',{classId:foreign.group.id}),cookie)).status).toBe(403);
   expect((await preview(query('instructor-schedule',{classId:own.group.id,instructorId:foreign.teacher.id}),cookie)).status).toBe(403);
  }
 });
 it('coordenador sem turma e conta de instrutor sem vínculo não recebem dados alheios',async()=>{
  expect((await preview(query(),outsiderCookie)).status).toBe(403);
  expect((await preview(query(),unlinkedCookie)).status).toBe(403);
 });
 it('permite horário individual padrão apenas do instrutor autenticado',async()=>{
  const r=await preview({type:'instructor-schedule',...month},instructorCookie);expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(2);expect(scheduleRowText(r)).not.toContain('SIGILOSO_ALHEIO');
 });
 it('distingue referências inexistentes e recusa filtro malformado ou tipo arbitrário',async()=>{
  expect((await preview(query('planning',{classId:randomUUID()}))).status).toBe(404);
  expect((await preview(query('instructor-schedule',{instructorId:randomUUID()}))).status).toBe(404);
  expect((await preview(query('planning',{classId:'errado'}))).status).toBe(422);
  expect((await preview({...query(),type:'raw-table'})).status).toBe(422);
 });
});

describe('PDFs e CSVs entregues pela API',()=>{
 it.each(types)('gera um PDF real de %s com conteúdo publicado',async type=>{
  const r=await file('reports/export/pdf',query(type));expect(r.status).toBe(200);expect(r.headers['content-type']).toMatch(/^application\/pdf/);const buffer=r.body as Buffer;expect(buffer.subarray(0,5).toString()).toBe('%PDF-');
  const extracted=text(buffer);expect(extracted).not.toContain('SENAC WWW');expect(extracted).toContain('Caldas Novas');expect(extracted).toContain('2094');expect(extracted).not.toContain('SIGILOSO_ALHEIO');expect(extracted).not.toContain('NOTA_PRIVADA_DE_CONTATO');expect(extracted).not.toContain('SEGREDO_HISTÓRICO_RASCUNHO');
 });
 it('controla disposição/arquivo, sem cache de respostas autenticadas',async()=>{
  const inline=await file('reports/export/pdf',query('class-weekly',{download:'false'}));expect(inline.status).toBe(200);expect(inline.headers['content-disposition']).toMatch(/^inline; filename="relatorio-/);expect(inline.headers['cache-control']).toContain('no-store');
  const downloaded=await file('reports/export/pdf',query('planning',{download:'true',orientation:'portrait'}));expect(downloaded.status).toBe(200);expect(downloaded.headers['content-disposition']).toMatch(/^attachment;/);
  const info=execFileSync('pdfinfo',['-'],{input:downloaded.body as Buffer,encoding:'utf8'});expect(info).toMatch(/595\.\d+\s+x\s+841\.\d+/);
 });
 it('gera CSV UTF-8 e registra auditoria de exportação sem conteúdo sensível',async()=>{
  const r=await file('reports/export/csv',query());expect(r.status).toBe(200);expect(r.headers['content-type']).toMatch(/^text\/csv/);expect(r.headers['content-disposition']).toMatch(/^attachment;/);const buffer=r.body as Buffer;expect(buffer.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf]))).toBe(true);expect(buffer.toString()).toContain('Computação');expect(buffer.toString()).not.toContain('SIGILOSO_ALHEIO');
  const logs=await db.auditLog.findMany({where:{actorId:admin.id,action:'REPORT_EXPORTED'}});expect(logs.length).toBeGreaterThan(0);expect(JSON.stringify(logs)).not.toContain(password);expect(JSON.stringify(logs)).not.toContain(own.teacher.email);
 });
 it('neutraliza fórmulas originadas em campos do banco',async()=>{
  const g=await graph();await db.course.update({where:{id:g.course.id},data:{name:'=SUM(1,2); "Curso"'}});await lesson(g);
  const r=await file('reports/export/csv',query('planning',{classId:g.group.id}));expect(r.status).toBe(200);expect((r.body as Buffer).toString()).toContain('"\'=SUM(1,2); ""Curso"""');
 });
 it('preserva os aliases de PDF definidos no contrato original',async()=>{
  const paths:[string,ReportType][]=[['reports/classes/'+own.group.id+'/schedule/pdf','class-weekly'],['reports/instructors/'+own.teacher.id+'/schedule/pdf','instructor-schedule'],['reports/workload/pdf','workload'],['reports/calendar/pdf','monthly-calendar'],['reports/changes/pdf','changes'],['reports/planning/pdf','planning']];
  for(const [path,type] of paths){const {type:ignoredType,...values}=query(type);const r=await file(path,values);expect(r.status).toBe(200);expect((r.body as Buffer).subarray(0,5).toString()).toBe('%PDF-');}
 });
 it('não entrega arquivo truncado quando o limite de dois mil registros é excedido',async()=>{
  const g=await graph();const l=await lesson(g);const snapshot={status:'PUBLISHED',startsAt:l.startsAt.toISOString(),endsAt:l.endsAt.toISOString()};
  await db.lessonChangeHistory.createMany({data:Array.from({length:2001},(_,i)=>({lessonId:l.id,actorId:admin.id,reason:`Alteração fictícia ${i}`,before:snapshot,after:snapshot,createdAt:new Date('2094-06-12T12:00:00-03:00')}))});
  const r=await preview(query('changes',{classId:g.group.id}));expect(r.status).toBe(422);expect(r.body.message).toMatch(/2\.000|2000|muitos|excede/i);expect(r.body).not.toHaveProperty('rows');
 });
});

describe('Relatórios administrativos complementares',()=>{
 it('exporta grade semanal e indisponibilidades no escopo, sem motivos ou notas pessoais',async()=>{
  await db.instructorAvailability.create({data:{instructorId:own.teacher.id,weekday:4,startMinute:1140,endMinute:1320}});
  await db.instructorUnavailability.create({data:{instructorId:own.teacher.id,startsAt:new Date('2094-06-10T19:00:00-03:00'),endsAt:new Date('2094-06-10T20:00:00-03:00'),status:'APPROVED',reason:'MOTIVO_PESSOAL_PRIVADO',notes:'NOTA_INDISPONIBILIDADE_PRIVADA'}});
  for(const type of ['availability','unavailability'] as const){
   const r=await preview(query(type),coordinatorCookie);expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(1);const rows=JSON.stringify(r.body);expect(rows).toContain(own.teacher.name);expect(rows).not.toContain('SIGILOSO_ALHEIO');expect(rows).not.toContain('MOTIVO_PESSOAL_PRIVADO');expect(rows).not.toContain('NOTA_INDISPONIBILIDADE_PRIVADA');
   const pdf=await file('reports/export/pdf',query(type),coordinatorCookie);expect(pdf.status).toBe(200);expect((pdf.body as Buffer).subarray(0,5).toString()).toBe('%PDF-');
   const csv=await file('reports/export/csv',query(type),coordinatorCookie);expect(csv.status).toBe(200);expect((csv.body as Buffer).toString()).toContain(own.teacher.name);
   expect((await preview(query(type),instructorCookie)).status).toBe(403);expect((await preview(query(type),outsiderCookie)).status).toBe(403);
   expect((await preview(query(type,{roomId:own.room.id}))).status).toBe(422);
   expect((await preview(query(type,{includeCanceled:'true'}))).status).toBe(422);
  }
 });
 it('isola cancelamentos públicos e aulas reagendadas sem distribuir rascunhos',async()=>{
  const cancel=await preview(query('cancellations'),coordinatorCookie);expect(cancel.status).toBe(200);expect(cancel.body.rows).toHaveLength(1);expect(cancel.body.rows[0].status).toBe('Cancelada');
  await db.lesson.update({where:{id:published.id},data:{rescheduleCount:1}});
  const moved=await preview(query('rescheduled'),instructorCookie);expect(moved.status).toBe(200);expect(moved.body.rows).toHaveLength(1);expect(moved.body.rows[0].status).toContain('Reagendada');
 });
 it('agrupa a carga por identidade do instrutor e preserva totais e escopo',async()=>{
  const r=await preview(query('workload-instructor'),coordinatorCookie);expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(1);expect(r.body.rows[0]).toMatchObject({instructor:own.teacher.name,expected:'10',published:'2',completed:'1',remaining:'9',completion:'10'});expect(r.body.columns.map((item:{key:string})=>item.key)).not.toContain('class');
 });
 it('revalida todas as candidatas publicadas, omite rascunhos e não modifica a agenda',async()=>{
  const before=await db.lesson.findMany({where:{classId:own.group.id},orderBy:{id:'asc'}});
  const r=await preview(query('conflicts'),coordinatorCookie);expect(r.status).toBe(200);expect(r.body.rows).toHaveLength(1);expect(r.body.summaries[0].value).toBe('1');expect(r.body.rows[0].issue).toContain('disponibilidade');expect(JSON.stringify(r.body)).not.toContain('SIGILOSO_ALHEIO');
  expect(await db.lesson.findMany({where:{classId:own.group.id},orderBy:{id:'asc'}})).toEqual(before);
  expect((await preview(query('conflicts'),instructorCookie)).status).toBe(403);
  expect((await preview(query('conflicts',{classId:foreign.group.id}),coordinatorCookie)).status).toBe(403);
 });
 it('recusa verificação acima de 200 candidatas sem truncar o resultado',async()=>{
  const g=await graph();await db.lesson.createMany({data:Array.from({length:201},(_,i)=>({assignmentId:g.assignment.id,classId:g.group.id,instructorId:g.teacher.id,roomId:g.room.id,status:'PUBLISHED' as const,startsAt:new Date(Date.parse('2094-06-01T00:00:00-03:00')+i*60000),endsAt:new Date(Date.parse('2094-06-01T00:00:00-03:00')+(i+1)*60000)}))});
  const r=await preview(query('conflicts',{classId:g.group.id}));expect(r.status).toBe(422);expect(r.body.message).toContain('200');expect(r.body).not.toHaveProperty('rows');
 });
});

import { PrismaClient,type User } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import argon2 from 'argon2';
import request from 'supertest';
import { beforeAll,afterAll,beforeEach,describe,it,expect,vi } from 'vitest';
import { PushService,PushDispatcher } from '../../backend/src/modules/notifications/push';
import type { Session } from '../../backend/src/modules/auth/types';
if(!process.env.DATABASE_URL||new URL(process.env.DATABASE_URL).pathname!=='/senac_www_test')throw Error('Use senac_www_test.');
process.env.NODE_ENV='test';process.env.PUSH_ENABLED='true';process.env.JWT_SECRET='segredo-ficticio-push-integracao-2026-com-32';process.env.APP_ORIGIN='http://localhost:3000';
const controlUrl=process.env.DATABASE_URL!,database='senac_www_test_push_'+randomUUID().replaceAll('-',''),testUrl=new URL(controlUrl);testUrl.pathname='/'+database;
const control=new PrismaClient({datasources:{db:{url:controlUrl}}}),db=new PrismaClient({datasources:{db:{url:testUrl.toString()}}}),users:string[]=[],password='Senha-ficticia-push-2026!',origin=process.env.APP_ORIGIN;let created=false;
const service=new PushService(db);
let app:typeof import('../../api/src/app').app,hash:string;
const token=()=>`ExpoPushToken[${randomUUID()}]`;
async function account(){const role=await db.role.upsert({where:{code:'INSTRUCTOR'},create:{code:'INSTRUCTOR'},update:{}});const u=await db.user.create({data:{name:'Docente fictício push',email:randomUUID()+'@example.invalid',passwordHash:hash,roleId:role.id}});users.push(u.id);return u;}
const session=(u:User):Session=>({user:{id:u.id,name:u.name,email:u.email,role:'INSTRUCTOR'},tokenVersion:u.tokenVersion,expiresAt:new Date(Date.now()+1800000).toISOString()});
async function setup(){const user=await account(),t=token();await service.register({token:t,platform:'android'},session(user));const device=await db.pushDevice.findUniqueOrThrow({where:{token:t}});return{user,device,token:t};}
async function notice(userId:string,extra:object={}){return db.notification.create({data:{userId,title:'Aula atualizada',message:'MOTIVO_PRIVADO_NAO_ENVIAR',...extra}});}
const gateway=(data:unknown)=>new Response(JSON.stringify({data}),{status:200,headers:{'Content-Type':'application/json'}});
beforeAll(async()=>{await control.$executeRawUnsafe('CREATE DATABASE '+database);created=true;execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--schema','database/prisma/schema.prisma'],{env:{...process.env,DATABASE_URL:testUrl.toString()},stdio:'pipe',timeout:30000});process.env.DATABASE_URL=testUrl.toString();hash=await argon2.hash(password);app=(await import('../../api/src/app')).app;},60000);
beforeEach(async()=>{await db.pushDevice.updateMany({where:{userId:{in:users}},data:{enabled:false}});await db.pushDelivery.deleteMany({where:{device:{userId:{in:users}}}});});
afterAll(async()=>{await db.$disconnect();await(await import('../../backend/src/database/client')).prisma.$disconnect();if(created)await control.$executeRawUnsafe('DROP DATABASE '+database+' WITH (FORCE)');await control.$disconnect();process.env.DATABASE_URL=controlUrl;},60000);
describe('Notificações nativas opt-in',()=>{
 it('exige sessão móvel, valida token e desativa apenas dispositivo próprio',async()=>{
  const u=await account(),login=await request(app).post('/api/v1/auth/mobile/login').send({email:u.email,password});expect(login.status).toBe(200);const bearer='Bearer '+login.body.token,t=token();
  expect((await request(app).get('/api/v1/push/status').set('Authorization',bearer)).body.enabled).toBe(true);
  expect((await request(app).post('/api/v1/push/devices').set('Authorization',bearer).send({token:'url-invalida',platform:'android'})).status).toBe(422);
  expect((await request(app).post('/api/v1/push/devices').set('Authorization',bearer).send({token:t,platform:'android'})).status).toBe(201);
  const web=await request(app).post('/api/v1/auth/login').set('Origin',origin).send({email:u.email,password});const cookie=(web.headers['set-cookie'] as unknown as string[])[0].split(';')[0];
  expect((await request(app).post('/api/v1/push/devices').set('Cookie',cookie).set('Origin',origin).send({token:t,platform:'ios'})).status).toBe(403);
  const other=await setup();
  expect((await request(app).delete('/api/v1/push/devices').set('Authorization',bearer).send({token:other.token})).status).toBe(200);
  expect((await db.pushDevice.findUniqueOrThrow({where:{token:other.token}})).enabled).toBe(true);
  expect((await request(app).delete('/api/v1/push/devices').set('Authorization',bearer).send({token:t})).status).toBe(200);
  expect((await db.pushDevice.findUniqueOrThrow({where:{token:t}})).enabled).toBe(false);
 });
 it('registra idempotentemente e limita dez dispositivos por conta',async()=>{
  const s=await setup();await service.register({token:s.token,platform:'ios'},session(s.user));expect(await db.pushDevice.count({where:{userId:s.user.id}})).toBe(1);
  for(let i=0;i<9;i++)await service.register({token:token(),platform:'android'},session(s.user));
  await expect(service.register({token:token(),platform:'android'},session(s.user))).rejects.toMatchObject({status:422});
  await db.pushDevice.updateMany({where:{userId:s.user.id},data:{sessionExpiresAt:new Date(0)}});
  await service.register({token:token(),platform:'android'},session(s.user));
  expect(await db.pushDevice.count({where:{userId:s.user.id,enabled:true}})).toBe(1);
 });
 it('envia conteúdo genérico, persiste ticket e confirma recibo sem reenviar',async()=>{
  const s=await setup(),n=await notice(s.user.id);
  const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(gateway([{status:'ok',id:'receipt-ficticio'}])).mockResolvedValueOnce(gateway({'receipt-ficticio':{status:'ok'}}));
  const worker=new PushDispatcher(db,'token-ficticio-provedor',fetcher);await worker.tick();
  const delivery=await db.pushDelivery.findUniqueOrThrow({where:{notificationId_deviceId:{notificationId:n.id,deviceId:s.device.id}}});expect(delivery.state).toBe('TICKET');
  const sent=JSON.parse(String(fetcher.mock.calls[0][1]?.body));expect(sent[0].to).toBe(s.token);expect(JSON.stringify(sent)).not.toContain('MOTIVO_PRIVADO');expect(sent[0].data).toEqual({screen:'notifications',notificationId:n.id});
  expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({Authorization:'Bearer token-ficticio-provedor'});
  await db.pushDelivery.update({where:{id:delivery.id},data:{nextAttemptAt:new Date(0)}});await worker.tick();await worker.tick();
  expect((await db.pushDelivery.findUniqueOrThrow({where:{id:delivery.id}})).state).toBe('SENT');expect(fetcher).toHaveBeenCalledTimes(2);
 });
 it('revogação de sessão, expiração e leitura impedem envio',async()=>{
  const s=await setup();await notice(s.user.id);await db.user.update({where:{id:s.user.id},data:{tokenVersion:{increment:1}}});
  const fetcher=vi.fn<typeof fetch>();await new PushDispatcher(db,'',fetcher).tick();expect(fetcher).not.toHaveBeenCalled();expect((await db.pushDevice.findUniqueOrThrow({where:{id:s.device.id}})).enabled).toBe(false);
  const expired=await setup();await notice(expired.user.id);await db.pushDevice.update({where:{id:expired.device.id},data:{sessionExpiresAt:new Date(0)}});
  const read=await setup();await notice(read.user.id,{readAt:new Date()});await new PushDispatcher(db,'',fetcher).tick();expect(fetcher).not.toHaveBeenCalled();
 });
 it('não envia histórico anterior ao consentimento ou notificações de outra conta',async()=>{
  const s=await setup();await notice(s.user.id,{createdAt:new Date(0)});const other=await account();await notice(other.id);
  const fetcher=vi.fn<typeof fetch>();await new PushDispatcher(db,'',fetcher).tick();expect(fetcher).not.toHaveBeenCalled();
 });
 it('token inválido é desativado pelo recibo do provedor',async()=>{
  const s=await setup();await notice(s.user.id);const fetcher=vi.fn<typeof fetch>().mockResolvedValue(gateway([{status:'error',details:{error:'DeviceNotRegistered'}}]));
  await new PushDispatcher(db,'',fetcher).tick();expect((await db.pushDevice.findUniqueOrThrow({where:{id:s.device.id}})).enabled).toBe(false);expect(await db.pushDelivery.count({where:{deviceId:s.device.id,state:'FAILED',errorCode:'DEVICE_NOT_REGISTERED'}})).toBe(1);
 });
 it('falha de rede agenda nova tentativa sem expor resposta do provedor',async()=>{
  const s=await setup(),n=await notice(s.user.id);const fetcher=vi.fn<typeof fetch>().mockRejectedValue(new Error('TOKEN_PRIVADO_GATEWAY'));
  await new PushDispatcher(db,'',fetcher).tick();const delivery=await db.pushDelivery.findUniqueOrThrow({where:{notificationId_deviceId:{notificationId:n.id,deviceId:s.device.id}}});expect(delivery).toMatchObject({state:'PENDING',attempts:1,errorCode:'GATEWAY_UNAVAILABLE'});expect(delivery.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());
  expect(JSON.stringify(delivery)).not.toContain('TOKEN_PRIVADO_GATEWAY');
 });
 it('dois workers concorrentes não enviam a mesma entrega duas vezes',async()=>{
  const s=await setup();await notice(s.user.id);const fetcher=vi.fn<typeof fetch>().mockImplementation(async()=>{await new Promise(resolve=>setTimeout(resolve,40));return gateway([{status:'ok',id:'receipt-concorrente'}]);});
  await Promise.all([new PushDispatcher(db,'',fetcher).tick(),new PushDispatcher(db,'',fetcher).tick()]);expect(fetcher).toHaveBeenCalledTimes(1);
 });
 it('limite temporário do provedor mantém a entrega para nova tentativa',async()=>{
  const s=await setup(),n=await notice(s.user.id),fetcher=vi.fn<typeof fetch>().mockResolvedValue(gateway([{status:'error',details:{error:'MessageRateExceeded'}}]));
  const worker=new PushDispatcher(db,'',fetcher);await worker.tick();const delivery=await db.pushDelivery.findUniqueOrThrow({where:{notificationId_deviceId:{notificationId:n.id,deviceId:s.device.id}}});expect(delivery).toMatchObject({state:'PENDING',attempts:1,errorCode:'RATE_LIMIT'});expect(delivery.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());await worker.tick();expect(fetcher).toHaveBeenCalledTimes(1);
  expect((await db.pushDevice.findUniqueOrThrow({where:{id:s.device.id}})).enabled).toBe(true);
 });
 it('troca de conta no aparelho não entrega avisos do usuário anterior',async()=>{
  const s=await setup();const n=await notice(s.user.id);await db.pushDelivery.create({data:{deviceId:s.device.id,notificationId:n.id}});const other=await account();await service.register({token:s.token,platform:'android'},session(other));
  const fetcher=vi.fn<typeof fetch>();await new PushDispatcher(db,'',fetcher).tick();expect(fetcher).not.toHaveBeenCalled();expect(await db.pushDelivery.count({where:{deviceId:s.device.id}})).toBe(0);
 });
});

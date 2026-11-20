// Teste de evolução/reversão em banco descartável; nunca aceita banco operacional.
const {PrismaClient}=require('@prisma/client');
const {randomUUID}=require('node:crypto');const {mkdtempSync,cpSync,copyFileSync,readdirSync,rmSync}=require('node:fs');const {tmpdir}=require('node:os');const path=require('node:path');const {execFileSync}=require('node:child_process');const assert=require('node:assert/strict');
if(!process.env.DATABASE_URL)throw Error('Informe o banco de teste.');
const url=new URL(process.env.DATABASE_URL);if(url.pathname!=='/senac_www_test')throw Error('Use apenas senac_www_test.');
const root=path.resolve(__dirname,'../..');const name='senac_www_test_regional_migration_'+randomUUID().replaceAll('-','');const source=new PrismaClient();url.pathname='/'+name;const db=new PrismaClient({datasources:{db:{url:url.toString()}}});const temporary=mkdtempSync(path.join(tmpdir(),'senac-regional-migration-'));const migration='202611200001_regional_foundation';const legacy='00000000-0000-4000-8000-000000000001';let created=false;
const env={...process.env,DATABASE_URL:url.toString()};
function cli(args){return execFileSync(process.execPath,[path.join(root,'node_modules/prisma/build/index.js'),...args],{cwd:root,env,stdio:'pipe',timeout:30000});}
async function snapshot(){return {rooms:await db.$queryRaw`SELECT id,name,identification,capacity FROM rooms`,courses:await db.$queryRaw`SELECT id,name,workload_minutes FROM courses`,audits:await db.$queryRaw`SELECT id,action,details,created_at FROM audit_logs`};}
(async()=>{try{
 await source.$executeRawUnsafe('CREATE DATABASE '+name);created=true;
 copyFileSync(path.join(root,'database/prisma/schema.prisma'),path.join(temporary,'schema.prisma'));const fs=require('node:fs');fs.mkdirSync(path.join(temporary,'migrations'));copyFileSync(path.join(root,'database/prisma/migrations/migration_lock.toml'),path.join(temporary,'migrations/migration_lock.toml'));
 for(const entry of readdirSync(path.join(root,'database/prisma/migrations'),{withFileTypes:true}))if(entry.isDirectory()&&entry.name!==migration)cpSync(path.join(root,'database/prisma/migrations',entry.name),path.join(temporary,'migrations',entry.name),{recursive:true});
 cli(['migrate','deploy','--schema',path.join(temporary,'schema.prisma')]);
 const role=randomUUID(),user=randomUUID(),room=randomUUID(),course=randomUUID(),audit=randomUUID();
 await db.$executeRaw`INSERT INTO roles(id,code) VALUES(${role}::uuid,'ADMIN')`;
 await db.$executeRaw`INSERT INTO users(id,name,email,password_hash,role_id,updated_at) VALUES(${user}::uuid,'Legado fictício','legacy@example.invalid','not-a-login-hash',${role}::uuid,CURRENT_TIMESTAMP)`;
 await db.$executeRaw`INSERT INTO rooms(id,name,identification,type,capacity,resources,updated_at) VALUES(${room}::uuid,'Sala legada','LEGACY','CLASSROOM',25,ARRAY['Projetor'],CURRENT_TIMESTAMP)`;
 await db.$executeRaw`INSERT INTO courses(id,code,name,modality,workload_minutes,updated_at) VALUES(${course}::uuid,'LEGACY','Curso legado','Presencial',18000,CURRENT_TIMESTAMP)`;
 await db.$executeRaw`INSERT INTO audit_logs(id,actor_id,action,entity,entity_id,details) VALUES(${audit}::uuid,${user}::uuid,'LEGACY_TEST','courses',${course}::uuid,'{"preservar":true}'::jsonb)`;
 const before=await snapshot();cli(['db','execute','--schema',path.join(root,'database/prisma/schema.prisma'),'--file',path.join(root,'database/prisma/migrations',migration,'migration.sql')]);assert.deepEqual(await snapshot(),before);
 const rooms=await db.$queryRaw`SELECT unit_id FROM rooms`;assert.equal(rooms[0].unit_id,legacy);
 const grants=await db.$queryRaw`SELECT unit_id FROM unit_memberships WHERE user_id=${user}::uuid`;assert.equal(grants[0].unit_id,legacy);
 const trigger=await db.$queryRaw`SELECT tgenabled FROM pg_trigger WHERE tgname='immutable_audit_log'`;assert.equal(trigger[0].tgenabled,'O');
 console.log('OK: migration preserva registros, carga, auditoria, proteção de histórico e concede acesso à unidade original.');
 const other=randomUUID();await db.$executeRaw`INSERT INTO units(id,code,name,city,state,updated_at) VALUES(${other}::uuid,'OTHER','Outra','Cidade','GO',CURRENT_TIMESTAMP)`;
 let blocked=false;try{cli(['db','execute','--schema',path.join(root,'database/prisma/schema.prisma'),'--file',path.join(root,'database/prisma/rollback',migration+'.sql')]);}catch{blocked=true;}assert(blocked,'A reversão deve recusar dados regionais novos.');assert.equal((await db.$queryRaw`SELECT count(*)::int AS count FROM units`)[0].count,2);console.log('OK: reversão recusa uso regional e não apaga a nova unidade.');
 await db.$executeRaw`DELETE FROM units WHERE id=${other}::uuid`;
 cli(['db','execute','--schema',path.join(root,'database/prisma/schema.prisma'),'--file',path.join(root,'database/prisma/rollback',migration+'.sql')]);assert.deepEqual(await snapshot(),before);console.log('OK: reversão antes de uso regional preserva os registros legados.');
 }finally{await db.$disconnect();if(created)await source.$executeRawUnsafe('DROP DATABASE '+name);await source.$disconnect();rmSync(temporary,{recursive:true,force:true});}
})().catch(error=>{console.error(error instanceof Error?error.message:'Falha na migration.');process.exitCode=1;});

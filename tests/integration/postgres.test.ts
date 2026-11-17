import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { expect, it, afterAll } from 'vitest';
if (!process.env.DATABASE_URL?.includes('/senac_www_test')) throw new Error('Use banco descartável senac_www_test.');
const db = new PrismaClient();
afterAll(() => db.$disconnect());
async function fixture() {
 const tag = randomUUID();
 const course = await db.course.create({ data: { code: tag, name: 'Teste', modality: 'Presencial', workloadMinutes: 3600 } });
 const units = await Promise.all([0,1].map(n => db.curricularUnit.create({ data: { code: tag+n, name: 'Teste', workloadMinutes: 3600 } })));
 const instructors = await Promise.all([0,1].map(n => db.instructor.create({ data: { name: 'Fictício', email: `${tag}-${n}@example.invalid`, expertise: 'Teste' } })));
 const rooms = await Promise.all([0,1].map(n => db.room.create({ data: { name: 'Teste', identification: tag+n, type: 'CLASSROOM', capacity: 20, resources: [] } })));
 const classes = await Promise.all([0,1].map(n => db.class.create({ data: { code: tag+n, name: 'Teste', courseId: course.id, startDate: new Date('2026-01-01Z'), endDate: new Date('2026-12-31Z'), shift: 'Noturno', weekdays: [1], defaultStartMinute: 1140, defaultEndMinute: 1320 } })));
 const assignments = await Promise.all(classes.flatMap(c => instructors.map((i,n) => db.classCurricularUnit.create({ data: { classId: c.id, curricularUnitId: units[n].id, instructorId: i.id, workloadMinutes: 3600 } }))));
 return (i: number,c: number,r: number,start='19:00',end='20:00') => ({ assignmentId: assignments.find(a => a.classId === classes[c].id && a.instructorId === instructors[i].id)!.id, classId: classes[c].id, instructorId: instructors[i].id, roomId: rooms[r].id, startsAt: new Date(`2026-11-11T${start}:00-03:00`), endsAt: new Date(`2026-11-11T${end}:00-03:00`), status: 'PUBLISHED' as const });
}
it.each(['instructor','class','room'])('impede sobreposição por %s', async type => {
 const f = await fixture(); await db.lesson.create({ data: f(0,0,0) });
 await expect(db.lesson.create({ data: type === 'instructor' ? f(0,1,1) : type === 'class' ? f(1,0,1) : f(1,1,0) })).rejects.toThrow();
});
it('permite aulas consecutivas', async () => {
 const f = await fixture(); await db.lesson.create({ data: f(0,0,0) });
 await expect(db.lesson.create({ data: f(0,0,0,'20:00','21:00') })).resolves.toBeDefined();
});
it('libera horário cancelado e mantém registro', async () => {
 const f = await fixture(); const l = await db.lesson.create({ data: f(0,0,0) });
 await db.lesson.update({ where: { id: l.id }, data: { status: 'CANCELED', canceledReason: 'Teste' } });
 await expect(db.lesson.create({ data: f(0,0,0) })).resolves.toBeDefined();
 expect((await db.lesson.findUniqueOrThrow({ where: { id: l.id } })).status).toBe('CANCELED');
});
it('confirma somente uma reserva simultânea', async () => {
 const f = await fixture();
 const results = await Promise.allSettled([db.lesson.create({ data: f(0,0,0) }),db.lesson.create({ data: f(0,1,1) })]);
 expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
 expect(results.filter(r => r.status === 'rejected')).toHaveLength(1);
});
it('rejeita duração negativa', async () => { const f=await fixture(); await expect(db.lesson.create({ data:f(0,0,0,'20:00','19:00') })).rejects.toThrow(); });
it('impede alterar e apagar auditoria', async () => {
 const log = await db.auditLog.create({ data: { action: 'TEST', entity: 'test', details: {} } });
 await expect(db.auditLog.update({ where: { id: log.id }, data: { action: 'ALTERED' } })).rejects.toThrow();
 await expect(db.auditLog.delete({ where: { id: log.id } })).rejects.toThrow();
});
it('impede instrutor divergente do vínculo', async () => {
 const f=await fixture(); const data=f(0,0,0); data.instructorId=f(1,1,1).instructorId;
 await expect(db.lesson.create({ data })).rejects.toThrow();
});
it('persiste em conexão independente', async () => {
 const f=await fixture(); const l=await db.lesson.create({ data:f(0,0,0) }); const other=new PrismaClient();
 try { expect((await other.lesson.findUniqueOrThrow({ where:{ id:l.id } })).id).toBe(l.id); } finally { await other.$disconnect(); }
});
it('protege histórico da aula contra alteração e exclusão', async () => {
 const f=await fixture(); const lesson=await db.lesson.create({ data:f(0,0,0) });
 const role=await db.role.upsert({ where:{ code:'ADMIN' },update:{},create:{ code:'ADMIN' } });
 const user=await db.user.create({ data:{ name:'Fictício',email:`${randomUUID()}@example.invalid`,passwordHash:'hash-sem-login-de-teste',roleId:role.id } });
 const history=await db.lessonChangeHistory.create({ data:{ lessonId:lesson.id,actorId:user.id,reason:'Teste de imutabilidade',before:{},after:{} } });
 await expect(db.lessonChangeHistory.update({ where:{ id:history.id },data:{ reason:'Alterado' } })).rejects.toThrow();
 await expect(db.lessonChangeHistory.delete({ where:{ id:history.id } })).rejects.toThrow();
});
it('permite múltiplas disponibilidades e impede interseção', async () => {
 const i=await db.instructor.create({ data:{ name:'Fictício',email:`${randomUUID()}@example.invalid`,expertise:'Teste' } });
 await db.instructorAvailability.create({ data:{ instructorId:i.id,weekday:1,startMinute:480,endMinute:720 } });
 await expect(db.instructorAvailability.create({ data:{ instructorId:i.id,weekday:1,startMinute:780,endMinute:1080 } })).resolves.toBeDefined();
 await expect(db.instructorAvailability.create({ data:{ instructorId:i.id,weekday:1,startMinute:600,endMinute:800 } })).rejects.toThrow();
});

import {randomUUID} from 'node:crypto';
import {PrismaClient} from '@prisma/client';
import {beforeAll,afterAll,describe,it,expect} from 'vitest';
import {CatalogService} from '../../backend/src/modules/academic/catalog-service';
import {ClassService,type ClassInput} from '../../backend/src/modules/academic/class-service';
import type {AcademicActor} from '../../backend/src/modules/academic/common';
if(!process.env.DATABASE_URL||new URL(process.env.DATABASE_URL).pathname!=='/senac_www_test')throw Error('Use banco descartável senac_www_test.');
const db=new PrismaClient(),tag=randomUUID(),ids={course:'',teacher:'',unit:'',admin:''};
let actor:AcademicActor;
const catalog=new CatalogService(db),classes=new ClassService(db);
const name=(value:string)=>`${value} ${tag}`;
const input=(extra:Partial<ClassInput>={}):ClassInput=>({code:randomUUID(),name:name('Turma'),courseId:ids.course,startDate:'2095-01-01',endDate:'2095-12-31',shift:'Matutino',weekdays:[1,2,3,4,5],defaultStartMinute:480,defaultEndMinute:720,...extra});
beforeAll(async()=>{
 const role=await db.role.upsert({where:{code:'ADMIN'},create:{code:'ADMIN'},update:{}});
 const admin=await db.user.create({data:{name:name('Admin'),email:`${tag}@example.invalid`,passwordHash:'not-a-login',roleId:role.id}});ids.admin=admin.id;
 actor={user:{id:admin.id,name:admin.name,email:admin.email,role:'ADMIN'},tokenVersion:admin.tokenVersion};
 ids.course=(await db.course.create({data:{code:tag,name:name('Curso'),modality:'Presencial',workloadMinutes:24000}})).id;
 ids.teacher=(await db.instructor.create({data:{name:name('Docente'),email:`teacher-${tag}@example.invalid`,expertise:'Teste'}})).id;
 ids.unit=(await catalog.create('curricular-units',{code:tag,name:name('Banco de Dados'),workloadMinutes:7200},actor)).id;
});
afterAll(async()=>{
 const units=await db.curricularUnit.findMany({where:{name:{contains:tag}},select:{id:true}}),unitIds=units.map(u=>u.id);
 const groups=await db.class.findMany({where:{courseId:ids.course},select:{id:true}}),groupIds=groups.map(g=>g.id);
 await db.lesson.deleteMany({where:{classId:{in:groupIds}}});await db.classCurricularUnit.deleteMany({where:{classId:{in:groupIds}}});await db.classCoordinator.deleteMany({where:{classId:{in:groupIds}}});await db.class.deleteMany({where:{id:{in:groupIds}}});
 await db.courseCurricularUnit.deleteMany({where:{courseId:ids.course}});await db.instructorQualification.deleteMany({where:{instructorId:ids.teacher}});await db.instructor.deleteMany({where:{id:ids.teacher}});await db.course.deleteMany({where:{id:ids.course}});await db.curricularUnit.deleteMany({where:{id:{in:unitIds}}});await db.user.updateMany({where:{id:ids.admin},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();
});
describe('Reestruturação acadêmica sem perda de dados',()=>{
 it('recusa nome equivalente com caixa e espaços distintos, sem excluir o original',async()=>{
  await expect(catalog.create('curricular-units',{code:randomUUID(),name:`  BANCO   DE DADOS ${tag.toUpperCase()}  `,workloadMinutes:18000},actor)).rejects.toMatchObject({status:409,message:'Esta unidade curricular já está cadastrada. Verifique os dados antes de continuar.'});
  expect((await db.curricularUnit.findUniqueOrThrow({where:{id:ids.unit}})).workloadMinutes).toBe(7200);
 });
 it('aceita correção de carga de legado equivalente sem fundir cadastros',async()=>{
  const legacy=await db.curricularUnit.create({data:{code:randomUUID(),name:name('BANCO DE DADOS'),workloadMinutes:60}});
  await catalog.patch('curricular-units',legacy.id,{workloadMinutes:90},actor);
  expect((await db.curricularUnit.findUniqueOrThrow({where:{id:legacy.id}})).workloadMinutes).toBe(90);
 });
 it('cadastra UC e vínculo dentro da turma com carga exata de 3h30 e habilitação explícita',async()=>{
  const row=await classes.create(input({newUnits:[{code:randomUUID(),name:name('Nova UC'),workloadMinutes:210,instructorId:ids.teacher,qualifyInstructor:true}]}),actor);
  expect(row.units).toHaveLength(1);expect(row.units[0].workloadMinutes).toBe(210);
  expect(await db.courseCurricularUnit.count({where:{courseId:ids.course,curricularUnitId:row.units[0].curricularUnitId}})).toBe(1);
  expect(await db.instructorQualification.count({where:{instructorId:ids.teacher,curricularUnitId:row.units[0].curricularUnitId}})).toBe(1);
 });
 it('reverte turma, UCs e habilitações quando a carga excede o curso',async()=>{
  const code=randomUUID(),unitCode=randomUUID();
  await expect(classes.create(input({code,newUnits:[{code:unitCode,name:name('Carga excedente'),workloadMinutes:24001,instructorId:ids.teacher,qualifyInstructor:true}]}),actor)).rejects.toMatchObject({status:422});
  expect(await db.class.count({where:{code}})).toBe(0);expect(await db.curricularUnit.count({where:{code:unitCode.toUpperCase()}})).toBe(0);
 });
 it('não habilita instrutor implicitamente',async()=>{
  const unitCode=randomUUID();await expect(classes.create(input({newUnits:[{code:unitCode,name:name('Sem consentimento'),workloadMinutes:60,instructorId:ids.teacher,qualifyInstructor:false}]}),actor)).rejects.toMatchObject({status:422});
  expect(await db.curricularUnit.count({where:{code:unitCode.toUpperCase()}})).toBe(0);
 });
 it.each(['Matutino','Vespertino','Noturno','Integral','Personalizado','Turno legado 07:15'])('preserva janela configurada para %s',async shift=>{
  const row=await classes.create(input({shift,defaultStartMinute:435,defaultEndMinute:615}),actor);
  expect(row.shift).toBe(shift);expect(row.defaultStartMinute).toBe(435);expect(row.defaultEndMinute).toBe(615);
  const changed=await classes.patch(row.id,{name:name('Turma editada')},actor);expect(changed.shift).toBe(shift);expect(changed.defaultStartMinute).toBe(435);
 });
});

/* Ensaio destrutivo somente para dados fictícios criados por este roteiro. */
const { spawn, execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const argon2 = require('argon2');
const { chromium } = require('playwright');
if (!process.env.DATABASE_URL || new URL(process.env.DATABASE_URL).pathname !== '/senac_www_test') throw Error('Use exclusivamente banco descartável senac_www_test.');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'test-results/browser');
const base = 'http://localhost:5173';
const sourceDb = new PrismaClient();
const browserDatabase = 'senac_www_test_browser_'+randomUUID().replaceAll('-','');
const browserUrl=new URL(process.env.DATABASE_URL);browserUrl.pathname='/'+browserDatabase;
const db = new PrismaClient({datasources:{db:{url:browserUrl.toString()}}});
let databaseCreated=false;
const userIds = [], processes = [], errors = [];
const password = 'Senha-ficticia-browser-2026!';
const day = '2096-06-04';
const result = { scenarios: [], pageErrors: errors };
const passed = name => { result.scenarios.push(name); console.log('OK: ' + name); };
async function fixture() {
 const hash = await argon2.hash(password);
 const users = {};
 for (const code of ['ADMIN','COORDINATOR','INSTRUCTOR']) {
  const role = await db.role.upsert({ where:{code},create:{code},update:{} });
  users[code] = await db.user.create({data:{name:'Pessoa fictícia do navegador',email:randomUUID()+'@example.invalid',passwordHash:hash,roleId:role.id}});userIds.push(users[code].id);
 }
 const tag = randomUUID();
 const unit = await db.curricularUnit.create({data:{code:tag,name:'UC de conclusão',workloadMinutes:600}});
 const course = await db.course.create({data:{code:tag,name:'Curso de conclusão',modality:'Presencial',workloadMinutes:600,units:{create:{curricularUnitId:unit.id,executionOrder:1}}}});
 const instructor = await db.instructor.create({data:{name:'Instrutor de conclusão',email:tag+'@example.invalid',expertise:'Teste',userId:users.INSTRUCTOR.id,qualifications:{create:{curricularUnitId:unit.id}},availability:{create:[0,1,2,3,4,5,6].map(weekday=>({weekday,startMinute:780,endMinute:960}))}}});
 const room = await db.room.create({data:{name:'Sala principal de conclusão',identification:tag,type:'CLASSROOM',capacity:20,resources:[]}});
 const fallback = await db.room.create({data:{name:'Sala alternativa de conclusão',identification:randomUUID(),type:'CLASSROOM',capacity:20,resources:[]}});
 const group = await db.class.create({data:{code:tag,name:'000 Conclusão '+tag,courseId:course.id,startDate:new Date('2096-06-01Z'),endDate:new Date('2096-06-30Z'),shift:'Integral',weekdays:[0,1,2,3,4,5,6],defaultStartMinute:780,defaultEndMinute:960,roomId:room.id,coordinators:{create:{userId:users.COORDINATOR.id}}}});
 const assignment = await db.classCurricularUnit.create({data:{classId:group.id,curricularUnitId:unit.id,instructorId:instructor.id,workloadMinutes:600}});
 await db.instructorUnavailability.create({data:{instructorId:instructor.id,startsAt:new Date(day+'T15:00:00-03:00'),endsAt:new Date(day+'T16:00:00-03:00'),status:'APPROVED',reason:'PERSONAL',notes:'NOTA_PRIVADA_BROWSER'}});
 return {users,group,assignment,room,fallback,instructor};
}
async function login(page,user) {
 await page.goto(base+'/login');await page.getByLabel('E-mail').fill(user.email);await page.getByLabel('Senha',{exact:true}).fill(password);
 assert.equal(await page.locator('#password').getAttribute('type'),'password');await page.getByRole('button',{name:'Mostrar senha',exact:true}).click();assert.equal(await page.locator('#password').getAttribute('type'),'text');assert.equal(await page.locator('#password').inputValue(),password);await page.getByRole('button',{name:'Ocultar senha',exact:true}).click();assert.equal(await page.locator('#password').getAttribute('type'),'password');
 await page.getByRole('button',{name:'Entrar',exact:false}).click();await page.getByRole('heading',{name:'Aulas e solicitações'}).waitFor();
}
async function download(page,button,filename) {
 const waiting=page.waitForEvent('download');await page.getByRole('button',{name:button,exact:true}).click();const file=await waiting;await file.saveAs(path.join(out,filename));return fs.readFileSync(path.join(out,filename));
}
(async()=>{
 let browser;
 fs.mkdirSync(out,{recursive:true});
 try {
  await sourceDb.$executeRawUnsafe('CREATE DATABASE '+browserDatabase);databaseCreated=true;
  execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--schema','database/prisma/schema.prisma'],{cwd:root,env:{...process.env,DATABASE_URL:browserUrl.toString()},stdio:'ignore',timeout:30000});
  const g=await fixture();
  const backupDir=path.join(out,'backup-fixture');fs.mkdirSync(backupDir,{recursive:true});fs.writeFileSync(path.join(backupDir,'.status.json'),JSON.stringify({lastError:'Falha fictícia de backup'}));
  const env={...process.env,DATABASE_URL:browserUrl.toString(),BACKUP_DIRECTORY:backupDir,BACKUP_AGENT_TOKEN:'',NODE_ENV:'test',PORT:'4000',APP_ORIGIN:base,JWT_SECRET:'segredo-ficticio-browser-conclusao-2026-mais-32-caracteres',SESSION_COOKIE_SECURE:'false',TRUST_PROXY_HOPS:'1'};
  processes.push(spawn(process.execPath,['api/dist/api/src/server.js'],{cwd:root,env,stdio:'ignore'}));
  processes.push(spawn(path.join(root,'node_modules/.bin/vite'),['--host','127.0.0.1','--strictPort'],{cwd:path.join(root,'frontend'),stdio:'ignore'}));
  let ready=false;
  for(let i=0;i<100;i++){try{if((await fetch(base)).ok&&(await fetch('http://localhost:4000/api/v1/health/ready')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
  assert(ready,'Serviços de teste não iniciaram. Confira portas 4000/5173.');
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(15000);
  await login(page,g.users.COORDINATOR);passed('Login e painel do coordenador');passed('Mostrar/ocultar senha preserva o valor e não envia o formulário');
  await page.goto(base+'/calendario');await page.getByRole('button',{name:'Criar sequência',exact:true}).click();
  const dialog=page.getByRole('dialog');await dialog.getByRole('heading',{name:'Criar sequência de aulas'}).waitFor();
  await page.locator('#series-class').selectOption(g.group.id);
  await page.locator('#series-start-date').fill(day);await page.locator('#series-end-date').fill('2096-06-05');
  await page.locator('#series-target-hours').fill('2');await page.locator('#series-target-minutes').fill('0');
  await page.getByLabel('Buscar horários e salas alternativos').check();await page.locator('#series-duration').fill('60');
  await page.locator('#series-alternative-rooms').selectOption([g.fallback.id]);
  await page.locator('#series-start-time').fill('12:00');await page.locator('#series-end-time').fill('12:00');
  await page.getByRole('button',{name:'Gerar prévia da sequência',exact:true}).click();await page.getByText('O fim deve ser posterior ao início no mesmo dia.',{exact:true}).waitFor();
  assert.equal(await db.lesson.count({where:{assignmentId:g.assignment.id}}),0);passed('Formulário recusa janela inválida sem gravação');
  await page.locator('#series-start-time').fill('13:00');await page.locator('#series-end-time').fill('16:00');
  await page.getByRole('button',{name:'Gerar prévia da sequência',exact:true}).click();await page.getByRole('heading',{name:'Revise as aulas propostas'}).waitFor();
  assert.equal(await db.lesson.count({where:{assignmentId:g.assignment.id}}),0);
  await page.screenshot({path:path.join(out,'automatic-preview-desktop.png'),fullPage:true});
  await page.locator('#series-duration').fill('45');assert.equal(await page.getByRole('heading',{name:'Revise as aulas propostas'}).count(),0);passed('Alterar parâmetros invalida a prévia');
  await page.locator('#series-duration').fill('60');await page.getByRole('button',{name:'Gerar prévia da sequência',exact:true}).click();await page.getByRole('heading',{name:'Revise as aulas propostas'}).waitFor();
  await page.getByRole('button',{name:'Publicar sequência',exact:true}).click();await dialog.waitFor({state:'hidden'});
  assert.equal(await db.lesson.count({where:{assignmentId:g.assignment.id,status:'PUBLISHED'}}),2);passed('Prévia e publicação da busca pelo navegador');
  await page.getByRole('button',{name:'Criar sequência',exact:true}).click();await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Tab');assert(await page.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)));
  for(let i=0;i<35;i++) {await page.keyboard.press('Tab');assert(await page.evaluate(()=>document.querySelector('dialog').contains(document.activeElement)),'Foco escapou do modal');}
  await page.keyboard.press('Escape');await page.getByRole('dialog').waitFor({state:'hidden'});passed('Teclado: foco contido no modal e fechamento por Escape');
  for(const type of ['availability','unavailability','conflicts','cancellations','rescheduled','workload-instructor']) {
   await page.goto(base+`/relatorios?type=${type}&startsOn=2096-06-01&endsOn=2096-06-30&classId=${g.group.id}`);
   await page.getByRole('button',{name:'Gerar prévia',exact:true}).click();await page.getByRole('button',{name:'Visualizar PDF',exact:true}).waitFor();
   const pdf=await download(page,'Baixar PDF',type+'.pdf');assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
   const csv=await download(page,'Exportar CSV',type+'.csv');assert(csv.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf])));assert(!csv.toString().includes('NOTA_PRIVADA_BROWSER'));
  }
  await page.getByRole('button',{name:'Visualizar PDF',exact:true}).click();await page.locator('iframe[title="Visualização do PDF do relatório"]').waitFor();passed('Seis relatórios novos: prévia, PDF, CSV e visualizador');
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'reports-mobile.png'),fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);passed('Relatórios em celular sem rolagem horizontal da página');
  const ownContext=await browser.newContext({locale:'pt-BR',timezoneId:'America/Sao_Paulo'});const own=await ownContext.newPage();own.on('pageerror',e=>errors.push(e.message));await login(own,g.users.INSTRUCTOR);
  await own.getByRole('heading',{name:'Seu próximo compromisso',exact:true}).waitFor();await own.getByRole('heading',{name:'Mudanças nas suas aulas',exact:true}).waitFor();await own.getByRole('button',{name:'Ver próxima aula',exact:true}).click();await own.getByRole('dialog').waitFor();await own.getByRole('dialog').getByRole('button',{name:'Fechar',exact:true}).click();passed('Instrutor: próxima aula destacada, mudanças e acesso aos detalhes');
  assert.equal(await own.getByRole('navigation').getByRole('link',{name:'Usuários',exact:true}).count(),0);
  await own.goto(base+'/relatorios');await own.locator('#report-type').waitFor();assert.equal(await own.locator('#report-type option[value="availability"]').count(),0);
  for(const type of ['availability','unavailability','conflicts'])assert.equal((await own.request.get(base+`/api/v1/reports/preview?type=${type}&startsOn=2096-06-01&endsOn=2096-06-30`)).status(),403);
  const agenda=await own.request.get(base+`/api/v1/lessons?start=2096-06-01T00:00:00-03:00&end=2096-07-01T00:00:00-03:00&classId=${g.group.id}`);assert.equal(agenda.status(),200);assert.equal((await agenda.json()).total,2);
  await db.user.update({where:{id:g.users.INSTRUCTOR.id},data:{tokenVersion:{increment:1}}});await own.reload();await own.waitForURL('**/login');passed('Instrutor vê aulas públicas, não acessa relatórios administrativos e sessão revogada redireciona');
  const adminContext=await browser.newContext({locale:'pt-BR',timezoneId:'America/Sao_Paulo',extraHTTPHeaders:{'X-Forwarded-For':'192.0.2.3'}});const adminPage=await adminContext.newPage();adminPage.on('pageerror',e=>errors.push(e.message));await login(adminPage,g.users.ADMIN);
  const tag=randomUUID(),prefix='000 Excluir '+tag;
  const deleteUnit=await db.curricularUnit.create({data:{code:tag,name:prefix+' UC',workloadMinutes:60}});
  const deleteCourse=await db.course.create({data:{code:tag,name:prefix+' Curso',modality:'Presencial',workloadMinutes:60}});
  const deleteInstructor=await db.instructor.create({data:{name:prefix+' Instrutor',email:tag+'@example.invalid',expertise:'Teste'}});
  const deleteClass=await db.class.create({data:{code:tag,name:prefix+' Turma',courseId:g.group.courseId,startDate:new Date('2096-06-01Z'),endDate:new Date('2096-06-30Z'),weekdays:[1],shift:'Diurno',defaultStartMinute:600,defaultEndMinute:660}});
  const spaces=[];for(const type of ['CLASSROOM','LABORATORY'])spaces.push(await db.room.create({data:{name:prefix+' '+type,identification:randomUUID(),type,capacity:10,resources:[]}}));
  const role=await db.role.findUniqueOrThrow({where:{code:'INSTRUCTOR'}});const deleteUser=await db.user.create({data:{name:prefix+' Usuário',email:randomUUID()+'@example.invalid',passwordHash:await argon2.hash(password),roleId:role.id}});userIds.push(deleteUser.id);
  const targets=[['/instrutores',deleteInstructor,db.instructor],['/cursos',deleteCourse,db.course],['/unidades-curriculares',deleteUnit,db.curricularUnit],['/turmas',deleteClass,db.class],['/salas',spaces[0],db.room],['/salas',spaces[1],db.room],['/usuarios',deleteUser,db.user]];
  for(const [route,target,model] of targets){
   await adminPage.goto(base+route);
   if(route!=='/usuarios'){await adminPage.locator('#catalog-search').fill(target.name);await adminPage.getByRole('button',{name:'Buscar',exact:true}).click();}
   const button=adminPage.getByRole('button',{name:'Excluir '+target.name,exact:true});await button.waitFor();await button.click();
   const confirmation=adminPage.getByRole('dialog');await confirmation.getByRole('heading',{name:'Excluir cadastro'}).waitFor();
   await confirmation.getByRole('button',{name:'Cancelar',exact:true}).click();assert(await model.findUnique({where:{id:target.id}}),'Cancelar apagou registro');
   await button.click();await confirmation.getByRole('button',{name:'Excluir definitivamente',exact:true}).click();await confirmation.waitFor({state:'hidden'});assert.equal(await model.findUnique({where:{id:target.id}}),null,route+' não excluiu o alvo confirmado');console.log('OK: Excluir '+route);
  }
  passed('Exclusão nas sete listas: cancelar preserva, confirmar remove e atualiza a tabela');
  await adminPage.goto(base+'/turmas');await adminPage.locator('#catalog-search').fill(g.group.name);await adminPage.getByRole('button',{name:'Buscar',exact:true}).click();await adminPage.getByRole('button',{name:'Excluir '+g.group.name,exact:true}).click();await adminPage.getByRole('button',{name:'Excluir definitivamente',exact:true}).click();
  await adminPage.getByRole('dialog').getByRole('alert').filter({hasText:'aulas registradas'}).waitFor();assert(await db.class.findUnique({where:{id:g.group.id}}));await adminPage.getByRole('dialog').getByRole('button',{name:'Cancelar',exact:true}).click();
  await adminPage.goto(base+'/usuarios');await adminPage.getByRole('button',{name:'Excluir '+g.users.ADMIN.name,exact:true}).first().waitFor();
  const selfRow=adminPage.getByRole('row').filter({hasText:g.users.ADMIN.email});assert.equal(await selfRow.getByRole('button',{name:'Excluir '+g.users.ADMIN.name,exact:true}).isDisabled(),true);
  passed('Exclusão bloqueada para turma com aulas e botão da própria conta desabilitado');

  const catalogContext=await browser.newContext({locale:'pt-BR',timezoneId:'America/Sao_Paulo',extraHTTPHeaders:{'X-Forwarded-For':'192.0.2.4'}});const catalogPage=await catalogContext.newPage();catalogPage.on('pageerror',e=>errors.push(e.message));await login(catalogPage,g.users.ADMIN);
  const courseTag=randomUUID(),courseName='000 Curso integrado '+courseTag,unitCodes=['UC1-'+courseTag,'UC2-'+courseTag,'UC3-'+courseTag];
  await catalogPage.goto(base+'/cursos');await catalogPage.getByRole('button',{name:'Cadastrar curso',exact:true}).click();await catalogPage.getByRole('button',{name:'Cadastrar nova UC',exact:true}).click();await catalogPage.locator('#new-unit-code-0').fill('DESCARTAR-'+courseTag);await catalogPage.getByRole('dialog').getByRole('button',{name:'Cancelar',exact:true}).click();assert.equal(await db.curricularUnit.findUnique({where:{code:'DESCARTAR-'+courseTag.toUpperCase()}}),null);
  await catalogPage.getByRole('button',{name:'Cadastrar curso',exact:true}).click();await catalogPage.locator('#academic-name').fill(courseName);await catalogPage.locator('#academic-code').fill('CURSO-'+courseTag);await catalogPage.locator('#academic-workload').fill('10');
  for(let i=0;i<2;i++){await catalogPage.getByRole('button',{name:'Cadastrar nova UC',exact:true}).click();await catalogPage.locator('#new-unit-code-'+i).fill(unitCodes[i]);await catalogPage.locator('#new-unit-name-'+i).fill('UC integrada '+(i+1)+' '+courseTag);await catalogPage.locator('#new-unit-hours-'+i).fill(String(i+2));}
  await catalogPage.getByRole('dialog').getByRole('button',{name:'Cadastrar',exact:true}).click();await catalogPage.getByRole('dialog').waitFor({state:'hidden'});
  const integrated=await db.course.findUniqueOrThrow({where:{code:('CURSO-'+courseTag).toUpperCase()},include:{units:true}});assert.equal(integrated.units.length,2);
  await catalogPage.locator('#catalog-search').fill(courseName);await catalogPage.getByRole('button',{name:'Buscar',exact:true}).click();await catalogPage.getByRole('button',{name:'Editar '+courseName,exact:true}).click();await catalogPage.getByRole('button',{name:'Cadastrar nova UC',exact:true}).click();await catalogPage.locator('#new-unit-code-0').fill(unitCodes[2]);await catalogPage.locator('#new-unit-name-0').fill('UC integrada 3 '+courseTag);await catalogPage.locator('#new-unit-hours-0').fill('1');await catalogPage.getByRole('button',{name:'Salvar alterações',exact:true}).click();await catalogPage.getByRole('dialog').waitFor({state:'hidden'});assert.equal(await db.courseCurricularUnit.count({where:{courseId:integrated.id}}),3);
  passed('Curso: cancelar descarta novas UCs; cadastrar/editar salva UCs e vínculos juntos');
  await catalogPage.goto(base+'/unidades-curriculares');await catalogPage.locator('#catalog-course option[value="'+integrated.id+'"]').waitFor({state:'attached'});await catalogPage.locator('#catalog-course').selectOption(integrated.id);
  await catalogPage.locator('.course-group-heading').filter({hasText:courseName}).waitFor();for(let i=0;i<3;i++)await catalogPage.getByRole('cell',{name:unitCodes[i].toUpperCase(),exact:false}).first().waitFor();
  const unlinked=await db.curricularUnit.create({data:{code:randomUUID(),name:'UC isolada '+courseTag,workloadMinutes:60}});
  await catalogPage.locator('#catalog-course').selectOption('unlinked');await catalogPage.locator('#catalog-search').fill(unlinked.name);await catalogPage.getByRole('button',{name:'Buscar',exact:true}).click();await catalogPage.locator('.course-group-heading').filter({hasText:'UCs sem curso'}).waitFor();await catalogPage.getByRole('cell',{name:unlinked.name,exact:false}).first().waitFor();
  await catalogPage.setViewportSize({width:390,height:844});assert.equal(await catalogPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await catalogPage.screenshot({path:path.join(out,'units-by-course-mobile.png'),fullPage:true});
  passed('UCs: grupos por curso, filtro de curso e sem vínculo, sem overflow no celular');

  const operationsContext=await browser.newContext({locale:'pt-BR',timezoneId:'America/Sao_Paulo',extraHTTPHeaders:{'X-Forwarded-For':'192.0.2.5'}});const ops=await operationsContext.newPage();ops.on('pageerror',e=>errors.push(e.message));await login(ops,g.users.ADMIN);
  const importCode='IMP-'+randomUUID();await ops.goto(base+'/importar');await ops.locator('#import-kind').selectOption('curricular-units');await ops.locator('#import-source').fill(`code;name;workloadHours\n${importCode};UC importada pelo navegador;2`);await ops.getByRole('button',{name:'Gerar prévia da importação',exact:true}).click();await ops.getByRole('heading',{name:'Revisar 1 registros'}).waitFor();assert.equal(await db.curricularUnit.findUnique({where:{code:importCode.toUpperCase()}}),null);await ops.getByRole('button',{name:'Confirmar importação de 1 registros',exact:true}).click();await ops.getByText('Importação concluída integralmente.',{exact:true}).waitFor();assert(await db.curricularUnit.findUnique({where:{code:importCode.toUpperCase()}}));passed('Importação: prévia não grava, confirmação cria UC com dados reais');
  const roomCode='ROOM-'+randomUUID();await ops.locator('#import-kind').selectOption('rooms');await ops.locator('#import-source').fill(`Nome;Identificação;Tipo;Capacidade;Recursos\n${g.room.name};${roomCode};Laboratório;24;Projetor|Computador`);await ops.getByRole('button',{name:'Gerar prévia da importação',exact:true}).click();await ops.getByText('Possível duplicidade: já existe cadastro com esse nome e outro código/identificação. Confira no cadastro.',{exact:true}).waitFor();await ops.getByRole('button',{name:'Confirmar importação de 1 registros',exact:true}).click();await ops.getByText('Importação concluída integralmente.',{exact:true}).waitFor();assert(await db.room.findUnique({where:{identification:roomCode.toUpperCase()}}));passed('Importação de laboratório: alerta de possível duplicidade e confirmação');
  const classCode='CLASS-'+randomUUID(),course=await db.course.findUniqueOrThrow({where:{id:g.group.courseId}});await ops.locator('#import-kind').selectOption('classes');await ops.locator('#import-source').fill(`Código;Nome;Código do curso;Data inicial;Data final;Turno;Dias da semana;Horário inicial;Horário final;Identificação da sala\n${classCode};Turma importada navegador;${course.code};01/06/2096;30/06/2096;Manhã;Seg|Qua;08:00;12:00;${roomCode}`);await ops.getByRole('button',{name:'Gerar prévia da importação',exact:true}).click();await ops.getByRole('heading',{name:'Revisar 1 registros'}).waitFor();await ops.getByRole('button',{name:'Confirmar importação de 1 registros',exact:true}).click();await ops.getByText('Importação concluída integralmente.',{exact:true}).waitFor();assert(await db.class.findUnique({where:{code:classCode.toUpperCase()}}));passed('Importação de turma: curso/sala por código, dias e horários');
  await ops.goto(base+'/auditoria');await ops.getByLabel('Ação',{exact:true}).locator('option[value="IMPORT_COMPLETED"]').waitFor({state:'attached'});await ops.getByLabel('Ação',{exact:true}).selectOption('IMPORT_COMPLETED');await ops.getByRole('cell',{name:'IMPORT_COMPLETED',exact:true}).first().waitFor();assert.equal(await ops.getByText('SEGREDO_NAO_MOSTRAR',{exact:true}).count(),0);passed('Auditoria: filtros de ação e eventos reais sem detalhes sensíveis');
  await ops.goto(base+'/backups');await ops.getByRole('heading',{name:'Backups e recuperação',exact:true}).waitFor();await ops.getByText('Falha fictícia de backup',{exact:true}).waitFor();assert.equal(await ops.getByRole('button',{name:'Executar backup agora',exact:true}).isDisabled(),true);passed('Backups: falha visível e controle manual desabilitado sem agente configurado');
  const extraTag=randomUUID(),extraUnit=await db.curricularUnit.create({data:{code:extraTag.toUpperCase(),name:'Segunda UC do plano pelo navegador',workloadMinutes:120}});await db.course.update({where:{id:g.group.courseId},data:{workloadMinutes:720}});await db.courseCurricularUnit.create({data:{courseId:g.group.courseId,curricularUnitId:extraUnit.id,executionOrder:2}});await db.instructorQualification.create({data:{instructorId:g.instructor.id,curricularUnitId:extraUnit.id}});await db.classCurricularUnit.create({data:{classId:g.group.id,curricularUnitId:extraUnit.id,instructorId:g.instructor.id,workloadMinutes:120}});
  await ops.goto(base+'/calendario?data=2096-06-04');await ops.getByRole('button',{name:'Planejar UCs',exact:true}).click();await ops.locator('#batch-class').selectOption(g.group.id);await ops.locator('#batch-rooms').selectOption([g.room.id]);const planningDialog=ops.getByRole('dialog');await planningDialog.getByLabel('De',{exact:true}).fill('2096-06-01');await planningDialog.getByLabel('Até',{exact:true}).fill('2096-06-30');await planningDialog.getByLabel('Duração máxima por aula (min)',{exact:true}).fill('60');await planningDialog.getByLabel('Início da janela',{exact:true}).fill('08:00');await planningDialog.getByLabel('Fim da janela',{exact:true}).fill('09:00');await ops.getByRole('button',{name:'Gerar prévia do planejamento',exact:true}).click();await planningDialog.getByText('A duração não cabe na janela diária da turma e da busca.',{exact:false}).first().waitFor();assert(await planningDialog.getByRole('button',{name:'Salvar plano em rascunho',exact:true}).isDisabled());passed('Planejamento incompleto explica janela incompatível e sugere ajustes');await planningDialog.getByLabel('Fim da janela',{exact:true}).fill('22:00');const beforeBatch=await db.lesson.count({where:{classId:g.group.id}});await ops.getByRole('button',{name:'Gerar prévia do planejamento',exact:true}).click();await ops.getByRole('heading',{name:'Revisar plano das UCs',exact:true}).waitFor();assert.equal(await db.lesson.count({where:{classId:g.group.id}}),beforeBatch);await ops.getByRole('button',{name:'Salvar plano em rascunho',exact:true}).click();await planningDialog.waitFor({state:'hidden'});assert((await db.lesson.count({where:{classId:g.group.id}}))>beforeBatch);assert((await db.lesson.count({where:{classId:g.group.id,assignment:{curricularUnitId:extraUnit.id}}}))>0);passed('Planejamento: revisa várias UCs e confirma o saldo ordenado da turma');
  await operationsContext.setExtraHTTPHeaders({'X-Forwarded-For':'192.0.2.7'});await ops.goto(base+'/calendario?data=2096-06-04');await ops.locator('#calendar-class').selectOption(g.group.id);await ops.locator('#calendar-colors').selectOption('class');
  const source=ops.locator('.fc-event').filter({hasText:g.group.code}).first();await source.waitFor();const lessonBefore=await db.lesson.findFirstOrThrow({where:{classId:g.group.id,status:'PUBLISHED'},orderBy:{startsAt:'asc'}});
  async function dragOneHour(){await source.scrollIntoViewIfNeeded();const sourceBox=await source.boundingBox(),slot13=await ops.locator('[data-time="13:00:00"]').first().boundingBox(),slot14=await ops.locator('[data-time="14:00:00"]').first().boundingBox();assert(sourceBox&&slot13&&slot14);const x=sourceBox.x+sourceBox.width/2,y=sourceBox.y+12;await ops.mouse.move(x,y);await ops.mouse.down();await ops.mouse.move(x+2,y+5,{steps:3});await ops.mouse.move(x,y+(slot14.y-slot13.y),{steps:15});await ops.mouse.up();}
  await dragOneHour();await ops.getByRole('heading',{name:'Confirmar mudança no calendário',exact:true}).waitFor();await ops.getByRole('dialog').getByRole('button',{name:'Cancelar',exact:true}).click();assert.equal((await db.lesson.findUniqueOrThrow({where:{id:lessonBefore.id}})).rescheduleCount,0);await dragOneHour();await ops.getByRole('heading',{name:'Confirmar mudança no calendário',exact:true}).waitFor();await ops.locator('#drag-reason').fill('Ajuste fictício pelo calendário');await ops.getByRole('button',{name:'Confirmar mudança',exact:true}).click();await ops.getByRole('dialog').waitFor({state:'hidden'});assert.equal((await db.lesson.findUniqueOrThrow({where:{id:lessonBefore.id}})).rescheduleCount,1);passed('Calendário: arrastar pede motivo; cancelar preserva e confirmar registra histórico');
  await ops.goto(base+'/primeiro-acesso');await ops.getByText('A instalação já possui usuários.',{exact:false}).waitFor();assert.equal(await ops.getByRole('button',{name:'Criar administrador',exact:true}).count(),0);passed('Primeiro acesso não permite recriar administrador em instalação existente');
  await ops.setViewportSize({width:390,height:844});await ops.goto(base+'/auditoria');await ops.getByRole('button',{name:'Abrir menu',exact:true}).waitFor();await ops.getByRole('button',{name:'Abrir menu',exact:true}).click();await ops.getByRole('navigation').getByRole('link',{name:'Backups',exact:true}).waitFor();await ops.getByRole('navigation').getByRole('link',{name:'Backups',exact:true}).click();await ops.getByRole('heading',{name:'Backups e recuperação',exact:true}).waitFor();assert.equal(await ops.getByRole('button',{name:'Abrir menu',exact:true}).getAttribute('aria-expanded'),'false');assert.equal(await ops.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);await ops.screenshot({path:path.join(out,'operations-mobile.png'),fullPage:true});passed('Celular: menu recolhível, navegação e cartões responsivos');

  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2));
 } catch(cause){
  if(browser){const pages=browser.contexts().flatMap(context=>context.pages());try{await pages[pages.length-1]?.screenshot({path:path.join(out,'failure.png'),fullPage:true});}catch{}}throw cause;
 } finally {
  if(browser)await browser.close();await Promise.all(processes.map(child=>new Promise(resolve=>{if(child.exitCode!==null){resolve();return;}child.once('exit',resolve);child.kill();setTimeout(resolve,3000);})));
  if(userIds.length)await db.user.updateMany({where:{id:{in:userIds}},data:{active:false,tokenVersion:{increment:1}}});await db.$disconnect();
  if(databaseCreated)await sourceDb.$executeRawUnsafe('DROP DATABASE '+browserDatabase);await sourceDb.$disconnect();
 }
})().catch(error=>{console.error(error);process.exitCode=1;});

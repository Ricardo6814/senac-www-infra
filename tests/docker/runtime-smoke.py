#!/usr/bin/env python3
"""Teste real pelo Nginx; somente localhost e dados fictícios num Compose descartável."""
import argparse,http.cookiejar,json,time,uuid,urllib.request,urllib.error,urllib.parse
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--verify-only',action='store_true');parser.add_argument('--skip-backup',action='store_true',help='Somente depuração local do harness; a CI usa o teste completo.');args=parser.parse_args()
origin='http://localhost:3300';base=origin+'/api/v1';out=Path('test-results/docker');out.mkdir(parents=True,exist_ok=True)
state_path=out/'runtime-state.json';checks=[]
cookies=http.cookiejar.CookieJar();client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookies))
def call(method,path,data=None,status=200,binary=False,opener=client,headers=None):
 request=urllib.request.Request(base+path,data=None if data is None else json.dumps(data).encode(),method=method,headers={'Origin':origin,'Content-Type':'application/json',**(headers or {})})
 try:
  with opener.open(request,timeout=90) as response:code=response.status;raw=response.read();response_headers=response.headers
 except urllib.error.HTTPError as error:code=error.code;raw=error.read();response_headers=error.headers
 assert response_headers.get_all('Cache-Control')==['no-store'],(path,'cache da API')
 assert len(response_headers.get_all('Content-Security-Policy') or [])==1,(path,'CSP duplicada/ausente')
 assert response_headers.get_all('X-Frame-Options')==['SAMEORIGIN'],(path,'enquadramento da API')
 assert code==status,f'{method} {path}: HTTP {code}, esperado {status}; {raw[:350]!r}'
 return raw if binary else (json.loads(raw) if raw else None)
def passed(name):checks.append(name);print('OK:',name,flush=True)
def ready():
 for _ in range(120):
  try:
   if call('GET','/health/ready'):return
  except Exception:pass
  time.sleep(1)
 raise AssertionError('API não ficou pronta pelo Nginx.')
def verify(state):
 if state.get('inlineClassId'):
  inline=call('GET','/classes/'+state['inlineClassId'])['item'];assert len(inline['units'])==2 and len({row['instructorId'] for row in inline['units']})==1 and sorted(row['workloadMinutes'] for row in inline['units'])==[90,210]
  passed('Instrutor e UCs criados dentro da turma preservados após a inicialização')
 if state.get('setupClassIds'):
  for class_id in state['setupClassIds']:
   group=call('GET','/classes/'+class_id)['item'];assert group['courseId']==state['setupCourseId'] and group['units'][0]['workloadMinutes']==210
  passed('Curso com instrutor e duas turmas mantém vínculos e cargas após a inicialização')
 rows=call('GET','/workload?classId='+state['classId'])['items'];row=next(row for row in rows if row['id']==state['assignmentId'])
 assert row['expectedMinutes']==21600 and row['plannedMinutes']==21600 and row['unallocatedMinutes']==0
 passed('360 h e 120 aulas preservadas após recriar os containers' if args.verify_only else 'Resumo de 360 h alocadas confere com as 120 aulas')
def backup_wait(field=None):
 for _ in range(90):
  data=call('GET','/operations/backups');state=data.get('state',{})
  if not state.get('running') and not state.get('lastError') and data.get('files') and (field is None or state.get(field)):return data
  time.sleep(1)
 raise AssertionError('Backup não concluiu com sucesso.')
ready();call('POST','/auth/login',{'email':'runtime@example.invalid','password':'Runtime-test-only-2026!'})
assert any(c.name=='senac_session' and 'HttpOnly' in c._rest for c in cookies)
passed('Login real e cookie HttpOnly através do Nginx')
if args.verify_only:
 verify(json.loads(state_path.read_text()))
else:
 tag=uuid.uuid4().hex[:10]
 with client.open(origin,timeout=30) as response:assert response.status==200 and b'<html' in response.read().lower()
 passed('Frontend de produção servido pelo Nginx')
 call('GET','/users',status=401,opener=urllib.request.build_opener())
 user=call('POST','/users',{'name':'Docente runtime '+tag,'email':tag+'@example.invalid','password':'Runtime-test-only-2026!','role':'INSTRUCTOR'},201)['user']
 instructor=call('POST','/instructors',{'name':'Instrutor runtime '+tag,'email':'docente-'+tag+'@example.invalid','expertise':'Validação','userId':user['id'],'qualifiedUnitIds':[]},201)['item']
 course=call('POST','/courses',{'code':'C-'+tag,'name':'Curso runtime '+tag,'modality':'Presencial','workloadMinutes':24000,'units':[]},201)['item']
 room=call('POST','/rooms',{'name':'Sala runtime '+tag,'identification':'S-'+tag,'type':'CLASSROOM','capacity':20,'resources':[]},201)['item']
 group=call('POST','/classes',{'code':'T-'+tag,'name':'Turma runtime '+tag,'courseId':course['id'],'startDate':'2095-01-01','endDate':'2095-12-31','shift':'Personalizado','weekdays':list(range(1,6)),'defaultStartMinute':1140,'defaultEndMinute':1320,'roomId':room['id'],'newUnits':[{'code':'UC-'+tag,'name':'UC runtime '+tag,'workloadMinutes':21600,'instructorId':instructor['id'],'qualifyInstructor':True}]},201)['item']
 assignment=group['units'][0];unit_id=assignment['curricularUnitId'];assert assignment['workloadMinutes']==21600
 passed('Curso, sala, instrutor, turma, nova UC e habilitação persistidos por HTTP')
 setup_teacher={'key':'teacher','newInstructor':{'name':'Docente pacote '+tag,'email':'pacote-'+tag+'@example.invalid','expertise':'Informática'},'unitOrders':[1],'confirmQualifications':True}
 setup_group={'name':'Técnico de Informática '+tag,'startDate':'2095-01-01','endDate':'2095-12-31','shift':'Matutino','weekdays':[1,3],'defaultStartMinute':435,'defaultEndMinute':645,'units':[{'unitOrder':1,'instructorKey':'teacher'}]}
 package=call('POST','/courses',{'code':'PAC-'+tag,'name':'Curso pacote '+tag,'modality':'Presencial','workloadMinutes':1200,'newUnits':[{'code':'PAC-UC-'+tag,'name':'UC pacote '+tag,'workloadMinutes':210,'executionOrder':1}],'setup':{'instructors':[setup_teacher],'classes':[{**setup_group,'code':'PAC-A-'+tag},{**setup_group,'code':'PAC-B-'+tag}]}},201)['item']
 assert len(package['setupResult']['instructorIds'])==1 and len(package['setupResult']['classIds'])==2
 qualified=call('GET','/instructors/'+package['setupResult']['instructorIds'][0])['item'];assert qualified['qualifiedUnitIds']==[package['units'][0]['curricularUnitId']]
 passed('Cadastro único do curso persiste UC, docente, habilitação e duas turmas com matrículas distintas')
 inline_group=call('POST','/classes',{'code':'DOC-T-'+tag,'name':'Turma com instrutor novo '+tag,'courseId':course['id'],'startDate':'2095-01-01','endDate':'2095-12-31','shift':'Matutino','weekdays':[1,3],'defaultStartMinute':435,'defaultEndMinute':645,'newInstructors':[{'key':'draft','name':'Instrutor na turma '+tag,'email':'turma-'+tag+'@example.invalid','expertise':'Informática'}],'newInstructorAssignments':[{'curricularUnitId':unit_id,'newInstructorKey':'draft','workloadMinutes':90,'qualifyInstructor':True}],'newUnits':[{'code':'DOC-UC-'+tag,'name':'UC na turma '+tag,'workloadMinutes':210,'newInstructorKey':'draft','qualifyInstructor':True}]},201)['item']
 assert len(inline_group['units'])==2 and len({row['instructorId'] for row in inline_group['units']})==1
 passed('Tela de turmas pode persistir novo instrutor com UC existente e nova UC na mesma transação HTTP')
 call('POST','/curricular-units',{'code':'D-'+tag,'name':'  UC   RUNTIME '+tag.upper()+'  ','workloadMinutes':21600},409)
 passed('UC equivalente recusada por caixa e espaços sem duplicar cadastro')
 call('PUT','/instructors/'+instructor['id']+'/availability',{'periods':[{'weekday':day,'startMinute':0,'endMinute':1440} for day in range(1,6)]})
 plan_input={'assignmentId':assignment['id'],'roomId':room['id'],'startsOn':'2095-01-01','endsOn':'2095-12-31','weekdays':list(range(1,6)),'startMinute':1140,'endMinute':1320,'targetMinutes':21600}
 call('POST','/lessons/series/preview',{**plan_input,'assignmentId':''},422)
 preview=call('POST','/lessons/series/preview',plan_input);assert preview['canConfirm'] and len(preview['occurrences'])==120 and preview['proposedMinutes']==21600
 assert all(__import__('datetime').date.fromisoformat(item['date']).weekday()<5 for item in preview['occurrences'])
 result=call('POST','/lessons/series/confirm',{'planToken':preview['planToken'],'status':'PUBLISHED'},201);assert result['count']==120 and result['totalMinutes']==21600
 call('POST','/lessons/series/confirm',{'planToken':preview['planToken'],'status':'PUBLISHED'},409)
 passed('120 aulas de 3h gravadas atomicamente; confirmação repetida recusada')
 query=urllib.parse.urlencode({'start':'2095-01-01T00:00:00-03:00','end':'2095-04-01T00:00:00-03:00','classId':group['id'],'curricularUnitId':unit_id,'shift':'Personalizado','pageSize':100})
 expected_quarter=sum(item['date']<'2095-04-01' for item in preview['occurrences'])
 assert expected_quarter>0 and call('GET','/lessons?'+query)['total']==expected_quarter
 assert call('GET','/lessons?'+query.replace('Personalizado','Matutino'))['total']==0
 passed('Filtros de UC e turno aplicados pela API sem ampliar o resultado')
 call('PATCH','/classes/'+group['id'],{'defaultStartMinute':480,'defaultEndMinute':720},409)
 preserved=call('GET','/classes/'+group['id'])['item'];assert preserved['defaultStartMinute']==1140
 call('POST','/lessons',{'assignmentId':assignment['id'],'roomId':room['id'],'startsAt':preview['occurrences'][0]['startsAt'],'endsAt':preview['occurrences'][0]['endsAt'],'status':'DRAFT'},409)
 passed('Conflito e alteração de janela incompatível recusados com dados preservados')
 state={'classId':group['id'],'assignmentId':assignment['id'],'curricularUnitId':unit_id,'setupCourseId':package['id'],'setupClassIds':package['setupResult']['classIds'],'inlineClassId':inline_group['id']};state_path.write_text(json.dumps(state))
 verify(state)
 native=urllib.request.build_opener();token=call('POST','/auth/mobile/login',{'email':tag+'@example.invalid','password':'Runtime-test-only-2026!'},opener=native)['token']
 auth={'Authorization':'Bearer '+token}
 me=call('GET','/auth/me',opener=native,headers=auth);assert me['user']['role']=='INSTRUCTOR'
 call('GET','/users',status=403,opener=native,headers=auth)
 passed('Autenticação nativa e permissões de instrutor validadas no runtime')
 pdf=call('GET','/reports/export/pdf?'+urllib.parse.urlencode({'type':'planning','startsOn':'2095-01-01','endsOn':'2095-01-31','classId':group['id']}),binary=True);assert pdf.startswith(b'%PDF-')
 passed('PDF real gerado pela imagem de produção')
 if not args.skip_backup:
  backup_wait()
  call('POST','/operations/backups/run',{},202)
  backups=backup_wait();filename=backups['files'][0]['name']
  dump=call('GET','/operations/backups/'+filename+'/download',binary=True);assert dump.startswith(b'PGDMP')
  call('POST','/operations/backups/verify',{'filename':filename},202)
  verified=backup_wait('lastVerificationAt');assert verified['state']['restoredTables']>=20
  passed('Backup custom baixado e restaurado em banco isolado pelo agente')
result={'passed':True,'verifyOnly':args.verify_only,'backupSkipped':args.skip_backup,'checks':checks,'origin':origin,'data':'exclusivamente fictícios'}
(out/('verify-result.json' if args.verify_only else 'runtime-result.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('APROVADO:',len(checks),'verificações de runtime',flush=True)

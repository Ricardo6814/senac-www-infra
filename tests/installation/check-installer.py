"""Executa o assistente real em PowerShell com Docker simulado. Não testa Docker Desktop."""
import json, os, shutil, subprocess, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
PWSH=os.environ.get('PWSH_BIN','pwsh')
with tempfile.TemporaryDirectory(prefix='senac-installer-') as temporary:
    base=Path(temporary);bin_dir=base/'bin';bin_dir.mkdir()
    docker=bin_dir/'docker'
    docker.write_text('''#!/usr/bin/env python3
import os,sys,json
from pathlib import Path
a=sys.argv[1:];mode=os.environ.get('FAKE_DOCKER_MODE','ok')
with open(os.environ['FAKE_DOCKER_LOG'],'a') as log:log.write(json.dumps(a)+'\\n')
if a[0]=='info':
 if mode=='engine-failed':print('Docker engine error 500');sys.exit(1)
 print('29.0.0')
elif a[:2]==['volume','ls']:
 if mode=='existing-volume':print('existing-volume')
elif a[0]=='inspect':print('healthy')
elif a[0]=='compose' and 'ps' in a:
 if '-a' not in a:print('fake-'+a[-1])
elif a[0]=='compose':
 if 'config' in a or 'exec' in a or 'up' in a:assert 'POSTGRES_PASSWORD' not in os.environ
 if 'exec' in a and mode=='backup-failed':sys.exit(1)
 if 'config' in a and mode=='config-failed':sys.exit(1)
''');docker.chmod(0o755)
    results=[]
    def scenario(name,arguments,mode='ok',existing=False,custom_path=False):
        project=base/name;(project/'scripts').mkdir(parents=True)
        shutil.copy(ROOT/'scripts/install.ps1',project/'scripts/install.ps1')
        shutil.copy(ROOT/'scripts/windows-docker.ps1',project/'scripts/windows-docker.ps1')
        shutil.copy(ROOT/'.env.example',project/'.env.example')
        if existing:
            (project/'.env').write_text('POSTGRES_USER=senac\nPOSTGRES_DB=senac_www\nPOSTGRES_PASSWORD=senha-ficticia-banco-preservada\nJWT_SECRET=segredo-ficticio-jwt-preservado-com-trinta-dois\nAPP_ORIGIN=http://localhost:3000\nBACKUP_DIR=./backups\n')
        if existing and mode=='model-password':
            envfile=project/'.env';envfile.write_text(envfile.read_text().replace('senha-ficticia-banco-preservada','troque_por_uma_senha_longa').replace('segredo-ficticio-jwt-preservado-com-trinta-dois','troque_por_um_segredo_aleatorio_com_64_caracteres'))
        if name=='push-profile':
            envfile=project/'.env';envfile.write_text(envfile.read_text()+'PUSH_ENABLED=true\n')
        if name=='https':
            (project/'tls').mkdir();(project/'tls/certificate.pem').write_text('certificado ficticio');(project/'tls/key.pem').write_text('chave ficticia sem uso')
            envfile=project/'.env';envfile.write_text(envfile.read_text().replace('APP_ORIGIN=http://localhost:3000','APP_ORIGIN=https://localhost:3443')+'TLS_DIR='+str(project/'tls')+'\n')
        log=project/'commands.jsonl'
        if custom_path:
            custom=project/'Docker em outro disco/resources/bin/docker.exe';custom.parent.mkdir(parents=True)
            shutil.copy(docker,custom);custom.chmod(0o755)
            arguments=[*arguments,'-DockerPath',str(custom)]
        env={**os.environ,'PATH':str(bin_dir)+os.pathsep+os.environ['PATH'],'FAKE_DOCKER_MODE':mode,'FAKE_DOCKER_LOG':str(log),'POSTGRES_PASSWORD':'senha-ficticia-do-shell-nao-usar','XDG_CONFIG_HOME':str(base/'config'),'XDG_CACHE_HOME':str(base/'cache'),'XDG_DATA_HOME':str(base/'data'),'POWERSHELL_TELEMETRY_OPTOUT':'1'}
        result=subprocess.run([PWSH,'-NoProfile','-File',str(project/'scripts/install.ps1'),'-NoBrowser',*arguments],env=env,capture_output=True,text=True,timeout=30)
        commands=[json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
        assert not any(any(value in ['down','prune','rm','--volumes'] for value in command) for command in commands)
        return project,result,commands
    project,result,commands=scenario('check',['-CheckOnly']);assert result.returncode==0,result.stderr;assert not(project/'.env').exists();results.append('diagnostico sem alterar configuracao')
    project,result,commands=scenario('fresh',[]);assert result.returncode==0,result.stderr
    settings=dict(line.split('=',1) for line in (project/'.env').read_text().splitlines() if '=' in line and not line.startswith('#'))
    for key in ['JWT_SECRET','POSTGRES_PASSWORD','SETUP_TOKEN','BACKUP_AGENT_TOKEN']:assert len(settings[key])>=32 and 'troque_por' not in settings[key]
    assert settings['POSTGRES_PASSWORD'] in settings['DATABASE_URL'];results.append('primeira instalacao gera segredos e aguarda quatro servicos')
    project,result,commands=scenario('update',['-Update'],existing=True);assert result.returncode==0,result.stderr;assert 'POSTGRES_PASSWORD=senha-ficticia-banco-preservada' in (project/'.env').read_text()
    backup=next(i for i,c in enumerate(commands) if 'exec' in c);up=next(i for i,c in enumerate(commands) if 'up' in c);assert backup<up;results.append('atualizacao preserva senha e faz backup antes de subir')
    project,result,commands=scenario('update-model',['-Update'],mode='model-password',existing=True)
    assert result.returncode==0,result.stderr
    assert 'POSTGRES_PASSWORD=troque_por_uma_senha_longa' in (project/'.env').read_text()
    assert 'JWT_SECRET=troque_por_um_segredo_aleatorio_com_64_caracteres' not in (project/'.env').read_text()
    results.append('senha existente preservada sem redefinir usuarios')
    project,result,commands=scenario('backup-failed',['-Update'],mode='backup-failed',existing=True);assert result.returncode!=0;assert not any('up' in c for c in commands);assert 'SETUP_TOKEN=' not in (project/'.env').read_text();assert not(project/'.env.install.tmp').exists(),result.stderr;results.append('falha de backup impede atualizacao e preserva .env original')
    project,result,commands=scenario('engine-failed',[],mode='engine-failed');assert result.returncode!=0;assert not(project/'.env').exists();results.append('motor indisponivel impede mudancas')
    project,result,commands=scenario('existing-volume',[],mode='existing-volume');assert result.returncode!=0;assert not(project/'.env').exists();results.append('volume existente impede troca de senha modelo sem gravar .env')
    project,result,commands=scenario('https',['-Https'],existing=True);assert result.returncode==0,result.stderr;assert any('docker-compose.https.yml'in c for c in commands);results.append('perfil HTTPS preserva override')
    project,result,commands=scenario('invalid-https',['-Https'],existing=True);assert result.returncode!=0;assert not any('up' in c for c in commands);results.append('HTTPS exige origem e certificados configurados')
    project,result,commands=scenario('custom-path',[],custom_path=True);assert result.returncode==0,result.stderr;assert 'Docker em outro disco' in result.stdout;results.append('executavel em pasta personalizada com espacos')
    project,result,commands=scenario('missing-update',['-Update']);assert result.returncode!=0;assert not(project/'.env').exists();results.append('atualizacao exige configuracao original')
    project,result,commands=scenario('config-failed',[],mode='config-failed');assert result.returncode!=0;assert not(project/'.env').exists();assert not(project/'.env.install.tmp').exists();assert not any('up' in c for c in commands);results.append('configuracao invalida nao grava .env nem sobe servicos')
    project,result,commands=scenario('readonly-install',['-CheckOnly','-InstallDocker']);assert result.returncode!=0;assert not commands;assert not(project/'.env').exists();results.append('diagnostico recusa instalar programas')
    project,result,commands=scenario('invalid-path',['-DockerPath',str(base/'inexistente/docker.exe')]);assert result.returncode!=0;assert not commands;results.append('caminho inexistente retorna orientacao clara')
    project,result,commands=scenario('push-profile',['-Update'],existing=True);assert result.returncode==0,result.stderr;assert any('docker-compose.push.yml' in c for c in commands);results.append('push opcional ativa override com rede de saida')
    print(json.dumps({'passed':len(results),'scenarios':results,'engine':'PowerShell + Docker simulado'},ensure_ascii=False))

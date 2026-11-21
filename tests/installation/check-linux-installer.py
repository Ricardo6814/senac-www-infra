"""Exercita o assistente Bash/Python real com Docker simulado, sem alterar o host."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]

with tempfile.TemporaryDirectory(prefix='senac-linux-installer-') as temporary:
    base = Path(temporary)
    binaries = base / 'bin'
    binaries.mkdir()
    docker = binaries / 'docker'
    docker.write_text('''#!/usr/bin/env python3
import json, os, sys
a = sys.argv[1:]
mode = os.environ.get('FAKE_MODE', '')
with open(os.environ['FAKE_LOG'], 'a') as stream:
 stream.write(json.dumps(a) + '\\n')
if a[0] == 'info':
 if mode == 'engine-failed': sys.exit(1)
 print('29.0.0')
elif a[:2] == ['volume', 'ls'] and mode == 'existing-volume': print('existing-data')
elif a[0] == 'ps' and mode == 'existing-container': print('existing-container')
elif a[0] == 'inspect': print('healthy')
elif a[0] == 'compose':
 if 'ps' in a: print('fake-' + a[-1])
 if 'config' in a and mode == 'invalid-config': sys.exit(1)
 if 'exec' in a and mode == 'backup-failed': sys.exit(1)
 # Environment must not override file configuration.
 assert 'POSTGRES_PASSWORD' not in os.environ
 assert 'COMPOSE_FILE' not in os.environ
''')
    docker.chmod(0o755)
    passed = []

    def scenario(name, arguments=(), mode='', existing=False, extra=''):
        project = base / name
        (project / 'scripts').mkdir(parents=True)
        for filename in ('install.sh', 'install-linux.py', 'update-status.py'):
            shutil.copy(ROOT / 'scripts' / filename, project / 'scripts' / filename)
        shutil.copy(ROOT / 'integration-manifest.json', project / 'integration-manifest.json')
        shutil.copy(ROOT / '.env.example', project / '.env.example')
        if existing:
            text = (ROOT / '.env.example').read_text().replace(
                'POSTGRES_PASSWORD=troque_por_uma_senha_longa',
                'POSTGRES_PASSWORD=senha-ficticia-preservada').replace(
                'JWT_SECRET=troque_por_um_segredo_aleatorio_com_64_caracteres',
                'JWT_SECRET=jwt-ficticio-preservado-com-mais-de-trinta-e-dois')
            (project / '.env').write_text(text + '\n' + extra)
        log = project / 'commands.jsonl'
        environment = {**os.environ, 'PATH': str(binaries) + os.pathsep + os.environ['PATH'],
                       'FAKE_MODE': mode, 'FAKE_LOG': str(log),
                       'POSTGRES_PASSWORD': 'shell-nao-pode-substituir-arquivo',
                       'COMPOSE_FILE': '/arquivo/errado.yml'}
        result = subprocess.run(['bash', str(project / 'scripts/install.sh'), '--no-browser', *arguments],
                                env=environment, text=True, capture_output=True, timeout=15)
        commands = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
        assert not any(arg in ('down', 'prune', 'rm', '--volumes') for cmd in commands for arg in cmd)
        assert not list(project.glob('.env.install-*'))
        return project, result, commands

    project, result, commands = scenario('check', ['--check-only'])
    assert result.returncode == 0, result.stderr
    assert not (project / '.env').exists()
    assert not any('up' in cmd or 'exec' in cmd for cmd in commands)
    passed.append('diagnóstico não altera configuração ou serviços')

    project, result, commands = scenario('fresh')
    assert result.returncode == 0, result.stderr
    content = (project / '.env').read_text()
    settings = dict(line.split('=', 1) for line in content.splitlines() if '=' in line and not line.startswith('#'))
    for key in ('POSTGRES_PASSWORD', 'JWT_SECRET', 'SETUP_TOKEN', 'BACKUP_AGENT_TOKEN'):
        assert len(settings[key]) == 64 and 'troque_por' not in settings[key]
    assert settings['POSTGRES_PASSWORD'] in settings['DATABASE_URL']
    assert (project / '.env').stat().st_mode & 0o777 == 0o600
    assert all(any(service in cmd for cmd in commands) for service in ('postgres', 'api', 'frontend', 'backup'))
    passed.append('instalação gera segredos, protege .env e verifica quatro serviços')

    project, result, commands = scenario('update', ['--update'], existing=True)
    assert result.returncode == 0, result.stderr
    assert 'POSTGRES_PASSWORD=senha-ficticia-preservada' in (project / '.env').read_text()
    assert 'JWT_SECRET=jwt-ficticio-preservado' in (project / '.env').read_text()
    assert next(i for i, cmd in enumerate(commands) if 'exec' in cmd) < next(i for i, cmd in enumerate(commands) if 'up' in cmd)
    passed.append('atualização preserva credenciais e faz backup antes de subir')

    project, result, commands = scenario('backup-failed', ['--update'], mode='backup-failed', existing=True)
    assert result.returncode != 0 and not any('up' in cmd for cmd in commands)
    assert 'SETUP_TOKEN=\n' in (project / '.env').read_text()
    passed.append('backup falho impede atualização e preserva .env original')

    for mode in ('existing-volume', 'existing-container', 'engine-failed', 'invalid-config'):
        project, result, commands = scenario(mode, mode=mode)
        assert result.returncode != 0 and not (project / '.env').exists()
        assert not any('up' in cmd for cmd in commands)
        passed.append(mode + ' impede instalação sem gravar configuração')

    project, result, commands = scenario('missing-update-env', ['--update'])
    assert result.returncode != 0 and not (project / '.env').exists()
    passed.append('atualização exige .env original')

    project, result, commands = scenario('origin', ['--origin', 'http://192.168.1.10:3080'])
    assert result.returncode == 0, result.stderr
    assert 'APP_PORT=3080' in (project / '.env').read_text()
    assert 'APP_ORIGIN=http://192.168.1.10:3080' in (project / '.env').read_text()
    passed.append('origem LAN ajusta porta na instalação nova')

    project, result, commands = scenario('invalid-origin', ['--origin', 'http://localhost:3000/caminho'])
    assert result.returncode != 0 and not (project / '.env').exists()
    passed.append('origem com caminho é recusada')

    project, result, commands = scenario('port-mismatch', ['--update', '--origin', 'http://localhost:3080'], existing=True)
    assert result.returncode != 0 and not any('up' in cmd for cmd in commands)
    passed.append('atualização recusa origem com porta divergente')

    tls = base / 'tls'
    tls.mkdir()
    (tls / 'certificate.pem').write_text('certificado ficticio')
    (tls / 'key.pem').write_text('chave ficticia sem uso')
    project, result, commands = scenario('https', ['--https', '--origin', 'https://localhost:3443'],
                                         existing=True, extra=f'TLS_DIR={tls}\n')
    assert result.returncode == 0, result.stderr
    assert any('docker-compose.https.yml' in cmd for cmd in commands)
    assert 'SESSION_COOKIE_SECURE=true' in (project / '.env').read_text()
    passed.append('HTTPS exige certificado e aplica override e cookie seguro')

    project, result, commands = scenario('missing-tls', ['--origin', 'https://localhost:3443'])
    assert result.returncode != 0 and not (project / '.env').exists()
    passed.append('HTTPS sem certificados é recusado')

    project, result, commands = scenario('never-source', existing=True,
                                         extra='UNUSED=$(touch EXECUTOU)\n')
    assert result.returncode == 0, result.stderr
    assert not (project / 'EXECUTOU').exists()
    assert 'UNUSED=$(touch EXECUTOU)' in (project / '.env').read_text()
    passed.append('conteúdo do .env nunca é executado como shell')

    project, result, commands = scenario('push-profile', ['--update'], existing=True, extra='PUSH_ENABLED=true\n')
    assert result.returncode == 0, result.stderr
    assert any('docker-compose.push.yml' in cmd for cmd in commands)
    passed.append('push opcional ativa rede de saida sem alterar perfil padrao')

    print(json.dumps({'passed': len(passed), 'scenarios': passed,
                      'engine': 'Bash/Python + Docker simulado'}, ensure_ascii=False, indent=2))

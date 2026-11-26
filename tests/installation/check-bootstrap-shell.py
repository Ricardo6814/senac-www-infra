"""Valida o bootstrap sem rede, Docker ou alterações nos componentes reais."""
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as temporary:
    fixture = Path(temporary)
    (fixture / 'scripts').mkdir()
    script = fixture / 'scripts/bootstrap-repositorios.sh'
    shutil.copyfile(root / 'scripts/bootstrap-repositorios.sh', script)
    for module in ['api', 'backend', 'frontend', 'database', 'mobile']:
        (fixture / module / '.git').mkdir(parents=True)
    for file in ['api/package.json', 'backend/package.json', 'frontend/package.json',
                 'database/prisma/schema.prisma', 'mobile/package.json', 'docker/api.Dockerfile']:
        target = fixture / file
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text('{}')
    binary = fixture / 'bin'
    binary.mkdir()
    for name in ['gh', 'git']:
        tool = binary / name
        tool.write_text('#!/bin/sh\necho "Comando externo inesperado" >&2\nexit 99\n')
        tool.chmod(0o755)
    environment = {**os.environ, 'PATH': str(binary) + os.pathsep + os.environ['PATH']}
    for shell in ['bash', 'sh']:
        result = subprocess.run([shell, str(script)], env=environment, text=True, capture_output=True)
        assert result.returncode == 0, (shell, result.stderr)
        assert 'Componentes preparados' in result.stdout, result.stdout
        assert result.stdout.count('Mantendo') == 5
        print('OK:', shell, 'preserva componentes existentes sem rede')
for script in (root / 'scripts').glob('*.sh'):
    assert b'\r' not in script.read_bytes(), script
    subprocess.run(['bash', '-n', str(script)], check=True)
print('OK: scripts sem CRLF e sintaxe Bash válida')
result = subprocess.check_output(['git', 'check-attr', 'eol', '--', 'scripts/bootstrap-repositorios.sh'], cwd=root, text=True)
assert result.strip().endswith(': lf'), result
print('OK: Git exige finais de linha LF')

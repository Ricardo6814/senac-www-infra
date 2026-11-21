#!/usr/bin/env python3
"""Assistente Linux, somente biblioteca padrão. Nunca executa o conteúdo do .env."""
import argparse
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.parse import quote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
MODEL_PASSWORD = 'troque_por_uma_senha_longa'
MODEL_JWT = 'troque_por_um_segredo_aleatorio_com_64_caracteres'


def run(args, environment, capture=False):
    result = subprocess.run(['docker', *args], cwd=ROOT, env=environment,
                            text=True, stdout=subprocess.PIPE if capture else None,
                            stderr=subprocess.PIPE if capture else None)
    if result.returncode:
        # Saída capturada pode conter configuração: não imprimir segredos.
        raise RuntimeError('Docker falhou. Consulte docker compose ps e docker compose logs --tail=50. '
                           'Nenhum volume foi removido.')
    return result.stdout.strip() if capture else ''


def read_settings(text):
    values = {}
    for line in text.splitlines():
        match = re.match(r'^([A-Za-z_][A-Za-z0-9_]*)=(.*)$', line)
        if match:
            value = match[2].strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                value = value[1:-1]
            elif ' #' in value:
                value = value.split(' #', 1)[0].rstrip()
            values[match[1]] = value
    return values


def origin_url(value):
    try:
        parsed = urlsplit(value)
        port = parsed.port
        if (parsed.scheme not in ('http', 'https') or not parsed.hostname
                or parsed.username is not None or parsed.password is not None
                or parsed.path or parsed.query or parsed.fragment
                or re.search(r'\s', value) or value != f'{parsed.scheme}://{parsed.netloc}'
                or (port is not None and not 1 <= port <= 65535)):
            raise ValueError()
        return parsed
    except ValueError:
        raise RuntimeError('A origem deve ser http://ENDERECO:PORTA ou https://ENDERECO:PORTA, '
                           'sem caminho, credenciais ou barra final.') from None


def main():
    parser = argparse.ArgumentParser(description='Instalar/atualizar SENAC WWW no Linux sem Node.js no host.')
    parser.add_argument('--update', action='store_true', help='Backup obrigatório antes da atualização')
    parser.add_argument('--check-only', action='store_true', help='Diagnóstico sem alterar arquivos ou serviços')
    parser.add_argument('--https', action='store_true', help='Exigir origem HTTPS e certificados em TLS_DIR')
    parser.add_argument('--origin', help='Endereço de acesso; exemplo: http://192.168.1.100:3000')
    parser.add_argument('--no-browser', action='store_true', help='Somente mostrar o endereço de acesso')
    args = parser.parse_args()
    if not shutil.which('docker'):
        raise RuntimeError('Docker não encontrado. Instale Docker Engine e Compose v2: '
                           'https://docs.docker.com/engine/install/ (guia: docs/linux.md).')
    env = os.environ.copy()
    # Compose recebe a configuração do arquivo, sem sobrescritas inesperadas do shell.
    original = ROOT / '.env'
    if original.is_symlink():
        raise RuntimeError('.env não pode ser um link simbólico; use um arquivo local protegido.')
    if args.update and not original.is_file():
        raise RuntimeError('Para atualizar, recupere o .env original com a senha do banco.')
    text = original.read_text() if original.exists() else (ROOT / '.env.example').read_text()
    settings = read_settings(text)
    for key in set(settings) | set(read_settings((ROOT / '.env.example').read_text())):
        env.pop(key, None)
    for key in ('COMPOSE_FILE', 'COMPOSE_PROJECT_NAME', 'COMPOSE_PROFILES', 'COMPOSE_ENV_FILES',
                'HTTPS_PORT', 'TLS_DIR', 'APP_BIND_ADDRESS'):
        env.pop(key, None)
    try:
        run(['info', '--format', '{{.ServerVersion}}'], env, capture=True)
    except RuntimeError:
        raise RuntimeError('Docker indisponível ou sem permissão. Verifique sudo systemctl status docker '
                           'e docker info. Para Docker rootful, execute o assistente com sudo se necessário. '
                           'Não redefina o Docker nem apague volumes.') from None
    run(['compose', 'version'], env)
    compose = ['compose', '--project-name', 'senac-www', '--env-file', str(original),
               '-f', 'docker-compose.yml']
    if args.check_only:
        run(['version'], env)
        run(['context', 'ls'], env)
        run(['system', 'df'], env)
        print('Diagnóstico concluído; nenhum arquivo ou serviço foi alterado.')
        return
    import runpy
    versions = runpy.run_path(str(ROOT / 'scripts' / 'update-status.py'))
    report = versions['status']()
    print('Versão instalada:', (report['installed'] or {}).get('revision', 'não registrada'))
    print('Versão local:', report['source'] or 'indisponível')
    print('Versão remota conhecida:', report['available'] or 'execute git fetch origin main para consultar')
    print('[1/4] Validando configuração e preservando credenciais...', flush=True)
    replacements = {}

    def set_value(key, value):
        settings[key] = value
        replacements[key] = value

    password = settings.get('POSTGRES_PASSWORD', '')
    if args.update and not password:
        raise RuntimeError('A atualização precisa da senha original do banco no .env.')
    if args.update and password == MODEL_PASSWORD:
        print('Aviso: senha modelo do banco preservada. Planeje a troca com a TI.')
    if not args.update and password in ('', MODEL_PASSWORD):
        # Sem .env completo, compose ps pode falhar na interpolação. Consultar labels não depende dele.
        containers = run(['ps', '-aq', '--filter', 'label=com.docker.compose.project=senac-www'], env, True)
        volumes = run(['volume', 'ls', '-q', '--filter', 'label=com.docker.compose.project=senac-www'], env, True)
        if containers or volumes:
            raise RuntimeError('Instalação existente detectada. Recupere o .env original e use --update. '
                               'Nenhuma senha foi trocada.')
        password = secrets.token_hex(32)
        set_value('POSTGRES_PASSWORD', password)
        user = settings.get('POSTGRES_USER') or 'senac'
        database = settings.get('POSTGRES_DB') or 'senac_www'
        set_value('DATABASE_URL', f'postgresql://{quote(user, safe="")}:{password}'
                  f'@localhost:5432/{quote(database, safe="")}?schema=public')
    jwt = settings.get('JWT_SECRET', '')
    if len(jwt) < 32 or jwt == MODEL_JWT:
        set_value('JWT_SECRET', secrets.token_hex(32))
        if args.update:
            print('Aviso: segredo JWT ausente/modelo substituído. Usuários precisarão entrar novamente.')
    for key in ('SETUP_TOKEN', 'BACKUP_AGENT_TOKEN'):
        if not 32 <= len(settings.get(key, '')) <= 256:
            set_value(key, secrets.token_hex(32))
    if args.origin:
        origin_url(args.origin)
        set_value('APP_ORIGIN', args.origin)
    origin = settings.get('APP_ORIGIN', 'http://localhost:3000')
    parsed = origin_url(origin)
    use_https = args.https or parsed.scheme == 'https'
    if use_https:
        if parsed.scheme != 'https':
            raise RuntimeError('Para --https, configure APP_ORIGIN ou --origin com https://...')
        directory = Path(settings.get('TLS_DIR') or '__TLS_DIR_NAO_CONFIGURADO__')
        if not directory.is_absolute():
            directory = ROOT / directory
        if not all((directory / name).is_file() for name in ('certificate.pem', 'key.pem')):
            raise RuntimeError('Configure TLS_DIR no .env com certificate.pem e key.pem antes de habilitar HTTPS.')
        compose += ['-f', 'docker-compose.https.yml']
    # Evita URL que aponta para porta diferente da publicada. Não redefine portas em atualizações.
    port_key, default = ('HTTPS_PORT', 3443) if use_https else ('APP_PORT', 3000)
    url_port = parsed.port or (443 if use_https else 80)
    try:
        published_port = int(settings.get(port_key) or default)
    except ValueError:
        raise RuntimeError(f'{port_key} deve ser uma porta numérica válida.') from None
    if args.origin and not args.update:
        set_value(port_key, str(url_port))
    elif published_port != url_port:
        raise RuntimeError(f'A porta de APP_ORIGIN difere de {port_key}. Ajuste o .env antes de continuar.')
    if use_https:
        set_value('SESSION_COOKIE_SECURE', 'true')
    if settings.get('PUSH_ENABLED') == 'true':
        compose += ['-f', 'docker-compose.push.yml']
    # Reescrever somente as configurações geradas/solicitadas; nunca source/eval .env.
    lines, seen = [], set()
    for line in text.splitlines():
        key = line.split('=', 1)[0]
        if key in replacements:
            line = f'{key}={replacements[key]}'
            seen.add(key)
        lines.append(line)
    lines.extend(f'{key}={value}' for key, value in replacements.items() if key not in seen)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode='w', dir=ROOT, prefix='.env.install-', delete=False) as stream:
            temporary = Path(stream.name)
            os.fchmod(stream.fileno(), 0o600)
            if os.geteuid() == 0:
                if original.exists():
                    owner = original.stat()
                    os.fchown(stream.fileno(), owner.st_uid, owner.st_gid)
                elif env.get('SUDO_UID', '').isdigit() and env.get('SUDO_GID', '').isdigit():
                    os.fchown(stream.fileno(), int(env['SUDO_UID']), int(env['SUDO_GID']))
            stream.write('\n'.join(lines) + '\n')
        # Validar configuração antes de substituir o arquivo original.
        candidate = compose.copy()
        candidate[candidate.index('--env-file') + 1] = str(temporary)
        run([*candidate, 'config', '--quiet'], env)
        if args.update:
            print('[2/4] Backup obrigatório antes da atualização...', flush=True)
            run([*compose, 'exec', '-T', 'backup', 'sh', '/usr/local/bin/senac-backup'], env)
        os.replace(temporary, original)
        temporary = None
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)
    print('[3/4] Construindo e iniciando serviços...', flush=True)
    run([*compose, 'up', '-d', '--build'], env)
    print('Aguardando PostgreSQL, API, frontend e backup...', flush=True)
    deadline = time.monotonic() + 240
    while True:
        ready = True
        for service in ('postgres', 'api', 'frontend', 'backup'):
            identifier = run([*compose, 'ps', '-q', service], env, True)
            if not identifier:
                ready = False
                continue
            state = run(['inspect', '--format',
                         '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}',
                         identifier], env, True)
            ready = ready and state == 'healthy'
        if ready:
            break
        if time.monotonic() >= deadline:
            raise RuntimeError('Serviços ainda não saudáveis após 4 minutos. Consulte docker compose ps '
                               'e docker compose logs --tail=50. Dados e volumes preservados.')
        time.sleep(2)
    print('[4/4] Serviços saudáveis. Registrando versão instalada...', flush=True)
    versions['record']()
    target = origin + ('/login' if args.update else '/primeiro-acesso')
    print(f'Sistema disponível: {target}')
    if not args.update:
        print('Código local para o primeiro acesso (não compartilhar): ' + settings['SETUP_TOKEN'])
    print('Contas existentes preservadas; nenhuma senha de administrador foi redefinida.')
    print('Configuração protegida em .env (modo 600). Não compartilhe esse arquivo.')
    if not args.no_browser and os.geteuid() != 0 and (env.get('DISPLAY') or env.get('WAYLAND_DISPLAY')):
        if shutil.which('xdg-open'):
            subprocess.Popen(['xdg-open', target], env=env, stdout=subprocess.DEVNULL,
                             stderr=subprocess.DEVNULL, start_new_session=True)


if __name__ == '__main__':
    try:
        main()
    except (RuntimeError, OSError, UnicodeError) as error:
        print(f'Erro: {error}', file=sys.stderr)
        sys.exit(1)
    except KeyboardInterrupt:
        print('\nInstalação interrompida. Nenhum volume foi removido.', file=sys.stderr)
        sys.exit(130)

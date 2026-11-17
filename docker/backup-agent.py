"""Controle interno de backup; nunca publicar esta porta no host."""
import hmac, json, os, re, shutil, stat, subprocess, threading, time, uuid
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
ROOT = Path(os.environ.get('BACKUP_DIRECTORY', '/backups'))
TOKEN = os.environ.get('BACKUP_AGENT_TOKEN', '')
SCRIPT = os.environ.get('BACKUP_SCRIPT', '/usr/local/bin/senac-backup')
lock = threading.Lock()
state_lock = threading.Lock()
ROOT.mkdir(parents=True, exist_ok=True)
os.umask(0o077)
try:
    state = json.loads((ROOT / '.status.json').read_text())
except (OSError, ValueError):
    state = {}
state['running'] = False

def save(**updates):
    with state_lock:
        state.update(updates)
        tmp = ROOT / '.status.tmp'
        try:
            tmp.write_text(json.dumps(state))
            tmp.replace(ROOT / '.status.json')
        except OSError:
            print('Falha ao persistir estado de backup; consulte o agente.', flush=True)

def open_backup(name):
    if not re.fullmatch(r'senac-[0-9]{8}-[0-9]{6}\.dump', name or ''):
        raise ValueError('Nome inválido')
    fd = os.open(ROOT / name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    if not stat.S_ISREG(os.fstat(fd).st_mode):
        os.close(fd); raise ValueError('Arquivo inválido')
    return os.fdopen(fd, 'rb')

def run(kind='backup', filename=None):
    job = uuid.uuid4().hex
    if not lock.acquire(blocking=False):
        return None
    save(running=True, operation=kind, jobId=job, startedAt=time.time(), lastError=None)
    def work():
        database = 'senac_verify_' + job
        created = False
        try:
            if kind == 'backup':
                subprocess.run(['/bin/sh', SCRIPT], check=True, timeout=1800)
                save(lastSuccessAt=time.time())
            else:
                path = ROOT / filename
                if not re.fullmatch(r'senac-[0-9]{8}-[0-9]{6}\.dump', filename or '') or path.is_symlink() or not path.is_file():
                    raise ValueError('Arquivo inválido')
                subprocess.run(['createdb', database], check=True, timeout=60)
                created = True
                with open_backup(filename) as source:
                    subprocess.run(['pg_restore', '--exit-on-error', '--single-transaction', '--no-owner', '--no-acl', '--dbname', database], stdin=source, check=True, timeout=1800)
                rows = subprocess.check_output(['psql','--dbname',database,'-Atc',"SELECT count(*) FROM pg_tables WHERE schemaname='public'"], timeout=60).decode().strip()
                if not rows.isdigit() or int(rows) < 1:
                    raise ValueError('Banco restaurado vazio')
                save(lastVerificationAt=time.time(), verificationFile=filename, restoredTables=int(rows))
        except Exception:
            save(lastError='A operação falhou. Consulte os logs do serviço de backup.', failedAt=time.time())
        finally:
            if created:
                try:
                    subprocess.run(['dropdb', database], check=True, timeout=60)
                except Exception:
                    save(lastError='Não foi possível remover o banco temporário de verificação. Contate a TI.', temporaryDatabase=database)
            save(running=False, finishedAt=time.time())
            lock.release()
    threading.Thread(target=work, daemon=True).start()
    return job

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass
    def authorized(self):
        if len(TOKEN) < 32 or not hmac.compare_digest(self.headers.get('Authorization', '').encode(), ('Bearer ' + TOKEN).encode()):
            self.send_error(403); return False
        return True
    def do_GET(self):
        if not self.authorized(): return
        if self.path == '/status':
            files = []
            for path in ROOT.glob('senac-*.dump'):
                if re.fullmatch(r'senac-[0-9]{8}-[0-9]{6}\.dump', path.name) and not path.is_symlink() and path.is_file():
                    stat = path.stat()
                    files.append({'name': path.name, 'size': stat.st_size, 'timestamp': stat.st_mtime})
            files.sort(key=lambda row: row['timestamp'], reverse=True)
            allowed = ['running','operation','jobId','startedAt','finishedAt','lastSuccessAt','lastVerificationAt','verificationFile','restoredTables','lastError','failedAt','temporaryDatabase']
            with state_lock:
                safe_state = {key: value for key, value in state.items() if key in allowed}
            body = json.dumps({'state': safe_state, 'files': files[:100], 'total': len(files)}).encode()
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(body); return
        name = self.path.removeprefix('/files/')
        path = ROOT / name
        if not self.path.startswith('/files/') or not re.fullmatch(r'senac-[0-9]{8}-[0-9]{6}\.dump', name) or path.is_symlink() or not path.is_file():
            self.send_error(404); return
        try:
            source = open_backup(name)
        except (OSError, ValueError):
            self.send_error(404); return
        with source:
            self.send_response(200); self.send_header('Content-Type', 'application/octet-stream'); self.send_header('Content-Length', str(os.fstat(source.fileno()).st_size)); self.end_headers()
            shutil.copyfileobj(source, self.wfile)
    def do_POST(self):
        if not self.authorized(): return
        if self.path not in ['/run', '/verify']:
            self.send_error(404); return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length < 0 or length > 1024: raise ValueError()
            body = json.loads(self.rfile.read(length) or b'{}')
            if not isinstance(body, dict): raise ValueError()
            filename = body.get('filename')
            if self.path == '/verify' and (not isinstance(filename, str) or not re.fullmatch(r'senac-[0-9]{8}-[0-9]{6}\.dump', filename)):
                raise ValueError()
        except (ValueError, TypeError):
            self.send_error(422); return
        if self.path == '/verify' and ((ROOT / filename).is_symlink() or not (ROOT / filename).is_file()):
            self.send_error(404); return
        job = run('verify' if self.path == '/verify' else 'backup', filename)
        self.send_response(202 if job else 409)
        self.send_header('Content-Type','application/json')
        self.end_headers()
        self.wfile.write(json.dumps({'jobId':job,'running':True}).encode())

def schedule():
    while True:
        run()
        time.sleep(86400)

if __name__ == '__main__':
    save(running=False)
    threading.Thread(target=schedule, daemon=True).start()
    ThreadingHTTPServer(('0.0.0.0', 8090), Handler).serve_forever()

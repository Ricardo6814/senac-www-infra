#!/usr/bin/env python3
"""Nginx real: HTTP/HTTPS, políticas únicas, cache, respostas 404/502 e SPA."""
import os,shutil,ssl,subprocess,tempfile,time,urllib.request,urllib.error,uuid
from pathlib import Path
root=Path(__file__).resolve().parents[2]
def run(*args):return subprocess.check_output(args,text=True).strip()
image=os.environ.get('HEADER_TEST_IMAGE','nginxinc/nginx-unprivileged:1.28-alpine')
checks=0
with tempfile.TemporaryDirectory() as directory:
 p=Path(directory);p.chmod(0o755);html=p/'html';html.mkdir();(html/'assets').mkdir()
 (html/'index.html').write_text('<!doctype html><html><head><title>Teste</title></head><body><h1>Aplicação</h1><script src="/assets/app-a1b2c3.js"></script></body></html>')
 (html/'assets/app-a1b2c3.js').write_text("const s=document.createElement('style');s.textContent='h1{color:rgb(0,45,114)}';document.head.append(s);document.body.dataset.ready='true';")
 (html/'assets/style-a1b2c3.css').write_text('body{color:#002d72}')
 (html/'logo-senac-www.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg"/>')
 tls=p/'tls';tls.mkdir();subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-keyout',str(tls/'key.pem'),'-out',str(tls/'certificate.pem'),'-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 (tls/'key.pem').chmod(0o644) # Chave descartável exclusiva desta fixture, legível pelo UID 101.
 for source in ['nginx.conf','nginx-https.conf','security-headers.conf','cache-policy.conf']:shutil.copyfile(root/'docker'/source,p/source)
 for file in p.rglob('*'):file.chmod(0o755 if file.is_dir() else 0o644)
 for https in [False,True]:
  name='senac-headers-'+uuid.uuid4().hex[:10];port=8443 if https else 8080
  args=['docker','run','-d','--name',name,'--add-host','api:127.0.0.1','-p',f'127.0.0.1::{port}','--mount',f'type=bind,src={html},dst=/usr/share/nginx/html,readonly','--mount',f'type=bind,src={tls},dst=/etc/nginx/tls,readonly']
  for source,target in [(p/('nginx-https.conf' if https else 'nginx.conf'),'/etc/nginx/conf.d/default.conf'),(p/'security-headers.conf','/etc/nginx/security-headers.conf'),(p/'cache-policy.conf','/etc/nginx/cache-policy.conf')]:args+=['--mount',f'type=bind,src={source},dst={target},readonly']
  try:
   run(*args,image);address=run('docker','port',name,str(port)).splitlines()[0].rsplit(':',1)[1];origin=('https' if https else 'http')+'://localhost:'+address
   context=ssl.create_default_context(cafile=str(tls/'certificate.pem'))
   opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),urllib.request.HTTPSHandler(context=context))
   def request(path):
    try:return opener.open(origin+path,timeout=5)
    except urllib.error.HTTPError as error:return error
   for _ in range(60):
    try:
     with request('/') as response:assert response.status==200
     break
    except (OSError,AssertionError):time.sleep(.1)
   else:raise AssertionError('Nginx não iniciou: '+run('docker','logs',name))
   run('docker','exec',name,'nginx','-t')
   for path,status in [('/',200),('/login',200),('/calendario',200),('/assets/app-a1b2c3.js',200),('/assets/style-a1b2c3.css',200),('/logo-senac-www.svg',200),('/robots.txt',200),('/sitemap.xml',404),('/assets/ausente.js',404),('/api/v1/health/ready',502)]:
    with request(path) as response:
     assert response.status==status,(path,response.status)
     headers=response.headers
     expected={'X-Frame-Options':'SAMEORIGIN','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'}
     for key,value in expected.items():assert headers.get_all(key)==[value],(path,key,headers.get_all(key))
     csp=headers.get_all('Content-Security-Policy');assert len(csp or [])==1
     assert "frame-ancestors 'self'" in csp[0] and "script-src 'self';" in csp[0] and "frame-src 'self' blob:" in csp[0]
     assert 'unsafe-eval' not in csp[0] and "script-src 'self' 'unsafe-inline'" not in csp[0]
     assert headers.get('Permissions-Policy')=='camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()'
     cache=headers.get_all('Cache-Control');assert len(cache or [])==1
     assert cache[0]==('public, max-age=31536000, immutable' if status==200 and path.startswith('/assets/') else 'public, max-age=3600' if path=='/logo-senac-www.svg' else 'no-store'),(path,cache)
     assert bool(headers.get('Strict-Transport-Security'))==https
     if path in ['/robots.txt','/sitemap.xml']:assert '<html' not in response.read().decode().lower()
     checks+=1
   print('OK:',origin,'10 respostas com cabeçalhos, cache e status corretos',flush=True)
   if not https and os.environ.get('HEADER_TEST_BROWSER_COMMAND'):
    subprocess.run([os.environ.get('HEADER_TEST_BROWSER_COMMAND'),str(root/'tests/docker/security-browser.cjs'),origin],check=True)
  finally:subprocess.run(['docker','rm','-f',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
print('APROVADO:',checks,'respostas reais HTTP/HTTPS; certificado de teste validado.')

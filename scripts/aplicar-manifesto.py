#!/usr/bin/env python3
"""Planeja a atualização dos clones; --apply troca apenas revisões limpas, sem apagar branches."""
import argparse,json,os,re,subprocess,urllib.parse
from pathlib import Path
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--apply',action='store_true');parser.add_argument('--repos-dir',type=Path,default=root);args=parser.parse_args()
manifest=json.loads((root/'integration-manifest.json').read_text())['modules'];plan=[]
def git(path,*values):return subprocess.check_output(['git',*values],cwd=path,text=True,stderr=subprocess.PIPE,env={**os.environ,'GIT_TERMINAL_PROMPT':'0'}).strip()
def repo_name(url):
 if url.startswith('git@github.com:'):return url[len('git@github.com:'):].removesuffix('.git').lower()
 parsed=urllib.parse.urlparse(url)
 if parsed.scheme=='https' and parsed.hostname=='github.com' and not parsed.username and not parsed.password:return parsed.path.strip('/').removesuffix('.git').lower()
 return ''
for name,meta in manifest.items():
 if not re.fullmatch('[a-z-]+',name) or not re.fullmatch('[0-9a-f]{40}',meta['revision']):raise SystemExit('Manifesto inválido.')
 path=args.repos_dir/name
 if not (path/'.git').exists():raise SystemExit('Clone Git obrigatório: '+str(path))
 if git(path,'status','--porcelain'):raise SystemExit('Alterações locais preservadas; finalize ou guarde antes de atualizar: '+str(path))
 if repo_name(git(path,'remote','get-url','origin'))!=meta['repository'].lower():raise SystemExit('Origem divergente; clone preservado: '+name)
 current=git(path,'rev-parse','HEAD');branch=git(path,'rev-parse','--abbrev-ref','HEAD')
 plan.append({'module':name,'path':str(path),'previous':current,'previousBranch':None if branch=='HEAD' else branch,'target':meta['revision'],'change':current!=meta['revision']})
print(json.dumps({'apply':args.apply,'modules':plan},ensure_ascii=False,indent=2))
if args.apply:
 # Obtém todas as revisões antes de trocar qualquer diretório de trabalho.
 for item in plan:
  if item['change']:git(item['path'],'fetch','origin',item['target'])
 checkpoint=root/'.integration-last-state.json';checkpoint.write_text(json.dumps(plan,indent=2)+'\n');checkpoint.chmod(0o600)
 changed=[]
 try:
  for item in plan:
   if item['change']:
    git(item['path'],'checkout','--detach',item['target']);changed.append(item)
 except subprocess.CalledProcessError:
  for item in reversed(changed):
   if item['previousBranch']:git(item['path'],'checkout',item['previousBranch'])
   else:git(item['path'],'checkout','--detach',item['previous'])
  raise SystemExit('Falha ao selecionar a revisão; checkouts já trocados foram restaurados.')
 print('Revisões integradas aplicadas; banco e serviços não foram alterados. Execute o instalador em modo de atualização para backup e rebuild.')

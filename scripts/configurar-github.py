#!/usr/bin/env python3
"""Plano por padrão. --apply exige credencial GitHub com Administração e criação de repo."""
import argparse,json,re,subprocess,sys
from pathlib import Path
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--owner',default='Ricardo6814')
parser.add_argument('--apply',action='store_true')
args=parser.parse_args()
if not re.fullmatch(r'[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?',args.owner):parser.error('Proprietário GitHub inválido.')
repos=['senac-www-infra','senac-www-front','senac-www-back','senac-www-api','senac-www-database','senac-www-mobile','senac-www-docs']
plan={'createPrivateRepository':f'{args.owner}/senac-www-docs','branches':['main','dev'],'protection':{'requirePullRequest':True,'requiredApprovals':0,'forcePush':False,'deleteBranch':False},'history':'preservado; nenhuma branch remota removida','ciSecret':'SENAC_REPOS_TOKEN opcional para clones diretos; snapshots verificados dispensam PAT; nunca copiar o token do chat'}
print(json.dumps(plan,ensure_ascii=False,indent=2))
if not args.apply:sys.exit(0)
def run(command,**kwargs):return subprocess.run(command,check=True,text=True,**kwargs)
root=Path(__file__).resolve().parents[1]
try:
 target=f'{args.owner}/senac-www-docs'
 exists=subprocess.run(['gh','repo','view',target,'--json','name'],capture_output=True,text=True)
 if exists.returncode:run(['gh','repo','create',target,'--private','--description','Documentação e contratos de integração do SENAC WWW'])
 # Exporta apenas docs com seu histórico, sem copiar .env ou tokens.
 sha=subprocess.check_output(['git','subtree','split','--prefix=docs','HEAD'],cwd=root,text=True).strip()
 run(['git','push',f'https://github.com/{target}.git',f'{sha}:refs/heads/main'],cwd=root)
 for repo in repos:
  full=f'{args.owner}/{repo}'
  head=json.loads(subprocess.check_output(['gh','api',f'repos/{full}/git/ref/heads/main'],text=True))['object']['sha']
  dev=subprocess.run(['gh','api',f'repos/{full}/git/ref/heads/dev'],capture_output=True,text=True)
  if dev.returncode:run(['gh','api','--method','POST',f'repos/{full}/git/refs','--input','-'],input=json.dumps({'ref':'refs/heads/dev','sha':head}))
  protection={'required_status_checks':None,'enforce_admins':False,'required_pull_request_reviews':{'dismiss_stale_reviews':True,'require_code_owner_reviews':False,'required_approving_review_count':0},'restrictions':None,'allow_force_pushes':False,'allow_deletions':False}
  run(['gh','api','--method','PUT',f'repos/{full}/branches/main/protection','--input','-'],input=json.dumps(protection))
except subprocess.CalledProcessError:
 sys.exit('Configuração incompleta: verifique a permissão GitHub solicitada. Nada foi forçado nem excluído; confira as etapas já aplicadas antes de repetir.')

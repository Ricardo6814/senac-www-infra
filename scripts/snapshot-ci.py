#!/usr/bin/env python3
"""Snapshots de CI derivados de commits dos repositórios privados; nunca fonte de verdade."""
import argparse,gzip,hashlib,io,json,re,subprocess,tarfile
from pathlib import Path,PurePosixPath
root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('operation',choices=['create','verify','extract'])
parser.add_argument('--repos-dir',type=Path,default=root)
args=parser.parse_args()
manifest=json.loads((root/'integration-manifest.json').read_text())['modules']
folder=root/'ci/sources';index_path=folder/'manifest.json'
for module,meta in manifest.items():
 if not re.fullmatch('[a-z-]+',module) or not re.fullmatch('[0-9a-f]{40}',meta['revision']):raise ValueError('Manifesto inválido.')
def validate(members):
 for member in members:
  path=PurePosixPath(member.name)
  if '\\' in member.name or path.is_absolute() or '..' in path.parts or member.issym() or member.islnk() or not(member.isfile() or member.isdir()):raise ValueError('Entrada insegura no snapshot: '+member.name)
  if any(part=='.git' or part=='.env' or (part.startswith('.env.') and part!='.env.example') for part in path.parts) or path.suffix in ['.key','.pem','.p12','.pfx','.jks','.keystore','.dump']:raise ValueError('Arquivo local ou de credencial não permitido: '+member.name)
if args.operation=='create':
 folder.mkdir(parents=True,exist_ok=True);index={}
 for module,meta in manifest.items():
  if not re.fullmatch('[a-z-]+',module) or not re.fullmatch('[0-9a-f]{40}',meta['revision']):raise ValueError('Manifesto inválido.')
  repo=args.repos_dir/module
  data=subprocess.check_output(['git','archive','--format=tar',meta['revision']],cwd=repo)
  with tarfile.open(fileobj=io.BytesIO(data)) as archive:validate(archive.getmembers())
  name=module+'.tar.gz'
  with (folder/name).open('wb') as output:
   with gzip.GzipFile(filename='',fileobj=output,mode='wb',mtime=0) as compressed:compressed.write(data)
  packed=(folder/name).read_bytes()
  index[module]={'repository':meta['repository'],'revision':meta['revision'],'file':name,'sha256':hashlib.sha256(packed).hexdigest(),'bytes':len(packed)}
 index_path.write_text(json.dumps(index,ensure_ascii=False,indent=2)+'\n')
else:
 index=json.loads(index_path.read_text())
 if set(index)!=set(manifest):raise ValueError('Módulos do snapshot e manifesto divergem.')
 for module,meta in manifest.items():
  snapshot=index[module]
  if snapshot['repository']!=meta['repository'] or snapshot['revision']!=meta['revision'] or snapshot['file']!=module+'.tar.gz':raise ValueError('Revisões do snapshot e manifesto divergem.')
  data=(folder/snapshot['file']).read_bytes()
  if hashlib.sha256(data).hexdigest()!=snapshot['sha256'] or len(data)!=snapshot['bytes']:raise ValueError('Checksum ou tamanho do snapshot divergente.')
  with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as archive:
   validate(archive.getmembers())
   if args.operation=='extract':
    target=root/module
    if target.exists():raise ValueError('Destino existente preservado: '+str(target))
    target.mkdir();archive.extractall(target,filter='data')
print('Snapshots de CI: operação '+args.operation+' aprovada para '+str(len(manifest))+' repositórios.')

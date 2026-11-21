#!/usr/bin/env python3
"""Read-only installed/source/remote version report; never reads .env."""
import argparse,json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
RECEIPT=ROOT/'.installed-version.json'
def git(*args):
    try:
        result=subprocess.run(['git','-C',str(ROOT),*args],capture_output=True,text=True,timeout=30)
        return result.stdout.strip() if result.returncode==0 else None
    except (OSError,subprocess.TimeoutExpired):
        return None
def status(fetch=False):
    if fetch:
        result=subprocess.run(['git','-C',str(ROOT),'fetch','origin','main'],timeout=60)
        if result.returncode: raise RuntimeError('Não foi possível consultar a versão remota. Nenhum serviço foi alterado.')
    installed=json.loads(RECEIPT.read_text()) if RECEIPT.exists() else None
    return {'installed':installed,'source':git('rev-parse','HEAD'),'available':git('rev-parse','refs/remotes/origin/main'),'remoteRefreshed':fetch}
def record():
    from datetime import datetime,timezone
    manifest=json.loads((ROOT/'integration-manifest.json').read_text())
    payload={'revision':git('rev-parse','HEAD'),'modules':manifest,'healthyAt':datetime.now(timezone.utc).isoformat()}
    temp=RECEIPT.with_suffix('.tmp');temp.write_text(json.dumps(payload,indent=2)+'\n');temp.replace(RECEIPT)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--fetch',action='store_true');args=parser.parse_args()
    print(json.dumps(status(args.fetch),indent=2,ensure_ascii=False))

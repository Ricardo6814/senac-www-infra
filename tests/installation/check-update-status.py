"""Receipts only represent healthy installs, never current source by assumption."""
import runpy,tempfile,json
from pathlib import Path
from unittest.mock import patch
module=runpy.run_path(str(Path(__file__).resolve().parents[2]/'scripts/update-status.py'))
with tempfile.TemporaryDirectory() as directory:
    root=Path(directory);receipt=root/'.installed-version.json'
    (root/'integration-manifest.json').write_text('{"modules": []}')
    scope=module['status'].__globals__
    with patch.dict(scope,ROOT=root,RECEIPT=receipt,git=lambda *args:'abc123'):
        assert module['status']()['installed'] is None
        module['record']()
        assert module['status']()['installed']['revision']=='abc123'
        assert json.loads(receipt.read_text())['modules']=={'modules':[]}
        assert not receipt.with_suffix('.tmp').exists()
print('OK: versão desconhecida, comprovante saudável, manifesto e gravação atômica')

import { expect,it } from 'vitest';
import { captureDraftContext,isDraftContextCurrent } from '../../frontend/src/services/draft-context';
import { advanceSessionGeneration,selectUnit } from '../../frontend/src/services/http';
it('mantém a gravação de rascunho enquanto sessão e unidade continuam atuais',()=>{selectUnit('unit-a');const context=captureDraftContext();expect(isDraftContextCurrent(context)).toBe(true);});
it('impede uma gravação enfileirada após outra pessoa entrar no navegador',async()=>{selectUnit('unit-a');const context=captureDraftContext();let release:()=>void=()=>{};const gate=new Promise<void>(resolve=>{release=resolve;});let writes=0;const queued=gate.then(()=>{if(isDraftContextCurrent(context))writes++;});advanceSessionGeneration();selectUnit('unit-a');release();await queued;expect(writes).toBe(0);});
it('não reativa uma fila antiga quando o usuário sai e volta à mesma unidade',()=>{selectUnit('unit-a');const context=captureDraftContext();selectUnit('unit-b');selectUnit('unit-a');expect(isDraftContextCurrent(context)).toBe(false);});

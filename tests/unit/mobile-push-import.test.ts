import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {expect,it,vi} from 'vitest';
const mobileRequire=createRequire(resolve('mobile/package.json'));
it('importar o hook usado por App.tsx não avalia expo-notifications no Expo Go Android',async()=>{
 // Resolve a partir do app: suas dependências nativas não são workspaces da raiz.
 vi.doMock(mobileRequire.resolve('react-native'),()=>({Platform:{OS:'android'}}));
 vi.doMock(mobileRequire.resolve('expo-constants'),()=>({default:{executionEnvironment:'storeClient'}}));
 vi.doMock(mobileRequire.resolve('expo-device'),()=>({isDevice:true}));
 vi.doMock(mobileRequire.resolve('expo-secure-store'),()=>({getItemAsync:vi.fn(),setItemAsync:vi.fn(),deleteItemAsync:vi.fn()}));
 vi.doMock(mobileRequire.resolve('expo-notifications'),()=>{throw new Error('expo-notifications não pode ser avaliado no Expo Go');});
 // O código nativo é tipado pelo projeto Expo (moduleResolution bundler), não pelo backend CommonJS.
 const hookPath='../../mobile/src/push';
 const push=await import(hookPath);expect(typeof push.useMobilePush).toBe('function');expect(typeof push.detachPush).toBe('function');
});

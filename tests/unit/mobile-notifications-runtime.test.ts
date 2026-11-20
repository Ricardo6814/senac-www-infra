import {describe,expect,it,vi} from 'vitest';
import {createNotificationsLoader,supportsNativePush,type NotificationsModule} from '../../mobile/src/notifications-runtime';
const nativeModule=()=>({setNotificationHandler:vi.fn()}) as unknown as NotificationsModule;
describe('Carregamento de notificações antes de acessar o módulo nativo',()=>{
 it.each([['storeClient','android'],['storeClient','ios'],['storeClient','web'],['standalone','web'],['bare','web'],[undefined,'android'],['unknown','android']])('não importa nem inicializa SDK em %s/%s',async(environment,platform)=>{
  const importer=vi.fn(async():Promise<NotificationsModule>=>{throw new Error('SDK indisponível no Expo Go');});
  const load=createNotificationsLoader(environment,platform!,importer);
  expect(supportsNativePush(environment,platform!)).toBe(false);
  await expect(load()).resolves.toBeNull();await expect(load()).resolves.toBeNull();expect(importer).not.toHaveBeenCalled();
 });
 it.each([['bare','android'],['bare','ios'],['standalone','android'],['standalone','ios']])('mantém SDK nativo em %s/%s com inicialização única',async(environment,platform)=>{
  const notifications=nativeModule(),importer=vi.fn(async()=>notifications),load=createNotificationsLoader(environment,platform,importer);
  expect(supportsNativePush(environment,platform)).toBe(true);
  const results=await Promise.all([load(),load(),load()]);expect(results).toEqual([notifications,notifications,notifications]);expect(importer).toHaveBeenCalledTimes(1);expect(notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
 });
 it('preserva a apresentação de avisos nos builds nativos',async()=>{
  const notifications=nativeModule();await createNotificationsLoader('bare','android',async()=>notifications)();
  const handler=vi.mocked(notifications.setNotificationHandler).mock.calls[0][0]!;
  await expect(handler.handleNotification({} as never)).resolves.toEqual({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false});
 });
 it('propaga falha de importação ao consumidor e permite tentar novamente',async()=>{
  const notifications=nativeModule(),importer=vi.fn<()=>Promise<NotificationsModule>>().mockRejectedValueOnce(new Error('módulo indisponível')).mockResolvedValueOnce(notifications),load=createNotificationsLoader('bare','android',importer);
  await expect(load()).rejects.toThrow('módulo indisponível');await expect(load()).resolves.toBe(notifications);expect(importer).toHaveBeenCalledTimes(2);expect(notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
 });
 it('permite tentar novamente se a inicialização do handler falhar',async()=>{
  const notifications=nativeModule();vi.mocked(notifications.setNotificationHandler).mockImplementationOnce(()=>{throw new Error('falha nativa');});const load=createNotificationsLoader('standalone','ios',async()=>notifications);await expect(load()).rejects.toThrow('falha nativa');await expect(load()).resolves.toBe(notifications);
 });
});

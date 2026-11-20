import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../mobile/src/client';
import { InvalidSessionError, isMobileSession, loginMobileSession, readIdentity, readLoginSession, readSavedCredentials, restoreMobileSession } from '../../mobile/src/session';
const server='https://senac.example.invalid',token='token-ficticio-valido',expiresAt='2099-01-01T00:00:00.000Z';
const user={id:'user-ficticio',name:'Pessoa de teste',email:'teste@example.invalid',role:'INSTRUCTOR'};
const reply={user,token,expiresAt};
afterEach(()=>vi.restoreAllMocks());
describe('Sessão móvel validada antes de renderizar permissões',()=>{
 it.each(['ADMIN','COORDINATOR','INSTRUCTOR'])('aceita o contrato real com perfil %s',role=>{
  const session=readLoginSession(server,{...reply,user:{...user,role}});expect(isMobileSession(session)).toBe(true);expect(session.user.role).toBe(role);expect(session.server).toBe(server);
 });
 it.each([undefined,null,{},[],{token,expiresAt},{...reply,user:undefined},{...reply,user:null},{...reply,user:{}},{...reply,user:{...user,role:undefined}},{...reply,user:{...user,role:'admin'}},{...reply,user:{...user,role:'SUPERADMIN'}},{...reply,user:{...user,role:['ADMIN']}},{...reply,user:{...user,id:1}},{...reply,token:''},{...reply,token:'token\nextra'},{...reply,expiresAt:'inválida'},{...reply,expiresAt:'2000-01-01T00:00:00Z'},{data:reply}])('recusa resposta incompleta ou incompatível sem acessar user.role: %#',value=>{
  expect(()=>readLoginSession(server,value)).toThrow(InvalidSessionError);
 });
 it('não trata sessão parcial como sessão autenticada para renderização ou push',()=>{
  for(const value of [null,{}, {server,token,expiresAt}, {...reply,server,user:undefined}, {...reply,server,user:{...user,role:'UNKNOWN'}}])expect(isMobileSession(value)).toBe(false);
 });
 it('descarta campos extras da resposta e mantém só a identidade validada',()=>{
  expect(readLoginSession(server,{...reply,password:'NUNCA_PERSISTIR',user:{...user,passwordHash:'NUNCA_PERSISTIR'}})).toEqual({server,...reply});
 });
 it('valida a resposta real antes de disponibilizar o login ao App',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify(reply),{status:200}));
  await expect(loginMobileSession(server,'teste@example.invalid','ficticia')).resolves.toEqual({server,...reply});
  expect(fetcher).toHaveBeenCalledWith(server+'/api/v1/auth/mobile/login',expect.objectContaining({method:'POST',credentials:'omit',body:JSON.stringify({email:'teste@example.invalid',password:'ficticia'})}));
 });
 it('login HTTP 200 sem usuário é erro explícito, em vez de retornar sessão que derruba a tela',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({token,expiresAt}),{status:200}));
  await expect(loginMobileSession(server,'teste@example.invalid','ficticia')).rejects.toBeInstanceOf(InvalidSessionError);
 });
 it('restaura dados atuais do servidor sem confiar em usuário/permissões salvos',async()=>{
  const saved=readSavedCredentials(JSON.stringify({server,token,user:{role:'ADMIN'},expiresAt:'INVÁLIDA',password:'NUNCA_PERSISTIR'}));
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({user,expiresAt}),{status:200}));
  const session=await restoreMobileSession(saved);expect(session).toEqual({server,...reply});expect(session.user.role).toBe('INSTRUCTOR');
  expect(fetcher).toHaveBeenCalledWith(server+'/api/v1/auth/me',expect.objectContaining({credentials:'omit',headers:expect.objectContaining({Authorization:'Bearer '+token})}));
 });
 it.each(['null','[]','{','{}',JSON.stringify({server,token:''}),JSON.stringify({server:server+'/api',token}),JSON.stringify({server:'https://user:senha@host.local',token})])('recusa armazenamento inválido: %#',raw=>{
  expect(()=>readSavedCredentials(raw)).toThrow(InvalidSessionError);
 });
 it('repara sessão antiga sem user consultando a identidade autenticada',async()=>{
  const saved=readSavedCredentials(JSON.stringify({server,token}));vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({user,expiresAt}),{status:200}));await expect(restoreMobileSession(saved)).resolves.toEqual({server,...reply});
 });
 it('resposta /auth/me sem usuário ou com expiração inválida nunca autentica',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch');
  for(const value of [{expiresAt},{user},{user,expiresAt:'INVÁLIDA'},{user:{...user,role:null},expiresAt}]){fetcher.mockResolvedValueOnce(new Response(JSON.stringify(value),{status:200}));await expect(restoreMobileSession({server,token})).rejects.toBeInstanceOf(InvalidSessionError);}
 });
 it('mantém revogação HTTP 401 e falha de rede distinguíveis de sessão malformada',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(new Response(JSON.stringify({message:'Revogada'}),{status:401}));await expect(restoreMobileSession({server,token})).rejects.toBeInstanceOf(ApiError);
  fetcher.mockRejectedValueOnce(new Error('offline'));await expect(restoreMobileSession({server,token})).rejects.not.toBeInstanceOf(InvalidSessionError);
 });
 it('preserva HTTPS obrigatório em produção e HTTP somente em desenvolvimento',()=>{
  expect(()=>readLoginSession('http://host.local',reply)).toThrow();expect(readLoginSession('http://host.local',reply,true).server).toBe('http://host.local');expect(()=>readSavedCredentials(JSON.stringify({server:'http://host.local',token}))).toThrow();
 });
 it('expiração da identidade autenticada é recusada sem depender de valores do cache',()=>{
  expect(()=>readIdentity({user,expiresAt:'2026-01-01T00:00:00Z'},Date.parse('2026-01-01T00:00:00Z'))).toThrow('Sua sessão expirou');
 });
});

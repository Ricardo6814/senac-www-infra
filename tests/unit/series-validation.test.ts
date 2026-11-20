import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { seriesPreviewSchema, seriesConfirmSchema } from '../../api/src/validators/series';

const input = {
  assignmentId: randomUUID(), roomId: randomUUID(),
  startsOn: '2096-02-01', endsOn: '2096-02-29', weekdays: [1,3,5],
  startMinute: 1140, endMinute: 1320, targetMinutes: 600,
};

describe('Contrato de prévia de sequências recorrentes', () => {
  it('aceita semana escolhida, data bissexta e carga adicional em minutos', () => {
    expect(seriesPreviewSchema.parse(input)).toEqual(input);
  });
  it('permite janela máxima de 366 dias inclusivos e recusa um dia adicional', () => {
    expect(seriesPreviewSchema.safeParse({...input,startsOn:'2096-01-01',endsOn:'2096-12-31'}).success).toBe(true);
    expect(seriesPreviewSchema.safeParse({...input,startsOn:'2096-01-01',endsOn:'2097-01-01'}).success).toBe(false);
  });
  it.each(['2095-02-29','2096-02-30','2019-12-31','2201-01-01','01/02/2096'])('recusa data inexistente, fora da faixa ou em formato inadequado: %s', startsOn => {
    expect(seriesPreviewSchema.safeParse({...input,startsOn}).success).toBe(false);
  });
  it('recusa período invertido e exige ambas as datas', () => {
    expect(seriesPreviewSchema.safeParse({...input,startsOn:'2096-03-01'}).success).toBe(false);
    const {endsOn:ignored,...withoutEnd}=input;
    expect(seriesPreviewSchema.safeParse(withoutEnd).success).toBe(false);
  });
  it('exige dias da semana válidos e distintos', () => {
    for(const weekdays of [[],[1,1],[-1],[7],[1.5],['1']]) expect(seriesPreviewSchema.safeParse({...input,weekdays}).success).toBe(false);
    expect(seriesPreviewSchema.safeParse({...input,weekdays:[0,1,2,3,4,5,6]}).success).toBe(true);
  });
  it('permite fim exclusivo à meia-noite e rejeita horários inválidos', () => {
    expect(seriesPreviewSchema.safeParse({...input,startMinute:1380,endMinute:1440}).success).toBe(true);
    for(const fields of [{startMinute:-1},{startMinute:1440},{startMinute:1140.5},{endMinute:1441},{endMinute:1140},{endMinute:0},{startMinute:'1140'}]) expect(seriesPreviewSchema.safeParse({...input,...fields}).success).toBe(false);
  });
  it('exige carga adicional positiva e inteira dentro do limite', () => {
    for(const targetMinutes of [0,-1,1.5,144001,'600']) expect(seriesPreviewSchema.safeParse({...input,targetMinutes}).success).toBe(false);
    expect(seriesPreviewSchema.safeParse({...input,targetMinutes:1}).success).toBe(true);
    expect(seriesPreviewSchema.safeParse({...input,targetMinutes:144000}).success).toBe(true);
  });
  it('mantém vínculos, autoria, publicação e ocorrências sob controle do servidor', () => {
    for(const extra of [{assignmentId:'inválido'},{roomId:'inválido'},{classId:randomUUID()},{instructorId:randomUUID()},{status:'PUBLISHED'},{occurrences:[]},{actorId:randomUUID()}]) expect(seriesPreviewSchema.safeParse({...input,...extra}).success).toBe(false);
  });
});

describe('Contrato de confirmação de sequência revisada', () => {
  it('exige token e decisão explícita de rascunho ou publicação', () => {
    for(const status of ['DRAFT','PUBLISHED']) expect(seriesConfirmSchema.parse({planToken:'plano-assinado',status})).toEqual({planToken:'plano-assinado',status});
    for(const value of [{},{planToken:'plano-assinado'},{status:'DRAFT'},{planToken:'',status:'DRAFT'},{planToken:'plano-assinado',status:'COMPLETED'},{planToken:'plano-assinado',status:'CANCELED'}]) expect(seriesConfirmSchema.safeParse(value).success).toBe(false);
  });
  it('limita tamanho do token e impede substituição das datas ou da autoria na confirmação', () => {
    expect(seriesConfirmSchema.safeParse({planToken:'x'.repeat(3000001),status:'DRAFT'}).success).toBe(false);
    for(const extra of [{occurrences:[]},{assignmentId:randomUUID()},{actorId:randomUUID()},{targetMinutes:60}]) expect(seriesConfirmSchema.safeParse({planToken:'plano-assinado',status:'DRAFT',...extra}).success).toBe(false);
  });
});

describe('Contrato de busca alternativa',()=>{
 it('aceita duração, passo e salas explícitos e rejeita busca inválida',()=>{
  const alternatives={roomIds:[randomUUID()],durationMinutes:60,stepMinutes:15};
  expect(seriesPreviewSchema.safeParse({...input,alternatives}).success).toBe(true);
  for(const extra of [{durationMinutes:181},{durationMinutes:0},{stepMinutes:0},{stepMinutes:61},{roomIds:['inválido']},{roomIds:Array(10).fill(randomUUID())},{unknown:true}]) expect(seriesPreviewSchema.safeParse({...input,alternatives:{...alternatives,...extra}}).success).toBe(false);
 });
});

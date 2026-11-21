import { describe,it,expect } from 'vitest';
import { isOperatingWeekday,assertOperatingWeekday } from '../../backend/src/modules/schedules/operating-days';
import { isOperatingDate } from '../../frontend/src/services/operating-days';
import { weeklyAvailabilitySchema } from '../../api/src/validators/availability';
import { seriesInputSchema } from '../../backend/src/modules/schedules/series-types';
import { batchSchema } from '../../backend/src/modules/schedules/batch';
import { randomUUID } from 'node:crypto';
import { classSchema } from '../../api/src/validators/academic';
describe('Funcionamento de segunda a sexta, sem renumerar os dias',()=>{
 it.each([0,6,-1,7,1.5])('recusa o dia não letivo %s',day=>{expect(isOperatingWeekday(day)).toBe(false);expect(()=>assertOperatingWeekday(day)).toThrow('segunda a sexta');});
 it.each([1,2,3,4,5])('mantém o número civil do dia %s',day=>{expect(isOperatingWeekday(day)).toBe(true);expect(()=>assertOperatingWeekday(day)).not.toThrow();});
 it('a interface valida a data civil sem depender do fuso da máquina',()=>{expect(isOperatingDate('2096-06-04')).toBe(true);expect(isOperatingDate('2096-06-09')).toBe(false);expect(isOperatingDate('2096-06-10')).toBe(false);expect(isOperatingDate('inválida')).toBe(false);});
 it.each([0,6])('API e geradores recusam seleções antigas com %s',day=>{
  expect(classSchema.safeParse({code:'UTIL',name:'Turma de teste',courseId:randomUUID(),startDate:'2096-06-01',endDate:'2096-06-30',shift:'Matutino',weekdays:[day],defaultStartMinute:480,defaultEndMinute:720}).success).toBe(false);
  expect(weeklyAvailabilitySchema.safeParse({periods:[{weekday:day,startMinute:480,endMinute:720}]}).success).toBe(false);
  expect(seriesInputSchema.safeParse({assignmentId:randomUUID(),roomId:randomUUID(),startsOn:'2096-06-01',endsOn:'2096-06-30',weekdays:[1,day],startMinute:480,endMinute:540,targetMinutes:60}).success).toBe(false);
  expect(batchSchema.safeParse({classId:randomUUID(),roomIds:[randomUUID()],startsOn:'2096-06-01',endsOn:'2096-06-30',weekdays:[day],startMinute:480,endMinute:720,sessionMinutes:60,dailyMinutes:120,breakMinutes:0}).success).toBe(false);
 });
});

import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { reportQuerySchema, reportExportQuerySchema } from '../../api/src/validators/reports';
import { renderReportPdf } from '../../backend/src/modules/reports/pdf-renderer';
import { renderReportCsv, csvCell } from '../../backend/src/modules/reports/csv-renderer';
import type { ReportDocument } from '../../backend/src/modules/reports/types';
const period = { type: 'planning', startsOn: '2094-06-01', endsOn: '2094-06-30' };
const cellValue = (value: string) => value.startsWith('"') && value.endsWith('"') ? value.slice(1,-1).replace(/""/g, '"') : value;
function document(overrides: Partial<ReportDocument> = {}): ReportDocument {
  return { type: 'planning', title: 'Planejamento acadêmico – acentuação Ç', periodLabel: '01/06/2094 a 30/06/2094', emittedAt: '2094-06-01T12:30:00Z', orientation: 'portrait', columns: [{ key: 'id', label: 'Identificação', width: 1 }, { key: 'content', label: 'Descrição', width: 4 }], rows: [], summaries: [{ label: 'Quantidade', value: '0' }], notes: ['Somente aulas publicadas.'], ...overrides };
}
function pdfText(value: Buffer) { return execFileSync('pdftotext', ['-layout','-','-'], { input: value, encoding: 'utf8', maxBuffer: 16*1024*1024 }); }
function dimensions(value: Buffer) {
  return JSON.parse(execFileSync('python', ['-c', 'import fitz,json,sys; d=fitz.open(stream=sys.stdin.buffer.read(),filetype="pdf"); print(json.dumps([[p.rect.width,p.rect.height] for p in d]))'], { input: value, encoding: 'utf8' })) as number[][];
}

describe('Contrato de filtros e exportação de relatórios', () => {
  it('aceita IDs, orientação e inclusão de canceladas sem permitir rascunhos', () => {
    const classId=randomUUID(), instructorId=randomUUID(), courseId=randomUUID(), curricularUnitId=randomUUID(), roomId=randomUUID();
    const value=reportQuerySchema.parse({ ...period, classId, instructorId, courseId, curricularUnitId, roomId, orientation:'landscape', includeCanceled:'true' });
    expect(value).toMatchObject({ classId,instructorId,courseId,curricularUnitId,roomId,orientation:'landscape',includeCanceled:true });
    expect(Boolean(reportQuerySchema.parse(period).includeCanceled)).toBe(false);
    expect(reportQuerySchema.safeParse({ ...period,includeDrafts:'true' }).success).toBe(false);
    expect(reportQuerySchema.safeParse({ ...period,status:'DRAFT' }).success).toBe(false);
  });
  it('exige turma para horário semanal e instrutor para horário individual', () => {
    expect(reportQuerySchema.safeParse({...period,type:'class-weekly'}).success).toBe(false);
    expect(reportQuerySchema.safeParse({...period,type:'instructor-schedule'}).success).toBe(false);
    expect(reportQuerySchema.safeParse({...period,type:'instructor-schedule',instructorId:randomUUID()}).success).toBe(true);
  });
  it('limita a semana a sete datas inclusivas', () => {
    const input={...period,type:'class-weekly',classId:randomUUID(),startsOn:'2094-06-10',endsOn:'2094-06-16'};
    expect(reportQuerySchema.safeParse(input).success).toBe(true);
    expect(reportQuerySchema.safeParse({...input,endsOn:'2094-06-17'}).success).toBe(false);
  });
  it('mantém calendário mensal dentro de um só mês', () => {
    expect(reportQuerySchema.safeParse({...period,type:'monthly-calendar'}).success).toBe(true);
    expect(reportQuerySchema.safeParse({...period,type:'monthly-calendar',endsOn:'2094-07-01'}).success).toBe(false);
    expect(reportQuerySchema.safeParse({...period,type:'monthly-calendar',startsOn:'2092-02-01',endsOn:'2092-02-29'}).success).toBe(true);
  });
  it('limita consultas longas a 366 dias inclusivos', () => {
    expect(reportQuerySchema.safeParse({...period,startsOn:'2092-01-01',endsOn:'2092-12-31'}).success).toBe(true);
    expect(reportQuerySchema.safeParse({...period,startsOn:'2092-01-01',endsOn:'2093-01-01'}).success).toBe(false);
  });
  it.each(['2094-02-29','2094-02-30','2019-12-31','2201-01-01','10/06/2094'])('recusa data inexistente ou fora da faixa: %s', startsOn => {
    expect(reportQuerySchema.safeParse({...period,startsOn}).success).toBe(false);
  });
  it('recusa período invertido, UUID inválido, tipo e filtros desconhecidos', () => {
    for(const extra of [{endsOn:'2094-05-31'},{classId:'não-uuid'},{type:'raw-sql'},{orientation:'sideways'},{includeCanceled:'yes'},{page:1}]) expect(reportQuerySchema.safeParse({...period,...extra}).success).toBe(false);
  });
  it('distingue disposição inline e download por valor explícito', () => {
    expect(reportExportQuerySchema.parse({...period,download:'true'}).download).toBe(true);
    expect(Boolean(reportExportQuerySchema.parse({...period,download:'false'}).download)).toBe(false);
    expect(reportExportQuerySchema.safeParse({...period,download:'javascript:alert(1)'}).success).toBe(false);
  });
});

describe('CSV local compatível com planilha', () => {
  it.each(['=SUM(A1:A2)','+cmd','-2+3','@SUM(1,2)',' \t=HYPERLINK("url")','\r\n@cmd'])('neutraliza fórmula no início da célula: %s', value => {
    expect(cellValue(csvCell(value))).toBe("'"+value);
  });
  it('preserva campos seguros, acentos, aspas, delimitadores e quebra de linha', () => {
    expect(cellValue(csvCell('Descrição São Paulo'))).toBe('Descrição São Paulo');
    const report=document({rows:[{id:'A;1',content:'Descrição "citada"\nsegunda linha'}]});
    const output=renderReportCsv(report); const buffer=Buffer.isBuffer(output)?output:Buffer.from(output);
    expect(buffer.subarray(0,3).equals(Buffer.from([0xef,0xbb,0xbf]))).toBe(true);
    const text=buffer.toString('utf8');
    expect(text).toContain('Identificação'); expect(text).toContain('Descrição'); expect(text).toContain(';'); expect(text).toContain('\r\n');
    expect(text).toContain('"A;1"'); expect(text).toContain('""citada""'); expect(text).toContain('segunda linha');
  });
  it('gera cabeçalho mesmo quando nenhum registro corresponde ao filtro', () => {
    const value=renderReportCsv(document());const text=Buffer.isBuffer(value)?value.toString('utf8'):value;
    expect(text).toContain('Identificação');expect(text).toContain('Descrição');
    expect(text.replace(/^\uFEFF/,'').split(/\r\n/).filter(Boolean)).toHaveLength(1);
  });
});

describe('PDFKit produz documentos reais e completos', () => {
  it('gera A4 retrato com texto institucional, acentuação e emissão em Brasília', async () => {
    const value=await renderReportPdf(document());
    expect(value.subarray(0,5).toString()).toBe('%PDF-');
    const pages=dimensions(value);expect(pages.length).toBeGreaterThan(0);expect(pages[0][0]).toBeCloseTo(595.28,1);expect(pages[0][1]).toBeCloseTo(841.89,1);
    const text=pdfText(value);expect(text).not.toContain('SENAC WWW');expect(text).toContain('Caldas Novas');expect(text).toContain('Planejamento acadêmico');expect(text).toContain('acentuação Ç');expect(text).toContain('09:30');
  });
  it('repete cabeçalhos, numera páginas e conserva o último registro de tabela longa', async () => {
    const rows=Array.from({length:120},(_,index)=>({id:`MARCADOR_${index}`,content:`Linha ${index} · descrição de aula com acentos e horário. `.repeat(8)}));
    const value=await renderReportPdf(document({rows,summaries:[{label:'Registros',value:'120'}]}));
    const text=pdfText(value);const pages=dimensions(value);expect(pages.length).toBeGreaterThan(2);expect(text).toContain('MARCADOR_0');expect(text).toContain('MARCADOR_119');
    const pageTexts=text.split('\f').filter(page=>page.trim().length);
    expect(pageTexts.length).toBe(pages.length);
    const tablePages=pageTexts.filter(page=>page.includes('Identificação'));
    expect(tablePages.length).toBeGreaterThan(2);
    // Uma página final apenas de observações não é parte da tabela.
    for(const [index,page] of pageTexts.entries()){
      expect(page).not.toContain('SENAC WWW');expect(page).toMatch(/Página\s+\d+\s+de\s+\d+/);
      if(index<pageTexts.length-1||!page.includes('Observações'))expect(page).toContain('Identificação');
    }
  });
  it('calendário mensal usa A4 paisagem e mantém a relação detalhada das aulas', async () => {
    const report=document({type:'monthly-calendar',title:'Calendário mensal',orientation:'landscape',calendar:{month:'2094-06',cells:[{date:'2094-06-10',lessons:['19:00–20:00 · Turma Ç · UC pública']}]},rows:[{id:'DETALHE_COMPLETO',content:'Aula de 10/06/2094 · Instrutor público · Sala 01'}]});
    const value=await renderReportPdf(report);const pages=dimensions(value);expect(pages[0][0]).toBeCloseTo(841.89,1);expect(pages[0][1]).toBeCloseTo(595.28,1);
    const text=pdfText(value);expect(text).toContain('Calendário mensal');expect(text).toContain('DETALHE_COMPLETO');expect(text).toContain('Instrutor público');
  });
});

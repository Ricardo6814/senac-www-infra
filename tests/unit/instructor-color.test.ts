import {it,expect} from 'vitest';
import {instructorColor,colorText} from '../../backend/src/modules/reports/instructor-color';
import {instructorColor as web,colorText as webText} from '../../frontend/src/services/instructor-color';
it('mantém cores e contraste iguais na tela e na exportação',()=>{for(let i=0;i<500;i++){const id='instrutor-'+i,color=instructorColor(id);expect(color).toMatch(/^#[0-9a-f]{6}$/);expect(web(id)).toBe(color);expect(webText(color)).toBe(colorText(color));const rgb=[1,3,5].map(k=>parseInt(color.slice(k,k+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),l=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;expect(colorText(color)==='#FFFFFF'?1.05/(l+.05):(l+.05)/.05).toBeGreaterThanOrEqual(4.5);}});

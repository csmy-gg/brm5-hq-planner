import {pw,pageFor,stable,save,issues} from './browser.mjs';
import fs from 'node:fs';
const axe=fs.readFileSync('output/qa-tools/node_modules/axe-core/axe.min.js','utf8');
const b=await pw.chromium.launch(),report={};
try{
for(const theme of ['blueprint','light','dark','christmas','contrast','halloween']){
 const p=await pageFor(b,{theme,mode:theme==='dark'?'advanced':'easy',size:theme==='light'?[390,844]:[1440,900]});await stable(p);
 await p.evaluate(axe);
 const tools=['blueprint','light','christmas'].includes(theme)?['staff','search','filters']:[];
 for(const id of ['main',...tools,...(theme==='blueprint'?['settings','checkin']:[])]){
 if(id==='staff'){
  await p.evaluate(()=>location.hash='staff');await p.waitForTimeout(300);
  await p.locator('#staff-form').waitFor();
 }
 if(id==='search'||id==='filters'){
  await p.keyboard.press('Escape');
  await p.locator('#open-'+id).click();await p.locator('#research-'+id+'-panel').waitFor();await p.waitForTimeout(210);
 }
 if(id==='settings')await p.keyboard.press('Escape');
 if(id==='settings')await p.locator('[data-open-settings]').first().click();
 if(id==='checkin'){await p.keyboard.press('Escape');await p.locator('#finish-session-top').click();await p.waitForSelector('#finish-session-dialog[open]')}
 const list=await p.evaluate(async()=>{
 const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
 return r.violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,5).map(n=>[n.target.join(),n.failureSummary.slice(0,240)])]);
 });
 report[theme+'-'+id]=list;console.log(theme,id,list.map(([r,n])=>r+' '+n).join(', '));save('access',{report,issues});
 }
 await p.context().close();
}
}finally{await b.close();if(issues.length||Object.values(report).some(v=>v.length))process.exitCode=1}

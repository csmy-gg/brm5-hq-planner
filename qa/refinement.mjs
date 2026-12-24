import {pw,engine,pageFor,out,shot,stable,jump,save,issues,audit,sample} from './browser.mjs';
import assert from 'node:assert/strict';
const b=await pw[engine].launch();
const before=process.argv.includes('--original'), reports={};
try{
 for(const [width,height,theme,mode] of [[1440,970,'christmas','easy'],[390,844,'blueprint','easy'],[1024,768,'light','advanced'],[320,660,'dark','easy'],[768,1024,'blueprint','easy']]){
  const s=sample();s.staff.Operations={'S++':8,'A+':2,'B':3,'D+':1};s.unavailable.Operations=2;s.staff.Logistics={'A':4};s.staff.Infirmary={'C+':3};s.raid=20;s.win=75;
  const p=await pageFor(b,{size:[width,height],theme,mode,profile:s});
  const snap=async name=>{const key=(before?'original-':'refined-')+name+'-'+width;reports[key]=await audit(p);await shot(p,key)};
  await stable(p);await snap('overview');
  await p.evaluate(()=>document.querySelector('#setup-guide').open=true);
  await p.locator('.guide-backup-actions').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await snap('finish');
  await p.evaluate(()=>document.querySelector('#setup-guide').open=false);
  await jump(p,'#staff-form');await snap('staff');
  await jump(p,'#allocation');await snap('assign');
  await jump(p,'#research');await snap('board');
  if(!before){
    for(const id of ['search','filters']){
     await p.locator('#open-'+id).click();await p.waitForTimeout(220);
     await snap(id);
     await p.keyboard.press('Escape');
    }
  }
  await p.context().close();
  save(before?'original-review':'refined-review',{reports,issues});
 }
 console.log(out,'overflow',Object.keys(reports).filter(k=>reports[k].over.length||reports[k].scrollWidth>reports[k].vw),issues.slice(0,3));
 assert.equal(issues.length,0);
} finally {await b.close()}

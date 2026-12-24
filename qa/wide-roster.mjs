import {pw,engine,pageFor,out,shot,stable,jump,save,issues,audit,sample} from './browser.mjs';
import assert from 'node:assert/strict';
const browser=await pw[engine].launch(),reports=[];
try{
 for(const [w,h,scale] of [[1920,1080,100],[3440,1440,100],[1440,900,100],[1366,768,100],[1280,800,100],[1152,740,100],[1280,800,125],[1024,768,150],[390,844,100]]){
  const s=sample();
  s.staff.Operations={'S++':1000,'D-':1000,'A+':127};
  s.unavailable.Operations=1100;
  const p=await pageFor(browser,{size:[w,h],scale,mode:'advanced',profile:s});
  await stable(p);await jump(p,'#staff-form');
  const metrics=await p.locator('#staff-table').evaluate(t=>{
    const visible=[...t.querySelectorAll('input')].filter(n=>n.getClientRects().length);
    const over=visible.filter(el=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().right>t.getBoundingClientRect().right+1);
    return {visible:visible.length,over:over.map(n=>n.getAttribute('aria-label')),layout:getComputedStyle(t).display};
  });
  const a=await audit(p);reports.push({w,scale,...metrics,page:a.scrollWidth-a.vw});
  await shot(p,'wide-roster-'+w);await p.context().close();
  console.log(w,metrics.visible,metrics.layout,metrics.over.slice(0,5),a.scrollWidth-a.vw);
 }
 assert.equal(issues.length,0);assert.ok(reports.every(r=>r.visible===96&&!r.over.length&&!r.page));
}finally{await browser.close();save('wide-roster',{reports,issues});console.log(out,issues.slice(0,2))}

import {pw,engine,pageFor,out,shot,stable,jump,save,issues,guest,audit} from './browser.mjs';
import assert from 'node:assert/strict';
const b=await pw[engine].launch(),results=[];
async function check(name,opts,fn){
 if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(name))return;
 let p;
 try{
  p=await pageFor(b,opts);await stable(p);
  const el=s=>p.locator(s).first();
  const click=s=>el(s).click();
  const value=s=>el(s).inputValue();
  const text=s=>el(s).textContent();
  const focused=s=>p.waitForFunction(s=>document.activeElement?.matches(s),s,{timeout:2100});
  const go=async id=>{await p.evaluate(id=>location.hash=id,id);await p.waitForTimeout(210)};
  const metrics=await fn({p,el,click,text,value,focused,go,read:()=>guest(p)});
  const a=await audit(p);
  assert.ok(a.scrollWidth<=a.vw+1,JSON.stringify(a));
  results.push({name,pass:true,metrics});console.log('PASS',name);
 }catch(e){
  results.push({name,pass:false,error:e.stack.slice(0,1300)});console.log('FAIL',name,e.message.slice(0,160));
  if(p)await shot(p,'failure-'+name).catch(()=>{});
 }finally{if(p)await p.context().close();save('refinement-flows',{results,issues})}
}
const ops='[data-area="Operations"][data-rank="S++"]';
const submit='#staff-form [type="submit"]',saveAssignments='#allocation button';
async function finish({p,el,text}){
 await p.evaluate(()=>document.querySelector('#setup-guide').open=true);
 await el('.setup-completion').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 await p.waitForTimeout(200);
 assert.match(await text('#finish-setup'),/Finish setup & create my plan/i);
 const gap=await p.evaluate(()=>document.querySelector('.setup-completion').getBoundingClientRect().top-document.querySelector('.guide-backup-actions').getBoundingClientRect().bottom);
 assert.ok(gap>=16,'Measured gap '+gap);
 await shot(p,'fresh-finish-'+p.viewportSize().width);
 return {gap};
}
async function staff({p,click,el,go,text,value,read,focused}){
 const w=p.viewportSize().width;
 await go('staff');await jump(p,'#staff-form');
 const select=async name=>w>1000?click(`[data-department="${name}"]`):el('#easy-department').selectOption(name);
 assert.equal(await text('#roster-count'),'8 total · 8 available');
 await el(ops).fill('11');await el('[data-unavailable="Operations"]').fill('1');
 assert.equal(await text('#roster-count'),'11 total · 10 available');
 assert.match(await text('#assignment-count'),/8 \/ 8 assigned/);
 if(w>1000){
  await el('[data-department="Operations"]').focus();await p.keyboard.press('ArrowDown');
  await focused('[data-department="Delivery"]');
 }else await select('Delivery');
 assert.equal(await text('#roster-count'),'2 total · 2 available');
 await el('[data-unavailable="Delivery"]').fill('3');
 await select('Logistics');
 await el('[data-unavailable="Logistics"]').fill('1');
 await select('Training');
 assert.match(await text('#staff-message'),/Delivery/);
 await click(submit);await focused('[data-unavailable="Delivery"]');
 assert.equal((await read()).staff.Operations['S++'],8);
 await el('[data-unavailable="Delivery"]').fill('1');
 await click(submit);await focused('[data-unavailable="Logistics"]');
 await el('[data-unavailable="Logistics"]').fill('0');
 await select('Operations');assert.equal(await value(ops),'11');
 await el('#assign-0').fill('2');
 await click(saveAssignments);
 assert.equal((await read()).assign[0],2);assert.equal(await value(ops),'11');
 assert.equal(await text('#roster-count'),'11 total · 10 available');
 await click(submit);
 assert.equal((await read()).staff.Operations['S++'],11);
 assert.equal((await read()).unavailable.Delivery,1);
 await el('#assign-0').fill('7');assert.match(await text('#assignment-message'),/Remove 2/);
 await click(saveAssignments);assert.equal((await read()).assign[0],2);
 await el('#assign-0').fill('5');await click(saveAssignments);
 assert.equal((await read()).assign[0],5);
 await el(ops).fill('9');assert.match(await text('#staff-message'),/from 10 to 8/);
 await p.reload();await stable(p);await jump(p,'#staff-form');
 assert.equal(await value(ops),'11');
 assert.equal(await value('#assign-0'),'5');assert.equal(await text('#assignment-count'),'10 / 10 assigned · 0 free');
 await el(ops).fill('9');await click(submit);
 assert.deepEqual((await read()).assign,[5,1,2,0]);
}
async function tools({p,el,click,text,value,go,focused}){
 await go('research');await jump(p,'#board-toolbar');
 const search='#research-search-panel',filters='#research-filters-panel';
 const open=async key=>{await click('#open-'+key);await focused(key==='search'?'#search':'#research-source')};
 const hidden=async s=>el(s).waitFor({state:'hidden'});
 assert.equal(await el(search).isVisible(),false);assert.equal(await el(filters).isVisible(),false);
 await open('search');await el('#search').fill('Fabrication');
 await p.keyboard.press('Escape');await hidden(search);await focused('#open-search');
 assert.equal(await value('#search'),'Fabrication');
 await open('filters');await el('#research-source').selectOption('Manufacturing');
 await click('[data-filter=done]');await el('#research-sort').selectOption('time');
 assert.equal(await text('#filter-count'),'3');
 assert.equal(await text(filters+' .show-results'),'Show 1 item');
 await click(filters+' .show-results');await hidden(filters);
 assert.equal(await p.locator('[data-research-card]').count(),1);
 await open('filters');await click('#clear-research-filters');await click(filters+' .show-results');
 assert.equal(await value('#search'),'Fabrication');assert.equal(await el('#filter-count').isVisible(),false);
 await open('search');await click('#clear-search');await focused('#search');
 await el('#search').fill('No such research 112');await p.keyboard.press('Enter');await hidden(search);
 assert.equal(await p.locator('[data-research-card]').count(),0);
 await open('filters');await click('[data-filter=active]');await p.keyboard.press('Escape');await hidden(filters);
 await click('#applied-filters button');assert.equal(await value('#search'),'');assert.equal(await p.locator('[data-research-card]').count(),96);
 await open('search');await el('#search').fill('Mechanical Joining III');await p.keyboard.press('Enter');
 await p.reload();await stable(p);assert.equal(await value('#search'),'Mechanical Joining III');
 assert.equal(await el(search).isVisible(),false);assert.equal(await p.locator('[data-research-card]').count(),1);
 await jump(p,'#board-toolbar');await open('filters');
 if(p.viewportSize().width<620){
  // Tap the real Settings button through the sheet backdrop. Only the sheet should dismiss.
  const rect=await el('.settings-nav:visible').boundingBox();
  assert.ok(rect);
  await p.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);
  assert.equal(await el('#settings-drawer').isVisible(),false);
 }else await p.mouse.click(2,2);
 await hidden(filters);
}
async function compact({p,click,el,go}){
 const {width:w,height:h}=p.viewportSize();
 await go('research');await jump(p,'#board-toolbar');
 for(const name of ['filters','search']){
  const panel='#research-'+name+'-panel';
  await click('#open-'+name);await el(panel).waitFor();await p.waitForTimeout(120);
  const box=await el(panel).boundingBox();
  assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1,JSON.stringify(box));
  const overflow=await el(panel).evaluate(e=>e.scrollWidth-e.clientWidth);
  assert.ok(overflow<=1,'Overflow '+name+' '+overflow);
  await click(panel+' .show-results');
  await el(panel).waitFor({state:'hidden'});
 }
 await go('staff');await jump(p,'#staff-form');await el(ops).fill('1000');await shot(p,'small-roster-'+w);
 const overflow=await el('#staff-form').evaluate(e=>e.scrollWidth-e.clientWidth);
 assert.ok(overflow<=1,'Roster overflow '+overflow);
}
try{
 for(const size of [[1440,970],[390,844]]){
  const [w]=size;
  await check('finish-'+w,{size,profile:null,theme:'christmas'},finish);
  await check('staff-'+w,{size},staff);
  await check('tools-'+w,{size},tools);
 }
 for(const [w,h,scale] of [[320,640,150],[844,390,100],[568,320,100],[384,824,100],[768,1024,100]]){
  await check('compact-'+w,{size:[w,h],scale,motion:'reduce'},compact);
 }
}finally{
 await b.close();console.log(out,'issues',issues.slice(0,3));
 if(issues.length||results.some(r=>!r.pass))process.exitCode=1;
}

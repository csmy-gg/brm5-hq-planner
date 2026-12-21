import {server,pw,environment,seed,ready,raw,engine,build,results,now,out} from './review-host.mjs';
import {scene} from './insight-fixtures.mjs';
import assert from 'node:assert/strict';
const h=await server(),b=await pw[engine].launch(),issues=[],checks=[];
const stored=async p=>JSON.parse(await raw(p)).profile;
const settle=p=>p.waitForFunction(()=>document.querySelector('#next-objective')?.dataset.action!=='pending');
async function trial(name,s,run,mode='easy',width=1366,inject){
 const c=await b.newContext({viewport:{width,height:800},timezoneId:'Europe/Prague'});
 await environment(c,h.origin,issues);if(inject)await c.addInitScript(inject,name);
 const p=await c.newPage();p.setDefaultTimeout(4500);
 try{
  await seed(p,h.origin,s,{mode},{seen:true});await ready(p,h.origin);await settle(p);
  await run(p,await raw(p));checks.push({name,pass:true});
 }catch(e){checks.push({name,pass:false,error:e.stack.slice(0,480)});console.error(name,e.message.slice(0,135));}
 finally{await c.close();}
}
const base=()=>scene('ready',now);
try{
 for(const n of [29.999998,29.999999,29.9999995,30,30.000001]){
  const s=base();s.res[0]=n;
  await trial('V210-QA-001 '+n,s,async(p,initial)=>{
   const btn=p.locator('[data-start="2"]').first();
   assert.equal(await btn.isEnabled(),n>=30);
   assert.equal(await p.getAttribute('#next-objective','data-action')==='ready',n>=30);
   if(n>=30){
    await p.click('[data-insight-link=research]');await btn.click();await settle(p);
    await p.reload();await ready(p);
    const saved=await stored(p);assert.equal(saved.cash,20000);assert.equal(saved.res[0],n-30);
    assert.equal(saved.status[2].state,'active');
   }else assert.equal(initial,await raw(p));
  });
 }
 for(const kind of ['row','null','metrics','empty','missing'])await trial('V210-QA-002 '+kind,base(),async(p,before)=>{
  assert.equal(await p.getAttribute('#next-objective','data-action'),'ready');
  assert.equal(before,await raw(p));
 },'easy',1366,name=>{
  window.Worker=class extends Worker{set onmessage(fn){super.onmessage=e=>{
   const f=e.data.result;
   if(name.endsWith('metrics'))delete f.metrics;
   else if(name.endsWith('missing'))delete f.rows;
   else f.rows=name.endsWith('row')?[{}]:name.endsWith('null')?[null]:[];
   fn(e);
  }}};
 });
 for(const cash of [17401,7793]){
  const s=base();s.res[1]=74.375;if(cash===7793){s.cash=42500;s.timezone='America/New_York';}
  await trial('V210-QA-003 '+cash,s,async(p,before)=>{
   await p.fill('#stock-2','-1');await p.press('#stock-0','Enter');assert.equal(await raw(p),before);
   await p.fill('#stock-2','74.375');await p.fill('#stock-0',String(cash));await p.press('#stock-0','Enter');
   assert.equal((await stored(p)).cash,cash);await p.reload();await ready(p);
   assert.deepEqual((await stored(p)).res,s.res);await p.evaluate(()=>document.querySelector('#undo').click());
   assert.equal((await stored(p)).cash,s.cash);
  });
 }
 const pay=base();pay.goal='cash';pay.target=36000;pay.staff.Delivery={A:3};
 pay.ships=[0,1,2].map(i=>({id:'pay'+i,end:now+i*60000,staffIds:['A:'+i],value:1500,quantity:10,resource:2}));
 await trial('V210-QA-004',pay,async(p,before)=>{
  const t=await p.innerText('#next-objective');for(const n of ['1,500','3,000','2,000'])assert.ok(t.includes(n),t);
  assert.match(await p.innerText('#timeline'),/37,000/);
  await p.click('#finish-session-top');await p.waitForSelector('#finish-session-dialog[open]');assert.equal(before,await raw(p));
 });
 await trial('older open tab cannot overwrite stockpile',{...base(),goal:'cash',target:50000},async(p)=>{
  const other=await p.context().newPage();await ready(other,h.origin);await other.fill('#stock-0','11000');
  await p.selectOption('#goal','resource');await p.fill('#pile-rows input','25');await p.click('#pile-add');
  await p.locator('#pile-rows input').last().fill('50');await p.click('#pile-apply');
  await other.press('#stock-0','Enter');
  const current=await stored(p);assert.equal(current.cash,32500);assert.deepEqual(current.stockpile,{fuel:25,cm:50});
 });
 for(const [mode,width] of [['easy',320],['advanced',390],['advanced',1440]]){
  const s={...base(),goal:'cash',target:50000,capacity:100,res:[30,20,10,0]};
  await trial('stock '+mode+width,s,async(p,before)=>{
   const open=()=>p.selectOption('#goal','resource');
   await open();assert.equal(await p.inputValue('#pile-rows input'),'');await p.keyboard.press('Escape');
   assert.equal(await raw(p),before);await open();
   const field=p.locator('#pile-rows input'),choice=p.locator('#pile-rows select');
   await field.first().fill('41');await p.click('#pile-add');await field.last().fill('60');
   await choice.last().selectOption('fuel');await p.click('#pile-apply');assert.equal(await raw(p),before);
   await choice.last().selectOption('cm');await p.click('#pile-apply');assert.match(await p.innerText('#pile-space'),/exceed capacity by 1/);
   await field.first().fill('40');assert.match(await p.innerText('#pile-space'),/Free 20/);
   assert.ok(await p.evaluate(()=>{const d=document.querySelector('#stock-editor');return d.scrollWidth<=d.clientWidth+1}));
   await p.click('#pile-apply');await p.waitForSelector('#edit-pile');await settle(p);
   assert.deepEqual((await stored(p)).stockpile,{fuel:40,cm:60});
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await p.evaluate(()=>document.querySelector('#toast').hidden=true);await p.locator('#today .hero').screenshot({path:out+'/stock-'+width+'.png'});
   await p.reload();await ready(p);await p.click('#edit-pile');await p.locator('.pile-row button').first().click();await p.click('#pile-cancel');
   await p.selectOption('#goal','cash');assert.equal(await p.inputValue('#target'),'50000');await open();
   assert.equal(await field.count(),2);await p.keyboard.press('Escape');
   await p.evaluate(()=>document.querySelector('#undo').click());assert.equal((await stored(p)).goal,'resource');
  },mode,width);
 }
}finally{await b.close();h.close();results('repairs-stock',checks,issues,{version:h.version(build)});}
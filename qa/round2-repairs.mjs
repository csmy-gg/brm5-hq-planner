import assert from 'node:assert/strict';
import {server,pw,environment,seed,ready,raw,engine,now,results} from './review-host.mjs';
import {scene} from './insight-fixtures.mjs';

const host=await server(),browser=await pw[engine].launch(),checks=[],issues=[];
const working=()=>scene('ready',now);
const settled=p=>p.waitForFunction(()=>['pending',undefined].includes(document.querySelector('#next-objective')?.dataset.action)===false);

async function check(name,profile,run,{width=1366,inject}={}){
 const c=await browser.newContext({viewport:{width,height:844},timezoneId:'Europe/Prague'});
 try{
  await environment(c,host.origin,issues);
  if(inject)await c.addInitScript(inject);
  const p=await c.newPage();
  await seed(p,host.origin,profile,{textSize:width===320?150:100},{seen:true});
  await ready(p,host.origin);
  await run(p);
  checks.push({name,pass:true});
 }catch(e){checks.push({name,pass:false,error:e.stack.slice(0,1250)});console.error(name,e.message);}
 finally{await c.close();}
}

function holdInvalidWorker(){
 const NativeWorker=window.Worker,nativeStringify=JSON.stringify;
 window.fallbackFaults=0;
 JSON.stringify=function(value,...args){
  if(window.failFallback&&value?.status&&Number.isFinite(value.snapshot)){
   window.failFallback=false;window.fallbackFaults++;throw Error('Fictional local fallback failure');
  }
  return nativeStringify.call(this,value,...args);
 };
 window.Worker=class extends NativeWorker{
  set onmessage(handler){super.onmessage=e=>{
   const row=e.data.result?.rows?.[0];
   if(!row)return handler(e);
   if(window.releaseInvalid)return;
   row.after.res[0]=-1;
   row.assign[0]=-1;
   window.releaseInvalid=(fail=false)=>{window.failFallback=fail;handler(e);};
  };}
 };
}

try{
 for(const [text,accept] of [['0.19',true],['0.2',true],['0.20000000000000004',false],['0.21',false]]){
  await check('V210-QA-005 PM '+text,{...working(),goal:'cash',target:50000,capacity:0.3,res:[0,0,0,0],autoCapacity:false},async p=>{
   const before=await raw(p);
   await p.selectOption('#goal','resource');
   const sel=p.locator('#pile-rows select'),inp=p.locator('#pile-rows input');
   await sel.first().selectOption('cm');await inp.first().fill('0.1');await p.click('#pile-add');
   await sel.last().selectOption('pm');await inp.last().fill(text);await p.click('#pile-apply');
   if(accept){
    await p.waitForSelector('#stock-editor',{state:'hidden'});
    const saved=await raw(p);
    assert.deepEqual(JSON.parse(saved).profile.stockpile,{cm:0.1,pm:Number(text)});
    await p.reload();await ready(p);assert.equal(await raw(p),saved);
   }else{
    assert(await p.locator('#stock-editor').isVisible());
    assert.match(await p.innerText('#pile-space'),/Targets exceed capacity/);
    assert.equal(await raw(p),before);
   }
  },{width:320});
 }
 for(const doubleFailure of [false,true])await check('V210-QA-002 '+(doubleFailure?'fallback failure and Retry':'malformed reply and fallback'),working(),async p=>{
  await p.waitForFunction(()=>Boolean(window.releaseInvalid));
  const before=await raw(p);
  await p.fill('#stock-0','7793');
  await p.evaluate(fail=>window.releaseInvalid(fail),doubleFailure);
  if(doubleFailure){
   const retry=p.locator('[data-insight-link=retry]');
   await retry.waitFor();
   assert.equal(await p.evaluate(()=>window.fallbackFaults),1);
   assert.doesNotMatch(await p.innerText('#timeline'),/Projected after actions/);
   assert.equal(await p.inputValue('#stock-0'),'7793');
   assert.equal(await raw(p),before);
   await retry.click();
  }
  await p.waitForFunction(()=>document.querySelector('#next-objective')?.dataset.action==='ready');
  assert.match(await p.innerText('#timeline'),/Tolerance Control III/);
  assert.doesNotMatch(await p.innerText('#timeline'),/−1 CM|-1 CM|-1 \/ 0/);
  assert.equal(await p.inputValue('#stock-0'),'7793');
  assert.equal(await raw(p),before);
 },{inject:holdInvalidWorker});
 for(const capacity of [25.5,30,25.499999999999996]){
  const profile={...working(),goal:'resource',stockpile:{cm:18.9,equipment:6.6},goalResource:4,target:0,res:[0,0,0,0],capacity,autoCapacity:false,
   interval:24,visitMinutes:0,uptime:100,productionBuffer:'minimum',snapshot:now,assign:[0,0,0,0],schedule:{mode:'interval',times:[]},ships:[]};
  profile.staff.Operations={A:1};profile.unavailable.Operations=0;profile.staff.Delivery={};profile.unavailable.Delivery=0;
  await check('V210-QA-006 capacity '+capacity,profile,async p=>{
   const before=await raw(p);
   await settled(p);
   if(capacity>=25.5){
    await p.waitForFunction(()=>document.querySelector('#eta')?.textContent.includes('Dec'));
    assert.equal(await p.locator('#timeline .session-row').count(),4);
   }else{
    assert.match(await p.innerText('#next-objective'),/capacity|space|storage/i);
    assert.doesNotMatch(await p.innerText('#eta'),/Dec/);
   }
   assert.equal(await raw(p),before);
  });
 }
}finally{await browser.close();host.close();}
results('round2-repairs',checks,issues,{build:host.version(process.env.QA_BUILD)});

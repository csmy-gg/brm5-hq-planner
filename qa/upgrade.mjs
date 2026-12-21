// Rehearse a real same-origin guest upgrade. No staged build may contain a hosted backend.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {server,pw,environment,fixture,seed,ready,raw,shot,engine,build,results,now,key,seen,uiKey,out,watch} from './review-host.mjs';
const h=await server(),checks=[],issues=[];
const minor=process.env.QA_FROM==='v200',from=minor?'v200':'v151';
const previous=h.version(from),current=h.version(build);
assert.equal(previous.version,minor?'2.0.0':'1.5.1');assert.equal(current.version,minor?'2.1.0':'2.0.0');assert.notEqual(previous.id,current.id);
const welcome='[data-v2-welcome]',button='#release-update-button';
const sha=s=>createHash('sha256').update(s).digest('hex');
const snapshot=p=>p.evaluate(([key,ui])=>[localStorage.getItem(key),localStorage.getItem(ui)],[key,uiKey]);
const nameFor=d=>fs.readdirSync('output/review/'+d+'/assets').find(x=>/^index-.*\.js$/.test(x));
async function compare(p,initial,d,point){
 const after=await snapshot(p);
 const [hq,preferences]=after;
 d[point]={hq:sha(hq),preferences:sha(preferences)};
 assert.equal(d[point].hq,sha(initial[0]),point+' saved HQ bytes');
 assert.equal(d[point].preferences,sha(initial[1]),point+' preferences');
 assert.deepEqual(JSON.parse(hq),JSON.parse(initial[0]));
}
const loaded=async (p,d)=>assert.ok((await p.locator('script[src]').evaluateAll(t=>t.map(x=>x.src))).some(s=>s.endsWith(nameFor(d))),d+' asset loaded');
async function signal(p){await p.evaluate(time=>{window.testClock=time;window.dispatchEvent(new Event('focus'));},now+61000);}
async function trial(name,kind,mode,width){
 if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(name))return;
 const dir=fs.mkdtempSync(path.resolve(out,'session-'));
 let c,p;const data={};
 async function launch(){
  c=await pw[engine].launchPersistentContext(dir,{headless:true,viewport:{width,height:width<500?844:900},timezoneId:'Europe/Prague',locale:'en-GB',reducedMotion:'reduce'});
  await environment(c,h.origin,issues);
  p=c.pages()[0];if(p)watch(p,issues);else p=await c.newPage();
 }
 try{
  h.use(from);await launch();
  const profile=fixture(kind);
  if(minor&&mode==='direct')profile.res[1]=74.375;
  const theme=kind==='mature'?'christmas':'blueprint';
  await seed(p,h.origin,profile,{mode:kind==='early'?'easy':'advanced',theme,motion:'reduced',textSize:kind==='near'?150:100,largeControls:kind==='near'},{seen:minor});
  await ready(p,h.origin);await loaded(p,from);
  const before=await snapshot(p);
  assert.deepEqual(JSON.parse(before[0]).profile,profile);
  data.history=profile.history.length;data.scheduled=profile.session.scheduled;
  data.active=Object.values(profile.status).filter(x=>x.state==='active').map(x=>x.end);
  data.payments=profile.ships.map(x=>[x.value,x.end]);await compare(p,before,data,'before');
  await shot(p,name+'-'+from);
  let old;
  if(mode==='direct'){
   await p.goto('about:blank');h.use(build);await ready(p,h.origin);
  }else{
   if(mode==='draft'){
    await p.fill('#stock-0','7793');
   }
   if(mode==='parallel'){
    old=await c.newPage();await ready(old,h.origin);await loaded(old,from);
    await old.click('#edit-cash');await old.fill('#current-cash','8033');
    await p.bringToFront();
   }
   h.use(build);
   await signal(p);await p.waitForSelector('#release-update:not([hidden])');
   if(mode==='draft'){
    await p.waitForSelector(button+':disabled');
    assert.equal(await p.inputValue('#stock-0'),'7793');await compare(p,before,data,'draftUntouched');
    await shot(p,name+'-blocked');
    await p.press('#stock-0','Enter');
    const changed=JSON.parse(await raw(p));
    assert.equal(changed.profile.cash,7793);
    assert.equal(changed.profile.history.length,profile.history.length+1);
    before[0]=JSON.stringify(changed);
    await compare(p,before,data,'manualSave');
   }
   await p.waitForSelector(button+':enabled');
   if(mode==='retry'){
    // A non-JSON response models an interrupted update probe. The client must stay on the old build.
    await p.route('**/version.json',r=>r.fulfill({status:200,body:'{"format":'}),{times:1});
    await p.click(button);
    await p.waitForFunction(()=>document.querySelector('#release-update-hint').textContent.includes('Could not'));
    await loaded(p,from);await compare(p,before,data,'failedProbe');
   }
   await Promise.all([p.waitForNavigation({waitUntil:'load'}),p.click(button)]);await ready(p);
  }
  await loaded(p,build);
  if(minor){await p.waitForSelector('#next-objective');assert.equal(await p.locator(welcome).count(),0);}
  else await p.waitForSelector(welcome);
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('brm5-update-intent')),null);
  await compare(p,before,data,'upgraded');await shot(p,name+'-v2');
  if(!minor)await p.click(welcome+' [data-dismiss]');
  await p.reload();await ready(p);await loaded(p,build);
  assert.equal(await p.locator(welcome).count(),0);
  await compare(p,before,data,'refreshed');
  if(old){
   await loaded(old,from);assert.equal(await old.inputValue('#current-cash'),'8033');
   // A real v2 change must not be overwritten by the old tab's pending draft.
   await p.click('#edit-cash');await p.fill('#current-cash','9364');await p.press('#current-cash','Enter');
   const saved=JSON.parse(await raw(p));assert.equal(saved.profile.cash,9364);
   await old.bringToFront();await old.waitForSelector('#remote-update:not([hidden])');
   await old.press('#current-cash','Enter');
   assert.equal(JSON.parse(await raw(old)).profile.cash,9364);
   data.oldWriteBlocked=true;
   before[0]=JSON.stringify(saved);
  }
  await c.close();await launch();await ready(p,h.origin);await loaded(p,build);
  assert.equal(await p.locator(welcome).count(),0);
  await compare(p,before,data,'restart');
  checks.push({name,pass:true,data});console.log('PASS',name);
 }catch(e){console.error(name,e.message.slice(0,320));checks.push({name,pass:false,error:e.stack.slice(0,850),data});await shot(p,'failed-'+name).catch(()=>{});}
 finally{if(c)await c.close();}
}
await trial('update','mature','button',1440);
await trial('direct','near','direct',390);
await trial('retry','early','retry',390);
await trial('draft','early','draft',1366);
await trial('parallel','mature','parallel',1280);
h.close();results('upgrade',checks,issues,{origin:h.origin,previous,current});

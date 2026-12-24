import {server,pw,environment,fixture,seed,ready,raw,shot,engine,build,results,now,key,count,season,seen,uiKey,out} from './review-host.mjs';
import assert from 'node:assert/strict';
const h=await server(),b=await pw[engine].launch(),issues=[],checks=[];
const welcome='[data-v2-welcome]',status='#save-status',complete='#all-research-complete';
const phase=(p,value)=>p.waitForSelector(status+'[data-state="'+value+'"]',{timeout:1400});
async function check(name,options,exercise){
 if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(name))return;
 const [width,height]=options.size||[1366,800];
 const c=await b.newContext({viewport:{width,height},timezoneId:'Europe/Prague',locale:'en-GB',hasTouch:width<850,reducedMotion:'reduce'});
 await environment(c,h.origin,issues);
 const p=await c.newPage(),data={};
 try{
  await seed(p,h.origin,options.profile===undefined?fixture():options.profile,options.ui,{seen:true,...options,profile:undefined,inject:undefined});
  if(options.inject)await p.addInitScript(options.inject);
  await ready(p,h.origin);await exercise(p,data,c);checks.push({name,pass:true,data});
 }catch(e){console.error(name,e.message.slice(0,200));checks.push({name,pass:false,error:e.stack.slice(0,700),data});await shot(p,'failed-'+name).catch(()=>{});}
 finally{await c.close();}
}
await check('welcome',{seen:false,ui:{theme:'christmas'}},async p=>{
 const before=await raw(p);await p.waitForSelector(welcome,{timeout:1600});
 assert.match(await p.innerText(welcome),/v2\.0\.0 — The Planner Overhaul/);
 await shot(p,'welcome');await p.locator(welcome+' [data-continue]').focus();await p.keyboard.press('Enter');
 assert.equal(await p.locator(welcome).count(),0);
 await p.reload();await ready(p);assert.equal(await raw(p),before);assert.equal(await p.locator(welcome).count(),0);
});
await check('draft',{size:[390,844]},async p=>{
 const before=await raw(p);await p.click('#edit-cash');await p.fill('#current-cash','5735');
 await phase(p,'draft');assert.equal(await raw(p),before);
 await p.evaluate(()=>scrollTo(0,0));await shot(p,'unsaved-mobile');
 await p.press('#current-cash','Enter');await phase(p,'local');assert.equal(JSON.parse(await raw(p)).profile.cash,5735);
 await p.evaluate(()=>scrollTo(0,0));await shot(p,'local-mobile');
});
await check('quota',{inject:()=>{const save=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
 if(k.endsWith(':guest')&&!window.allowSave)throw new DOMException('Storage full','QuotaExceededError');return save.call(this,k,v);
};}},async p=>{
 const before=await raw(p);await p.click('#edit-cash');await p.fill('#current-cash','12580');await p.press('#current-cash','Enter');
 assert.equal(await raw(p),before);await phase(p,'error');
 await p.evaluate(()=>{scrollTo(0,0);window.dispatchEvent(new Event('focus'));});await shot(p,'write-failed');
 assert.equal(await p.inputValue('#current-cash'),'12580');
 await p.evaluate(()=>window.allowSave=true);await p.press('#current-cash','Enter');await phase(p,'local');
 assert.equal(JSON.parse(await raw(p)).profile.cash,12580);
 assert.equal(await p.isVisible('#persistent-error'),false,'Failed save message must clear on successful retry');
});
await check('storage-disabled',{inject:()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Unavailable','SecurityError')}})},async p=>{await phase(p,'error');assert.equal(await p.locator(welcome).count(),0);});
await check('completed',{profile:fixture('complete'),size:[1440,900]},async p=>{
 await p.waitForSelector(complete,{timeout:1000});
 assert.match(await p.innerText(complete),new RegExp('All research complete.*'+count+' / '+count,'s'));await shot(p,'completion');
 for(const goal of ['cash','resource']){await p.selectOption('#goal',goal);assert.equal(await p.inputValue('#goal'),goal);assert.ok(await p.isVisible(complete));}
});
await check('unconfirmed',{profile:fixture('near')},async p=>{assert.equal(await p.isVisible(complete),false);});
const ui=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),uiKey);
const clock=async(p,t)=>p.evaluate(t=>{window.testClock=t;document.dispatchEvent(new Event('visibilitychange'));},t);
const expires=Date.parse('2027-01-02T00:00:00+01:00');
await check('temporary-theme',{invitation:true,seen:false},async p=>{
 const before=await raw(p);
 assert.ok(await p.isVisible('.seasonal-invitation'));assert.equal(await p.locator(welcome).count(),0);
 await p.click('[data-seasonal-try]');await p.waitForSelector(welcome);
 assert.equal((await ui(p)).christmas.previous,'blueprint');
 await p.click('[data-dismiss]');await clock(p,expires-1);
 assert.equal((await ui(p)).theme,'christmas');await clock(p,expires);
 await p.waitForFunction(()=>document.documentElement.dataset.theme==='blueprint');
 assert.equal((await ui(p)).theme,'blueprint');assert.equal(await raw(p),before);
 await p.reload();await ready(p);assert.equal(await p.locator('.seasonal-invitation').count(),0);
});
await check('manual-theme',{invitation:true,seen:false},async p=>{
 await p.click('[data-seasonal-later]');await p.waitForSelector(welcome);await p.click('[data-dismiss]');
 await p.locator('[data-open-settings]').first().click();await p.click('[data-settings-group="0"]');
 await p.click('#settings-drawer .seasonal-choices summary');await p.click('#preview-christmas');
 await p.click('#settings-save');await p.keyboard.press('Escape');await p.waitForSelector('#settings-drawer',{state:'hidden'});
 await clock(p,expires+1);assert.equal((await ui(p)).theme,'christmas');assert.equal((await ui(p)).christmas,undefined);
 await p.reload();await ready(p);
 assert.equal(await p.locator('.seasonal-invitation').count(),0);assert.equal(await p.locator(welcome).count(),0);
});
await check('dismiss-and-edit',{invitation:true,seen:false},async p=>{
 await p.fill('#stock-0','19875');await p.click('[data-seasonal-later]');await phase(p,'draft');
 await p.waitForTimeout(920);assert.equal(await p.locator(welcome).count(),0);
 await p.press('#stock-0','Enter');await p.waitForSelector(welcome);
 assert.equal(JSON.parse(await raw(p)).profile.cash,19875);
 await p.focus('[data-dismiss]');await p.keyboard.press('Escape');assert.equal(await p.locator(welcome).count(),0);
});
await check('checkin-deferral',{invitation:true,seen:false},async p=>{
 await p.click('#finish-session-top');await p.waitForSelector('#finish-session-dialog[open]');
 // Other-tab dismissal while the dialog is occupying the top layer.
 await p.evaluate(k=>{localStorage.setItem(k,'seen');window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:'seen'}));},season);
 await p.waitForTimeout(915);assert.equal(await p.locator(welcome).count(),0);await p.keyboard.press('Escape');
 await p.waitForSelector(welcome);
});
await check('new-browser',{seen:false,profile:null,stale:true},async p=>{
 assert.equal(await p.locator(welcome).count(),0);await phase(p,'empty');
 const fresh=fixture();await p.evaluate(([k,profile])=>localStorage.setItem(k,JSON.stringify({format:1,profile,baseRevision:0,dirty:false,mutationId:crypto.randomUUID()})),[key,fresh]);
 await p.reload();await ready(p);assert.equal(await p.locator(welcome).count(),0);
});
await check('notice-storage-denied',{seen:false,inject:()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
 if(k==='brm5-update-notice-seen')throw Error('disabled');return set.call(this,k,v);
};}},async p=>{
 await phase(p,'local');assert.equal(await p.locator(welcome).count(),0);
 await p.fill('#stock-0','298');await p.press('#stock-0','Enter');assert.equal(JSON.parse(await raw(p)).profile.cash,298);
});
await check('tabs-once',{seen:false},async(p,d,c)=>{
 await p.waitForSelector(welcome);const tab=await c.newPage();await ready(tab,h.origin);
 assert.equal(await tab.locator(welcome).count(),0);
 await tab.fill('#stock-0','995');await tab.press('#stock-0','Enter');
 await p.waitForFunction(()=>document.getElementById('stock-0').value==='995');
 assert.equal(JSON.parse(await raw(p)).profile.cash,995);
});
await check('expired-confirm-undo',{profile:fixture('elapsed')},async p=>{
 await clock(p,now+45*86400000);
 assert.equal(await p.isVisible(complete),false);
 await p.waitForSelector('[data-collect]:enabled');await p.waitForSelector('[data-complete="142"]:enabled');
 const start=JSON.parse(await raw(p)).profile,amount=start.ships[0].value;
 await p.locator('[data-collect]').first().evaluate(btn=>{btn.click();btn.click();});
 let after=JSON.parse(await raw(p)).profile;
 assert.equal(after.cash,start.cash+amount);assert.equal(after.ships.length,0);
 await p.locator('[data-complete="142"]').first().evaluate(btn=>{btn.click();btn.click();});
 await p.waitForSelector(complete);after=JSON.parse(await raw(p)).profile;
 assert.equal(after.status[142].state,'done');assert.equal(after.cash,start.cash+amount);
 await p.locator('#undo').evaluate(btn=>btn.click());assert.equal(await p.isVisible(complete),false);
 assert.equal(JSON.parse(await raw(p)).profile.status[142].state,'active');
 await p.reload();await ready(p);assert.equal(await p.isVisible(complete),false);
});
const limited=fixture();limited.res=[0,0,800,0];limited.cash=100;limited.reserve=0;limited.power=0;
limited.unavailable.Operations=8;limited.unavailable.Delivery=2;limited.assign=[0,0,0,0];
await check('constrained',{profile:limited},async p=>{
 await p.waitForFunction(()=>!document.querySelector('#eta').textContent.includes('Updating'));
 const state=JSON.parse(await raw(p)).profile;
 assert.equal(state.power,0);assert.equal(await p.locator('[data-ws-action="research-start"]:enabled').count(),0);
 assert.doesNotMatch(await p.innerText('#eta'),/Estimated |reached|replacement/);
 await p.click('#finish-session-top');await p.waitForSelector('#finish-session-dialog[open]');
 assert.equal(await p.locator('[data-ws-action="research-start"]:enabled,[data-ws-action="dispatch"]:enabled').count(),0);
 assert.equal(JSON.parse(await raw(p)).profile.cash,100);await p.keyboard.press('Escape');
});
for(const [theme,width,height,textSize] of [['blueprint',320,640,150],['christmas',390,844,100],['system',384,824,100],['dark',412,915,100],['light',768,1024,100],['contrast',1024,768,125],['halloween',1920,1080,100]]){
 await check('theme-'+theme,{seen:false,size:[width,height],ui:{theme,textSize}},async(p,data)=>{
  await p.waitForSelector(welcome);await shot(p,'theme-'+theme);
  async function measure(){
   const layout=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const status=rect('#save-status'),logo=rect('.brand > span'),menu=rect('#nav-toggle');
    const bad=Array.from(document.querySelectorAll('[data-v2-welcome] button,[data-v2-welcome] a,[data-v2-welcome] h2,#save-status')).filter(el=>{
     const r=el.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+1;
    });
    return {width:innerWidth,excess:document.documentElement.scrollWidth-innerWidth,bad:bad.length,
     brandOverlap:Math.round(logo.bottom-status.top),menuOverlap:menu.width>0&&status.bottom>menu.top&&status.top<menu.bottom?status.right-menu.left:0};
   });
   (data.geometry??=[]).push(layout);
   assert.ok(layout.excess<=1&&!layout.bad&&layout.brandOverlap<=1&&layout.menuOverlap<=1,JSON.stringify(layout));
  }
  await measure();
  if(width<800){await p.setViewportSize({width:height,height:width});await measure();}
  await p.click('[data-continue]');assert.equal(await p.locator(welcome).count(),0);
  assert.equal(await p.evaluate(()=>document.activeElement.id),'today');
  await p.evaluate(()=>location.hash='staff');await p.evaluate(()=>location.hash='research');await p.goBack();
  assert.equal(await p.evaluate(()=>location.hash),'#staff');
 });
}
await b.close();h.close();results('candidate',checks,issues,{version:h.version(build)});

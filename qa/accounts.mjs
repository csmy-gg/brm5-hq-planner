import {server,pw,environment,fixture,seed,ready,shot,engine,build,results,seen,uiKey} from './review-host.mjs';
import assert from 'node:assert/strict';
const h=await server(),b=await pw[engine].launch(),issues=[],checks=[];
h.use(build+'-accounts');
const welcome='[data-v2-welcome]',status='#save-status',account='brm5-public-v2:127:account:alpha',guest='brm5-public-v2:127:guest';
const phase=(p,value)=>p.waitForSelector(status+'[data-state="'+value+'"]',{timeout:2400});
function mock({profile,logged}){
 const who=id=>id?{user:{id,email:id+'@example.invalid'}}:null;
 let notify;
 const q=window.transport={id:logged?'alpha':null,offline:false,writes:0,params:null,
  row:{revision:1,profile},change(id){q.id=id;notify('SESSION',who(id));}};
 window.testClient={
  auth:{
   getSession:async()=>({data:{session:who(q.id)}}),
   onAuthStateChange(fn){notify=fn;},
   async signInWithOAuth(params){q.params=params;q.change('alpha');return {};},
   async signOut(){q.change(null);return {};}
  },
  from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{
   if(q.offline)throw Error('offline');
   return {data:structuredClone(q.row)};
  }})})}),
  rpc:async(_,params)=>{
   const owner=q.id;
   if(q.hold)await new Promise(r=>q.release=r);
   if(q.offline)return {error:{code:'network'}};
   if(q.id!==owner||params.p_expected_revision!==q.row.revision)return {error:{code:'40001'}};
   q.row={revision:q.row.revision+1,profile:structuredClone(params.p_profile),last_mutation_id:params.p_mutation_id};
   q.writes++;
   return {data:[{revision:q.row.revision}]};
  }
 };
}
async function check(name,opts,fn){
 const c=await b.newContext({viewport:{width:1440,height:940},timezoneId:'Europe/Prague',locale:'en-GB'});
 await environment(c,h.origin,issues);
 await c.route(h.origin+'/auth/v1/settings',r=>r.fulfill({json:{external:{google:true,discord:true}}}));
 const p=await c.newPage();
 try{
  await seed(p,h.origin,null,{}, {seen:!opts.upgrade});
  if(opts.guest)await p.evaluate(({profile,guest})=>localStorage.setItem(guest,JSON.stringify({format:1,profile,baseRevision:0,dirty:false,mutationId:crypto.randomUUID()})),{profile:{...fixture(),cash:4507},guest});
  await p.addInitScript(mock,{profile:fixture(),logged:!opts.signedOut});
  await ready(p,h.origin);await fn(p);
  checks.push({name,pass:true});console.log('PASS',name);
 }catch(e){console.error(name,e.message.slice(0,200));checks.push({name,pass:false,error:e.stack.slice(0,720)});await shot(p,'failed-'+name).catch(()=>{});}
 finally{await c.close();}
}
const edit=async(p,x)=>{await p.fill('#stock-0',String(x));await p.press('#stock-0','Enter');};
const cash=p=>p.evaluate(()=>transport.row.profile.cash);
const device=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),account);
const again=p=>p.evaluate(()=>window.dispatchEvent(new Event('online')));
const overhaul=h.version(build).version==='2.0.0';
if(!overhaul)await check('stockpile-sync',{},async p=>{
 await phase(p,'synced');await p.selectOption('#goal','resource');
 await p.fill('#pile-rows input','45');await p.click('#pile-add');await p.locator('#pile-rows input').last().fill('50');
 await p.click('#pile-apply');await p.waitForFunction(()=>transport.row.profile.stockpile?.fuel===45);
 await phase(p,'synced');assert.deepEqual((await device(p)).profile.stockpile,{fuel:45,cm:50});
 await edit(p,38900);await phase(p,'synced');
 assert.deepEqual(await p.evaluate(()=>transport.row.profile.stockpile),{fuel:45,cm:50});
});
await check('account-welcome',{upgrade:true},async p=>{
 await phase(p,'synced');
 if(overhaul){await p.waitForSelector(welcome);await p.click('[data-continue]');}
 else{await p.waitForSelector('#next-objective');assert.equal(await p.locator(welcome).count(),0);}
 assert.equal((await device(p)).profile.cash,42500);
 assert.equal(await p.evaluate(()=>transport.writes),0);
});
for(const provider of ['google','discord'])await check('mock-'+provider,{signedOut:true,guest:true},async p=>{
 await phase(p,'local');await p.click('[data-sign-in="'+provider+'"]');await phase(p,'review');
 const params=await p.evaluate(()=>transport.params);
 assert.equal(params.provider,provider);assert.equal(params.options.redirectTo,h.origin+'/auth/callback');
 await p.getByRole('button',{name:'Use account save',exact:true}).click();
 await p.click('[data-recovery-no]');await phase(p,'synced');
 assert.equal(await p.inputValue('#stock-0'),'42500');
 await p.click('#sign-out');await phase(p,'local');
 assert.equal(await p.inputValue('#stock-0'),'4507');
});
await check('delayed-ack',{},async p=>{
 await phase(p,'synced');await p.evaluate(()=>transport.hold=true);await edit(p,3619);await phase(p,'pending');
 await p.waitForFunction(()=>!!transport.release);
 await edit(p,4728);assert.equal((await device(p)).profile.cash,4728);
 await p.evaluate(()=>{const release=transport.release;transport.release=null;release();});
 await p.waitForFunction(()=>transport.writes===1&&!!transport.release);
 assert.equal(await cash(p),3619);await phase(p,'pending');
 await p.evaluate(()=>{transport.hold=false;transport.release();});
 await phase(p,'synced');assert.equal(await cash(p),4728);assert.equal((await device(p)).dirty,false);
});
await check('offline-retry',{},async p=>{
 await phase(p,'synced');await p.evaluate(()=>transport.offline=true);
 await edit(p,14367);await phase(p,'offline');assert.equal(await cash(p),42500);
 assert.equal((await device(p)).profile.cash,14367);
 await p.evaluate(()=>transport.offline=false);await again(p);await phase(p,'synced');assert.equal(await cash(p),14367);
});
await check('external-conflict',{},async p=>{
 await phase(p,'synced');await p.evaluate(()=>{transport.row.revision++;transport.row.profile.cash=19178;});
 await edit(p,27605);await phase(p,'review');assert.equal(await cash(p),19178);
 assert.equal((await device(p)).profile.cash,27605);
 await p.getByRole('button',{name:'Use account save',exact:true}).click();
 await p.click('[data-recovery-no]');await phase(p,'synced');assert.equal((await device(p)).profile.cash,19178);
});
await check('expire-during-choice',{guest:true,upgrade:true},async p=>{
 await phase(p,'review');assert.equal(await p.locator(welcome).count(),0);
 await p.evaluate(()=>transport.change(null));await phase(p,'local');
 assert.equal(await p.inputValue('#stock-0'),'4507');
 assert.equal(await p.isVisible('#account-dialog'),false);
 assert.equal(await p.locator('#save-comparison').innerText().then(s=>s.includes('42,500')),false);
});
await check('expire-during-recovery',{guest:true,upgrade:true},async p=>{
 await phase(p,'review');
 await p.getByRole('button',{name:'Use account save',exact:true}).click();
 await p.waitForSelector('#recovery-dialog[open]');
 await p.evaluate(()=>transport.change(null));await phase(p,'local');
 assert.equal(await p.isVisible('#recovery-dialog'),false);
 assert.equal(await p.inputValue('#stock-0'),'4507');
});
await check('defer-until-recovery',{guest:true,upgrade:true},async p=>{
 await phase(p,'review');assert.equal(await p.locator(welcome).count(),0);
 await p.getByRole('button',{name:'Use account save',exact:true}).click();await p.waitForSelector('#recovery-dialog[open]');
 assert.equal(await p.locator(welcome).count(),0);
 await p.click('[data-recovery-no]');
 if(overhaul)await p.waitForSelector(welcome);
 else{await p.waitForSelector('#next-objective');assert.equal(await p.locator(welcome).count(),0);}
});
await b.close();h.close();results('accounts',checks,issues,{version:h.version(build+'-accounts'),mode:'injected transport only'});

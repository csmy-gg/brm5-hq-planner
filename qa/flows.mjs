import {pw,engine,pageFor,stable,save,issues,guest,shot,variant,origin,sample,now} from './browser.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await pw[engine].launch(),results=[];
async function test(name,options,run){
 if(process.env.ONLY&&!new RegExp(process.env.ONLY).test(name))return;
 let p;
 try{
  p=await pageFor(browser,options);await stable(p);
  const el=s=>p.locator(s).first();
  const click=async s=>el(s).click();
  const open=async s=>{if(!await el(s).evaluate(e=>e.open))await click(s+'>summary')};
  const go=async hash=>{await p.evaluate(hash=>location.hash=hash,hash);await p.waitForTimeout(140)};
  const tools=async name=>{
   if(variant==='before')return;
   await click('#open-'+name);
   await el('#research-'+name+'-panel').waitFor();
  };
  const show=async name=>{if(variant!=='before')await click('#research-'+name+'-panel .show-results')};
  await run({p,el,click,open,go,tools,show,read:()=>guest(p)});
  results.push({name,pass:true});console.log('PASS',name);
 }catch(e){results.push({name,pass:false,error:e.stack.slice(0,1250)});console.log('FAIL',name,e.message.slice(0,210));if(p)await shot(p,'failure-'+name).catch(()=>{})}
 finally{if(p)await p.context().close();save('flows',{results,issues})}
}
const adv={mode:'advanced',layout:'cards'};
try{
await test('fresh-setup',{seed:false},async({el,click,open,read})=>{
 assert.equal(await el('#stock-0').inputValue(),'0');
 if(await el('[data-seasonal-later]').isVisible())await click('[data-seasonal-later]');
 await open('#setup-guide');await click('#finish-setup');await el('#persistent-error').waitFor();
 await click('#persistent-error button');await open('.guide-research-picker');
 await el('#guide-research-search').fill('Fabrication');await click('[data-selection="0"]');
 await click('#guide-research-form button[type=submit]');assert.equal((await read()).status[100].state,'done');
 await click('[data-selection="0"]');await click('#guide-research-form button[type=submit]');assert.equal((await read()).status[100].state,'todo');
 await click('.guide-steps a[href="#inventory"]');await el('#stock-0').fill('9400');await click('#inventory button');assert.equal((await read()).cash,9400);
 await click('a[data-settings-section="3"]');await el('#power').fill('120');await el('#auto-capacity').uncheck();await el('#capacity').fill('320');
 await click('[data-settings-group="2"]');await el('#anchor').fill('2026-12-19T15:00');
 await click('#settings-save');await click('#close-settings');await click('#finish-setup');
 assert.equal((await read()).setupComplete,true);
});
await test('navigation',adv,async({p,el,click})=>{
 for(const id of ['stock','staff','research','plan','history','guide','today']){
  await click('.sidebar nav a[href="#'+id+'"]');await p.waitForURL('**/#'+id);await p.waitForTimeout(340);assert.ok(await el('#'+id).isVisible());
 }
 await click('#feedback-button');await el('#feedback-panel').waitFor();await p.keyboard.press('Escape');
 await p.goto(origin+'/privacy.html');assert.match(await p.title(),/Privacy/i);
});
await test('research-and-cost',adv,async({p,el,click,read,tools,show})=>{
 const prev=await read();await tools('search');await el('#search').fill('formative');await show('search');
 await tools('filters');await el('#research-source').selectOption('Manufacturing');await show('filters');
 assert.equal(await p.locator('[data-research-card]').count(),1);
 await click('[data-start="104"]');const next=await read();assert.equal(next.cash,prev.cash-2000);assert.equal(next.status[104].end,now+900000);
 await tools('filters');await click('[data-filter=active]');await show('filters');await click('[data-research-card="104"] [data-edit-research-time]');
 await el('[data-research-card="104"] [data-research-minutes]').fill('60');await click('[data-research-card="104"] [data-save-research-time]');assert.equal((await read()).status[104].end,next.status[104].end);
 await el('[data-research-card="104"] [data-research-minutes]').fill('0');await click('[data-research-card="104"] [data-save-research-time]');
 await click('[data-research-card="104"] [data-complete]');assert.equal((await read()).status[104].state,'done');
 await tools('filters');await click('#clear-research-filters');await el('#research-layout').selectOption('compact');await show('filters');await tools('search');await el('#search').fill('Mechanical Joining III');await show('search');
 await p.reload();await stable(p);assert.equal(await el('#search').inputValue(),'Mechanical Joining III');assert.equal((await read()).status[104].state,'done');
 await tools('search');await el('#search').fill('not-in-list');await show('search');await click('[data-clear-research]');assert.equal(await p.locator('[data-research-card]').count(),96);
});
await test('already-paid',{...adv,profile:{...sample(),cash:0,res:[0,0,0,0]}},async({el,click,read})=>{
 await el('#research-start-search').fill('Formative');await el('#research-start-item').selectOption('104');assert.ok(await el('#record-research-start').isDisabled());
 await click('#research-paid');await click('#record-research-start');const s=await read();assert.equal(s.status[104].state,'active');assert.equal(s.cash,0);assert.deepEqual(s.res,[0,0,0,0]);
});
await test('staff-delivery',adv,async({el,click,read})=>{
 await el('[data-area="Operations"][data-rank="S++"]').fill('12');await click('#staff-form button[type=submit]');assert.equal((await read()).staff.Operations['S++'],12);
 await el('#assign-0').fill('4');await click('#allocation button');assert.equal((await read()).assign[0],4);
 await el('#sale-qty').fill('5');await click('#sale button[type=submit]');const s=await read();assert.equal(s.ships.length,1);assert.equal(s.res[2],175);
 await click('#sale [data-edit-delivery-time]');await el('#sale [data-timer-hours]').fill('0');await el('#sale [data-timer-minutes]').fill('0');await click('#sale [data-save-delivery-time]');await click('#sale [data-collect]');assert.equal((await read()).cash,s.cash+s.ships[0].value);
});
await test('stock-restore',adv,async({el,p,click,read})=>{
 await el('#stock-0').fill('-1');await click('#inventory button');assert.equal((await read()).cash,42500);
 await el('#stock-0').fill('68100');await click('#inventory button');assert.equal((await read()).cash,68100);
 await click('[data-restore-history]');assert.equal((await read()).cash,42500);
 await click('[data-open-settings]');await click('[data-settings-group="4"]');await click('#undo');assert.equal((await read()).cash,68100);
 const download=p.waitForEvent('download');await click('#export');const file=await (await download).path();assert.equal(JSON.parse(fs.readFileSync(file)).cash,68100);
 await el('#import').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForTimeout(160);assert.equal((await read()).cash,68100);
 await el('#import').setInputFiles({name:'example.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sample()))});await p.waitForTimeout(220);assert.equal((await read()).cash,42500);
});
await test('settings',{},async({p,click,el})=>{
 await click('[data-open-settings]');for(const i of [1,2,3,4,0]){await click('[data-settings-group="'+i+'"]');assert.ok(await el('[data-settings-panel="'+i+'"]').isVisible())}
 await el('#theme').selectOption('dark');await p.keyboard.press('Escape');await click('#settings-discard');assert.equal(await el('html').getAttribute('data-theme'),'blueprint');
 await click('[data-open-settings]');await el('#ui-mode').selectOption('advanced');await click('[data-settings-group="1"]');await el('#ui-motion').selectOption('reduced');await el('#ui-large-controls').check();await click('#settings-save');await p.reload();await stable(p);assert.equal(await el('html').getAttribute('data-motion'),'reduced');assert.equal(await el('html').getAttribute('data-ui-mode'),'advanced');
});
await test('checkin',{},async({p,el,click,read})=>{
 await click('#finish-session-top');await el('#finish-session-dialog[open]').waitFor();await click('#workspace-refresh');await p.waitForTimeout(300);await click('#cancel-finish-dialog');
 await click('#finish-session-top');await el('#finish-session-dialog[open]').waitFor();await click('#confirm-finish-dialog');await el('#finish-session-dialog').waitFor({state:'hidden'});assert.equal((await read()).session.completed.length,1);
 await click('#extra-checkin');await el('#finish-session-dialog[open]').waitFor();await p.keyboard.press('Escape');
});
await test('slow-and-mobile',{size:[390,844],motion:'reduce',slow:100},async({p,el,click,tools,show})=>{
 assert.equal(await el('html').getAttribute('data-motion'),'reduced');await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.className),'skip-link');await p.keyboard.press('Enter');await p.waitForURL('**/#today');
 await click('.sidebar nav a[href="#research"]');await tools('search');await el('#search').fill('mechanical');await el('#search').fill('mechanical joining iii');await show('search');assert.equal(await p.locator('[data-research-card]').count(),1);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
});
if(variant!=='before'){
 await test('review',{profile:{...sample(),status:Object.fromEntries(Object.keys(sample().status).map(id=>[id,{state:'todo'}]))}},async({p,el,click,read,tools,show})=>{
  const before=await read();
  await click('[data-pick="101"]');await tools('search');await el('#search').fill('Stock Handling I');await show('search');await click('[data-pick="102"]');
  await click('#review-costs');assert.match(await el('#cost-body').innerText(),/2 selected · 3 including prerequisites · 1 shared/);
  assert.equal(await el('#cost-body dd').innerText(),'$6,000');await shot(p,'cost-review');
  await click('#cost-body [data-inspect="100"]');assert.equal(await el('[data-research-card="100"] details').evaluate(n=>n.open),true);
  await click('[data-pick="101"]');assert.equal(await el('#review-costs').innerText(),'Review costs (1)');await click('#clear-picks');
  await tools('filters');await el('#research-sort').selectOption('cash');await show('filters');const costs=await p.locator('.research-card .cost').allInnerTexts();const numbers=costs.map(c=>Number(c.replace(/[^0-9]/g,'')));assert.deepEqual(numbers,[...numbers].sort((a,b)=>a-b));
  await tools('search');for(let i=0;i<8;i++){await el('#search').fill(i%2?'':'fabrication')}
  assert.equal(await p.locator('[data-research-card]').count(),96);
  assert.deepEqual(await read(),before);
 });
 await test('mobile-nav',{size:[320,640]},async({p,click,el})=>{
  for(const id of ['staff','plan','history','guide']){
   await click('#nav-toggle');await click('#sections a[href="#'+id+'"]');await p.waitForTimeout(140);assert.equal(await el('#nav-toggle').getAttribute('aria-expanded'),'false');assert.ok(await el('#'+id).isVisible());
  }
  await click('#nav-toggle');await p.keyboard.press('Escape');assert.equal(await el('#nav-toggle').getAttribute('aria-expanded'),'false');
 });
 await test('draft-and-status',{},async({el,open,click,read})=>{
  await el('#stock-0').fill('12345');await open('[data-research-card="104"] .research-extra');await open('[data-research-card="104"] .advanced-control');
  await el('[data-status="104"]').selectOption('done');assert.equal((await read()).status[104].state,'done');assert.equal(await el('#stock-0').inputValue(),'12345');assert.equal((await read()).cash,42500);
  await click('#inventory button');await click('#finish-session-top');await el('#ws-cash').fill('900');await click('#close-finish-dialog');await click('#workspace-discard-close');assert.equal((await read()).cash,12345);
 });
 await test('large-text',{size:[320,640],scale:150,extra:{largeControls:true}},async({p,click})=>{
  await shot(p,'large');await click('.settings-nav');await click('[data-settings-group="2"]');await shot(p,'large-schedule');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#settings-drawer').scrollWidth<=innerWidth+1));
 });
}
}finally{await browser.close();console.log('issues',issues.slice(0,3));if(issues.length||results.some(r=>!r.pass))process.exitCode=1}

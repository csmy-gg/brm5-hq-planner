import assert from 'node:assert/strict';
import {server,pw,environment,seed,ready,raw,shot,engine,build,results,now} from './review-host.mjs';
import {scene} from './insight-fixtures.mjs';
const h=await server(),checks=[],issues=[],layouts=[];
const original=build==='v200';
const browser=await pw[engine].launch();
const expect={ready:'ready',waiting:'produce',reserve:'dispatch',several:'adjust',horizon:'produce',complete:'complete',delivery:'delivery',confirm:'confirm',fuel:'dispatch'};
const wait=(p,action)=>p.waitForFunction(a=>document.querySelector('#next-objective')?.dataset.action===a,action);
async function test(name,key,ui,run,init,initialAction=expect[key]){
 if(original&&!name.startsWith('manual check-in'))return;
 const c=await browser.newContext({viewport:{width:1440,height:900},timezoneId:'Europe/Prague',locale:'en-GB',reducedMotion:'reduce'});
 try{
  await environment(c,h.origin,issues);if(init)await c.addInitScript(init);
  const p=await c.newPage();p.setDefaultTimeout(7500);
  await seed(p,h.origin,scene(key,now),ui,{seen:true});await ready(p,h.origin);
  if(original)await p.waitForFunction(()=>document.querySelector('#timeline').textContent.includes('Tolerance Control III'));
  else await wait(p,initialAction);
  const before=await raw(p);
  assert.ok(await p.locator('#next-objective li').count()<=3);
  await run(p,before);checks.push({name,pass:true});
 }catch(e){console.error(name,e.message.slice(0,170));checks.push({name,pass:false,error:e.stack.slice(0,600)});}
 finally{await c.close();}
}
const link=k=>'#next-objective [data-insight-link="'+k+'"]';
const capture=async (p,name)=>{await p.locator('#today .hero').screenshot({path:'output/review/'+(process.env.SERIES||build)+'-'+engine+'/'+name+'.png',animations:'disabled'});};
try{
 for(const [index,key] of Object.keys(expect).entries()){
  const theme=['blueprint','dark','christmas','light','contrast','system','halloween'][index%7];
  await test(key,key,{theme,mode:index%2?'easy':'advanced'},async(p,before)=>{
   if(key==='complete'){
    assert.ok(await p.isVisible('#all-research-complete'));assert.ok(!await p.isVisible('#next-objective'));return;
   }
   assert.ok(await p.isVisible('#next-objective'));
   if(key==='horizon')assert.match(await p.innerText('#eta'),/Beyond 160/);
   if(key==='several')assert.equal(await p.locator('#next-objective li').count(),3);
   await p.focus('#forecast-toggle');await p.keyboard.press('Enter');assert.ok(await p.isVisible('#forecast-breakdown'));
   if(key==='fuel')assert.match(await p.innerText('#forecast-breakdown'),/Optional fuel sale/);
   if(key==='waiting'||key==='delivery')assert.doesNotMatch(await p.innerText('#next-objective'),/research/i);
   const widths=key==='several'?[320,375,384,390,412,568,768,844,1024,1440,1920,2560,3440]:[index%2?375:1366];
   for(const width of widths){
    await p.setViewportSize({width,height:width>=1920?1080:width===568?320:width===844?390:850});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const dims=await p.evaluate(()=>{
     const vw=document.documentElement.clientWidth;
     const outside=[...document.querySelectorAll('.hero :is(button,select,strong,dd,h3,p)')].filter(e=>{
      const r=e.getBoundingClientRect();return r.width&&(r.left< -1||r.right>vw+1||e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON');
     }).map(e=>e.id||e.className);
     return {vw,scrollWidth:document.documentElement.scrollWidth,outside};
    });
    layouts.push({key,theme,width,...dims});assert.ok(dims.scrollWidth<=dims.vw+1&&!dims.outside.length,JSON.stringify(dims));
    if(engine==='chromium'&&['reserve','fuel','horizon'].includes(key))await capture(p,key+'-expanded');
   }
   await p.click('#forecast-toggle');assert.ok(!await p.isVisible('#forecast-breakdown'));
   if(engine==='chromium'&&['waiting','several','ready','delivery','confirm'].includes(key)){
    await p.setViewportSize({width:key==='waiting'?390:1440,height:900});await capture(p,key);
   }
   assert.equal(await raw(p),before);
  });
 }
 await test('filtered shortcut preserves balance draft and preference','ready',{mode:'easy',filter:'done',search:'Science'},async(p,before)=>{
  await p.fill('#stock-0','17401');await p.focus(link('research'));await p.keyboard.press('Enter');
  await p.waitForSelector('#temporary-research');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.researchCard),'2');
  await p.click('#temporary-research button');assert.equal(await p.inputValue('#search'),'Science');
  assert.equal(await p.inputValue('#stock-0'),'17401');assert.equal(await raw(p),before);
 });
 await test('keyboard, settings, assignments and plan shortcuts','several',{mode:'easy',textSize:150,largeControls:true},async(p,before)=>{
  await p.setViewportSize({width:320,height:680});await p.click(link('planning'));await p.waitForSelector('#settings-drawer[open]');
  await p.keyboard.press('Escape');await p.waitForSelector('#settings-drawer',{state:'hidden'});
  await p.click(link('ops'));assert.ok(await p.isVisible('#allocation'));assert.equal(await p.evaluate(()=>document.activeElement.id),'allocation');
  await p.click('#forecast-toggle');await p.click('#forecast-breakdown button');assert.ok(await p.isVisible('#timeline'));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.equal(await raw(p),before);
 });
 await test('timer transition, collect and Undo','delivery',{},async(p,before)=>{
  await p.fill('#stock-0','15550');await p.evaluate(t=>{window.testClock=t+5400000;document.dispatchEvent(new Event('visibilitychange'));},now);
  await wait(p,'collect');assert.equal(await p.inputValue('#stock-0'),'15550');assert.equal(await raw(p),before);
  await p.click(link('delivery'));await p.click('#active-deliveries [data-collect]');await wait(p,'complete');
  assert.equal(JSON.parse(await raw(p)).profile.cash,20000);
  await p.click('[data-open-settings]');await p.click('[data-settings-group="4"]');await p.click('#undo');
  await wait(p,'collect');assert.equal(JSON.parse(await raw(p)).profile.cash,17000);
 });
 await test('manual check-in selection never alters dashboard forecast','ready',{},async(p,before)=>{
  await p.click('#finish-session-top');await p.waitForSelector('#finish-session-dialog[open]');
  await p.click('.ws-other-research summary');await p.selectOption('#ws-research-choice','144');await p.click('[data-ws-action="add-research"]');
  await p.keyboard.press('Escape');await p.waitForSelector('#finish-session-dialog',{state:'hidden'});
  await p.click('#show-all');if(!original)await wait(p,'ready');
  assert.match(await p.innerText('#hero-detail'),/^1 research start /);assert.equal(await raw(p),before);
 });
 await test('unavailable Worker uses the same forecast','ready',{},async(p,before)=>{
  assert.match(await p.innerText('#next-objective'),/Tolerance Control III/);assert.equal(await raw(p),before);
 },()=>{window.Worker=class{constructor(){throw Error('offline test');}};});
 await test('failed calculation can retry from the unmodified saved HQ','ready',{},async(p,before)=>{
  assert.match(await p.innerText('#eta'),/unavailable/i);
  assert.doesNotMatch(await p.innerText('#timeline'),/Goal reached|Tolerance Control III/);
  await p.fill('#stock-0','17401');await p.focus(link('retry'));await p.keyboard.press('Enter');
  await wait(p,'ready');assert.equal(await p.inputValue('#stock-0'),'17401');
  assert.equal(await raw(p),before);assert.match(await p.innerText('#next-objective'),/Tolerance Control III/);
 },()=>{
  // Break only the request's disposable copy so the first local fallback also fails.
  window.Worker=class{postMessage({profile}){profile.status=null;throw Error('test failure');}terminate(){}};
 },'error');
 await test('a delivery shortage opens Delivery without discarding an Operations draft','several',{mode:'easy'},async(p,before)=>{
  const field='#staff-form [data-area="Operations"][data-rank="S++"]';
  if(!await p.isVisible(field))await p.locator('#staff .easy-details > summary').first().click();
  await p.fill(field,'6');await p.click('[data-constraint="delivery-capacity"] button');
  assert.equal(await p.inputValue('#easy-department'),'Delivery');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'staff-form');
  assert.equal(await p.inputValue(field),'6');assert.equal(await raw(p),before);
 });
 await test('real start, elapsed timer, confirmation, undo and draft safety','ready',{mode:'easy'},async(p,before)=>{
  await p.click(link('research'));await p.click('[data-start="2"]');await wait(p,'timer');
  const started=JSON.parse(await raw(p)).profile;assert.equal(started.cash,20000);
  assert.equal(started.status[2].end,now+8*3600000);
  await p.fill('#stock-0','17401');await p.focus(link('research'));
  await p.evaluate(t=>{window.testClock=t;document.dispatchEvent(new Event('visibilitychange'));},started.status[2].end);
  await wait(p,'confirm');assert.equal(await p.inputValue('#stock-0'),'17401');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.insightLink),'research');
  await p.keyboard.press('Enter');await p.click('#research-list [data-complete="2"]');
  await wait(p,'ready');assert.match(await p.innerText('#next-objective .objective-title'),/7.62x51mm/);
  assert.equal(await p.inputValue('#stock-0'),'17401');assert.equal(JSON.parse(await raw(p)).profile.cash,20000);
  await p.click('.recent-changes summary');await p.click('[data-daily-undo]');await wait(p,'confirm');
  assert.equal(await p.inputValue('#stock-0'),'17401');assert.notEqual(before,await raw(p));
 });
 await test('the forecast does not disturb an unsaved schedule, reserve or focus','reserve',{},async(p,before)=>{
  await p.click(link('planning'));await p.fill('#reserve','3200');
  await p.evaluate(t=>{window.testClock=t+61000;document.dispatchEvent(new Event('visibilitychange'));},now);
  await wait(p,'dispatch');assert.equal(await p.inputValue('#reserve'),'3200');assert.equal(await raw(p),before);
  await p.click('#settings-cancel');await p.click('#settings-discard');await p.waitForSelector('#settings-drawer',{state:'hidden'});
  assert.equal(await raw(p),before);
 });
 await test('changing production removes obsolete advice and survives reload','waiting',{mode:'easy'},async p=>{
  await p.click(link('ops'));await p.fill('#assign-0','0');await p.click('#allocation button[type="submit"]');await wait(p,'adjust');
  assert.ok(await p.isVisible('[data-constraint="production"]'));
  await p.reload();await ready(p);await wait(p,'adjust');
  await p.click(link('ops'));await p.fill('#assign-0','2');await p.click('#allocation button[type="submit"]');await wait(p,'produce');
  assert.ok(!await p.isVisible('[data-constraint="production"]'));
 });
}finally{await browser.close();h.close();results('insights',checks,issues,{version:h.version(build),layouts});}

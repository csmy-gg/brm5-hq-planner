import assert from 'node:assert/strict';
import {server,pw,environment,seed,ready,raw,shot,engine,build,results,now} from './review-host.mjs';
import {scene} from './insight-fixtures.mjs';
const h=await server(),checks=[],issues=[];
const browser=await pw[engine].launch();
try{
 const c=await browser.newContext({viewport:{width:1440,height:900},timezoneId:'Europe/Prague'});
 await environment(c,h.origin,issues);
 await c.addInitScript(()=>{
  // Hold real replies until the test releases them, including the first forecast.
  window.responses=[];
  const Native=window.Worker;
  window.Worker=class extends Native{
   set onmessage(handler){super.onmessage=e=>window.responses.push(()=>handler(e));}
  };
 });
 const p=await c.newPage();
 await seed(p,h.origin,scene('ready',now),{},{seen:true});
 await ready(p,h.origin);
 const check=(name,pass,details)=>checks.push({name,pass,details});
 const timeline=()=>p.locator('#timeline').innerText();
 const wait=()=>p.waitForFunction(()=>window.responses.length>0);
 const respond=()=>p.evaluate(()=>window.responses.shift()());
 await wait();
 check('no false success while first request pending',!/goal reached/i.test(await timeline()),(await timeline()).slice(0,200));
 await respond();await p.waitForFunction(()=>document.querySelector('#timeline').textContent.includes('Tolerance Control III'));
 await shot(p,'ready');
 await p.selectOption('#goal','cash');await wait();
 const pending=await timeline();
 check('no previous goal in timeline',!pending.includes('Tolerance Control III'),pending.slice(0,200));
 check('no previous objective',!(await p.locator('#today').innerText()).includes('Tolerance Control III'));
 await p.fill('#target','50000');await p.locator('#target').press('Tab');
 await p.waitForFunction(()=>window.responses.length>=2);
 await p.evaluate(()=>window.responses.pop()());
 await p.waitForFunction(()=>!document.querySelector('#eta').textContent.includes('Updating'));
 const before=await raw(p),eta=await p.innerText('#eta');
 await respond();await p.waitForTimeout(100);
 check('late goal result ignored',eta===await p.innerText('#eta')&&before===await raw(p)&&!/goal reached/i.test(eta),eta);
 await p.setViewportSize({width:390,height:844});await shot(p,'cash-mobile');
}finally{await browser.close();h.close();results('stale',checks,issues,{version:h.version(build)});}
assert.ok(checks.every(c=>c.pass));

import {pw,engine,pageFor,stable,save,issues,guest,shot,variant} from './browser.mjs';
import assert from 'node:assert/strict';
const b=await pw[engine].launch(),results=[];
try{
 const p=await pageFor(b);await stable(p);
 let saved;
 await p.locator('#finish-session-top').click();
 await p.locator('#finish-session-dialog[open]').waitFor();
 // Force the transition before the previous dialog's deferred close event.
 const transition=async button=>p.evaluate(btn=>{
  document.getElementById(btn).click();
  const next=document.getElementById('extra-checkin');
  if(next.hidden)throw Error('Missing extra check-in');
  next.click();
 },button);
 for(let i=0;i<4;i++){
  await transition(i===0?'confirm-finish-dialog':'cancel-finish-dialog');
  await p.waitForFunction(()=>document.querySelector('#finish-session-dialog').open||!document.querySelector('#persistent-error').hidden);
  await p.waitForTimeout(250);
  const state=await guest(p);
  saved??=state;
  assert.deepEqual(state,saved,'Opening or cancelling must preserve the full saved guest profile.');
  const status=await p.evaluate(()=>({
   error:document.querySelector('#persistent-error').hidden?'':document.querySelector('#persistent-error span').textContent,
   open:document.querySelector('#finish-session-dialog').open,
   title:document.querySelector('#finish-dialog-title').textContent
  }));
  results.push({...status,completed:state.session.completed.length,revision:state.revision});
  if(!status.open||status.error){await shot(p,'rapid-failure');break}
  assert.equal(status.title,'Extra check-in');
  assert.equal(state.session.completed.length,1);assert.equal(state.revision,results[0].revision);
  // A stale close must not clear the new editor's context.
  await p.locator('#ws-cash').fill('1234');await p.locator('#cancel-finish-dialog').click();
  await p.locator('#workspace-discard-close').waitFor();
  if(i<3)await p.locator('#workspace-discard-close').evaluate(e=>{
    e.click();
    document.querySelector('#finish-session-top').click();
  });
  else await p.locator('#workspace-discard-close').click();
  if(i<3)await p.locator('#finish-session-dialog[open]').waitFor();
  assert.deepEqual(await guest(p),saved);
 }
 assert.equal(results.length,4);assert.ok(results.every(t=>t.open&&!t.error));assert.equal(issues.length,0);
}finally{save('rapid-checkin',{results,issues});await b.close();console.log(variant,engine,results.length,results.at(-1),issues.slice(0,2))}

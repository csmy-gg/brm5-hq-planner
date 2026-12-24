import {pw,engine,pageFor,guest,shot,save,issues,now,stable,sample} from './browser.mjs';
import {recordHistory,dispatch} from '../src/engine.js';
import {DATA} from '../src/full-data.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b=await pw[engine].launch(),results=[];
async function check(name,options,test){
 let p;const data={};
 try{
  p=await pageFor(b,options);await stable(p);
  await test(p,data);
  results.push({name,pass:true,data});
 }catch(e){
  results.push({name,pass:false,error:e.message.slice(0,350),data});
  if(p)await shot(p,'failure-'+name).catch(()=>{});
 }finally{if(p)await p.context().close();save('repairs',{results,issues})}
}
const open=async p=>{await p.locator('[data-open-settings]').first().click();await p.locator('[data-settings-group="4"]').click()};
async function load(p,raw){
 await p.locator('#import').setInputFiles({name:'fictional.json',mimeType:'application/json',buffer:Buffer.from(raw)});
 await p.waitForFunction(()=>!document.querySelector('#import').value);
 await p.reload();await stable(p);return guest(p);
}
function mature(){
 let s=dispatch(sample(),2,1,DATA.wiki,now);
 for(let i=1;i<=200;i++){
  const t=now-(201-i)*12*3600000;
  s.session.completed.push({scheduled:t,finishedAt:t});
  if(i>150)s=recordHistory(s,s,'Visit '+i,t);
 }
 return s;
}
try{
 await check('HQ-01-formatted',{mode:'advanced'},async(p,data)=>{
  const prior=await guest(p),a=mature(),raw=JSON.stringify(a,null,2);data.bytes=Buffer.byteLength(raw);
  assert.ok(data.bytes>1000000);await open(p);
  const v=await load(p,raw);
  const {revision,history,...rest}=v,{history:original,...fields}=a;
  assert.deepEqual(rest,fields);
  assert.deepEqual(history.slice(0,-1),original.slice(1));
  assert.equal(history.at(-1).before.cash,prior.cash);
 });
 await check('HQ-01-new',{profile:mature(),mode:'advanced'},async(p,data)=>{
  await open(p);const downloading=p.waitForEvent('download');await p.locator('#export').click();
  const raw=fs.readFileSync(await (await downloading).path(),'utf8');
  data.bytes=Buffer.byteLength(raw);
  assert.equal(raw,JSON.stringify(JSON.parse(raw)),'New exports should be compact');
  const previous=await guest(p);
  assert.deepEqual(JSON.parse(raw),previous);
 });
 for(const [name,mutate] of Object.entries({
  empty:s=>{s.status={}},partial:s=>{delete s.status[101]},unknown:s=>{s.status[799]={state:'done'}},
  schema:s=>{s.profileSchemaVersion=999},catalog:s=>{s.researchCatalogVersion=999},
  duplicate:s=>JSON.stringify(s).replace('"100":','"1\\u00300":{"state":"todo"},"100":'),
  nested:s=>{s.history=[{id:'one',at:now,label:'Visit',before:{...sample(),status:{}}}]}
 })){
  await check('HQ-03-'+name,{mode:'advanced'},async p=>{
   const prior=await guest(p);await open(p);const s=sample();s.cash=31000;
   const after=await load(p,mutate(s)||JSON.stringify(s));
   assert.deepEqual(after,prior);
  });
 }
 for(const [w,h,scale] of [[320,640,150],[390,844,200],[1440,900,100]]){
  const name='HQ-05-'+w;
  await check(name,{size:[w,h],scale:scale===200?100:scale},async(p,data)=>{
   if(scale===200)await p.evaluate(()=>document.documentElement.style.setProperty('font-size','32px','important'));
   await p.locator('#finish-session-top').click();
   const btn=p.locator('#workspace-refresh');
   await btn.waitFor();await btn.focus();await shot(p,name);
   data.lines=await btn.evaluate(b=>{
    const range=document.createRange(),node=b.firstChild;
    return Array.from(b.textContent.matchAll(/\S+/g),m=>{
     range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
     return new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size;
    });
   });
   assert.deepEqual(data.lines,[1,1]);
   data.scroll=await p.locator('#finish-session-dialog').evaluate(dialog=>{
    const body=dialog.querySelector('.ws-body');
    return {overflow:getComputedStyle(dialog).overflowY,hidden:dialog.scrollHeight-dialog.clientHeight,bodyHeight:body.clientHeight};
   });
   assert.ok(data.scroll.hidden<=1||data.scroll.overflow==='auto','Dialog overflow must be user-scrollable');
   assert.ok(data.scroll.bodyHeight>=120,'Check-in body must have room for a field');
   assert.ok(await btn.evaluate(e=>document.activeElement===e&&e.scrollWidth<=e.clientWidth+1));
   await btn.press('Enter');await stable(p);
   for(const selector of ['#ws-cash','#ws-dispatch-quantity','#confirm-finish-dialog']){
    const field=p.locator(selector);await field.scrollIntoViewIfNeeded();
    assert.ok(await field.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),selector);
   }
   await p.locator('#close-finish-dialog').click();
   await p.locator('#finish-session-dialog').waitFor({state:'hidden'});
  });
 }
}finally{await b.close()}
console.log(engine,results.map(x=>[x.name,x.pass,x.error?.slice(0,70)]));
if(issues.length||results.some(r=>!r.pass))process.exitCode=1;

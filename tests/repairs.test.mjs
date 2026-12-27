import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {scene} from '../qa/insight-fixtures.mjs';
import {DATA} from '../src/full-data.js';
import {blocked,start,forecast,collect,restoreHistory,recordHistory} from '../src/engine.js';
import {validateProfile} from '../src/profile.js';
import {createForecastController} from '../src/forecast-controller.js';
import {analyzePlan} from '../src/plan-insights.js';
import {describeIssue} from '../src/insight-copy.js';
const now=Date.parse('2026-12-24T12:00Z'),ready=()=>scene('ready',now),tasks=DATA.tasks;
test('V210-QA-001 exact recorded costs and reversible debits',()=>{
 for(let i=0;i<4;i++)for(const n of [29.999998,29.999999,29.9999995,30,30.000001]){
  const s=ready(),t={...tasks.find(t=>t.id===2),res:[0,0,0,0]};t.res[i]=30;s.res[i]=n;
  const list=tasks.map(x=>x.id===2?t:x),before=structuredClone(s);
  assert.equal(!blocked(t,s,list,now).length,n>=30);
  if(n<30)assert.throws(()=>start(s,2,list,now));
  else{
   const next=validateProfile(JSON.parse(JSON.stringify(start(s,2,list,now))));
   assert.equal(next.res[i],n-30);assert.equal(next.cash,s.cash-t.cost);
   const h=recordHistory(s,next,'start',now);assert.deepEqual(restoreHistory(h,h.history[0].id).res,s.res);
  }
  assert.deepEqual(start(s,2,list,now,true).res,s.res);assert.deepEqual(s,before);
 }
});
test('V210-QA-002 malformed replies fallback',async()=>{
 for(const bad of [{...forecast(ready(),DATA,now),rows:[]},{rows:[{}]},{rows:[null]},{},{rows:[]},{...forecast(ready(),DATA,now),metrics:null}]){
  const c=createForecastController({data:DATA,workerFactory:()=>({postMessage({id}){this.onmessage({data:{id,result:bad}})},terminate(){}})});
  assert.equal((await c.request(ready(),now)).rows[0].starts[0],2);
 }
});
test('V210-QA-003 fractional inventory step',()=>assert.match(fs.readFileSync('src/app.js','utf8'),/step="\$\{i\?'any':0.01/));
test('V210-QA-004 distinguish pending from needed',()=>{
 for(const target of [36000,37000,38000]){
  let s=ready();s.goal='cash';s.target=target;s.staff.Delivery={A:3};
  s.ships=[0,1,2].map(i=>({id:'pay'+i,end:now+i*60000,staffIds:['A:'+i],value:1500,quantity:10,resource:2}));
  const f=forecast(s,DATA,now),a=analyzePlan(s,DATA,{current:true,result:f},now);
  assert.equal(a.payment.pending,3000);assert.equal(a.payment.ready,1500);assert.equal(s.cash,32500);
  assert.match(a.issues.map(x=>describeIssue(x,String).text).join(' '),/3,000/);
  if(target===36000){assert.equal(f.rows[0].after.cash,37000);assert.match(describeIssue(a.primary[0],String).text,/2,000/);}
  for(let i=0;i<3;i++)s=collect(s,now+i*60000);assert.equal(s.cash,37000);
 }
});
test('V210-QA-002 rejects invalid finite domains before exposing a forecast',async()=>{
 const s=ready(),expected=forecast(s,DATA,now);
 for(const damage of [
  f=>f.rows[0].after.res[0]=-1, f=>f.rows[0].before.cash=-1, f=>f.metrics.capacity=-1,
  f=>f.rows[0].assign[0]=-1, f=>f.rows[0].assign[0]=0.5,
  f=>f.rows[0].assign[0]=999, f=>{f.metrics.ops=999;f.rows[0].assign[0]=999;},
  f=>f.rows[0].visitEnd=f.rows[0].time-60000,
  f=>f.rows[0].scheduledTime=f.rows[0].time+60000,
 ]){
  const reply=structuredClone(expected);damage(reply);
  const c=createForecastController({data:DATA,workerFactory:()=>({postMessage({id}){this.onmessage({data:{id,result:reply}})},terminate(){}})});
  assert.deepEqual(await c.request(s,now),expected);assert.notEqual(c.view().result,reply);
 }
 for(const [profile,at] of [[s,now],[{...s,setupComplete:false},now]]){
  const reply=forecast(profile,DATA,at);
  const c=createForecastController({data:DATA,workerFactory:()=>({postMessage({id}){this.onmessage({data:{id,result:reply}})},terminate(){}})});
  assert.equal(await c.request(profile,at),reply);
 }
});

test('V210-QA-002 obsolete malformed replies cannot poison the current worker',async()=>{
 const s=ready(),jobs=[];let terminated=false;
 const worker={postMessage(job){jobs.push(job);},terminate(){terminated=true;}};
 const c=createForecastController({data:DATA,workerFactory:()=>worker});
 const old=c.request(s,now);await Promise.resolve();
 const latest={...s,cash:s.cash+5},fresh=c.request(latest,now);await Promise.resolve();
 worker.onmessage({data:{id:jobs[0].id,result:{rows:[null]}}});
 assert.equal(await old,null);assert.equal(c.view().pending,true);assert.equal(terminated,false);
 const reply=forecast(latest,DATA,now);
 worker.onmessage({data:{id:jobs[1].id,result:reply}});
 assert.equal(await fresh,reply);assert.equal(c.view().result,reply);
});

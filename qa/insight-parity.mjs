// Compare with the actual provisional v2.0.0 source. The directory is read-only.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {DATA} from '../src/full-data.js';
import {validateProfile} from '../src/profile.js';
import * as current from '../src/engine.js';
import {analyzePlan} from '../src/plan-insights.js';
import {forecastText,objectiveText,describeIssue} from '../src/insight-copy.js';
import {scene,examples} from './insight-fixtures.mjs';
import {assertForecastValid} from '../tests/forecast-assertions.mjs';
const root=new URL('../../v2-review-1220/',import.meta.url);
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const manifest=new URL('output/review/candidate.sha256',root);
assert.equal(sha(manifest),'DB7590093AA3172C87D831A3D41A3CB51373EA556FC1EA40B84519B7B9FA988F');
const entries=fs.readFileSync(manifest,'utf8').trim().split(/\r?\n/);
assert.equal(entries.length,143);
for(const line of entries)assert.equal(sha(new URL(line.slice(65),root)),line.slice(0,64),line.slice(65));
for(const file of ['src/catalog.json','src/planning.js','src/schedule.js','src/profile.js','src/persistence.js','src/backup.js','src/empty-profile.js','src/seasonal.js','src/preferences.js']){
 assert.equal(sha(file),sha(new URL(file,root)),file);
}
const previous=await import(new URL('src/engine.js',root));
const now=Date.parse('2026-12-24T12:00Z'),hour=3600000;
const date=t=>new Date(t).toISOString();
function seeded(seed){let n=seed;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
function randomHQ(seed){
 const rand=seeded(seed),integer=n=>Math.floor(rand()*n);
 const s=scene('ready',now);
 s.goal=['cash','resource','all','144','137','9','0','139','100'][seed%9];
 s.target=s.goal==='cash'?integer(120000):integer(501);s.goalResource=integer(4);
 s.cash=integer(90000);s.reserve=integer(10000);s.power=integer(27)*10;
 s.capacity=80+integer(500);s.res=[100,48,120,40].map(n=>integer(n));
 s.staff.Operations={'S++':integer(12)};s.staff.Delivery={A:integer(4)};
 s.assign=[0,0,0,0];for(let i=0;i<integer(s.staff.Operations['S++']+1);i++)s.assign[integer(4)]++;
 s.uptime=integer(11)*10;s.snapshot=now-integer(12)*hour;s.interval=6+integer(40);
 s.visitMinutes=[0,5,30,120][integer(4)];
 if(seed%2)s.schedule={mode:'daily',times:['08:30','19:45']};
 s.session.scheduled=now+(integer(10)-4)*hour;
 if(seed%3===0)s.productionBuffer='minimum';
 const threshold=integer(DATA.tasks.length);
 for(const [index,t] of DATA.tasks.entries())s.status[t.id]={state:index<threshold?'done':'todo'};
 if(seed%4===0)s.status[DATA.tasks[threshold].id]={state:'active',end:now+(integer(34)-8)*hour};
 if(seed%3===0&&s.staff.Delivery.A&&s.res[2]>5)return current.dispatch(s,2,5,DATA.wiki,now-integer(9)*hour);
 return s;
}
const results=[];
function calculate(engine,s){
 // Shipment IDs use randomness. Give both simulations the same isolated ID sequence.
 const random=Math.random;Math.random=seeded(88);
 try{const start=performance.now(),f=engine.forecast(s,DATA,now);return {f,ms:performance.now()-start};}
 finally{Math.random=random;}
}
for(const [i,name] of [...Object.keys(examples),...Array.from({length:108},(_,n)=>n+1)].entries()){
 const s=validateProfile(typeof name==='string'?scene(name,now):randomHQ(name)),saved=JSON.stringify(s);
 const pair=(i%2?[current,previous]:[previous,current]).map(engine=>calculate(engine,s));
 const [old,next]=i%2?pair.reverse():pair;
 const {limit,...result}=next.f;
 assert.equal(limit,160);assert.deepEqual(result,old.f);
 const started=performance.now(),plan=analyzePlan(s,DATA,{current:true,result:next.f},now),adviceMs=performance.now()-started;
 assertForecastValid(s,next.f);
 for(const t of DATA.tasks)for(const paid of [true,false]){
  assert.deepEqual(current.blocked(t,s,DATA.tasks,now,paid),previous.blocked(t,s,DATA.tasks,now,paid));
 }
 if(['ready','scheduled'].includes(plan.action)){
  assert.deepEqual(previous.blocked(plan.task,s,DATA.tasks,now),[]);
  assert.equal(plan.task.id,next.f.rows.flatMap(row=>row.starts)[0]);
  if(plan.action==='ready')assert.ok(plan.plannedAt<=now);
 }
 if(plan.action==='dispatch')assert.doesNotThrow(()=>previous.dispatch(s,plan.sale.resource,plan.sale.quantity,DATA.wiki,now));
 if(plan.action==='confirm')assert.ok(s.status[plan.task.id].end<=now);
 if(plan.action==='collect')assert.ok(s.ships.some(ship=>ship.end<=now));
 if(!next.f.finished)assert.equal(plan.forecast.finish,null);
 if(['resource','cash'].includes(s.goal))assert.ok(!plan.task);
 const text=JSON.stringify([forecastText(plan,s,date),objectiveText(plan,s,date),plan.issues.map(x=>describeIssue(x,date))]);
 assert.doesNotMatch(text,/undefined|NaN|Infinity|Invalid Date/);
 assert.equal(JSON.stringify(s),saved);assert.ok(plan.primary.length<=3);
 results.push({name,goal:s.goal,visits:next.f.rows.length,policy:next.f.policy,action:plan.action,forecast:plan.forecast.kind,primary:plan.primary.map(i=>i.kind),before:old.ms,after:next.ms,adviceMs});
}
const median=k=>results.map(x=>x[k]).sort((a,b)=>a-b)[Math.floor(results.length/2)];
const summary={matches:results.length,eligibility:results.length*DATA.tasks.length*2,beforeMs:median('before'),afterMs:median('after'),adviceMs:median('adviceMs')};
fs.writeFileSync('output/v210/parity.json',JSON.stringify({summary,results},null,2));console.log(summary);

import test from 'node:test';
import assert from 'node:assert/strict';
import {scene} from '../qa/insight-fixtures.mjs';
import {forecast,metrics,projectStock,recordHistory,restoreHistory} from '../src/engine.js';
import {validateProfile} from '../src/profile.js';
import {DATA} from '../src/full-data.js';
import {readBackup,exportBackup} from '../src/backup.js';
import {forecastKey} from '../src/forecast-controller.js';
import {stock,switchGoal,applyStock} from '../src/stockpile.js';
import {analyzePlan} from '../src/plan-insights.js';
const now=Date.parse('2026-12-24T12:00Z');
const fresh=()=>({...scene('ready',now),goal:'cash',target:50000,capacity:100,res:[30,20,10,0]});
const multi=(s=fresh(),map={cm:60,fuel:40})=>applyStock(s,Object.entries(map),s.capacity);
test('independent modes, legacy shortage, capacity and backup history',async()=>{
 const s=fresh(),a=multi(s);
 assert.deepEqual(stock(s).rows,[]);assert.equal(switchGoal(a,'cash').target,50000);
 const saved=recordHistory(s,a,'stockpile',now);
 const restored=await readBackup(exportBackup(saved));assert.deepEqual(restored.stockpile,a.stockpile);
 assert.equal(restoreHistory(restored,restored.history[0].id).goal,'cash');
 const old={...s,goal:'resource',goalResource:2,res:[0,0,3,0]};
 const p=stock(validateProfile(old),old.res,100);assert.equal(p.excess,49900);assert.equal(p.need,49997);
 assert.equal(switchGoal(old,'cash').target,0);assert.deepEqual(switchGoal(old,'cash').stockpile,{fuel:50000});
 assert.throws(()=>validateProfile({...a,goalResource:2}));
 assert.throws(()=>applyStock(s,[['cm',1],['cm',5]],100));
 for(const m of [{},{xx:3},{cm:0},{cm:-1},{cm:'3'},{cm:Infinity},{cm:NaN},{cm:60,fuel:41}])assert.throws(()=>multi(s,m));
 const changed=multi(s,{cm:59,fuel:40});assert.notEqual(forecastKey(a,now),forecastKey(changed,now));
});
test('shared capacity, no surplus substitution, retained oversized settings',()=>{
 const a=multi(),p=stock(a,a.res,100);
 assert.deepEqual([p.need,p.free,p.release],[60,40,20]);
 assert.equal(stock(a,[30,0,10,0],100).release,0);
 assert.equal(stock(a,[80,0,20,0],100).current,80);
 assert.equal(stock(a,[60,0,40,0],100).done,true);
 assert.ok(stock(a,[60,0,39.999999999,0],100).percent<100);
 a.capacity=99;assert.equal(stock(validateProfile(a),a.res,99).excess,1);
 a.capacity=0;assert.equal(forecast(a,DATA,now).finished,false);
 a.autoCapacity=true;a.staff.Logistics={A:2};
 const cap=metrics(a,DATA.wiki).capacity;a.unavailable.Logistics=1;
 assert.ok(cap>metrics(a,DATA.wiki).capacity);
});
test('only surplus shipped within staff limits',()=>{
 const a=multi(),f=forecast(a,DATA,now);
 assert.equal(f.rows[0].delivery.resource,1);assert.equal(f.rows[0].delivery.quantity,20);
 for(const r of f.rows)if(r.delivery)assert.equal(r.delivery.resource,1);
 a.staff.Delivery={};const g=forecast(a,DATA,now);
 assert.ok(g.rows.every(r=>!r.delivery));assert.equal(g.finished,false);
});
for(const mode of ['auto','minimum'])test('four balances with one worker and mixed rates '+mode,()=>{
 const s=multi({...fresh(),capacity:500,res:[1.25,0,0,0]},{cm:20,pm:5,fuel:20,equipment:5});
 s.staff.Operations={A:1};s.productionBuffer=mode;
 const f=forecast(s,DATA,now);
 assert.ok(f.finished);assert.ok(stock(s,f.rows.at(-1).after.res).done);
 assert.ok(f.rows.every(r=>r.assign.reduce((a,b)=>a+b,0)<=1));
 assert.equal(stock(s).done,false);
});
for(const end of [159,160,161])test('stockpile horizon '+end,()=>{
 const s={...fresh(),capacity:5000,res:[0,0,1,0]};s.staff.Operations={'S++':1};s.assign=[0,1,0,0];
 const a=multi(s,{pm:(end-1.5)*metrics(s,DATA.wiki).rates[1]/2,fuel:1});
 const f=forecast(a,DATA,now),plan=analyzePlan(a,DATA,{current:true,result:f},now);
 assert.equal(f.rows.length,Math.min(end,160));assert.equal(f.finished,end<=160);
 assert.equal(plan.forecast.kind,end<=160?'estimate':'horizon');
});
test('V210-QA-005 exact decimal capacity accepts exact targets and rejects any real overage',async()=>{
 const s={...fresh(),capacity:0.3,res:[0,0,0,0]};
 for(const n of [0.19,0.2]){
  const profile=multi(s,{cm:0.1,pm:n});
  assert.deepEqual((await readBackup(exportBackup(profile))).stockpile,{cm:0.1,pm:n});
 }
 for(const n of [0.20000000000000004,0.21]) assert.throws(()=>multi(s,{cm:0.1,pm:n}),/capacity/);
});

function oneWorker(rank,capacity,stockpile,productionBuffer='minimum'){
 const s={...fresh(),goal:'resource',stockpile,goalResource:4,target:0,res:[0,0,0,0],capacity,autoCapacity:false,
  interval:24,visitMinutes:0,uptime:100,productionBuffer,snapshot:now,assign:[0,0,0,0],schedule:{mode:'interval',times:[]},ships:[]};
 s.staff.Operations={[rank]:1};s.unavailable.Operations=0;s.staff.Delivery={};s.unavailable.Delivery=0;
 return s;
}

test('V210-QA-006 one CM shift and two Equipment shifts reach the exact target at visit four',()=>{
 for(const capacity of [25.5,30]){
  const s=oneWorker('A',capacity,{cm:18.9,equipment:6.6}),before=structuredClone(s),f=forecast(s,DATA,now);
  assert.equal(f.finished,true);assert.equal(f.rows.length,4);assert.equal(f.finish,now+3*86400000);
  const worked=f.rows.slice(0,3).reduce((total,row)=>total.map((n,i)=>n+row.assign[i]),[0,0,0,0]);
  assert.deepEqual(worked,[1,0,0,2]);
  const m=metrics(s,DATA.wiki),day=86400000;
  let replay=structuredClone(s);
  for(const assign of [[1,0,0,0],[0,0,0,1],[0,0,0,1]]){
   const snapshot=replay.snapshot+day;
   replay={...replay,res:projectStock({...replay,assign},snapshot,m).res,snapshot};
  }
  assert.deepEqual(replay.res,[18.9,0,0,6.6]);
  assert.equal(stock(replay).done,true);
  assert.deepEqual(f.rows.at(-1).after.res,[18.9,0,0,6.6]);assert.deepEqual(s,before);
 }
 const short=oneWorker('A',25.499999999999996,{cm:18.9,equipment:6.6});
 assert.equal(forecast(short,DATA,now,5).finished,false);
 const recorded={...short,capacity:25.5,res:[18.9,0,0,6.599999999999999]};
 assert.equal(stock(recorded).done,false);
 assert.equal(forecast(recorded,DATA,now,1).finished,false);
});

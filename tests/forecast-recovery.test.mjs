import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA} from '../src/full-data.js';
import {createEmptyProfile} from '../src/empty-profile.js';
import {forecast,goalIds} from '../src/engine.js';
import {assertForecastValid} from './forecast-assertions.mjs';
const now=Date.parse('2026-12-19T13:00:00+01:00');
function ready(){
 const s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 Object.assign(s,{goal:'144',setupComplete:true,anchor:'2026-12-19T13:00',cash:12400,capacity:145,autoCapacity:false,power:200,uptime:100,res:[30,42,65,8]});
 s.session.scheduled=now;
 s.staff.Operations={'S++':1};
 s.staff.Delivery={A:1};
 for(const id of goalIds(s,DATA.tasks))if(id!==2&&id!==144)s.status[id].state='done';
 return s;
}
for(const mode of ['auto','minimum'])for(const staff of [1,2,4]){
 test(`HQ-02 full stock and $100 shortage with ${staff} Operations, ${mode}`,()=>{
  const s=ready();s.staff.Operations['S++']=staff;s.productionBuffer=mode;
  const before=structuredClone(s),f=forecast(s,DATA,now),[first,next]=f.rows;
  assert.ok(f.finished);
  assert.equal(first.delivery.resource,2);
  assert.equal(first.after.cash,12400);
  assert.equal(first.after.res[2],65-first.delivery.quantity);
  assert.ok(first.assign[2]>0);
  assert.equal(next.collected,150*first.delivery.quantity);
  assert.equal(next.before.res[2],65);
  assert.ok(next.starts.includes(2));
  if(staff===1||mode==='minimum'){
   assert.equal(first.delivery.quantity,1);
   assert.equal(first.delivery.recovery.shortfall,100);
   assert.equal(first.delivery.recovery.workers,1);
  }else assert.ok(first.delivery.replenishment.workerLoss>=1);
  assertForecastValid(s,f);assert.deepEqual(s,before);
 });
}
test('HQ-02 recovery respects reserves, pending money and the time left before a visit',()=>{
 const s=ready();s.reserve=100;
 const f=forecast(s,DATA,now);assert.equal(f.rows[0].delivery.quantity,2);
 assert.equal(f.rows[0].after.cash,12400);assertForecastValid(s,f);
 const waiting=ready();
 waiting.staff.Delivery.A=2;
 waiting.ships=[{id:'pending',resource:2,quantity:1,value:150,staffIds:['A:0'],end:now+3600000}];
 assert.equal(forecast(waiting,DATA,now,1).rows[0].delivery,null);
 assert.equal(forecast(ready(),DATA,now+12*3600000-60000,1).rows[0].delivery,null);
});
test('HQ-02 no speculative shipment without delivery, production or sufficient power',()=>{
 for(const change of [s=>s.unavailable.Delivery=1,s=>s.unavailable.Operations=1,s=>s.uptime=0,s=>s.power=159]){
  const s=ready();change(s);
  const f=forecast(s,DATA,now,3);assert.equal(f.finished,false);
  assert.ok(f.rows.every(row=>!row.delivery));
 }
});
function stock(target){
 const s=ready();
 Object.assign(s,{goal:'resource',goalResource:1,target,cash:4850,capacity:105,res:[40,0,60,5]});
 s.staff.Operations={S:1};s.staff.Delivery={A:2};return s;
}
test('HQ-04 free exactly enough space for each PM goal, including fractional production',()=>{
 for(const target of [1,2,3,7,10,15,20,22,25]){
  const s=stock(target),f=forecast(s,DATA,now);
  assert.ok(f.finished);
  assert.equal(f.rows.at(-1).after.res[1],target);
  assert.deepEqual(f.rows.filter(r=>r.delivery).map(r=>[r.delivery.resource,r.delivery.quantity]),[[target<5?3:2,target]]);
  assertForecastValid(s,f);
 }
});
test('HQ-04 a genuine fractional shortage still needs a whole unit of space',()=>{
 const s=stock(15);s.res[2]=45.00002;
 assert.equal(forecast(s,DATA,now,1).rows[0].delivery.quantity,1);
});

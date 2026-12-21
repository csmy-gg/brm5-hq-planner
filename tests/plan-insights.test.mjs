import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA} from '../src/full-data.js';
import {createEmptyProfile} from '../src/empty-profile.js';
import {analyzePlan} from '../src/plan-insights.js';
import {describeIssue,forecastText,objectiveText} from '../src/insight-copy.js';
import {forecast,blocked,goalIds,researchBlockers,start,collect,recordHistory,restoreHistory} from '../src/engine.js';
import {validateProfile} from '../src/profile.js';
import {createForecastController} from '../src/forecast-controller.js';
import {assertForecastValid} from './forecast-assertions.mjs';
import {scene,examples} from '../qa/insight-fixtures.mjs';

const now=Date.parse('2026-12-21T11:00:00Z'),hour=3600000;
const fixture=(key='ready')=>validateProfile(scene(key,now));
const analyze=(s,at=now,f=forecast(s,DATA,at))=>analyzePlan(s,DATA,{current:true,result:f},at);
const find=(plan,kind)=>plan.issues.find(i=>i.kind===kind);
const task=id=>DATA.tasks.find(t=>t.id===id);
const ready=()=>({...fixture(),goal:'2'});
const ship=(value,end=now+hour,id='pay')=>({value,end,id,resource:2,quantity:10,staffIds:['A:0']});

test('fresh, incomplete and missing schedules cannot inherit a recommendation',()=>{
 const s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 assert.equal(analyze(s).action,'setup');
 s.setupComplete=true;
 assert.equal(analyze(s).action,'schedule');
 s.schedule={mode:'daily',times:['noon']};
 assert.equal(analyzePlan(s,DATA,{pending:true},now).action,'schedule');
 const far=ready();far.session.scheduled=8640000000000000-30000;
 assert.equal(analyze(far).forecast.kind,'schedule');
});

for(const name of Object.keys(examples))test('real plan replay and read-only analysis · '+name,()=>{
 const s=fixture(name),original=structuredClone(s),f=forecast(s,DATA,now),copy=structuredClone(f);
 const a=analyze(s,now,f);
 assert.deepEqual(analyze(s,now,f),a);assert.deepEqual(s,original);assert.deepEqual(f,copy);
 assert.ok(a.primary.length<=3);assert.equal(new Set(a.issues.map(x=>x.kind)).size,a.issues.length);
 assertForecastValid(s,f);
 if(f.finished&&f.rows.length)assert.equal(a.forecast.finish,f.finish);
 if(!f.finished)assert.equal(a.forecast.finish,null);
 if(a.action==='ready')assert.deepEqual(blocked(a.task,s,DATA.tasks,now),[]);
});

test('partially completed shared paths follow first actual start of winning policy',()=>{
 const s=fixture();s.cash=300000;s.res=[800,500,700,400];s.capacity=3000;
 for(const id of [100,101,103,145,146,1])s.status[id]={state:'todo'};
 const f=forecast(s,DATA,now),a=analyze(s,now,f);
 assert.equal(a.action,'ready');assert.equal(a.task.id,f.rows[0].starts[0]);
 assert.equal(a.prerequisite,true);assert.equal(a.goal.id,144);
 const ids=f.rows.flatMap(r=>r.starts);assert.equal(ids.length,new Set(ids).size);
 assert.equal(ids.filter(n=>n===100).length,1);assert.equal(ids.length,8);
 assert.deepEqual(blocked(a.task,s,DATA.tasks,now),[]);
});
test('all research and legacy goals honor active, ready and completed states',()=>{
 const s=fixture();s.goal='all';
 const f=forecast(s,DATA,now);assert.equal(analyze(s,now,f).task.id,f.rows[0].starts[0]);
 const a=analyze(ready());assert.equal(a.task.id,2);assert.equal(a.prerequisite,false);
 assert.equal(a.action,'ready');assert.deepEqual(a.primary,[]);
 const all=fixture('complete');assert.equal(analyze(all).action,'complete');
 all.goal='cash';all.target=all.cash+100;assert.notEqual(analyze(all).action,'complete');
});
test('a later visit is distinct from an immediately scheduled start',()=>{
 const s=ready();s.session.scheduled+=hour*12;
 const a=analyze(s);assert.equal(a.action,'scheduled');assert.equal(a.plannedAt,s.session.scheduled);
 assert.equal(analyze(s,s.session.scheduled).action,'ready');
});
test('power from multiple timers is released before confirmation, exactly when enough is free',()=>{
 const s=ready();s.power=180;s.status[9]={state:'active',end:now+2*hour};s.status[145]={state:'active',end:now+hour};
 const a=analyze(s);assert.equal(a.action,'power-wait');assert.equal(a.at,now+2*hour);
 assert.equal(find(a,'busy').free,0);assert.ok(!find(a,'power'));
 assert.equal(analyze(s,now+2*hour).action,'ready');
 s.power=159;const b=analyze(s);assert.equal(find(b,'power').total,159);assert.ok(!find(b,'busy'));
 assert.equal(b.forecast.kind,'constraint');
});
test('active prerequisites are paid once and require confirmation, even when elapsed',()=>{
 const s=fixture();s.status[2]={state:'active',end:now+hour};s.res.fill(0);s.cash=0;
 const a=analyze(s);assert.equal(a.action,'timer');assert.equal(a.task.id,2);assert.ok(!find(a,'cash'));
 const due=analyze(s,now+hour);assert.equal(due.action,'confirm');assert.ok(!find(due,'timer'));
 s.status[2]={state:'done'};const next=analyze(s);assert.equal(next.task.id,144);assert.ok(find(next,'cash'));
});
test('prepaid manual starts can pass but do not make an unpaid task ready',()=>{
 const s=ready();s.cash=0;s.res.fill(0);
 assert.deepEqual(researchBlockers(task(2),s,DATA.tasks,now,true),[]);
 assert.notEqual(analyze(s).action,'ready');
 const paid=start(s,2,DATA.tasks,now,true);const a=analyze(paid);
 assert.equal(a.action,'timer');assert.ok(!find(a,'cash'));assert.equal(a.forecast.kind,'estimate');
});
test('totals, reserve, payment order and partial collections use recorded cash only',()=>{
 const s=ready();s.cash=10000;
 assert.equal(find(analyze(s),'cash').missing,4500);
 s.cash=13000;assert.equal(find(analyze(s),'reserve').missing,1500);
 s.ships=[ship(1000,now+hour*3,'later'),ship(500,now+hour,'first')];
 const a=analyze(s);assert.equal(a.action,'delivery');assert.equal(a.at,now+hour);
 assert.equal(a.payment.at,now+hour*3);assert.equal(a.payment.outstanding,0);
 const b=analyze(s,now+hour);assert.equal(b.action,'collect');assert.equal(b.payment.ready,500);
 const paid=collect(s,now+hour*3,'first');assert.equal(analyze(paid,now+hour*3).action,'collect');
 assert.equal(analyze(collect(paid,now+hour*3),now+hour*3).action,'ready');
});
test('missing stock follows eligibility tolerance and a projected gain needs a new snapshot',()=>{
 const s=ready();s.res[0]-=0.0000005;
 assert.notEqual(analyze(s).action,'ready');
 s.res[0]=29.75;s.assign[0]=1;
 const a=analyze(s);assert.equal(a.action,'produce');assert.equal(find(a,'materials').missing[0].missing,0.25);
 const later=analyze(s,now+hour);assert.equal(later.action,'review-stock');
 assert.ok(blocked(task(2),s,DATA.tasks,now+hour).length);
});
test('only relevant production shortages and idle Operations staff are reported',()=>{
 const s=ready();assert.ok(!find(analyze(s),'production'));
 s.res[0]=0;const a=analyze(s);assert.equal(find(a,'production').idle,4);
 assert.deepEqual(find(a,'production').missing.map(x=>x.resource),[0]);
 assert.equal(a.forecast.kind,'estimate');s.staff.Operations={};
 assert.equal(analyze(s).forecast.cause.kind,'production');
});
test('storage distinguishes too small, full, a predicted cap and an unrelated full store',()=>{
 const s=fixture('waiting');s.capacity=80;
 let a=analyze(s);assert.ok(find(a,'storage').hard);assert.equal(a.forecast.kind,'constraint');
 s.capacity=145;a=analyze(s);assert.equal(find(a,'storage').space,0);assert.equal(find(a,'storage').hard,false);
 s.capacity=205;s.assign=[1,0,3,0];s.session.scheduled+=24*hour;
 a=analyze(s);assert.ok(find(a,'fill').at<s.session.scheduled);
 const ok=ready();ok.capacity=145;assert.equal(analyze(ok).action,'ready');assert.deepEqual(analyze(ok).issues,[]);
});
test('cash target needs no research, even with elapsed unrelated timers and no power',()=>{
 const s=fixture('delivery');s.power=0;s.reserve=90000;s.status[2]={state:'active',end:now-1};
 const a=analyze(s);assert.equal(a.action,'delivery');assert.ok(!a.task);assert.equal(a.issues[0].kind,'arrival');
 s.ships=[];s.staff.Delivery={};assert.equal(find(analyze(s),'delivery-capacity').hard,true);
 s.cash=s.target;assert.deepEqual(analyze(s).issues,[]);assert.equal(analyze(s).action,'complete');
});
test('busy delivery staff and a partial payout do not imply missing total capacity',()=>{
 const s=fixture('delivery');s.ships[0].value=300;
 const a=analyze(s);assert.equal(find(a,'delivery-capacity').level,'wait');assert.equal(a.payment.outstanding,2700);
 s.ships[0].end=now;assert.equal(analyze(s).action,'collect');
 assert.equal(find(analyze(s),'delivery-capacity').level,'action');
});
test('resource goals ignore unrelated cash, power and stock readings',()=>{
 const s=fixture('waiting');s.cash=0;s.power=0;s.reserve=800;s.staff.Delivery={};
 const a=analyze(s);assert.equal(a.action,'produce');assert.ok(!a.task);
 assert.deepEqual(a.issues.map(i=>i.kind),['materials']);s.res[0]=s.target;
 assert.equal(analyze(s).action,'complete');
});
test('the forecast horizon is evidence of progress, never a derived finish date',()=>{
 const s=fixture('horizon'),a=analyze(s);
 assert.equal(a.forecast.kind,'horizon');assert.equal(a.forecast.visits,160);
 assert.equal(a.forecast.finish,null);assert.ok(a.forecast.progressed);
 const b=analyze(s,now,forecast(s,DATA,now,4));assert.equal(b.forecast.limit,4);
 const t=ready();t.status[2]={state:'active',end:now+hour*3000};
 assert.equal(analyze(t).forecast.kind,'waiting');
});
test('confirmed goal clears obsolete advice, Undo restores it without saving insights',()=>{
 const s=fixture('confirm'),next=structuredClone(s);next.status[2]={state:'done'};next.status[144]={state:'done'};
 const saved=recordHistory(s,next,'Confirmed',now);
 assert.equal(analyze(saved).action,'complete');assert.deepEqual(analyze(saved).issues,[]);
 const undone=restoreHistory(saved,saved.history.at(-1).id);assert.deepEqual(analyze(undone),analyze(s));
 assert.ok(!JSON.stringify(saved).includes('issues'));
});
test('only three primary constraints, with future risks below immediate issues',()=>{
 const s=fixture('several'),a=analyze(s);assert.equal(a.primary.length,3);assert.ok(a.issues.length>3);
 const later=fixture();later.goal='all';later.power=160;later.status[9]={state:'todo'};
 const b=analyze(later);
 assert.equal(find(b,'power').level,'risk');
 assert.equal(find(b,'power').required,Math.max(...[...goalIds(later,DATA.tasks)].filter(id=>later.status[id].state==='todo').map(id=>task(id).power)));
});
test('optional replacement is conditional and distinguishes a proposed sale from payment',()=>{
 const s=fixture('fuel'),a=analyze(s);assert.equal(a.action,'dispatch');
 assert.equal(a.forecast.recovery.recovery.workers,1);assert.equal(a.sale.quantity,1);
 assert.equal(a.payment.missing,100);assert.equal(s.cash,12400);
});
test('stale, unavailable and failed forecasts have no actions based on previous rows',async()=>{
 const initial=fixture(),old=forecast(initial,DATA,now);
 for(const [kind,view] of [['pending',{pending:true}],['error',{error:Error()}],['unknown',{current:false}]]){
  const a=analyzePlan(initial,DATA,{...view,result:old},now);
  assert.equal(a.action,kind);assert.ok(!a.task);assert.deepEqual(a.primary,[]);
 }
 const jobs=[];const controller=createForecastController({compute:()=>new Promise((resolve,reject)=>jobs.push({resolve,reject}))});
 const request=async s=>{const job=controller.request(s,now);await Promise.resolve();return {job};};
 const first=await request(initial);jobs[0].resolve(old);await first.job;
 const second=await request(fixture('horizon'));assert.equal(controller.view().result,null);
 const last=await request(fixture('delivery'));jobs[2].reject(Error('worker failed'));
 await assert.rejects(last.job);jobs[1].resolve(old);assert.equal(await second.job,null);
 assert.equal(controller.view().result,null);assert.ok(controller.view().error);
 const retry=await request(initial);jobs[3].resolve(old);await retry.job;assert.ok(controller.view().current);
});
test('rapid schedule, revision and identity changes discard every superseded response',async()=>{
 const jobs=[],c=createForecastController({compute:()=>new Promise(resolve=>jobs.push(resolve))});
 const runs=Array.from({length:20},(_,i)=>c.request({...fixture(),revision:String(i),interval:6+i},now,i<10?'first':'second'));
 await Promise.resolve();
 for(let i=19;i>=0;i--)jobs[i]({index:i});
 const results=await Promise.all(runs);assert.ok(results.slice(0,-1).every(r=>r===null));
 assert.equal(c.view().result.index,19);assert.equal(c.view().identity,'second');
});
test('an unreadable worker response falls back to the same engine and recommendation',async()=>{
 const worker={postMessage(){queueMicrotask(()=>this.onmessageerror());},terminate(){}};
 const s=fixture(),c=createForecastController({data:DATA,workerFactory:()=>worker});
 const f=await c.request(s,now);assert.deepEqual(analyze(s,now,f),analyze(s));
});

test('a worker reply with no usable plan also falls back without exposing broken rows',async()=>{
 for(const result of [null,{}, {rows:'invalid'}]){
  const worker={postMessage({id}){queueMicrotask(()=>this.onmessage({data:{id,result}}));},terminate(){}};
  const s=fixture(),c=createForecastController({data:DATA,workerFactory:()=>worker});
  const plan=await c.request(s,now);
  assert.ok(Array.isArray(plan?.rows));
  assert.equal(analyze(s,now,plan).action,'ready');
  assert.equal(c.view().current,true);
 }
});

const date=t=>new Date(t).toISOString();
test('explanations separate saved stock from the exact simulated endpoint',()=>{
 const s=fixture('horizon'),f=forecast(s,DATA,now),a=analyze(s,now,f);
 assert.deepEqual(a.forecast.progress,{recorded:42,projected:f.rows.at(-1).after.res[1],target:600});
 const copy=forecastText(a,s,date);
 assert.match(copy.title,/Beyond 160/);assert.match(JSON.stringify(copy.details),/Recorded · 42 Precious Metals/);
 assert.match(JSON.stringify(copy.details),/Projected at visit 160/);assert.equal(a.forecast.finish,null);
});
test('a visit window ending before incoming payment is a temporary wait',()=>{
 const s=fixture('delivery');s.ships[0].end=now+3000*hour;
 const a=analyze(s);assert.equal(a.forecast.kind,'waiting');assert.equal(a.action,'delivery');
 assert.ok(a.at>a.forecast.through);assert.doesNotMatch(forecastText(a,s,date).title,/impossible/i);
});
test('when future dispatch needs stock that is not recorded, do not offer it now',()=>{
 const s=fixture('delivery');s.ships=[];s.session.scheduled=now+12*hour;
 const f=forecast(s,DATA,now);assert.ok(f.rows[0].delivery.at>now);
 const a=analyze(s,now,f);assert.notEqual(a.action,'dispatch');assert.equal(a.sale,undefined);
});
test('a schedule change recalculates the date and stays separate from a profile edit',()=>{
 const s=fixture('ready');s.schedule={mode:'daily',times:['08:30','19:45']};
 const a=analyze(s),copy=forecastText(a,s,date);assert.match(JSON.stringify(copy.details),/08:30, 19:45 daily/);
 const b=analyze({...s,schedule:{mode:'interval',times:[]},interval:24});
 assert.notEqual(a.forecast.finish,b.forecast.finish);
});
test('production advice reflects actual assignments, uptime and shared space',()=>{
 const s=fixture('waiting');s.uptime=50;
 const a=analyze(s);assert.equal(find(a,'materials').rates[0],3*30.8*0.5);
 s.assign=[0,0,0,0];const b=analyze(s);
 const gap=find(b,'production');assert.ok(gap.suggested[0].count>0);assert.match(describeIssue(gap,date).text,/plan uses/);
 s.uptime=0;assert.equal(analyze(s).forecast.cause.kind,'production');
});
test('empty simulation evidence and actual computation failure have different recovery text',()=>{
 const s=fixture(),empty=analyze(s,now,forecast(s,DATA,now,0));
 assert.equal(empty.forecast.kind,'unknown');
 const failed=analyzePlan(s,DATA,{error:Error('test')},now);
 assert.match(forecastText(failed,s,date).caption,/calculation failed/i);
 assert.doesNotMatch(JSON.stringify(forecastText(empty,s,date)),/reached|impossible/i);
});
test('a completed recorded goal has no advice even during recalculation',()=>{
 const s=fixture('complete');const a=analyzePlan(s,DATA,{pending:true},now);
 assert.equal(a.action,'complete');assert.deepEqual(a.primary,[]);
});
test('cash and reserve wording never treats pending income as money on hand',()=>{
 const s=fixture('reserve');s.ships=[ship(1500)];const a=analyze(s);
 const x=find(a,'reserve');assert.equal(x.missing,3000);assert.equal(x.outstanding,1500);
 assert.match(describeIssue(x,date).text,/After collecting/);
 assert.doesNotMatch(objectiveText(a,s,date).text,/reduce.*reserve/i);
});
test('only the final request uses main-thread fallback after a burst of worker failures',async()=>{
 let copies=0;const data={wiki:DATA.wiki,get tasks(){copies++;return DATA.tasks;}};
 const worker={postMessage(){},terminate(){}},c=createForecastController({data,workerFactory:()=>worker});
 const runs=Array.from({length:8},(_,i)=>c.request({...fixture(),revision:String(i)},now));
 await Promise.resolve();worker.onerror();
 const results=await Promise.all(runs);assert.ok(results.slice(0,-1).every(r=>r===null));
 assert.equal(results.at(-1).finished,true);assert.equal(copies,1);
});

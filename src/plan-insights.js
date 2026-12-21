import {stock as pile} from './stockpile.js';
import {
 FORECAST_LIMIT,freeDeliverySlots,goalIds,metrics,nextVisit,projectStock,
 researchBlockers,researchPowerUsed,tasksFor
} from './engine.js';
import {researchPlanner} from './planning.js';
import {validateSchedule} from './schedule.js';
import {validTimestamp} from './time.js';

const sum=list=>list.reduce((a,b)=>a+b,0);
const total=(list,field)=>sum(list.map(item=>item[field]));
const byTime=(a,b)=>a.end-b.end;
const EPS=1e-6;

function validVisit(s){
 try{
  validateSchedule(s.schedule,s.visitMinutes);
  return validTimestamp(nextVisit(s))&&(s.schedule?.mode==='daily'||(s.interval>=6&&s.interval<=168));
 }catch{return false;}
}

// Follow the winning policy's actual order. Only rank the frontier ourselves
// when the window contains no starts. Never spend the same resources twice.
function focusResearch(s,tasks,required,ids,f,now){
 const active=required.filter(t=>s.status[t.id].state==='active')
  .sort((a,b)=>s.status[a.id].end-s.status[b.id].end||a.id-b.id);
 if(active.length&&s.status[active[0].id].end<=now)return {task:active[0]};
 const step=f.rows.find(row=>row.researchSteps?.length)?.researchSteps[0];
 if(step){
  const task=required.find(t=>t.id===step.id);
  if(!task||s.status[task.id].state!=='todo')return {};
  const prerequisite=active.find(t=>task.deps.includes(t.id));
  return prerequisite?{task:prerequisite,unlocks:task.name}:{task,plannedAt:step.at};
 }
 const frontier=required.filter(t=>s.status[t.id].state==='todo'&&t.deps.every(id=>s.status[id]?.state==='done'));
 if(!frontier.length)return {task:active[0]};
 const planner=researchPlanner(tasks,ids),rank=planner.ranks(s,now);
 const eligible=frontier.filter(t=>!researchBlockers(t,s,tasks,now).length);
 const next=eligible.length?planner.select(eligible,s,Math.max(0,s.power-researchPowerUsed(s,tasks,now)),rank,f.policy)[0]:null;
 if(next)return {task:next};
 // Prefer work within installed power over a branch that requires an upgrade.
 const ordered=planner.ordered(frontier,rank,f.policy);
 return {task:ordered.find(t=>t.power<=s.power)??ordered[0]};
}

function powerIssue(s,tasks,issue,now){
 const {required,used}=issue,free=Math.max(0,s.power-used);
 if(required>s.power)return {kind:'power',level:'change',required,total:s.power,free,hard:true};
 let remaining=used;
 const running=tasks.filter(t=>s.status[t.id].state==='active'&&s.status[t.id].end>now)
  .sort((a,b)=>s.status[a.id].end-s.status[b.id].end);
 for(const t of running){
  remaining-=t.power;
  if(remaining+required<=s.power)return {kind:'busy',level:'wait',free,required,at:s.status[t.id].end};
 }
 return {kind:'busy',level:'wait',free,required};
}

function funding(s,wiki,missing,reserve,now){
 const ships=[...(s.ships||[])].sort(byTime);
 const arrived=ships.filter(x=>x.end<=now&&x.value>0),incoming=ships.filter(x=>x.end>now&&x.value>0);
 const ready=total(arrived,'value'),pending=total(incoming,'value');
 let covered=ready,at=null;
 for(const ship of incoming){
  if(covered>=missing)break;
  covered+=ship.value;at=ship.end;
 }
 const capacity=total(freeDeliverySlots(s,wiki),'capacity');
 const outstanding=Math.max(0,missing-ready-pending);
 return {missing,reserve,ready,pending,at,outstanding,capacity,next:ships[0]?.end,
  available:Math.max(0,s.cash-reserve),firstArrival:incoming[0]?.end};
}

// Storage is shared. Test the specific deficits, not simply how full the HQ is.
function stockIssues(s,m,missing,now,rows,task,add){
 const [first,second]=rows;
 const space=Math.max(0,m.capacity-sum(s.res)),need=total(missing,'missing');
 const current=projectStock(s,now,m).res;
 const estimated=missing.every(x=>current[x.resource]+x.tolerance>=x.required);
 if(estimated){add({kind:'snapshot',level:'action',missing});return;}
 const stockGoal=s.goal==='resource';
 const minimum=stockGoal?pile(s).total:sum(task.res);
 const over=minimum>m.capacity+(stockGoal?0:EPS);
 const release=stockGoal?pile(s,s.res,m.capacity).release:Math.max(0,need-space);
 const sale=first?.delivery;
 if(over||release>(stockGoal?0:EPS)){
  add({kind:'storage',level:sale&&!over?'action':'change',space,need,minimum,capacity:m.capacity,
   release,stockGoal,hard:over,plannedSale:!!sale});
 }else{
  // The pending visit may already be due. Only mention lost production if
  // the constrained resource is still short at the actual simulated visit.
  const pending=first.time>now||first.storageFullAt!=null;
  const row=pending?first:second,assigned=pending?s.assign:first.assign;
  if(row?.storageFullAt!=null&&row.storageFullAt<row.time&&
     (pending||!first.starts.length)&&missing.some(x=>row.before.res[x.resource]+x.tolerance<x.required&&assigned[x.resource]>0)){
   add({kind:'fill',level:row.storageFullAt<=now?'action':'risk',at:row.storageFullAt,
    elapsed:row.storageFullAt<=now,planned:!pending});
  }
 }
 const idle=Math.max(0,m.ops-sum(s.assign));
 const stopped=missing.filter(x=>!s.uptime||!s.assign[x.resource]||!m.rates[x.resource]);
 if(stopped.length&&(space>EPS||!m.ops||!s.uptime)){
  const suggested=stopped.filter(x=>first.assign[x.resource]>0);
  add({kind:'production',level:'change',missing:stopped,idle,ops:m.ops,uptime:s.uptime,
   hard:!m.ops||!s.uptime,suggested:suggested.map(x=>({resource:x.resource,count:first.assign[x.resource]}))});
 }
 const producing=missing.filter(x=>!stopped.includes(x));
 if(producing.length&&space>EPS)add({kind:'materials',level:need>space+EPS?'block':'wait',missing:producing,
  rates:producing.map(x=>s.assign[x.resource]*m.rates[x.resource]*s.uptime/100)});
}

// Look for requirements on later branches that the current configuration
// cannot cover. Absence of progress on its own is never evidence of a cause.
function futureIssues(s,todo,m,wiki,focus,add){
 const later=todo.filter(t=>t!==focus);
 const power=later.filter(t=>t.power>s.power).sort((a,b)=>b.power-a.power)[0];
 if(power)add({kind:'power',level:'risk',required:power.power,total:s.power,task:power,hard:true});
 const large=later.find(t=>sum(t.res)>m.capacity+EPS&&t.res.some((n,i)=>n>s.res[i]+EPS));
 if(large)add({kind:'capacity',level:'risk',minimum:sum(large.res),capacity:m.capacity,task:large,hard:true});
 if(!m.ops||!s.uptime){
  const missing=s.res.map((n,i)=>({resource:i,missing:sum(todo.map(t=>t.res[i]))-n})).filter(x=>x.missing>EPS);
  if(missing.length)add({kind:'production',level:'risk',missing,ops:m.ops,uptime:s.uptime,hard:true});
 }
 if(!s.ships.length&&total(todo,'cost')+s.reserve>s.cash&&!freeDeliverySlots(s,wiki).length){
  add({kind:'delivery-capacity',level:'risk',hard:true,missing:total(todo,'cost')+s.reserve-s.cash});
 }
}

function evidence(s,f,todo,ids,issues,now){
 const rows=f.rows,limit=f.limit??FORECAST_LIMIT,last=rows.at(-1),first=rows[0];
 const recovery=rows.find(r=>r.delivery?.recovery)?.delivery;
 const replenishment=rows.find(r=>r.delivery?.replenishment)?.delivery;
 const cash=s.goal==='cash',stock=s.goal==='resource';
 const recorded=cash?s.cash:stock?pile(s).current:[...ids].filter(id=>s.status[id].state==='done').length;
 const projected=cash?last.after.cash:stock?pile(s,last.after.res).current:
  recorded+sum(rows.map(r=>r.completes.filter(id=>ids.has(id)).length));
 const progress={recorded,projected,target:stock?pile(s).total:cash?s.target:ids.size};
 const progressed=projected>recorded||rows.some(r=>cash?r.delivery?.value>0:!stock&&r.starts.length>0);
 const acquired=!progressed&&last&&todo.length>0&&(
  (last.after.cash>s.cash&&total(todo,'cost')+s.reserve>s.cash)||
  last.after.res.some((n,i)=>n>s.res[i]+EPS&&sum(todo.map(t=>t.res[i]))>s.res[i]+EPS));
 if(stock&&!f.finished&&rows.length>=limit&&s.uptime&&f.metrics?.ops&&
    !issues.some(i=>i.hard)&&rows.slice(-3).every(row=>!row.delivery&&!row.assign.some(Boolean))){
  const p=pile(s,last.after.res,f.metrics.capacity);
  if(p.need&&!issues.some(i=>i.kind==='spacing')){
   issues.push({kind:'spacing',level:'risk',blocked:p.release>0,release:p.release,hard:true});
  }
 }
 const cause=issues.find(i=>i.hard);
 const beyond=rows.length>=limit;
 const kind=f.finished&&validTimestamp(f.finish)?'estimate':
  !beyond?'schedule':cause?'constraint':progressed||acquired?'horizon':
  issues.some(i=>i.level==='wait'&&i.at>Math.max(now,last.visitEnd))?'waiting':
  issues.length?'limited':'unknown';
 return {kind,limit,visits:rows.length,finish:kind==='estimate'?f.finish:null,through:last.visitEnd,
  progress,progressed:Boolean(progressed||acquired),cause,recovery,replenishment,
  assignments:rows.some(r=>r.assign.some((n,i)=>n!==s.assign[i])),
  collections:rows.some(r=>r.collected>0),clockChanges:rows.some(r=>r.scheduleWarnings?.length)};
}

export function analyzePlan(s,data,view,now=Date.now(),tasks=tasksFor(s,data),ids=goalIds(s,tasks)){
 const empty=kind=>({action:kind,forecast:{kind},issues:[],primary:[]});
 if(!s.setupComplete)return empty('setup');
 if(!validVisit(s))return empty('schedule');
 const research=s.goal!=='cash'&&s.goal!=='resource';
 const required=research?tasks.filter(t=>ids.has(t.id)):[];
 const todo=required.filter(t=>s.status[t.id].state==='todo');
 const done=research?required.length===ids.size&&required.length>0&&required.every(t=>s.status[t.id].state==='done'):
  (s.goal==='cash'?s.cash>=s.target:pile(s).done);
 if(done)return empty('complete');
 if(view.pending)return empty('pending');
 if(view.error)return empty('error');
 if(!view.current||!view.result)return empty('unknown');
 const f=view.result,first=f.rows[0];
 if(!first)return empty(f.finished||f.limit===0?'unknown':'schedule');
 const m=f.metrics??metrics(s,data.wiki);
 const focus=research?focusResearch(s,tasks,required,ids,f,now):{};
 const {task,plannedAt}=focus;
 const plan={...focus,goal:research?tasks.find(t=>t.id===Number(s.goal)):null,
  action:'unknown',issues:[],primary:[],prerequisite:!!task&&s.goal!=='all'&&String(task.id)!==s.goal};
 const add=issue=>{if(!plan.issues.some(x=>x.kind===issue.kind))plan.issues.push(issue);};
 const active=task&&s.status[task.id].state==='active';
 const gaps=task&&!active?researchBlockers(task,s,tasks,now):[];
 const cashGap=gaps.find(x=>x.kind==='cash');
 const missingCash=s.goal==='cash'?s.target-s.cash:cashGap?.missing;
 const power=gaps.find(x=>x.kind==='power');
 if(power)add(powerIssue(s,tasks,power,now));
 if(gaps.some(x=>x.kind==='prerequisites'))add({kind:'prerequisites',level:'block',
  ids:task.deps.filter(id=>s.status[id]?.state!=='done')});
 if(missingCash>0){
  const pay=funding(s,data.wiki,missingCash,s.goal==='cash'?0:s.reserve,now);
  plan.payment=pay;
  if(pay.outstanding>0){
   add({kind:pay.reserve&&s.cash>=task.cost?'reserve':'cash',level:'block',required:task?.cost,...pay});
   if(!pay.capacity)add({kind:'delivery-capacity',level:pay.next==null?'change':pay.next<=now?'action':'wait',at:pay.next,
    hard:!s.ships.length,missing:pay.outstanding});
   else if(!s.ships.length&&!first.delivery&&sum(s.res)<1&&(!m.ops||!s.uptime||!sum(s.assign))){
    add({kind:'income',level:'change',ops:m.ops,uptime:s.uptime,hard:!m.ops||!s.uptime});
   }
  }else if(pay.ready)add({kind:'collect',level:'action',...pay});
  else add({kind:'arrival',level:'wait',...pay});
 }
 const missing=s.goal==='resource'?pile(s).rows.filter(r=>r.missing>0):
  gaps.filter(x=>x.kind==='material').map(x=>({...x,required:task.res[x.resource],tolerance:0}));
 if(s.goal==='resource'){
  const p=pile(s,s.res,m.capacity);
  if(p.overfull)add({kind:'overfull',level:'change',amount:p.overfull});
  if(!f.finished&&!p.excess&&!p.overfull&&!p.release&&p.rows.length>1&&m.ops&&s.uptime&&
    f.rows.every(row=>!row.assign.some(Boolean)&&!row.delivery))add({kind:'spacing',level:'change'});
 }
 if(missing.length)stockIssues(s,m,missing,now,f.rows,task,add);
 if(research&&!f.finished&&todo.length)futureIssues(s,todo,m,data.wiki,task,add);
 const payment=plan.payment;
 const sale=first.delivery;
 const dispatchable=sale&&sale.at<=now&&sale.quantity<=s.res[sale.resource]+1e-7&&
  sale.quantity<=total(freeDeliverySlots(s,data.wiki),'capacity')&&!first.starts.length;
 if(active){
  plan.at=s.status[task.id].end;
  plan.action=plan.at<=now?'confirm':'timer';
  if(plan.action==='timer')add({kind:'timer',level:'wait',at:plan.at});
 }else if(payment?.ready){
  plan.action='collect';
 }else if(task&&!gaps.length){
  plan.action=plannedAt>now?'scheduled':'ready';
 }else if(dispatchable&&!plan.issues.some(i=>i.hard&&i.level!=='risk')&&
           (payment?.outstanding||plan.issues.some(i=>i.kind==='storage'))){
  plan.action='dispatch';plan.sale=sale;
  plan.replacementNeeded=research&&sum(todo.map(t=>t.res[sale.resource]))>s.res[sale.resource]-sale.quantity+EPS;
 }else if(plan.issues.some(i=>i.kind==='snapshot')){
  plan.action='review-stock';
 }else if(plan.issues.some(i=>i.level==='change'||i.kind==='storage')){
  plan.action='adjust';
 }else if(payment&&!payment.outstanding){
  plan.action='delivery';plan.at=payment.firstArrival;
 }else if(power&&plan.issues.some(i=>i.kind==='busy')){
  plan.action='power-wait';plan.at=plan.issues.find(i=>i.kind==='busy').at;
 }else if(payment){
  plan.action='fund';
 }else if(missing.length){
  plan.action='produce';
 }else if(gaps.length)plan.action='review';
 const priority={action:0,change:1,block:2,wait:3,risk:4};
 plan.issues.sort((a,b)=>priority[a.level]-priority[b.level]);
 plan.forecast=evidence(s,f,todo,ids,plan.issues,now);
 if(plan.forecast.kind==='schedule')plan.action='schedule';
 plan.primary=plan.issues.slice(0,3);
 return plan;
}

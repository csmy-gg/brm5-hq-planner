import {stock} from './stockpile.js';
import {LABELS} from './engine.js';
import {researchDuration} from './duration.js';

const number=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const amount=n=>n>0&&n<0.01?'<0.01':number(n);
const dollars=n=>n>0&&n<0.01?'under $0.01':'$'+number(n);
const missing=list=>list.map(x=>amount(x.missing)+' '+LABELS[x.resource]).join(', ');
const clock=(date,t)=>date(t,true,t%60000!==0);
const urgency={action:'Check now',wait:'Waiting',change:'Review HQ',block:'Needed',risk:'Later'};
const actions={
 ready:'Ready now',scheduled:'Planned ahead',confirm:'Confirm in game',timer:'In progress',
 collect:'Payment ready',delivery:'In transit',dispatch:'Review a delivery',fund:'Cash needed',
 produce:'Producing',adjust:'Review HQ','review-stock':'Check balances','power-wait':'Power in use',
 review:'Prerequisite needed',unknown:'Check the plan',schedule:'Schedule needed'
};
export const links={
 research:'View research',delivery:'View deliveries',staff:'Operations staff',deliveryStaff:'Delivery staff',ops:'View assignments',
 balances:'Check balances',planning:'Planning settings',schedule:'Visit schedule',plan:'Session plan',retry:'Try again'
};

export function describeIssue(issue,date){
 const x=issue,when=x.at!=null?clock(date,x.at):'';
 const item=(title,text,link)=>({title,text,link,urgency:urgency[x.level]});
 switch(x.kind){
  case 'power':return item('Research power', (x.task?x.task.name:'This research')+' needs '+x.required+' power. Your total is '+x.total+'. Timers alone can’t close that gap.','planning');
  case 'busy':return item('Shared power',x.free+' of '+x.required+' required power is free.'+(when?' Enough frees up at '+when+'.':''),'research');
  case 'prerequisites':return item('Prerequisites',x.ids.length+' still need confirmation. Check the research tree.','research');
  case 'cash':case 'reserve':{
   const detail=x.ready||x.pending?' '+dollars(x.ready)+' ready and '+dollars(x.pending)+' in transit. After collecting these payments you’ll still need '+dollars(x.outstanding)+'.':'';
   const reserve=x.reserve?' to keep '+dollars(x.reserve)+' in reserve':'';
   const balance=x.required&&x.reserve?' You have '+dollars(x.available)+' available for the '+dollars(x.required)+' cost.':'';
   return item(x.kind==='reserve'?'Protected reserve':'Cash shortfall',dollars(x.missing)+' more needed'+reserve+'.'+(detail||balance),x.kind==='reserve'?'planning':'balances');
  }
  case 'arrival':return item('Pending income',dollars(x.pending)+' in transit will cover the shortfall after collection.'+(x.firstArrival!==x.at?' Enough arrives by '+when+'.':''),'delivery');
  case 'collect':return item('Unrecorded income',dollars(x.ready)+' available to collect.'+(x.ready<x.missing?' '+dollars(x.pending)+' is still in transit. After collection you need '+dollars(x.missing-x.ready)+' more.':''),'delivery');
  case 'delivery-capacity':return x.level==='action'?
   item('Delivery staff','Recording the arrived payment will free staff for another delivery.','delivery'):x.level==='wait'?
   item('Delivery staff', 'All slots are busy. Collect the next payment to free staff.'+(when?' Due '+when+'.':''),'delivery'):
   item('Delivery capacity','No staff available to cover '+dollars(x.missing)+'. Review the roster or earn cash in game.','deliveryStaff');
  case 'income':return item('No stock to send',!x.ops?'Check available Operations staff.':!x.uptime?'Uptime is 0%. Review your estimate.':'Assign workers to produce stock for a delivery.',!x.ops?'staff':!x.uptime?'planning':'ops');
  case 'overfull':return item('Over capacity',amount(x.amount)+' units above storage. Verify recorded balances and capacity.','balances');
  case 'spacing':return x.blocked?item('Projected storage shortage','The plan still needs '+amount(x.release)+' units of space. Check surplus stock and available delivery staff.','delivery'):item('Production timing','The next production cycle would crowd out another target. Try shorter visit intervals or free more space.','schedule');
  case 'storage':return x.hard?
   item('Storage limit','You need '+amount(x.minimum)+' slots in total. '+(x.stockGoal?'Reduce targets by '+amount(x.minimum-x.capacity)+' or review capacity ('+amount(x.capacity)+').':'Review capacity ('+amount(x.capacity)+') or Logistics.'),'planning'):
   item('Storage space',amount(x.space)+' slots free for '+amount(x.need)+' more units. Free '+amount(x.release)+' units. '+(x.plannedSale?'Check the planned delivery before making room.':'Make room without spending needed stock.'),x.plannedSale?'delivery':'balances');
  case 'capacity':return item('Later storage limit',x.task.name+' needs '+number(x.minimum)+' slots. Capacity is '+number(x.capacity)+'.','planning');
  case 'fill':return x.elapsed?item('Storage forecast','Storage may have filled at '+when+'. Check actual stock.','balances'):
   item('Storage forecast',(x.planned?'With the planned assignments, storage':'Storage')+' may fill at '+when+'. Consider visiting earlier.','schedule');
  case 'snapshot':return item('Production estimate','Your last snapshot is short by '+missing(x.missing)+'. Production may have covered it.','balances');
  case 'production':{
   const gap=missing(x.missing)+' still needed. ';
   if(!x.ops)return item('No operators',gap+'Check Operations staff and injuries.','staff');
   if(!x.uptime)return item('Production paused',gap+'Your uptime estimate is 0%.','planning');
   const workers=x.idle?x.idle+' unassigned.':'Moving workers reduces other output.';
   const suggestion=x.suggested?.length?' The plan uses '+x.suggested.map(a=>a.count+' on '+LABELS[a.resource]).join(', ')+'.':'';
   return item('No assigned production',gap+workers+suggestion,'ops');
  }
  case 'materials':return item('Stock shortfall',missing(x.missing)+' still needed at the last count.'+
   (x.rates.length===1?' Current assignments produce about '+amount(x.rates[0])+' per day while space lasts.':''),'balances');
  case 'timer':return item('Research timer','Due '+when+'. Check BRM5 before confirming completion.','research');
 }
}

export function objectiveText(plan,s,date){
 const {task,action,payment,sale,goal,prerequisite}=plan;
 const name=task?.name??(s.goal==='cash'?dollars(s.target)+' cash':s.goal==='resource'?stock(s).rows.map(r=>amount(r.required)+' '+LABELS[r.resource]).join(' · '):'Research plan');
 const reason=prerequisite&&goal?'Required for '+goal.name+'. ':plan.unlocks?'Required for '+plan.unlocks+'. ':'';
 const result=(text,link,title=name)=>({title,text,link,label:actions[action]});
 switch(action){
  case 'ready':return result(reason+'Start in BRM5, then record it here.','research');
  case 'scheduled':return result(reason+'Your recorded HQ meets the requirements. Planned start '+clock(date,plan.plannedAt)+'.','research');
  case 'confirm':return result(reason+'The timer has ended. Confirm completion after checking BRM5.','research');
  case 'timer':return result(reason+'This research is already paid for.','research');
  case 'collect':return result(reason+'Collect the payment in BRM5, then record it once.','delivery');
  case 'delivery':return result(reason+'Check the next payment at '+clock(date,plan.at)+'.','delivery');
  case 'dispatch':{
   const conditional=sale.recovery||sale.replenishment;
   const text=conditional?'Check replacement staffing first. Selling reduces fuel on hand.':
    plan.replacementNeeded?'This uses stock needed later. Replace it or earn cash another way.':'This removes stock now. Cash arrives only after collection.';
   return result(reason+'Review sending '+sale.quantity+' '+LABELS[sale.resource]+' for '+dollars(sale.value)+'. '+text,'delivery');
  }
  case 'review-stock':return result(reason+'Compare your in-game balances with the last snapshot.','balances');
  case 'power-wait':return result(reason+'Let active work release enough power before starting.','research');
  case 'produce':return result(reason+'Keep production running and record the actual stock at check-in.',task?'research':'ops');
  case 'adjust':{
   const first=plan.primary[0];
   const action={power:'Check the power shown in BRM5 before changing your settings.',production:'Check staffing and output for the missing stock.',storage:'Check storage space before starting production.','delivery-capacity':'Check delivery staffing or earn cash in game.',income:'Review how to fund the remaining balance.'};
   return result(reason+(action[first?.kind]??'Review the requirements before your next visit.'),task?'research':null);
  }
  case 'fund':return result(reason+(payment.pending?'Allow for pending payments before sending more stock.':'Check your delivery options or record cash earned in game.'),'delivery');
  case 'schedule':return result('Choose a supported time for your next visit.','schedule','Review your visit schedule');
  default:return result('Review the planned visits and your recorded HQ before acting.','plan');
 }
}

export function forecastText(plan,s,date){
 const f=plan.forecast,when=t=>date(t,true);
 const report=(title,caption='',details=[])=>({title,caption,details});
 if(f.kind==='setup')return report('Finish setup to see your plan');
 if(f.kind==='pending')return report('Updating plan…','Checking your visit schedule.');
 if(f.kind==='error')return report('Estimate unavailable','The calculation failed. Your saved HQ is unchanged.');
 if(f.kind==='complete')return report('Goal reached','Based on confirmed progress.');
 if(f.kind==='schedule')return report('Check your visit schedule','The planner needs a valid next visit to estimate a finish.');
 if(f.kind==='unknown'&&!f.visits)return report('No estimate yet','Check your saved HQ and visit times.');
 const schedule=s.schedule?.mode==='daily'?s.schedule.times.join(', ')+' daily':'Every '+s.interval+' hours';
 const details=[
  ['Visits',f.visits+' planned through '+date(f.through,true,false,true)+'. '+schedule+' ('+s.timezone+'), '+s.visitMinutes+' min per visit.'],
  ['Production',s.uptime+'% uptime. '+(f.assignments?'The estimate assumes you follow suggested assignments.':'Output is limited by storage and available staff.')],
 ];
 if(s.goal!=='cash'&&s.goal!=='resource'){
  const cost=plan.task&&s.status[plan.task.id].state==='todo'?plan.task.name+' needs '+dollars(plan.task.cost)+' and '+plan.task.power+' power. Duration · '+researchDuration(plan.task.hours)+'. ':'';
  details.push(['Research',cost+'The plan protects your '+dollars(s.reserve)+' reserve.']);
 }
 if(s.goal==='resource'){
  const p=stock(s);
  details.push(['Stockpile',p.rows.map(r=>LABELS[r.resource]+' · '+amount(r.recorded)+' recorded, '+amount(r.required)+' target, '+amount(r.missing)+' needed').join('. ')+'. All balances must be met together.']);
 }
 if(f.collections)details.push(['Payments','The plan counts delivery income only at a visit when you can collect it.']);
 if(f.recovery){
  const sale=f.recovery;
  details.push(['Optional fuel sale','Assumes you send '+sale.quantity+' Fuel, keep '+sale.recovery.workers+' on Fuel for replacement and collect payment. Earning '+dollars(sale.recovery.shortfall)+' instead keeps the stock.']);
 }else if(f.replenishment)details.push(['Fuel replacement','The plan assumes you replenish sold Fuel with the suggested staffing. Losses may delay it.']);
 if(f.clockChanges)details.push(['Clock change','Some visit times are skipped. Check the session plan for details.']);
 if(plan.plannedAt&&plan.task&&plan.action!=='ready'&&plan.action!=='scheduled')details.push(['Planned start',plan.task.name+' at '+clock(date,plan.plannedAt)+' if requirements are met.']);
 if(f.kind==='estimate'){
  const title=(f.recovery?'With fuel replacement · ':'Estimated ')+when(f.finish);
  return report(title,f.visits===1?'During your next visit':f.visits+' planned visits',details);
 }
 const limit=f.limit+(f.limit===1?' visit':' visits');
 const {recorded,projected,target}=f.progress;
 const value=s.goal==='cash'?dollars:amount;
 const unit=s.goal==='cash'?'':s.goal==='resource'?stock(s).rows.length===1?' '+LABELS[stock(s).rows[0].resource]:' units toward targets':' research items';
 details.push(['Simulated progress','Recorded · '+value(recorded)+unit+'. Projected at visit '+f.visits+' · '+value(projected)+' of '+value(target)+unit+'.']);
 if(f.cause&&!plan.primary.includes(f.cause)){
  const issue=describeIssue(f.cause,date);details.push([issue.title,issue.text]);
 }
 details.push(['Forecast limit','The plan stops after '+limit+'. Later visits haven’t been simulated, so there’s no reliable finish date.']);
 if(f.kind==='constraint')return report('No finish date yet','Check '+({power:'research power',storage:'storage capacity',capacity:'storage capacity',production:'production',income:'stock for delivery','delivery-capacity':'delivery staffing'}[f.cause.kind]??'your requirements')+' before planning further.',details);
 if(f.kind==='horizon')return report('Beyond '+limit,'The plan shows progress but no finish date yet.',details);
 if(f.kind==='waiting')return report('Waiting for '+(plan.action==='timer'?'research':'a pending action'),'The current wait extends beyond the forecast.',details);
 if(f.kind==='limited')return report('No finish date yet','Review the current constraints. The plan stops after '+limit+'.',details);
 return report('No finish date yet','The reason is unclear after '+limit+'. Check the assumptions below.',details);
}

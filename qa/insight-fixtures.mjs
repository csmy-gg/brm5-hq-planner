// Fictional local review scenes only. No imports from the application into this module's consumers at runtime in production.
import {createEmptyProfile} from '../src/empty-profile.js';
import {DATA} from '../src/full-data.js';
import {goalIds} from '../src/engine.js';
import {calendarInput} from '../src/time.js';

export const examples={
 ready:'Ready to start', waiting:'Production in progress', reserve:'Protected reserve',
 several:'Several constraints', horizon:'Beyond 160 visits', complete:'All research complete',
 delivery:'Incoming payment', confirm:'Completion to confirm', fuel:'Optional fuel replacement'
};
export function scene(name,now){
 if(!Object.hasOwn(examples,name))throw Error('Unknown example');
 const s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 Object.assign(s,{goal:'144',setupComplete:true,anchor:calendarInput(now,s.timezone),cash:32500,
  capacity:250,autoCapacity:false,power:200,uptime:100,res:[30,42,65,8],reserve:2000,revision:'example-'+name});
 s.session.scheduled=now;
 s.staff.Operations={'S++':4};s.staff.Delivery={A:1};
 for(const id of goalIds(s,DATA.tasks))if(id!==2&&id!==144)s.status[id].state='done';
 switch(name){
  case 'reserve':s.cash=13000;s.reserve=3500;s.res[2]=95;break;
  case 'several':s.power=105;s.res=[12,42,65,8];s.cash=4800;s.staff.Delivery={};break;
  case 'waiting':case 'horizon':
   s.goal='resource';s.goalResource=name==='waiting'?0:1;s.target=name==='waiting'?85:600;
   s.capacity=900;s.assign[s.goalResource]=name==='waiting'?3:1;
   if(name==='horizon')s.staff.Operations={'S++':1};break;
  case 'complete':s.goal='all';for(const t of DATA.tasks)s.status[t.id].state='done';break;
  case 'delivery':
   s.goal='cash';s.cash=17000;s.target=20000;
   s.ships=[{id:'sample-delivery',resource:2,quantity:20,value:3000,end:now+5400000,staffIds:['A:0']}];break;
  case 'confirm':s.status[2]={state:'active',end:now-60000};s.res=[0,0,0,0];break;
  case 'fuel':Object.assign(s,{cash:12400,reserve:0,capacity:145,productionBuffer:'minimum'});s.staff.Operations={'S++':1};break;
 }
 return s;
}

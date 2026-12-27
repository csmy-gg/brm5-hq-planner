export const resources=['cm','pm','fuel','equipment'];
import {decimalSum as sum} from './stock-decimals.js';
export function validateTargets(map){
 if(!map||Array.isArray(map)||typeof map!=='object'||!Object.keys(map).length||
  Object.entries(map).some(([k,n])=>!resources.includes(k)||!Number.isFinite(n)||n<=0||n>Number.MAX_SAFE_INTEGER))
  throw Error('Use a positive quantity for each selected resource.');
 return map;
}
export function targets(s){
 return s.stockpile??(s.goal==='resource'?{[resources[s.goalResource]]:s.target}:{});
}
export function stock(s,res=s.res,capacity=Infinity){
 const map=targets(s),want=resources.map(k=>map[k]??0);
 const gaps=want.map((n,i)=>Math.max(0,n-res[i]));
 const stockRoom=sum([capacity,...res.map(n=>-n)]),targetRoom=sum([capacity,...want.map(n=>-n)]);
 const used=sum(res),total=sum(want),need=sum(gaps),free=Math.max(0,stockRoom);
 const excess=Math.max(0,-targetRoom),overfull=Math.max(0,-stockRoom);
 const current=sum(want.map((v,i)=>Math.min(v,res[i])));
 const rows=resources.flatMap((k,i)=>Object.hasOwn(map,k)?[{resource:i,required:want[i],recorded:res[i],missing:gaps[i],tolerance:0}]:[]);
 return {rows,want,gaps,current,total,need,used,free,capacity,excess,overfull,
  release:excess?0:Math.max(0,sum([...want.map((v,i)=>Math.max(v,res[i])),-capacity,-overfull])),done:need===0,
  percent:need?Math.min(99.99,current/total*100):100};
}
export function switchGoal(s,goal){
 const next={...s,goal};
 // Only the active legacy mode owns its shared target.
 if(!s.stockpile&&s.goal==='resource'&&goal!=='resource'){
  if(s.target>0)Object.assign(next,{stockpile:targets(s),goalResource:4});
  next.target=0;
 }
 return next;
}
export function applyStock(s,entries,capacity){
 const map=Object.fromEntries(entries);
 if(Object.keys(map).length!==entries.length)throw Error('Choose each resource only once.');
 validateTargets(map);
 const next={...s,goal:'resource',stockpile:map,goalResource:4,target:s.goal==='resource'&&!s.stockpile?0:s.target};
 if(stock(next,s.res,capacity).excess)throw Error('Reduce targets or review storage capacity.');
 return next;
}
export const units=n=>n>0&&n<0.001?'<0.001':n.toLocaleString('en-US',{maximumFractionDigits:8});

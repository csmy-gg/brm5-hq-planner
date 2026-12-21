import {examples as original,scene as legacy} from './insight-fixtures.mjs';
export const examples={
 gap:'Shared storage · free 20 units',oversized:'Legacy Fuel · 50,000 target',cashStart:'Cash → new stockpile',
 four:'Four targets · one operator',tiny:'V210-QA-001 · just short',fractional:'V210-QA-003 · fractional inventory',
 payments:'V210-QA-004 · partial payment',...original
};
export function scene(key,now){
 if(Object.hasOwn(original,key))return legacy(key,now);
 const s=legacy('ready',now);
 if(key==='tiny')s.res[0]=29.9999995;
 if(key==='fractional')s.res[1]=74.375;
 if(key==='payments'){
  s.goal='cash';s.target=36000;s.staff.Delivery={A:3};
  s.ships=[0,1,2].map(i=>({id:'pay'+i,end:now+i*60000,staffIds:['A:'+i],value:1500,quantity:10,resource:2}));
 }
 if(['gap','oversized','cashStart','four'].includes(key)){
  Object.assign(s,{goal:key==='cashStart'?'cash':'resource',target:50000,capacity:100,res:[0,0,3,0],goalResource:2});
  if(key==='gap')Object.assign(s,{goalResource:4,stockpile:{cm:60,fuel:40},res:[30,20,10,0]});
  if(key==='four'){Object.assign(s,{goalResource:4,stockpile:{cm:20,pm:5,fuel:20,equipment:5},capacity:500});s.staff.Operations={A:1};}
 }
 return s;
}
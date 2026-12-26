import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from './fixtures/manufacturing-2026-10-28.json' with {type:'json'};
import recent from './fixtures/research-panels-2026-11-04.json' with {type:'json'};
import latest from './fixtures/research-panels-2026-11-13.json' with {type:'json'};
import {DATA} from '../src/full-data.js';
import {createEmptyProfile} from '../src/empty-profile.js';
import {start,blocked} from '../src/engine.js';
import {researchDuration} from '../src/duration.js';
const reportedDurations=new Map([[21,24],[9,30.25]]);
const surfaceConditioningPanel={id:107,cost:500,res:[4,6,0,5],power:15,hours:0.75};
const panelOverrides=new Map([...recent,...latest,surfaceConditioningPanel].map(panel=>[panel.id,panel]));
import {consumeUpdateNotice,UPDATE_INTENT_KEY} from '../src/update-notice.js';
test('all 68 Manufacturing panels match the video with current screenshot overrides',()=>{assert.equal(fixture.length,68);assert.equal(new Set(fixture.map(t=>t.id)).size,68);for(const historical of fixture){const expected=panelOverrides.get(historical.id)??historical;const actual=DATA.tasks.find(t=>t.id===expected.id);assert.equal(actual.category,'Manufacturing');assert.deepEqual({id:actual.id,power:actual.power,res:actual.res,cost:actual.cost,hours:actual.hours},{...expected,hours:reportedDurations.get(expected.id)??expected.hours},actual.name);}});

test('November 13 requirements gate starts and deduct each resource exactly once',()=>{const now=Date.UTC(2026,10,13,12);for(const expected of latest){const s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'}),task=DATA.tasks.find(t=>t.id===expected.id);for(const t of DATA.tasks)s.status[t.id]={state:'done'};s.status[task.id]={state:'todo'};Object.assign(s,{cash:expected.cost,res:[...expected.res],reserve:0,power:expected.power});assert.deepEqual(blocked(task,s,DATA.tasks,now),[],task.name);for(let i=0;i<4;i++){const res=[...s.res];res[i]--;assert(blocked(task,{...s,res},DATA.tasks,now).length,task.name+' resource '+i);}assert(blocked(task,{...s,cash:s.cash-1},DATA.tasks,now).length,task.name+' cash');assert(blocked(task,{...s,power:s.power-1},DATA.tasks,now).length,task.name+' power');const next=start(s,task.id,DATA.tasks,now);assert.equal(next.cash,0);assert.deepEqual(next.res,[0,0,0,0]);assert.equal(next.status[task.id].end,now+(reportedDurations.get(expected.id)??expected.hours)*3600000);assert.throws(()=>start(next,task.id,DATA.tasks,now));}});
test('Machining IV matches the current in-game costs, power and timer',()=>{const now=Date.UTC(2026,9,28,14),s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'}),task=DATA.tasks.find(t=>t.id===22);for(const t of DATA.tasks)s.status[t.id]={state:'done'};s.status[22]={state:'todo'};Object.assign(s,{cash:17000,res:[10,10,12,12],reserve:0,power:200});assert.deepEqual(blocked(task,s,DATA.tasks,now),[]);const next=start(s,22,DATA.tasks,now);assert.equal(next.cash,0);assert.deepEqual(next.res,[0,0,0,0]);assert(blocked(task,{...s,power:199},DATA.tasks,now).length);for(let i=0;i<4;i++){const res=[...s.res];res[i]--;assert(blocked(task,{...s,res},DATA.tasks,now).length);}assert.equal(next.status[22].end,now+10.5*3600000);assert(blocked(task,{...s,cash:16999},DATA.tasks,now).length);});
test('Surface Conditioning I uses the later panel for the start cost and timer',()=>{
 const now=Date.UTC(2026,11,26,12);
 const task=DATA.tasks.find(t=>t.id===surfaceConditioningPanel.id);
 const state=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 assert.deepEqual(task.deps,[101]);
 state.status[101]={state:'done'};
 Object.assign(state,{cash:500,res:[4,6,0,5],power:14});
 assert.deepEqual(blocked(task,state,DATA.tasks,now),['Not enough free research power']);
 state.power=15;
 const active=start(state,task.id,DATA.tasks,now);
 assert.equal(active.cash,0);
 assert.deepEqual(active.res,[0,0,0,0]);
 assert.equal(active.status[task.id].end,now+45*60*1000);
});

test('System Integration preserves the already-deployed 24-hour correction',()=>{assert.equal(DATA.tasks.find(t=>t.name==='System Integration').hours,24);});
test('a 1.2.2 update click consumes its intent without an announcement',()=>{let removed=false;const session={getItem:()=>JSON.stringify({id:'new',version:'1.2.2'}),removeItem:key=>{assert.equal(key,UPDATE_INTENT_KEY);removed=true;}};assert.equal(consumeUpdateNotice({version:'1.2.2',current:'new',existing:true,local:{getItem:()=>null},session}),false);assert(removed);});

test('Environmental Hardening II uses the current screenshot requirements',()=>{const now=Date.UTC(2026,10,4,14),s=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'}),task=DATA.tasks.find(t=>t.id===3);for(const t of DATA.tasks)s.status[t.id]={state:'done'};s.status[3]={state:'todo'};Object.assign(s,{cash:17500,res:[58,18,60,20],reserve:0,power:175});assert.deepEqual(blocked(task,s,DATA.tasks,now),[]);const next=start(s,3,DATA.tasks,now);assert.equal(next.cash,0);assert.deepEqual(next.res,[0,0,0,0]);assert.equal(next.status[3].end,now+16*3600000);assert(blocked(task,{...s,power:174},DATA.tasks,now).length);for(let i=0;i<4;i++){const res=[...s.res];res[i]--;assert(blocked(task,{...s,res},DATA.tasks,now).length);}});

test('Cosmetic & Indicative Finishing III displays and records a 24-hour duration',()=>{
 const now=Date.UTC(2026,11,11,12),id=21;
 const task=DATA.tasks.find(t=>t.id===id);
 const state=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 for(const dep of task.deps)state.status[dep]={state:'done'};
 Object.assign(state,{cash:task.cost,res:[...task.res],reserve:0,power:task.power});
 assert.equal(researchDuration(task.hours),'24h');
 const next=start(state,id,DATA.tasks,now);
 assert.equal(next.status[id].end,now+24*60*60*1000);
});

test('Mechanical Joining III displays and records a 30-hour, 15-minute duration',()=>{
 const now=Date.UTC(2026,11,16,12),id=9;
 const task=DATA.tasks.find(t=>t.id===id);
 const state=createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
 for(const dep of task.deps)state.status[dep]={state:'done'};
 Object.assign(state,{cash:task.cost,res:[...task.res],reserve:0,power:task.power});
 assert.equal(researchDuration(task.hours),'30h 15m');
 const next=start(state,id,DATA.tasks,now);
 assert.equal(next.status[id].end,now+(30*60+15)*60*1000);
});

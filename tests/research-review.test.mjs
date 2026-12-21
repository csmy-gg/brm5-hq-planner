import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewCosts,orderResearch} from '../src/research-review.js';
import {DATA} from '../src/full-data.js';
import {createEmptyProfile} from '../src/empty-profile.js';
import {goalProgress} from '../src/research-view.js';

const {tasks}=DATA;
test('picking two targets counts shared Fabrication exactly once, including during reselection',()=>{
  const s=createEmptyProfile(tasks);
  const result=reviewCosts(tasks,s,[101,102,102]);
  assert.deepEqual(result.required.map(t=>t.id),[100,101,102]);
  assert.deepEqual(result.shared.map(t=>t.id),[100]);
  assert.equal(result.cash,6000);
  assert.deepEqual(result.resources,s.res.map((_,i)=>tasks.slice(0,3).reduce((a,t)=>a+t.res[i],0)));
  assert.equal(reviewCosts(tasks,s,[]).cash,0);
});
test('review respects reserves, ignores unknown IDs, never charges completed or running research and preserves state',()=>{
  const s=createEmptyProfile(tasks);
  s.status[100]={state:'done'};s.status[101]={state:'active',end:500};
  s.cash=700;s.reserve=400;s.res=[99,1,1,1];
  const before=structuredClone(s);
  const totals=reviewCosts(tasks,s,[101,102,-1]);
  assert.equal(totals.cash,500);assert.equal(totals.shortCash,200);
  assert.deepEqual(totals.shortResources,tasks[2].res.map((n,i)=>Math.max(0,n-s.res[i])));
  assert.deepEqual(s,before);
});
test('each of the 96 item paths agrees with planner totals',()=>{
  const s=createEmptyProfile(tasks);
  for(const t of tasks){
    const summary=goalProgress({...s,goal:String(t.id)},tasks);
    const review=reviewCosts(tasks,s,[t.id]);
    assert.equal(review.cash,summary.cash);
    assert.deepEqual(review.resources,summary.resources);
    assert.equal(review.required.length,summary.total);
  }
});
test('sorting is stable and does not change catalogue order',()=>{
  const original=structuredClone(tasks);
  for(const [key,field] of [['time','hours'],['power','power'],['cash','cost']]){
    const ordered=orderResearch(tasks,key);
    assert.ok(ordered.every((item,i)=>!i||ordered[i-1][field]<=item[field]));
  }
  assert.deepEqual(original,tasks);
});

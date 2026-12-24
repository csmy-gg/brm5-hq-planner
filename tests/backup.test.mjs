import test from 'node:test';
import assert from 'node:assert/strict';
import {exportBackup,readBackup,MAX_BACKUP_BYTES} from '../src/backup.js';
import {createEmptyProfile} from '../src/empty-profile.js';
import {DATA} from '../src/full-data.js';
import {dispatch,recordHistory} from '../src/engine.js';
const now=Date.parse('2026-12-19T13:00:00+01:00');
const fixture=()=>createEmptyProfile(DATA.tasks,{now,timezone:'Europe/Prague'});
const file=s=>new Blob([typeof s==='string'?s:JSON.stringify(s)]);
test('HQ-01 current and older formatted backups preserve an active HQ and its entire history',async()=>{
 let s=fixture();
 s.staff.Delivery={A:1};s.res=[1,2,3,4];s=dispatch(s,2,1,DATA.wiki,now);
 s.status[100]={state:'active',end:now+60000};
 s.session.completed=Array.from({length:200},(_,i)=>({scheduled:now-i*43200000,finishedAt:now-i*43200000}));
 for(let i=0;i<50;i++)s=recordHistory(s,s,'Quoted "value": \\ é {}, ['+i,now);
 const old=file(JSON.stringify(s,null,2)),current=exportBackup(s);
 assert.ok(old.size>1000000);assert.ok(current.size<old.size);
 for(const backup of [old,current])assert.deepEqual(await readBackup(backup),s);
});
test('HQ-01 export and import share a byte ceiling, including multibyte content',async()=>{
 const s=fixture();s.revision='é';
 s.revision+='a'.repeat(MAX_BACKUP_BYTES-file(s).size);
 const atLimit=exportBackup(s);assert.equal(atLimit.size,MAX_BACKUP_BYTES);
 assert.equal((await readBackup(atLimit)).revision.length,s.revision.length);
 s.revision+='a';assert.throws(()=>exportBackup(s),/limit/);
 await assert.rejects(readBackup(file(s)),/limit/);
 await assert.rejects(readBackup({size:MAX_BACKUP_BYTES+1,arrayBuffer:()=>assert.fail('read before checking size')}),/limit/);
});
test('HQ-03 modern IDs, state, versions and history must be valid before filling defaults',async()=>{
 for(const damage of [
  s=>s.profileSchemaVersion=99,s=>s.researchCatalogVersion=3,s=>delete s.researchCatalogVersion,
  s=>s.status={},s=>s.status=[],s=>delete s.status[100],s=>s.status[999]={state:'todo'},
  s=>s.status[100]=null,s=>s.status[100]={state:'active'},s=>s.status[100]={state:'invalid'}
 ]){
  const s=fixture();damage(s);await assert.rejects(readBackup(file(s)));
  await assert.rejects(readBackup(file(recordHistory(s,fixture(),'bad snapshot',now))));
 }
});
test('HQ-03 reject ambiguous keys even when escaped or outside the research map',async()=>{
 const raw=JSON.stringify(fixture());
 for(const altered of [
  raw.replace('"100":','"1\\u00300":{"state":"done"},"100":'),
  raw.replace('"state":','"state" : "active", "state":'),
  raw.replace('"status":','"status": {}, "status":')
 ])await assert.rejects(readBackup(file(altered)),/duplicate/);
});
test('HQ-03 unversioned legacy records retain supported progress and deadlines',async()=>{
 const s=fixture();delete s.profileSchemaVersion;delete s.researchCatalogVersion;
 s.anchor='2026-12-19T13:00';s.session.scheduled=now;
 delete s.status[100];s.legacy[0]=true;s.status[101]={state:'active',end:now+60000};
 const restored=await readBackup(file(s));assert.equal(restored.status[100].state,'done');
 assert.deepEqual(restored.status[101],s.status[101]);assert.equal(restored.profileSchemaVersion,2);
});

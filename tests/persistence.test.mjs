import test from 'node:test';import assert from 'node:assert/strict';
import {createPersistence} from '../src/persistence.js';import {DATA} from '../src/full-data.js';import {createEmptyProfile} from '../src/empty-profile.js';import {validateProfile} from '../src/profile.js';
const clone=x=>structuredClone(x),tick=()=>new Promise(r=>setTimeout(r,10));
globalThis.location={pathname:'/',origin:'https://example.test'};
const empty=()=>createEmptyProfile(DATA.tasks,{timezone:'UTC'});
function memory(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),map};}
function backend(){return {rows:new Map(),offline:false,loseAck:false,gate:null,writes:0};}
function fake(db,id){let who=id,change;const client={
 auth:{getSession:async()=>({data:{session:who?{user:{id:who,email:who+'@test.invalid'}}:null}}),onAuthStateChange:f=>{change=f;},signOut:async()=>{who=null;change?.('SIGNED_OUT',null);return {};},signInWithOAuth:async()=>({})},
 from:()=>({select:()=>({eq:(_column,user)=>({maybeSingle:async()=>{const readGate=db.readGates?.get(user)||db.readGate;if(readGate)await readGate;if(db.offline)throw Error('offline');return {data:clone(db.rows.get(user)||null)};}})})}),
 rpc:async(_name,p)=>{const owner=who;if(db.offline)return {error:{code:'network'}};if(db.gate)await db.gate;const row=db.rows.get(owner);if(row?.last_mutation_id===p.p_mutation_id)return {data:{revision:row.revision}};if((row?.revision||0)!==p.p_expected_revision)return {error:{code:'40001'}};const next={profile:clone(p.p_profile),revision:(row?.revision||0)+1,last_mutation_id:p.p_mutation_id,updated_at:new Date().toISOString()};db.rows.set(owner,next);db.writes++;if(db.loseAck){db.loseAck=false;return {error:{code:'network'}};}return {data:{revision:next.revision}};},
 emit:async next=>{who=next;change?.('SIGNED_IN',next?{user:{id:next}}:null);await tick();}
 };return client;
}
function device(db,id,storage=memory(),observe=()=>{}){const client=fake(db,id);let state;const p=createPersistence({validate:validateProfile,empty,client,storage,onChange:(s,context)=>{state=s;observe(s,context);}});state=p.load();return {p,client,storage,get state(){return state;},edit(cash){const n={...state,cash,revision:crypto.randomUUID()};p.save(n);state=n;return n;}};}
async function init(d){await d.p.init();if(d.p.choice?.kind==='new')await d.p.resolve('empty');}

function holdNextRead(device,db,id){
 const snapshot=structuredClone(db.rows.get(id));
 const normal=device.client.from;
 let release;
 const delayed=new Promise(resolve=>{release=()=>resolve({data:snapshot});});
 device.client.from=()=>{device.client.from=normal;return {select:()=>({eq:()=>({maybeSingle:()=>delayed})})};};
 return release;
}
test('a queued storage event cannot switch a tab back to old data',async()=>{
 const a=device(backend(),null);await init(a);
 a.edit(12);const old=a.storage.getItem(a.p.key);a.edit(78);
 assert.equal(a.p.receiveStorage(old).cash,78);
});
test('a stale choice cannot replace another tab’s new device edit',async()=>{
 const db=backend(),a=device(db,'alice');await init(a);
 const b=device(db,'alice');await init(b);b.edit(915);await tick();a.edit(980);await tick();
 assert.equal(a.p.choice.kind,'conflict');
 const next=JSON.parse(a.storage.getItem(a.p.key));
 next.mutationId=crypto.randomUUID();next.profile.cash=1290;next.profile.revision=crypto.randomUUID();
 a.storage.setItem(a.p.key,JSON.stringify(next));
 await assert.rejects(a.p.resolve('cloud'),/changed/i);
 assert.equal(JSON.parse(a.p.readRaw()).cash,1290);
});
test('a stale read failure after an account switch cannot flag the new account',async()=>{
 const db=backend(),a=device(db,'alice');await init(a);
 const original=a.client.from;let fail;
 a.client.from=()=>({select:()=>({eq:()=>({maybeSingle:()=>new Promise((_,reject)=>{fail=reject;})})})});
 const work=a.p.refresh();a.client.from=original;await a.client.emit(null);
 fail(Error('offline'));await work;assert.equal(a.p.detail,'');
});
test('a late refresh cannot roll back a newer acknowledged edit',async()=>{
 const db=backend(),a=device(db,'alice');await init(a);
 const release=holdNextRead(a,db,'alice'),reading=a.p.refresh();
 a.edit(2738);await tick();assert.equal(a.p.pending,false);
 release();await reading;
 assert.equal(a.state.cash,2738);assert.equal(JSON.parse(a.p.readRaw()).cash,2738);
});
test('background refresh cannot overwrite an unsynced write by a tab waiting for storage events',async()=>{
 const db=backend(),a=device(db,'alice');await init(a);
 const b=device(db,'alice',a.storage),other=device(db,'alice');await init(b);await init(other);
 other.edit(520);await tick();
 const release=holdNextRead(a,db,'alice'),reading=a.p.refresh();
 db.offline=true;b.edit(851);await tick();
 db.offline=false;release();await reading;await tick();
 assert.equal(JSON.parse(a.p.readRaw()).cash,851);
 assert.equal(db.rows.get('alice').profile.cash,520);
 assert.equal(a.p.choice?.kind,'conflict');
});
test('two delayed refreshes cannot apply revisions in reverse order',async()=>{
 const db=backend(),a=device(db,'alice'),b=device(db,'alice');await init(a);await init(b);
 b.edit(41);await tick();
 const release=holdNextRead(a,db,'alice'),reading=a.p.refresh();
 b.edit(63);await tick();await a.p.refresh();release();await reading;
 assert.equal(a.state.cash,63);assert.equal(JSON.parse(a.p.readRaw()).cash,63);
});
test('offline first sign-in must still request a save choice after recovery',async()=>{
 const db=backend(),a=device(db,null);await init(a);a.edit(763);
 db.offline=true;await a.client.emit('alice');assert.equal(a.p.locked,true);
 db.offline=false;await a.p.refresh();
 assert.equal(a.p.choice?.kind,'new');assert.equal(a.p.choice.guest.cash,763);
 assert.equal(db.writes,0);
});
test('retry after offline first sign-in does not skip the guest versus cloud decision',async()=>{
 const db=backend(),a=device(db,null),b=device(db,'alice');await init(b);b.edit(633);await tick();
 await init(a);a.edit(852);db.offline=true;await a.client.emit('alice');db.offline=false;
 await a.p.refresh();assert.equal(a.p.choice?.kind,'import');
 assert.equal(a.p.choice.guest.cash,852);assert.equal(a.p.choice.remote.profile.cash,633);
});
test('sign-in response does not replace newer local work from a second tab',async()=>{
 const db=backend(),a=device(db,'alice');await init(a);
 const other=device(db,'alice',a.storage),release=holdNextRead(other,db,'alice');
 const loading=other.p.init();await tick();a.edit(716);await tick();release();await loading;
 assert.equal(JSON.parse(a.p.readRaw()).cash,716);assert.equal(other.state.cash,716);
});

test('daily schedule survives guest reload and account sync without changing pending deadlines',async()=>{
 const db=backend(),guest=device(db,null);await guest.p.init();
 const profile={...guest.state,schedule:{mode:'daily',times:['14:00','20:00']},anchor:'2026-10-24T14:00',session:{scheduled:Date.parse('2026-10-24T14:00Z'),completed:[]},revision:crypto.randomUUID()};
 guest.p.save(profile);const reopened=device(db,null,guest.storage);assert.deepEqual(reopened.state.schedule,profile.schedule);assert.equal(reopened.state.session.scheduled,profile.session.scheduled);
 await reopened.p.init();await reopened.client.emit('daily-owner');await reopened.p.resolve('guest');
 const other=device(db,'daily-owner');await init(other);assert.deepEqual(other.state.schedule,profile.schedule);assert.equal(other.state.session.scheduled,profile.session.scheduled);
 other.edit(123);await tick();await reopened.p.refresh();assert.deepEqual(reopened.state.schedule,profile.schedule);
});

test('conflicting daily schedules preserve both versions for explicit resolution',async()=>{
 const db=backend(),a=device(db,'daily-conflict');await init(a);const b=device(db,'daily-conflict');await init(b);
 a.p.save({...a.state,schedule:{mode:'daily',times:['14:00','20:00']},revision:crypto.randomUUID()});await tick();
 b.p.save({...b.state,schedule:{mode:'daily',times:['10:00']},revision:crypto.randomUUID()});await tick();
 assert.equal(b.p.choice.kind,'conflict');assert.deepEqual(b.p.choice.remote.profile.schedule.times,['14:00','20:00']);assert.deepEqual(b.p.choice.local.schedule.times,['10:00']);
 await b.p.resolve('cloud');assert.deepEqual(b.state.schedule.times,['14:00','20:00']);
});
test('guest save persists and reloads without using cloud',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(321);assert.equal(d.p.status,'Saved in this browser');const other=device(db,null,d.storage);assert.equal(other.state.cash,321);assert.equal(db.writes,0);});
test('guest import is an explicit choice and sign-out restores the separate guest HQ',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(456);await d.client.emit('alice');assert.equal(d.p.choice.kind,'new');assert.equal(d.p.choice.guest.cash,456);assert.throws(()=>d.edit(12),/Review/);await d.p.resolve('guest');assert.equal(db.rows.get('alice').profile.cash,456);d.edit(789);await tick();await d.p.signOut();assert.equal(d.state.cash,456);assert.equal(d.p.user,null);});
test('two devices load the same account and refresh newer saved progress',async()=>{const db=backend(),a=device(db,'alice');await init(a);a.edit(123);await tick();const b=device(db,'alice');await init(b);assert.equal(b.state.cash,123);b.edit(456);await tick();await a.p.refresh();assert.equal(a.state.cash,456);assert.equal(a.p.status,'Saved to account');});
test('a stale device preserves both copies and requires an explicit resolution',async()=>{const db=backend(),a=device(db,'alice');await init(a);const b=device(db,'alice');await init(b);a.edit(111);await tick();b.edit(222);await tick();assert.equal(b.p.choice.kind,'conflict');assert.equal(b.state.cash,222);assert.equal(db.rows.get('alice').profile.cash,111);const recovery=await b.p.resolve('device');assert.equal(recovery.cloud.cash,111);assert.equal(recovery.device.cash,222);assert.equal(db.rows.get('alice').profile.cash,222);assert.equal(b.p.status,'Saved to account');});
test('choosing cloud keeps a recovery copy of unsynced device changes',async()=>{const db=backend(),a=device(db,'alice');await init(a);const b=device(db,'alice');await init(b);a.edit(100);await tick();b.edit(200);await tick();const recovery=await b.p.resolve('cloud');assert.equal(b.state.cash,100);assert.equal(recovery.device.cash,200);assert([...b.storage.map.keys()].some(k=>k.includes(':recovery:')));});
test('offline changes survive reload and sync on reconnect',async()=>{const db=backend(),d=device(db,'alice');await init(d);db.offline=true;d.edit(456);await tick();assert(d.p.pending);assert.equal(d.p.status,'Offline—changes waiting to sync');const reopened=device(db,'alice',d.storage);await reopened.p.init();assert.equal(reopened.state.cash,456);db.offline=false;await reopened.p.refresh();assert.equal(db.rows.get('alice').profile.cash,456);assert.equal(reopened.p.pending,false);});
test('a lost acknowledgement retries idempotently without replaying money actions',async()=>{const db=backend(),d=device(db,'alice');await init(d);const before=db.writes;db.loseAck=true;d.edit(3000);await tick();assert(d.p.pending);await d.p.flush();assert.equal(db.writes,before+1);assert.equal(db.rows.get('alice').profile.cash,3000);assert.equal(d.p.pending,false);});
test('edits during an in-flight save are serialized against the acknowledged revision',async()=>{const db=backend(),d=device(db,'alice');await init(d);let release;db.gate=new Promise(r=>release=r);d.edit(10);await tick();d.edit(20);db.gate=null;release();await tick();await tick();assert.equal(db.rows.get('alice').profile.cash,20);assert.equal(d.p.pending,false);});
test('switching accounts never shows or writes the previous account HQ',async()=>{const db=backend(),d=device(db,'alice');await init(d);d.edit(999);await tick();await d.client.emit('bob');assert.equal(d.state.cash,0);await d.p.resolve('empty');assert.equal(db.rows.get('alice').profile.cash,999);assert.equal(db.rows.get('bob').profile.cash,0);await d.client.emit('alice');assert.equal(d.state.cash,999);});
test('storage failure leaves prior profile unchanged',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(25);const before=d.storage.getItem(d.p.key);d.storage.setItem=()=>{throw Error('quota');};assert.throws(()=>d.edit(50),/quota/);assert.equal(d.storage.getItem(d.p.key),before);});
test('sign-out preserves a pending account draft even when recovery storage is full',async()=>{const db=backend(),d=device(db,'alice');await init(d);db.offline=true;d.edit(456);await tick();const accountKey=d.p.key,before=d.storage.getItem(accountKey);d.storage.setItem=()=>{throw Error('quota');};await d.p.signOut();assert.equal(d.p.user,null);assert.equal(d.state.cash,0);assert.equal(d.storage.getItem(accountKey),before);});
test('an old in-flight request cannot appear in a newly selected account',async()=>{const db=backend(),d=device(db,'alice');await init(d);let release;db.gate=new Promise(r=>release=r);d.edit(999);await tick();await d.client.emit('bob');assert.equal(d.state.cash,0);await d.p.resolve('empty');db.gate=null;release();await tick();await tick();assert.equal(db.rows.get('alice').profile.cash,999);assert.equal(db.rows.get('bob').profile.cash,0);assert.equal(d.state.cash,0);assert.equal(d.p.pending,false);});


test('guest reset keeps a recovery copy, clears history, and does not touch other accounts',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(3000);const unrelated='brm5-public-v2:guest:account:other';d.storage.setItem(unrelated,'unchanged');const reset=await d.p.resetProfile();assert.equal(reset.cash,0);assert.equal(reset.setupComplete,false);assert.deepEqual(reset.history,[]);assert.equal(reset.session.scheduled,null);assert.equal(d.storage.getItem(unrelated),'unchanged');const recovery=[...d.storage.map.entries()].find(([key])=>key.includes(':recovery:guest'));assert.equal(JSON.parse(recovery[1]).at(-1).device.cash,3000);assert.equal(db.writes,0);});

test('account reset uses revision checks, preserves sign-in and leaves guest HQ separate',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(456);await d.client.emit('alice');await d.p.resolve('guest');d.edit(999);await tick();const before=db.writes;const reset=await d.p.resetProfile();assert.equal(reset.cash,0);assert.equal(d.p.user.id,'alice');assert.equal(d.p.status,'Saved to account');assert.equal(db.writes,before+1);assert.equal(db.rows.get('alice').profile.cash,0);await d.p.signOut();assert.equal(d.state.cash,456);});

test('reset refuses newer remote progress and preserves both versions',async()=>{const db=backend(),a=device(db,'alice');await init(a);a.edit(100);await tick();const b=device(db,'alice');await init(b);b.edit(200);await tick();await assert.rejects(a.p.resetProfile(),/changed elsewhere/);assert.equal(a.state.cash,100);assert.equal(db.rows.get('alice').profile.cash,200);assert.equal(a.p.choice.kind,'conflict');});

test('reset cannot discard pending changes or bypass failed recovery storage',async()=>{const db=backend(),d=device(db,'alice');await init(d);db.offline=true;d.edit(123);await tick();assert.equal(d.p.canReset,false);await assert.rejects(d.p.resetProfile(),/syncing/);assert.equal(d.state.cash,123);db.offline=false;await d.p.flush();const before=d.storage.getItem(d.p.key);d.storage.setItem=()=>{throw Error('quota');};await assert.rejects(d.p.resetProfile(),/quota/);assert.equal(d.storage.getItem(d.p.key),before);assert.equal(db.rows.get('alice').profile.cash,123);});

test('reset lost acknowledgement retries once without losing the prior HQ recovery',async()=>{const db=backend(),d=device(db,'alice');await init(d);d.edit(777);await tick();const before=db.writes;db.loseAck=true;await assert.rejects(d.p.resetProfile(),/waiting to sync/);assert(d.p.pending);await d.p.flush();assert.equal(db.writes,before+1);assert.equal(db.rows.get('alice').profile.cash,0);const recovery=[...d.storage.map.entries()].find(([key])=>key.includes(':recovery:alice'));assert.equal(JSON.parse(recovery[1]).at(-1).device.cash,777);});


test('a different tab cannot be overwritten while reset checks the account revision',async()=>{const db=backend(),d=device(db,'alice');await init(d);d.edit(100);await tick();let release;db.readGate=new Promise(resolve=>release=resolve);const pending=d.p.resetProfile();await tick();const envelope=JSON.parse(d.storage.getItem(d.p.key));envelope.profile.cash=250;envelope.profile.revision=crypto.randomUUID();envelope.mutationId=crypto.randomUUID();envelope.dirty=true;const raw=JSON.stringify(envelope);d.storage.setItem(d.p.key,raw);d.p.receiveStorage(raw);db.readGate=null;release();await assert.rejects(pending,/changed in another tab/);assert.equal(JSON.parse(d.storage.getItem(d.p.key)).profile.cash,250);assert.equal(db.rows.get('alice').profile.cash,100);});


test('a cancelled reset cannot unlock a different account while its save is loading',async()=>{const db=backend(),d=device(db,'alice');await init(d);d.edit(999);await tick();let releaseAlice,releaseBob;db.readGates=new Map([['alice',new Promise(r=>releaseAlice=r)],['bob',new Promise(r=>releaseBob=r)]]);const reset=d.p.resetProfile();await tick();await d.client.emit('bob');assert.equal(d.state.cash,0);releaseAlice();await assert.rejects(reset,/active account changed/);assert.equal(d.p.locked,true);assert.throws(()=>d.edit(12),/Review/);releaseBob();await tick();await d.p.resolve('empty');assert.equal(d.p.user.id,'bob');assert.equal(d.state.cash,0);assert.equal(db.rows.get('alice').profile.cash,999);});

import {incomingSaveAction,saveSignature} from '../src/save-state.js';
test('a resolved guest import stays resolved across repeated reloads',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(456);await d.client.emit('alice');await d.p.resolve('guest');d.edit(789);await tick();for(let i=0;i<3;i++){const reopened=device(db,'alice',d.storage);await reopened.p.init();assert.equal(reopened.p.choice,null);assert.equal(reopened.state.cash,789);}await d.p.signOut();assert.equal(d.state.cash,456);});
test('choosing an account save remembers the unchanged guest but prompts for genuinely new guest progress',async()=>{const db=backend(),owner=device(db,'alice');await init(owner);owner.edit(900);await tick();const d=device(db,null);await d.p.init();d.edit(100);await d.client.emit('alice');assert.equal(d.p.choice.kind,'import');await d.p.resolve('cloud');let reopened=device(db,'alice',d.storage);await reopened.p.init();assert.equal(reopened.p.choice,null);assert.equal(reopened.state.cash,900);await reopened.p.signOut();assert.equal(reopened.state.cash,100);reopened.edit(200);await reopened.client.emit('alice');assert.equal(reopened.p.choice.kind,'import');assert.equal(reopened.p.choice.guest.cash,200);await reopened.p.resolve('cloud');reopened=device(db,'alice',d.storage);await reopened.p.init();assert.equal(reopened.p.choice,null);assert.equal(db.rows.get('alice').profile.cash,900);});
test('previously connected account saves migrate quietly without deleting the separate guest',async()=>{const db=backend(),d=device(db,null);await d.p.init();d.edit(42);await d.client.emit('alice');await d.p.resolve('guest');const stored=JSON.parse(d.storage.getItem(d.p.key));delete stored.guestDecision;d.storage.setItem(d.p.key,JSON.stringify(stored));const reopened=device(db,'alice',d.storage);await reopened.p.init();assert.equal(reopened.p.choice,null);assert.equal(reopened.state.cash,42);await reopened.p.signOut();assert.equal(reopened.state.cash,42);});
test('save comparisons ignore key order and metadata acknowledgements while preserving real edit warnings',()=>{const current={cash:10,staff:{A:1,S:2},revision:'same'},same={revision:'same',staff:{S:2,A:1},cash:10},newer={...current,cash:20,revision:'new'};assert.equal(saveSignature(current),saveSignature(same));assert.equal(incomingSaveAction(current,same,{editing:true,hasDrafts:true}),'ignore');assert.equal(incomingSaveAction(current,newer,{reason:'resolved',editing:true}),'apply');assert.equal(incomingSaveAction(current,newer,{reason:'resolved',editing:true,hasDrafts:true}),'defer');assert.equal(incomingSaveAction(current,newer,{reason:'remote',editing:true}),'defer');assert.equal(incomingSaveAction(current,same,{switching:true}),'apply');});

test('resolving an account choice emits an explicit applied-save event for the open dialog',async()=>{const db=backend(),owner=device(db,'alice');await init(owner);owner.edit(900);await tick();const events=[],d=device(db,null,memory(),(profile,context)=>events.push({profile,context}));await d.p.init();d.edit(100);await d.client.emit('alice');assert.equal(d.p.choice.kind,'import');const before=d.state;events.length=0;await d.p.resolve('cloud');const resolved=events.find(event=>event.context?.reason==='resolved');assert(resolved);assert.equal(resolved.profile.cash,900);assert.equal(incomingSaveAction(before,resolved.profile,{reason:resolved.context.reason,editing:true}),'apply');assert.equal(d.p.choice,null);});

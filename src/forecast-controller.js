import {count,forecast,FORECAST_LIMIT} from './engine.js';
import {validTimestamp} from './time.js';

function validResult(f,profile){
 const nonnegative=n=>Number.isFinite(n)&&n>=0;
 const vector=(v,valid)=>Array.isArray(v)&&v.length===4&&v.every(valid);
 const balance=b=>nonnegative(b?.cash)&&vector(b.res,nonnegative);
 const m=f?.metrics,ops=count(profile,'Operations');
 if(!vector(m?.rates,nonnegative)||!nonnegative(m.capacity)||!nonnegative(m.delivery)||m.ops!==ops||!Array.isArray(f.rows))return false;
 if(typeof f.finished!=='boolean'||(f.finished&&!validTimestamp(f.finish)))return false;
 if(!f.rows.length)return (f.finished&&f.progress===undefined)||f.needsSetup===true;
 const known=id=>Number.isInteger(id)&&Object.hasOwn(profile.status,id);
 const assigned=n=>Number.isInteger(n)&&n>=0&&n<=1000;
 return f.rows.every((r,i)=>r&&[r.time,r.visitEnd,r.scheduledTime].every(validTimestamp)&&
  r.scheduledTime<=r.time&&r.time<=r.visitEnd&&(!i||f.rows[i-1].visitEnd<=r.time)&&
  nonnegative(r.collected)&&balance(r.before)&&balance(r.after)&&
  vector(r.assign,assigned)&&r.assign.reduce((sum,n)=>sum+n,0)<=ops&&
  [r.starts,r.completes].every(a=>Array.isArray(a)&&a.every(known))&&
  Array.isArray(r.researchSteps)&&r.researchSteps.every(x=>known(x?.id)&&validTimestamp(x.at)&&validTimestamp(x.end)&&r.time<=x.at&&x.at<=r.visitEnd&&x.at<=x.end)&&
  Array.isArray(r.scheduleWarnings)&&r.scheduleWarnings.every(x=>typeof x==='string')&&
  (r.storageFullAt==null||validTimestamp(r.storageFullAt))&&
  (!r.delivery||(validTimestamp(r.delivery.at)&&r.time<=r.delivery.at&&r.delivery.at<=r.visitEnd&&
    nonnegative(r.delivery.value)&&Number.isInteger(r.delivery.quantity)&&r.delivery.quantity>0&&
    Number.isInteger(r.delivery.resource)&&r.delivery.resource>=0&&r.delivery.resource<4)));
}

export function planningSnapshot(profile){const {history,...planning}=profile;return structuredClone(planning);}
export function forecastKey(profile,at,identity='guest',visit=null){
 const snapshot=planningSnapshot(profile);
 const deadlines=[...Object.values(snapshot.status||{}).filter(t=>t.state==='active').map(t=>t.end),...(snapshot.ships||[]).map(s=>s.end),snapshot.session?.scheduled].filter(Number.isFinite);
 return JSON.stringify(visit)+'|'+identity+'|'+JSON.stringify(snapshot)+'|'+Math.floor(at/60000)+'|'+deadlines.map(t=>Number(t<=at)).join('');
}

export function createForecastController({data,compute,onChange=()=>{},workerFactory,now=Date.now}={}){
 let worker=null,workerFailed=false,serial=0,pending=null,latest=null,identity=null,error=null;
 const callbacks=new Map();
 function failWorker(){workerFailed=true;worker?.terminate();worker=null;const waiting=[...callbacks.values()];callbacks.clear();for(const entry of waiting)entry.reject(Error('Worker unavailable'));}
 function workerCompute(profile,at,visit,requestId){
  // A failed worker may have a queue of obsolete edits. Only the current
  // snapshot needs the potentially expensive main-thread calculation.
  const fallback=()=>requestId===serial?forecast(profile,data,at,FORECAST_LIMIT,visit):null;
  if(workerFailed)return Promise.resolve().then(fallback);
  if(!worker)try{
   worker=workerFactory?workerFactory():new Worker(new URL('./forecast.worker.js',import.meta.url),{type:'module'});
   worker.onmessage=({data:message})=>{
    if(!Number.isInteger(message?.id))return failWorker();
    const entry=callbacks.get(message.id);if(!entry)return;
    callbacks.delete(message.id);
    if(entry.requestId!==serial)return entry.resolve(null);
    if(message.error)entry.reject(Error(message.error));
    else if(data&&!validResult(message.result,entry.profile))entry.reject(Error('Invalid forecast response'));
    else entry.resolve(message.result);
   };
   worker.onerror=worker.onmessageerror=failWorker;
  }catch{workerFailed=true;}
  if(workerFailed)return Promise.resolve().then(fallback);
  const id=++workerCompute.sequence;
  return new Promise((resolve,reject)=>{callbacks.set(id,{resolve,reject,profile,requestId});try{worker.postMessage({id,profile,at,visit});}catch(e){callbacks.delete(id);reject(e);}}).catch(()=>{if(requestId===serial)failWorker();return fallback();});
 }
 workerCompute.sequence=0;
 const calculate=compute||workerCompute;
 const notify=()=>queueMicrotask(()=>onChange(view()));
 function view(){const current=!pending&&!error&&Boolean(latest);return {result:current?latest.result:null,pending:Boolean(pending),error,identity,visit:(pending??latest)?.visit??null,key:pending?.key??latest?.key,current};}
 function request(profile,at=now(),who='guest',visit=null){
  const key=forecastKey(profile,at,who,visit);
  if(identity!==who){identity=who;latest=null;pending=null;serial++;}
  if(pending?.key===key)return pending.promise;
  if(!pending&&!error&&latest?.key===key)return Promise.resolve(latest.result);
  const id=++serial,job={key,id,visit,promise:null},snapshot=planningSnapshot(profile);error=null;latest=null;pending=job;
  job.promise=Promise.resolve().then(()=>calculate(snapshot,at,visit,id)).then(result=>{if(id!==serial)return null;latest={key,result,visit};pending=null;notify();return result;},failure=>{if(id!==serial)return null;pending=null;error=failure;notify();throw failure;});
  notify();return job.promise;
 }
 return {request,view,clear(){serial++;latest=null;pending=null;identity=null;error=null;notify();},destroy(){serial++;worker?.terminate();for(const entry of callbacks.values())entry.reject(Error('Forecast closed'));callbacks.clear();pending=null;latest=null;}};
}

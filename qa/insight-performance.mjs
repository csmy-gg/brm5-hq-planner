import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {server,pw,environment,seed,ready,now,build,base} from './review-host.mjs';
import {scene} from './insight-fixtures.mjs';
const h=await server(),b=await pw.chromium.launch(),runs=[],sizes={},issues=[];
try{
 for(const version of ['v200',build]){
  const dir=base+'/'+version+'/assets/';
  sizes[version]=Object.fromEntries(fs.readdirSync(dir).filter(n=>/\.(js|css)$/.test(n)).map(n=>{
   const buf=fs.readFileSync(dir+n);return [n,[buf.length,gzipSync(buf).length]];
  }));
 }
 for(const width of [1440,390])for(let n=0;n<6;n++)for(const version of n%2?[build,'v200']:['v200',build]){
  h.use(version);
  const c=await b.newContext({viewport:{width,height:width===390?844:900},timezoneId:'Europe/Prague'});
  await environment(c,h.origin,issues);
  const p=await c.newPage();
  await seed(p,h.origin,scene('horizon',now),{mode:'easy'},{seen:true});
  await c.addInitScript(()=>{
   window.shifts=0;window.forecasts=[];
   new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shifts+=e.value;}).observe({type:'layout-shift',buffered:true});
   const WorkerBase=window.Worker;
   window.Worker=class extends WorkerBase{
    postMessage(...args){const start=performance.now();this.addEventListener('message',()=>window.forecasts.push(performance.now()-start),{once:true});super.postMessage(...args);}
   };
  });
  await ready(p,h.origin);
  await p.waitForFunction(()=>window.forecasts.length&&!document.querySelector('#eta').textContent.includes('Updating'));
  await p.waitForTimeout(240);
  const data=await p.evaluate(()=>({load:performance.getEntriesByType('navigation')[0].loadEventEnd,
   firstPaint:performance.getEntriesByName('first-contentful-paint')[0].startTime,cls:window.shifts,worker:window.forecasts[0],requests:window.forecasts.length}));
  assert.equal(data.requests,1);
  if(n)runs.push({version,width,...data});
  await c.close();
 }
}finally{await b.close();h.close();}
const medians=[];
for(const width of [1440,390])for(const version of ['v200',build]){
 const rows=runs.filter(r=>r.version===version&&r.width===width);
 medians.push({width,version,...Object.fromEntries(['load','firstPaint','worker','cls'].map(k=>[k,+rows.map(r=>r[k]).sort((a,b)=>a-b)[2].toFixed(4)]))});
}
console.table(medians);
fs.writeFileSync('output/v210/performance.json',JSON.stringify({runs,medians,sizes,issues},null,2));
assert.deepEqual(issues,[]);

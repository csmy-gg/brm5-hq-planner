import {pw,engine,pageFor,stable,save,issues,variant} from './browser.mjs';
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
const b=await pw[engine].launch(),runs=[],sizes={};
for(const name of ['index.html',...fs.readdirSync('output/'+variant+'/assets').filter(x=>/\.(js|css|woff2)$/.test(x)).map(x=>'assets/'+x)]){
 const data=fs.readFileSync('output/'+variant+'/'+name);sizes[name]=[data.length,gzipSync(data,{level:9}).length];
}
try{
for(const size of [[1440,900],[390,844]]){
 for(let trial=0;trial<6;trial++){
 const p=await pageFor(b,{size});
 await stable(p);await p.waitForTimeout(300);
 const cdp=await p.context().newCDPSession(p);await cdp.send('HeapProfiler.collectGarbage');
 const {usedSize}=await cdp.send('Runtime.getHeapUsage');
 const metrics=await p.evaluate(async()=>{
  const nav=performance.getEntriesByType('navigation')[0];
  const values={loaded:nav.loadEventEnd,content:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,cls:window.shiftScore,nodes:document.querySelectorAll('*').length,long:window.longTasks.reduce((s,n)=>s+n,0)};
  const input=document.querySelector('#search'),times=[];
  document.querySelector('#research').scrollIntoView({behavior:'instant'});
  for(const s of ['m','me','mec','mech','', 'fab','no-match','']){
   const start=performance.now();input.value=s;input.dispatchEvent(new Event('input',{bubbles:true}));void document.body.offsetHeight;times.push(performance.now()-start);
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  }
  const frames=[];let last;
  for(let i=0;i<35;i++){
   const t=await new Promise(r=>requestAnimationFrame(r));if(last)frames.push(t-last);last=t;
   window.scrollBy({top:70,behavior:'instant'});
  }
  return {...values,search:times.reduce((a,b)=>a+b)/times.length,worst:Math.max(...times),slowFrames:frames.filter(t=>t>25).length};
 });
 if(trial)runs.push({...metrics,width:size[0],heap:usedSize/1048576});
 await p.context().close();
 }
}
}finally{await b.close();save('performance',{runs,sizes,issues});for(const width of [1440,390]){const data=runs.filter(r=>r.width===width);if(data.length)console.log(Object.fromEntries(Object.keys(data[0]).map(k=>[k,+data.map(r=>r[k]).sort((a,b)=>a-b)[Math.floor(data.length/2)].toFixed(4)])));}console.log(issues.slice(0,2))}

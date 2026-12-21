import fs from 'node:fs';
import assert from 'node:assert/strict';
import {server,pw,environment,seed,ready,raw,engine,build,results,now,out} from './review-host.mjs';
import {scene} from './insight-fixtures.mjs';
const h=await server(),checks=[],issues=[],layouts=[],violations=[];
const b=await pw[engine].launch();
const axe=engine==='chromium'?fs.readFileSync(process.env.QA_AXE||'output/qa-tools/node_modules/axe-core/axe.min.js','utf8'):null;
const settings=[
 ['blueprint','easy',100,'ready'],['light','advanced',150,'several'],['dark','easy',125,'horizon'],
 ['contrast','advanced',100,'fuel'],['halloween','easy',150,'several'],['christmas','advanced',125,'reserve'],
 ['system','easy',100,'delivery']
];
const sizes=[[320,640],[375,812],[384,824],[390,844],[412,915],[568,320],[844,390],[768,1024],[1024,768],[1440,900],[1920,1080],[2560,1440],[3440,1440]];
try{
 for(const [theme,mode,textSize,key] of settings){
  const c=await b.newContext({viewport:{width:1440,height:900},timezoneId:'Europe/Prague',locale:'en-GB',reducedMotion:'reduce'});
  try{
   await environment(c,h.origin,issues);
   const p=await c.newPage();p.setDefaultTimeout(7500);
   await seed(p,h.origin,scene(key,now),{theme,mode,textSize,largeControls:textSize>100},{seen:true});
   await ready(p,h.origin);await p.waitForFunction(()=>document.querySelector('#next-objective .objective-title'));
   const before=await raw(p);
   const actual=await p.evaluate(()=>({...document.documentElement.dataset}));
   assert.equal(actual.uiMode,mode);assert.equal(Number(actual.textSize),textSize);assert.equal(actual.motion,'reduced');
   if(theme!=='system')assert.equal(actual.theme,theme);
   await p.click('#forecast-toggle');await p.waitForSelector('#forecast-breakdown');
   if(axe){
    await p.evaluate(axe);
    const findings=await p.evaluate(async()=>{
     const r=await window.axe.run('#today .hero',{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
     return r.violations.map(v=>[v.id,v.nodes.slice(0,4).map(n=>[n.target.join(),n.failureSummary])]);
    });
    if(findings.length)violations.push({theme,findings});
   }
   for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const dims=await p.evaluate(()=>{
     const host=document.querySelector('#today .hero'),vw=document.documentElement.clientWidth;
     const controls=[...host.querySelectorAll('button,select,input,a')].filter(el=>el.getClientRects().length);
     const bad=[],overlap=[];
     for(const el of host.querySelectorAll('button,strong,p,li,dt,dd,h2,h3,label,input,select')){
      const r=el.getBoundingClientRect();if(!r.width)continue;
      if(r.left< -1||r.right>vw+1||el.clientWidth>0&&el.scrollWidth>el.clientWidth+2&&el.tagName!=='SELECT')bad.push(el.id||el.className||el.tagName);
     }
     controls.forEach((a,i)=>controls.slice(i+1).forEach(b=>{
      const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
      if(Math.min(x.bottom,y.bottom)>Math.max(x.top,y.top)+1&&Math.min(x.right,y.right)>Math.max(x.left,y.left)+1)overlap.push([a.id,b.id]);
     }));
     return {vw,bad,overlap,pageWidth:document.documentElement.scrollWidth};
    });
    const pass=dims.vw+1>=dims.pageWidth&&!dims.bad.length&&!dims.overlap.length;
    layouts.push({width,height,theme,mode,textSize,key,pass,...dims});
    if(!pass)console.error('geometry',theme,width,JSON.stringify(dims));
    if(engine==='chromium'&&((theme==='light'&&width===320)||(theme==='christmas'&&width===768)||(theme==='dark'&&width===390)||(theme==='blueprint'&&width===1440))){
     await p.locator('#today .hero').screenshot({path:out+'/layout-'+theme+'-'+width+'.png',animations:'disabled'});
    }
   }
   assert.equal(before,await raw(p));checks.push({name:theme,pass:layouts.filter(x=>x.theme===theme).every(x=>x.pass)});
  }catch(e){checks.push({name:theme,pass:false,error:e.message.slice(0,450)});console.error(theme,e.message.slice(0,150));}
  finally{await c.close();}
 }
}finally{await b.close();h.close();results('insight-layout',checks,issues,{version:h.version(build),layouts,violations,axeScans:axe?checks.length:0});}
assert.equal(layouts.length,settings.length*sizes.length);assert.equal(violations.length,0);

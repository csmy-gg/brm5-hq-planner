import {pw,engine,pageFor,out,shot,stable,issues} from './browser.mjs';
import assert from 'node:assert/strict';
const b=await pw[engine].launch();
try{
 for(const [w,h,theme] of [[1440,900,'blueprint'],[1920,1080,'christmas'],[1024,768,'dark'],[390,844,'christmas'],[320,660,'blueprint'],[768,1024,'light']]){
  const p=await pageFor(b,{size:[w,h],theme});
  await stable(p);await shot(p,'widget-'+w);
  await p.locator('.hero-copy').screenshot({path:out+'/hero-'+w+'.png'});
  if(w===1440){
   await p.evaluate(()=>{const sample=document.querySelector('.hero-copy').cloneNode(true);sample.removeAttribute('class');sample.style.cssText='position:fixed;inset:0 auto auto 0;width:804px;height:501px;background:var(--canvas);z-index:1000';sample.id='diagram';sample.innerHTML='<div style="width:100%;height:100%;mask:url(/hq-plan.svg) center/contain no-repeat;background:var(--beacon)"></div>';document.body.append(sample)});
   await p.locator('#diagram').screenshot({path:out+'/diagram.png'});
  }
  await p.context().close();
 }
 console.log(engine,issues.slice(0,2));assert.equal(issues.length,0);
} finally {await b.close()}

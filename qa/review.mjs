import {pageFor,sample,shot,stable,pw,issues} from './browser.mjs';
import fs from 'node:fs';
const b=await pw.chromium.launch();
try{
 for(const size of [[1440,900],[390,844]]){
  const p=await pageFor(b,{size});await stable(p);await shot(p,'home-'+size[0]);
  console.log(await p.title(),await p.locator('#app-version').textContent(),await p.locator('#sections a:visible').count());
  await p.context().close();
 }
 fs.writeFileSync('output/example-hq.json',JSON.stringify(sample(),null,2));
}finally{await b.close();console.log(issues.length)}


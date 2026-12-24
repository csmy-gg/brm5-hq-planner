// A second, offline test bundle uses the real UI/persistence with an injected fake transport.
// Never copy the output of this script to the review preview.
import {build} from 'vite';
import assert from 'node:assert/strict';
const name=process.env.QA_BUILD;
assert.match(name||'',/^[a-z0-9-]+$/);
let mocked=false;
await build({build:{outDir:'output/review/'+name+'-accounts'},plugins:[{
 name:'qa-inject-memory-client',enforce:'pre',transform(code,id){
  if(!id.endsWith('/src/persistence.js'))return;
  mocked=true;
  const before='client:injected,url=import.meta.env?.VITE_SUPABASE_URL';
  assert.ok(code.includes(before));
  return code.replace(before,'client:injected=window.testClient,url=location.origin');
 }
}]});
assert.ok(mocked);

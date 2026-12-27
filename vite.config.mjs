import {defineConfig,loadEnv} from 'vite';
import {releaseMetadata} from './scripts/release-metadata.mjs';
import fs from 'node:fs';

export default defineConfig(({command,mode})=>{
 const continuity=mode==='guest-continuity-qa',ref=process.env.HQ_QA_GUEST_PROJECT_REF;
 if(continuity){
  const env=loadEnv(mode,process.cwd(),'VITE_');
  if(command!=='build'||process.env.VERCEL||process.env.VERCEL_ENV||
   ['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','VITE_PRODUCTION_SUPABASE_URL'].some(key=>env[key]?.trim()))
   throw Error('Guest continuity QA needs a local build with hosted account settings unset.');
  if(!/^[a-z0-9]{20}$/.test(ref??''))throw Error('Provide the shipped project reference for guest continuity QA.');
 }else if(ref!==undefined)throw Error('The guest continuity reference requires guest-continuity-qa mode.');
 const version=JSON.parse(fs.readFileSync(new URL('./package.json',import.meta.url),'utf8')).version;
 const release={...releaseMetadata(process.env.VERCEL_GIT_COMMIT_SHA),version};
 return {
  define:{__HQ_RELEASE_ID__:JSON.stringify(command==='build'?release.id:'development'),__HQ_APP_VERSION__:JSON.stringify(version),
   __HQ_QA_GUEST_KEY__:JSON.stringify(continuity?'brm5-public-v2:'+ref+':guest':null)},
  plugins:[{name:'hq-release-metadata',generateBundle(){
   this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify(release)+'\n'});
  }}]
 };
});

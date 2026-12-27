import test from 'node:test';import assert from 'node:assert/strict';import {spawnSync} from 'node:child_process';
const check=values=>spawnSync(process.execPath,['scripts/check-environment.mjs'],{encoding:'utf8',env:{...process.env,VERCEL_ENV:'',VITE_SUPABASE_URL:'',VITE_SUPABASE_PUBLISHABLE_KEY:'',VITE_PRODUCTION_SUPABASE_URL:'',...values}});
test('guest-only build configuration needs no cloud credentials',()=>{assert.equal(check({}).status,0);});
test('secret keys and incomplete public configuration cannot enter a build',()=>{assert.notEqual(check({VITE_SUPABASE_URL:'https://example.supabase.co'}).status,0);assert.notEqual(check({VITE_SUPABASE_URL:'https://example.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_secret_never_publish'}).status,0);const jwt='x.'+Buffer.from(JSON.stringify({role:'service_role'})).toString('base64url')+'.x';assert.notEqual(check({VITE_SUPABASE_URL:'https://example.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:jwt}).status,0);});
test('preview cannot accidentally use the production database',()=>{const env={VERCEL_ENV:'preview',VITE_SUPABASE_URL:'https://prod.supabase.co',VITE_PRODUCTION_SUPABASE_URL:'https://prod.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_public'};assert.notEqual(check(env).status,0);assert.equal(check({...env,VITE_SUPABASE_URL:'https://staging.supabase.co'}).status,0);});
test('production must explicitly match its database project',()=>{const env={VERCEL_ENV:'production',VITE_SUPABASE_URL:'https://prod.supabase.co',VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_public'};assert.notEqual(check(env).status,0);assert.equal(check({...env,VITE_PRODUCTION_SUPABASE_URL:env.VITE_SUPABASE_URL}).status,0);});

test('guest continuity configuration is local build only and keeps hosted credentials out',()=>{
 const run=(mode,values={},command='build')=>spawnSync(process.execPath,['--input-type=module','--eval',
  'import config from "./vite.config.mjs"; console.log(config({command:process.env.QA_TEST_COMMAND,mode:process.env.QA_TEST_MODE}).define.__HQ_QA_GUEST_KEY__);'],
  {encoding:'utf8',env:{...process.env,QA_TEST_MODE:mode,QA_TEST_COMMAND:command,HQ_QA_GUEST_PROJECT_REF:'',
   VERCEL:'',VERCEL_ENV:'',VITE_SUPABASE_URL:'',VITE_SUPABASE_PUBLISHABLE_KEY:'',VITE_PRODUCTION_SUPABASE_URL:'',...values}});
 const mode='guest-continuity-qa',ref='abcdefghijklmnopqrst',opt={HQ_QA_GUEST_PROJECT_REF:ref};
 const safe=run(mode,opt);
 assert.equal(safe.status,0,safe.stderr);assert.equal(JSON.parse(safe.stdout),'brm5-public-v2:'+ref+':guest');
 for(const values of [{VERCEL:'1'},{VERCEL_ENV:'preview'},{VITE_SUPABASE_URL:'https://example.supabase.co'},
  {VITE_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fake'},{VITE_PRODUCTION_SUPABASE_URL:'https://example.supabase.co'},
  {HQ_QA_GUEST_PROJECT_REF:'https://example.supabase.co'},{HQ_QA_GUEST_PROJECT_REF:''}])
  assert.notEqual(run(mode,{...opt,...values}).status,0);
 assert.notEqual(run(mode,opt,'serve').status,0);
 assert.notEqual(run('production',opt).status,0);
 const regular=run('production',{HQ_QA_GUEST_PROJECT_REF:undefined});
 assert.equal(regular.status,0,regular.stderr);assert.equal(JSON.parse(regular.stdout),null);
});

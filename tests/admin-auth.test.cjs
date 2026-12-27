const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../dist/content-store.js'),'utf8'),seed=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json')));
const mem=()=>{const m=new Map();return {getItem:(k)=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const window={localStorage:mem(),sessionStorage:mem(),ROLLONI_CONFIG:{supabaseUrl:'https://test.supabase.co',publishableKey:'sb_publishable_test'}};
let admin=true, expire=false, refreshes=0, checks=0, revocations=0, signins=0;
const result=(data,status=200)=>({ok:status<300,status,json:async()=>data});
const session=()=>({access_token:'jwt'+(refreshes||''),refresh_token:'refresh'+(refreshes||''),expires_at:Math.floor(Date.now()/1000)+(expire?1:3600),user:{id:'user-a'}});
const context={window,document:{currentScript:{src:'https://example.test/rolloni/content-store.js'}},URL,AbortSignal,atob,console,fetch:async(url,opt)=>{
 if(url.includes('grant_type=password')){signins++;return result(session())}
 if(url.includes('grant_type=refresh_token')){refreshes++;expire=false;return result(session())}
 if(url.includes('rolloni_admins')){checks++;assert.match(opt.headers.Authorization,/^Bearer jwt/);return result(admin?[{user_id:'user-a'}]:[])}
 if(url.includes('/logout')){revocations++;return result(null,204)}
 throw Error(url);
}};
const boot=()=>{vm.runInNewContext(src,context);return window.RolloniContent};
(async()=>{
let C=boot();assert.equal(await C.verifySession(),null);assert.equal(checks,0);
admin=false;await assert.rejects(C.login('test@example.test','dummy'),/нет доступа/);assert.equal(await C.verifySession(),null);assert.equal(revocations,1);
admin=true;const original=C.save(seed,0);assert.equal(original.content.products.length,37);
let s=await C.login('test@example.test','dummy');assert.equal(s.user_id,'user-a');C.migrateDraft();assert.equal(C.draft().content.products.length,37);
C=boot();assert.equal((await C.verifySession()).user_id,'user-a');assert.equal(signins,2);
await C.logout();assert.equal(await C.verifySession(),null);assert.equal(C.draft(),null);assert.equal(revocations,2);
expire=true;await C.login('test@example.test','dummy');C=boot();const pair=await Promise.all([C.verifySession(),C.verifySession()]);assert.equal(refreshes,1);assert.equal(pair[0].access_token,'jwt1');assert.equal(pair[1].access_token,'jwt1');
admin=false;assert.equal(await C.verifySession(),null);assert.equal(await C.verifySession(),null);assert.equal(C.draft(),null);
console.log('PASS: no session, rejected non-admin, login, restored session, refresh deduplication, user draft isolation, logout, revoked role');
})().catch(err=>{console.error(err);process.exit(1)});

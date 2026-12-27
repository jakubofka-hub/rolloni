const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'..','dist'), seed=JSON.parse(fs.readFileSync(path.join(dir,'content.json')));
const storage=new Map(), sessions=new Map(), window={sessionStorage:{getItem:k=>sessions.get(k),setItem:(k,v)=>sessions.set(k,v),removeItem:k=>sessions.delete(k)},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}};
const context={window,document:{currentScript:{src:'https://example.test/rolloni/content-store.js'}}, URL,AbortSignal,atob,console,fetch:async(url)=>({ok:true,json:async()=>structuredClone(seed)})};
vm.runInNewContext(fs.readFileSync(path.join(dir,'content-store.js'),'utf8'),context);
const C=window.RolloniContent;
(async()=>{
const start=await C.published(); assert.equal(start.content.products.length,37);assert.equal(start.content.categories.length,10);assert.equal(start.content.banners.length,6);assert.equal(start.remote,false);
const modified=structuredClone(start.content);modified.products[0].price+=1; C.save(modified,null);
assert.equal(C.draft().content.products[0].price,modified.products[0].price);assert.equal((await C.published()).content.products[0].price,seed.products[0].price);C.clear();assert.equal(C.draft(),null);
assert.equal(C.image('javascript:alert(1)'),'');assert.equal(C.image('../outside.webp'),'');assert.equal(C.image('products/fish.webp'),'products/fish.webp');assert.equal(C.esc('<script>'), '&lt;script&gt;');
for(const malformed of [s=>s.products[0].price=-1,s=>s.products[0].category='nowhere',s=>s.products[1].id=s.products[0].id,s=>s.categories[0].id='sections']){const bad=structuredClone(seed);malformed(bad);assert.throws(()=>C.clean(bad))}
window.ROLLONI_CONFIG={supabaseUrl:'https://example.test',publishableKey:'sb_secret_not_public'};assert.equal(C.configured(),false);
window.ROLLONI_CONFIG={supabaseUrl:'https://example.test',publishableKey:'sb_publishable_example'};assert.equal(C.configured(),true);
const localPhoto=structuredClone(modified);localPhoto.products[0].image='data:image/webp;base64,AAAA';C.save(localPhoto,null);assert.equal(C.draft().content.products[0].image,localPhoto.products[0].image);assert.throws(()=>C.assertFilePaths(localPhoto));assert.throws(()=>C.assertFilePaths({...modified,settings:{...modified.settings,logo:'https://example.test/a.webp'}}));assert.equal(C.filePath('products/fish.webp'),'products/fish.webp');assert.equal(C.filePath('../fish.webp'),'');assert.equal(C.filePath('https://example.test/a.webp'),'');C.clear();
let called=false; const delta={products:{update:[{id:modified.products[0].id,set:{price:modified.products[0].price}}]}};
context.fetch=async(url,opt)=>{called=true;assert.equal(opt.method,'POST');assert.equal(opt.headers.Authorization,'Bearer token');assert.match(url,/rpc\/rolloni_apply_changes$/);assert.deepEqual(JSON.parse(opt.body),{p_revision:4,p_changes:delta});return {ok:true,status:200,json:async()=>5}};
await assert.rejects(C.publishDelta(delta,4,''));assert.equal(called,false);await assert.rejects(C.publishDelta({},4,'token'));assert.equal(called,false);assert.equal(await C.publishDelta(delta,4,'token'),5);
context.fetch=async()=>({ok:true,status:200,json:async()=>[]});await assert.rejects(C.publishDelta(delta,4,'token'));
console.log('PASS: 37 products, 10 categories, 6 banners; draft isolation; validation; public-key restrictions; publish revision and conflict');
})().catch(err=>{console.error(err);process.exit(1)});

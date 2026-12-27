import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createHandler} from '../supabase/functions/rolloni-upload-images/index.ts';
const origin='https://jakubofka-hub.github.io', user='admin-uuid';
const base64='UklGRlwAAABXRUJQVlA4WAoAAAAQAAAAAQAAAQAAQUxQSAUAAAAAZGRkZABWUDggMAAAANABAJ0BKgIAAgABQCYloAJ0ugH4AAOwAP7y63/82BXNc+/3/9Lg/S4P0uD/0pAAAA==';
const bytes=Buffer.from(base64,'base64'), path='assets/uploads/'+createHash('sha256').update(bytes).digest('hex')+'.webp', sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
function setup({admin=true,authenticated=true,existing=false,token=true,conflict=false}={}){
 const calls=[],writes=[],branches={develop:existing?[{path:'dist/'+path,sha,type:'blob'}]:[], 'gh-pages':existing?[{path,sha,type:'blob'}]:[]}, heads={develop:'dev', 'gh-pages':'pages'};
 const handler=createHandler({env:k=>({SUPABASE_URL:'https://example.test',SUPABASE_ANON_KEY:'test-public',ROLLONI_GITHUB_TOKEN:token?'test-secret':undefined})[k],fetch:async(url,opt={})=>{
   calls.push(url);assert.ok(opt.headers);
   if(url.includes('/auth/v1/user'))return json({id:user},authenticated?200:401);
   if(url.includes('/rest/v1/rolloni_admins'))return json(admin?[{user_id:user}]:[]);
   assert.match(url,/api.github.com\/repos\/jakubofka-hub\/rolloni\/git\//);
   const p=url.split('/git/')[1],m=opt.method,body=opt.body?JSON.parse(opt.body):null;
   if(m!=='GET')writes.push({p,m,body});
   if(p.startsWith('ref/heads/'))return json({object:{sha:heads[p.split('/').pop()]}});
   if(m==='GET'&&p.startsWith('commits/'))return json({tree:{sha:p.endsWith('dev')?'td':'tp'}});
   if(m==='GET'&&p.startsWith('trees/'))return json({tree:p.includes('td?')?branches.develop:branches['gh-pages']});
   if(p==='blobs'){assert.equal(body.content,base64);return json({sha})}
   if(p==='trees'){return json({sha:body.base_tree+'-new'})}
   if(p==='commits')return json({sha:body.tree+'-commit'});
   if(m==='PATCH')return json({},conflict?422:200);
   throw Error('Unexpected '+p);
 }});
 const send=({files=[{path,base64}],auth='Bearer signed.jwt.token',requestOrigin=origin}={})=>handler(new Request('https://function.test',{method:'POST',headers:{origin:requestOrigin,...(auth?{authorization:auth}:{})},body:JSON.stringify({files})}));
 return {send,calls,writes};
}
test('unauthenticated, non-administrator, wrong origin, missing secret: no GitHub writes',async()=>{for(const [options,args,status] of [[{}, {auth:''},401],[{authenticated:false},{},401],[{admin:false},{},403],[{}, {requestOrigin:'https://other.test'},403],[{token:false},{},503]]){const s=setup(options);assert.equal((await s.send(args)).status,status);assert.equal(s.calls.filter(x=>x.includes('api.github.com')).length,0)}});
test('reject invalid path, hash or WebP before GitHub',async()=>{for(const files of [[{path:'../foo.webp',base64}],[{path:'assets/uploads/'+'a'.repeat(64)+'.webp',base64}],[{path,base64:'AAAA'}],[{path,base64},{path,base64}]]){const s=setup();assert.equal((await s.send({files})).status,400);assert.equal(s.writes.length,0)}});
test('save only image blob and both fixed branch paths without force',async()=>{const s=setup(),r=await s.send();assert.equal(r.status,200);assert.deepEqual((await r.json()).paths,[path]);assert.equal(s.writes.filter(x=>x.p==='blobs').length,1);assert.deepEqual(s.writes.filter(x=>x.p==='trees').map(x=>x.body.tree[0].path),['dist/'+path,path]);assert.ok(s.writes.filter(x=>x.m==='PATCH').every(x=>x.body.force===false))});
test('retry same image is idempotent',async()=>{const s=setup({existing:true});assert.equal((await s.send()).status,200);assert.equal(s.writes.length,0)});
test('concurrent commit failure does not force push',async()=>{const s=setup({conflict:true});assert.equal((await s.send()).status,502);assert.ok(s.writes.filter(x=>x.m==='PATCH').every(x=>x.body.force===false))});

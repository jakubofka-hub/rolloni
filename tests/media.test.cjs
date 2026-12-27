const test=require('node:test'), assert=require('node:assert/strict');
require('../dist/media.js');const M=globalThis.RolloniMedia;
const p=n=>'assets/uploads/'+n.repeat(64)+'.webp';
const catalog=(images,logo='')=>({products:images.map(image=>({image})),banners:[],settings:{logo}});
test('detect unique changed managed files only',()=>{assert.deepEqual(M.newPaths(catalog([p('a'),'old.webp']),catalog([p('a'),p('b'),p('b')],p('c'))),[p('b'),p('c')]);assert.equal(M.newPaths(catalog([p('a')]),catalog([p('a')])).length,0);assert.equal(M.isManaged('../a.webp'),false)});
test('split batches by bytes and file count',()=>{const files=Array.from({length:12},(_,i)=>({path:String(i),size:900*1024,base64:'test'}));const groups=M.batches(files);assert.deepEqual(groups.map(g=>g.length),[3,3,3,3]);assert.equal(groups.flat().length,12);assert.ok(groups.flat().every(f=>!('size'in f)));assert.deepEqual(M.batches([]),[])});

/* Local pending image files. No images are stored in the catalog or Supabase. */
(function(root){
  'use strict';
  const PREFIX='assets/uploads/', PATH=/^assets\/uploads\/[a-f0-9]{64}\.webp$/, MAX=900*1024;
  let owner=null, epoch=0, cache=new Map(), dbPromise, fallbackEncoder, nativeWebp;
  const encoderURL=new URL('vendor/webp/encoder.js',document.currentScript.src).href;
  async function encodeWebp(canvas,context,quality){
    // Safari can decode WebP, but its canvas encoder returns PNG instead.
    if(nativeWebp===undefined){
      const probe=document.createElement('canvas');probe.width=probe.height=1;
      nativeWebp=(await new Promise(resolve=>probe.toBlob(resolve,'image/webp',.8)))?.type==='image/webp';
    }
    if(nativeWebp){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(blob?.type==='image/webp')return blob;
      nativeWebp=false;
    }
    if(!fallbackEncoder)fallbackEncoder=import(encoderURL).catch(err=>{fallbackEncoder=null;throw err});
    try{const {encode}=await fallbackEncoder;return await encode(context.getImageData(0,0,canvas.width,canvas.height),quality)}
    catch(err){throw Error('Не удалось запустить конвертер WebP. Обновите страницу и повторите загрузку.')}
  }
  const hex=buffer=>Array.from(new Uint8Array(buffer),n=>n.toString(16).padStart(2,'0')).join('');
  const key=(who,path)=>who+'|'+path;
  function db(){
    if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
      const req=indexedDB.open('rolloni-pending-images-v1',1);
      req.onupgradeneeded=()=>{const store=req.result.createObjectStore('images',{keyPath:'key'});store.createIndex('owner','owner')};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>{dbPromise=null;reject(Error('Не удалось открыть хранилище фото в браузере.'))};
      req.onblocked=()=>{dbPromise=null;reject(Error('Закройте другие вкладки админки и повторите.'))};
    });return dbPromise;
  }
  async function transaction(mode,action){
    const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('images',mode);const req=action(tx.objectStore('images'));tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(Error('Не удалось сохранить фото локально. Проверьте свободное место в браузере.'))});
  }
  function release(){epoch++;owner=null;for(const x of cache.values())URL.revokeObjectURL(x.url);cache.clear()}
  function remember(path,blob){const old=cache.get(path);if(old)URL.revokeObjectURL(old.url);cache.set(path,{blob,url:URL.createObjectURL(blob)})}
  async function open(who){
    release();if(!who)throw Error('Сначала войдите в админ-панель.');
    owner=who;const generation=epoch;const items=await transaction('readonly',s=>s.index('owner').getAll(who));
    if(generation!==epoch||owner!==who)return;
    for(const x of items)if(PATH.test(x.path)&&x.blob instanceof Blob)remember(x.path,x.blob);
  }
  async function prepare(file,kind='product'){
    if(!owner)throw Error('Сначала войдите в админ-панель.');
    const who=owner,generation=epoch;
    if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Выберите PNG, JPG или WebP до 20 МБ.');
    const bitmap=await createImageBitmap(file);
    try{
      if(bitmap.width*bitmap.height>40000000)throw Error('Фотография слишком большая по разрешению.');
      let max=kind==='banner'?1700:kind==='logo'?1400:kind==='allergen'?256:1200,blob;
      for(let attempt=0;attempt<8;attempt++){
        const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
        const context=canvas.getContext('2d');if(!context)throw Error('Браузер не поддерживает обработку фото.');
        context.drawImage(bitmap,0,0,canvas.width,canvas.height);
        blob=await encodeWebp(canvas,context,Math.max(.60,.88-.045*attempt));
        if(blob?.type==='image/webp'&&blob.size<=MAX)break;max=Math.round(max*.78);
      }
      if(!blob||blob.type!=='image/webp'||blob.size>MAX)throw Error('Не удалось подготовить WebP до 900 КБ.');
      const path=PREFIX+hex(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))+'.webp';
      if(generation!==epoch||owner!==who)throw Error('Сессия изменена.');
      if(!cache.has(path)){await transaction('readwrite',s=>s.put({key:key(who,path),owner:who,path,blob}));if(generation!==epoch||owner!==who)throw Error('Сессия изменена.');remember(path,blob)}
      return {path,size:blob.size};
    }finally{bitmap.close()}
  }
  const paths=content=>new Set(content?[...content.products.map(x=>x.image),...content.categories.map(x=>x.image),...content.banners.map(x=>x.image),content.settings.logo,...Object.values(root.RolloniContent.defaultImageKeys).map(k=>content.settings[k]),...(content.settings.ingredientCatalog||[]).map(x=>x.image),...(content.settings.allergenCatalog||[]).map(x=>x.image)].filter(x=>PATH.test(x)):[]);
  const newPaths=(base,next)=>{const old=paths(base);return [...paths(next)].filter(p=>!old.has(p))};
  const pending=(base,next)=>newPaths(base,next).filter(p=>cache.has(p)).map(path=>({path,size:cache.get(path).blob.size}));
  async function filesFor(base,next){
    const files=[];
    for(const path of newPaths(base,next)){const item=cache.get(path);if(!item)continue;const bytes=new Uint8Array(await item.blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));files.push({path,base64:btoa(binary),size:bytes.length})}
    return files;
  }
  function batches(files){
    const groups=[];let current=[],size=0;for(const f of files){if(current.length&&(current.length>=10||size+f.size>3*1024*1024)){groups.push(current);current=[];size=0}current.push({path:f.path,base64:f.base64});size+=f.size}if(current.length)groups.push(current);return groups;
  }
  async function available(path,baseURL){try{const u=new URL(path,baseURL);u.searchParams.set('rolloni-check',Date.now().toString());const r=await fetch(u,{method:'HEAD',cache:'no-store',signal:AbortSignal.timeout(6000)});return r.ok&&/^image\/webp\b/i.test(r.headers.get('content-type')||'')}catch{return false}}
  async function waitForSite(paths,baseURL,{active=()=>true,onProgress=()=>{},timeout=75000}={}){
    const end=Date.now()+timeout;let missing=[...paths];
    while(missing.length&&active()){
      const checks=await Promise.all(missing.map(p=>available(p,baseURL)));missing=missing.filter((p,i)=>!checks[i]);
      if(!missing.length)return;
      if(Date.now()>end)break;onProgress(missing.length);await new Promise(r=>setTimeout(r,3500));
    }
    if(!active())throw Error('Публикация отменена.');
    if(missing.length)throw Error('GitHub Pages ещё обновляется или отсутствует файл. Каталог не изменён. Повторите публикацию через минуту.');
  }
  async function discardUnused(content){
    const who=owner,generation=epoch;if(!who)return;const keep=paths(content);
    for(const path of [...cache.keys()])if(!keep.has(path)){await transaction('readwrite',s=>s.delete(key(who,path)));if(generation!==epoch)return;const x=cache.get(path);if(x){URL.revokeObjectURL(x.url);cache.delete(path)}}
  }
  async function finish(published,content){const who=owner,generation=epoch;if(!who)return;const completed=paths(published);for(const path of [...cache.keys()])if(completed.has(path)){await transaction('readwrite',s=>s.delete(key(who,path)));if(generation!==epoch)return;const x=cache.get(path);if(x){URL.revokeObjectURL(x.url);cache.delete(path)}}await discardUnused(content)}
  root.RolloniMedia={open,release,prepare,paths,newPaths,pending,filesFor,batches,available,waitForSite,discardUnused,finish,url:path=>cache.get(path)?.url||'',isManaged:path=>PATH.test(path)};
})(typeof window==='undefined'?globalThis:window);

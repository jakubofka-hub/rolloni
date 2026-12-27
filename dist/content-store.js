/* Shared content model: no executable markup in content, local drafts are never public. */
(function(root){
  'use strict';
  const LOCAL='rolloni-admin-draft-v1', MAX=4_000_000;
  const base=new URL('.',document.currentScript.src);
  const text=(x,max=1000)=>typeof x==='string'?x.slice(0,max):'';
  const id=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(x);
  const number=(x,max=100000)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=max?x:0;
  const tile=x=>Number.isInteger(x)&&x>=0&&x<=8?x:0;
  const image=x=>{
    if(typeof x!=='string'||x.length>1_500_000)return '';
    if(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x))return x;
    if(/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(x)&&!x.includes('..'))return x;
    try{const u=new URL(x);if(u.protocol==='https:'&&!u.username&&!u.password&&!/["'<>\\]/.test(x))return u.href}catch{}
    return '';
  };
  const filePath=x=>typeof x==='string'&&x.length<=512&&/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(x)&&!x.includes('..')?x:'';
  function assertFilePaths(content){
    for(const entry of [...content.products,...content.banners,{image:content.settings.logo}]){
      if(entry.image&&!filePath(entry.image))throw Error('Фото должно быть файлом сайта. Укажите относительный путь к файлу в GitHub.');
    }
    if(/data:\s*image\//i.test(JSON.stringify(content)))throw Error('В базе нельзя хранить изображения в формате data URL.');
    return content;
  }
  const clean=(raw)=>{
    if(!raw||raw.schema!==1||!Array.isArray(raw.categories)||!Array.isArray(raw.products)||!Array.isArray(raw.banners)||!raw.settings||typeof raw.settings!=='object')throw Error('Неверный формат каталога.');
    if(JSON.stringify(raw).length>MAX)throw Error('Каталог превышает 4 МБ. Уменьшите изображения или используйте ссылки.');
    const seen=new Set(), unique=(value)=>{if(!id(value)||seen.has(value))throw Error('Неверный или повторяющийся ID: '+value);seen.add(value);return value};
    if(raw.categories.length>100||raw.products.length>2000||raw.banners.length>100)throw Error('Превышен лимит записей.');
    const categories=raw.categories.map(c=>({id:unique(c.id),name:text(c.name,120),visible:c.visible!==false,quick:!!c.quick,quickName:text(c.quickName,120),tile:tile(c.tile)}));
    if(categories.some(c=>!c.name.trim()||!(/^(sets|rolls|tempura|baked|maki|nigiri|starters|salads|drinks|extras)$/.test(c.id)||c.id.startsWith('cat-'))))throw Error('Неверное название или ID категории.');
    const ids=new Set(categories.map(c=>c.id));
    const products=raw.products.map(p=>{
      if(!text(p.name,160).trim()||typeof p.price!=='number'||!Number.isFinite(p.price)||p.price<0||p.price>100000)throw Error('Неверное название или цена товара.');
      if(!ids.has(p.category))throw Error('Товар без категории: '+p.name);
      return {id:unique(p.id),category:p.category,name:text(p.name,160),quantity:text(p.quantity,80),description:text(p.description,1000),price:number(p.price),tile:tile(p.tile),image:image(p.image),weight:text(p.weight,80),energy:text(p.energy,80),ingredients:text(p.ingredients,3000),allergens:text(p.allergens,2000),protein:text(p.protein,80),fat:text(p.fat,80),carbs:text(p.carbs,80),salt:text(p.salt,80),visible:p.visible!==false,available:p.available!==false,newProduct:!!p.newProduct,verified:!!p.verified};
    });
    const banners=raw.banners.map(b=>({id:unique(b.id),title:text(b.title,150),subtitle:text(b.subtitle,100),category:ids.has(b.category)?b.category:'',button:text(b.button,80),tile:tile(b.tile),image:image(b.image),visible:b.visible!==false}));
    const s=raw.settings, settings={};for(const k of ['brand','phone','phoneNote','address','city','about','delivery','seoTitle','seoDescription','footer'])settings[k]=text(s[k],k==='about'||k==='delivery'?4000:300);
    settings.logo=image(s.logo)||'rolloni-logo-smile.webp';
    return {schema:1,categories,products,banners,settings};
  };
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const publicKey=k=>{if(typeof k!=='string')return false;if(k.startsWith('sb_publishable_'))return true;try{return JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}};
  const cfg=()=>{const c=root.ROLLONI_CONFIG||{};try{const u=new URL(c.supabaseUrl);if(u.protocol==='https:'&&publicKey(c.publishableKey))return {url:u.origin,key:c.publishableKey}}catch{}return null};
  async function request(path,options={}){
    const c=cfg();if(!c)throw Error('Supabase ещё не подключён.');
    const {token,headers,...rest}=options;
    const r=await fetch(c.url+path,{...rest,headers:{apikey:c.key,...(token?{Authorization:'Bearer '+token}:{}),...headers},signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('Сервер отклонил запрос ('+r.status+'). Проверьте подключение и права доступа.');
    return r.status===204?null:r.json();
  }
  async function defaults(){
    const r=await fetch(new URL('content.json',base),{cache:'no-cache'});if(!r.ok)throw Error('Не удалось загрузить исходное меню.');return clean(await r.json());
  }
  async function published(){
    if(cfg()){try{const rows=await request('/rest/v1/rolloni_content?id=eq.site&select=payload,revision');if(rows[0]?.payload)return {content:clean(rows[0].payload),revision:rows[0].revision,remote:true};if(rows[0])return {content:await defaults(),revision:rows[0].revision,remote:true}}catch(e){console.warn('ROLLONI: published content unavailable',e)}}
    return {content:await defaults(),revision:null,remote:false};
  }
  function draft(){try{const x=root.localStorage.getItem(LOCAL);if(x){const p=JSON.parse(x);return {content:clean(p.content),revision:p.revision??null}}}catch{}return null}
  function save(content,revision){const p={content:clean(content),revision:revision??null};root.localStorage.setItem(LOCAL,JSON.stringify(p));return p}
  function clear(){root.localStorage.removeItem(LOCAL)}
  async function login(email,password){const r=await request('/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});return r.access_token}
  async function isAdmin(token){const r=await request('/rest/v1/rolloni_admins?select=user_id',{token});return Array.isArray(r)&&r.length>0}
  async function publish(content,revision,token){
    if(!token||!Number.isInteger(revision))throw Error('Войдите как администратор и загрузите актуальную версию.');
    const rows=await request('/rest/v1/rolloni_content?id=eq.site&revision=eq.'+revision,{method:'PATCH',token,headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({payload:assertFilePaths(clean(content)),revision:revision+1})});
    if(!Array.isArray(rows)||rows.length!==1)throw Error('Версия сайта изменилась или нет прав. Сохраните экспорт и загрузите актуальное меню.');
    return rows[0].revision;
  }
  root.RolloniContent={clean,esc,image,filePath,assertFilePaths,draft,save,clear,defaults,published,configured:()=>!!cfg(),login,isAdmin,publish};
})(window);

/* Shared content model: no executable markup in content, local drafts are never public. */
(function(root){
  'use strict';
  const LOCAL='rolloni-admin-draft-v1', SESSION='rolloni-admin-session-v2', MAX=4_000_000;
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
  // Always resolve the published logo from the site's root, including nested pages.
  function applyLogo(settings,resolve=x=>x){
    const value=image(settings?.logo), brand=settings?.brand||'ROLLONI.PL';
    const src=value?resolve(value):'';
    const url=src?new URL(src,base).href:'';
    for(const img of document.querySelectorAll('[data-site-logo],.seo-brand img')){
      img.alt=brand;
      if(url){if(img.src!==url)img.src=url;}
      else img.removeAttribute('src');
    }
  }
  const defaultImageKeys={category:'defaultCategoryImage',product:'defaultProductImage',ingredient:'defaultIngredientImage',addon:'defaultAddonImage'};
  function checkedImagePath(value){if(value&&!filePath(value))throw Error('Фото должно быть файлом сайта. Укажите относительный путь к файлу в GitHub.');return filePath(value)}
  function resolveImage(settings,kind,own=''){return own||settings?.[defaultImageKeys[kind]]||''}
  const seoFields=x=>Object.fromEntries(['seoTitle','seoDescription','seoSlug','seoAlt'].filter(k=>typeof x[k]==='string'&&x[k].trim()).map(k=>[k,text(x[k].trim(),k==='seoSlug'?100:k==='seoTitle'?150:300)]));
  const splitList=value=>String(value||'').split(',').map(x=>x.trim()).filter(Boolean);
  const nameKey=value=>String(value||'').trim().normalize('NFC').toLocaleLowerCase('pl');
  const catalogKey=kind=>kind==='ingredients'?'ingredientCatalog':'allergenCatalog';
  function catalog(content,kind){
    const stored=content.settings[catalogKey(kind)];
    if(Array.isArray(stored))return stored;
    const entries=new Map();
    for(const product of content.products)for(const name of splitList(product[kind])){
      const key=nameKey(name);if(!entries.has(key))entries.set(key,{name,image:''});
    }
    return [...entries.values()].sort((a,b)=>a.name.localeCompare(b.name,'pl'));
  }
  function cleanCatalog(values){
    if(!Array.isArray(values)||values.length>1500)throw Error('Неверный формат справочника.');
    const seen=new Set();
    return values.map(x=>{const name=text(x?.name,160).trim(),key=nameKey(name);
      if(!name||name.includes(',')||seen.has(key))throw Error('Название должно быть уникальным и без запятых.');
      if(x.image&&!filePath(x.image))throw Error('Фото справочника должно быть файлом сайта.');
      seen.add(key);return {name,image:filePath(x.image)};
    });
  }
  function productExtraIds(product,products){
    if(product.category==='extras')return [];
    const extras=products.filter(p=>p.category==='extras').map(p=>p.id);
    return Array.isArray(product.extraIds)?product.extraIds.filter(id=>extras.includes(id)):product.category==='drinks'?[]:extras;
  }
  function assertFilePaths(content){
    for(const entry of [...content.categories,...content.products,...content.banners,...catalog(content,'ingredients'),...catalog(content,'allergens'),{image:content.settings.logo},...Object.values(defaultImageKeys).map(k=>({image:content.settings[k]}))]){
      if(entry.image&&!filePath(entry.image))throw Error('Фото должно быть файлом сайта. Укажите относительный путь к файлу в GitHub.');
    }
    if(/data:\s*image\//i.test(JSON.stringify(content)))throw Error('В базе нельзя хранить изображения в формате data URL.');
    return content;
  }
  // Delivery zones are polygon rings in [latitude, longitude] order. The first
  // enabled matching zone wins. No synthetic zones are created on upgrade.
  const zonePoint=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180;
  const orient=(a,b,c)=>(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);
  const onSegment=(a,b,p)=>Math.abs(orient(a,b,p))<1e-10&&p[0]>=Math.min(a[0],b[0])-1e-9&&p[0]<=Math.max(a[0],b[0])+1e-9&&p[1]>=Math.min(a[1],b[1])-1e-9&&p[1]<=Math.max(a[1],b[1])+1e-9;
  function intersects(a,b,c,d){const o=orient(a,b,c),p=orient(a,b,d),q=orient(c,d,a),r=orient(c,d,b);return (o*p<0&&q*r<0)||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b)}
  function zonePolygon(raw){
    if(!Array.isArray(raw)||raw.length<3||raw.length>200||raw.some(p=>!zonePoint(p)))throw Error('Нарисуйте границу из 3–200 точек.');
    const ring=raw.map(p=>p.map(x=>Number(x.toFixed(6))));
    if(new Set(ring.map(p=>p.join(','))).size!==ring.length)throw Error('Точки границы не должны повторяться.');
    let area=0;const [y,x]=ring[0];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];area+=(a[1]-x)*(b[0]-y)-(b[1]-x)*(a[0]-y);for(let j=i+2;j<ring.length;j++){if(i===0&&j===ring.length-1)continue;if(intersects(a,b,ring[j],ring[(j+1)%ring.length]))throw Error('Граница пересекает сама себя. Исправьте точки.');}}
    if(Math.abs(area)<1e-10)throw Error('Граница должна охватывать площадь.');
    return ring;
  }
  function cleanDeliveryZones(raw,pickups=[]){
    if(!Array.isArray(raw)||raw.length>100)throw Error('Неверный список зон доставки (максимум 100).');
    const seen=new Set(),branchIds=new Set(pickups.map(p=>p.id));
    const cash=(v,label)=>{if(!Number.isFinite(v)||v<0||v>100000)throw Error('Неверное значение: '+label);return Math.round(v*100)/100};
    return raw.map(z=>{
      const name=text(z?.name,100).trim(),branch=text(z?.pickupId,64);
      if(!id(z?.id)||seen.has(z.id)||!name)throw Error('Укажите уникальную зону доставки и её название.');seen.add(z.id);
      if(branch&&!branchIds.has(branch))throw Error('Зона «'+name+'» привязана к удалённому ресторану.');
      if(!/^#[0-9a-f]{6}$/i.test(z.color||''))throw Error('Выберите цвет зоны.');
      if(!Number.isInteger(z.minMinutes)||!Number.isInteger(z.maxMinutes)||z.minMinutes<1||z.maxMinutes<z.minMinutes||z.maxMinutes>1440)throw Error('Укажите корректное время доставки (1–1440 мин).');
      return {id:z.id,name,color:z.color.toLowerCase(),enabled:z.enabled!==false,pickupId:branch,fee:cash(z.fee,'стоимость доставки'),minimum:cash(z.minimum,'минимальная сумма'),freeFrom:z.freeFrom==null?null:cash(z.freeFrom,'бесплатная доставка от'),minMinutes:z.minMinutes,maxMinutes:z.maxMinutes,polygon:zonePolygon(z.polygon)};
    });
  }
  function zoneContains(ring,point){
    if(!point||!zonePoint([point.lat,point.lng]))return false;const p=[point.lat,point.lng];let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[j],b=ring[i];if(onSegment(a,b,p))return true;if((a[0]>p[0])!==(b[0]>p[0])&&p[1]<(b[1]-a[1])*(p[0]-a[0])/(b[0]-a[0])+a[1])inside=!inside;}
    return inside;
  }
  function deliveryQuote(settings,point,subtotal=0,mode='delivery'){
    if(mode==='pickup')return {status:'ok',fee:0,minimum:0,zone:null};
    if(!Array.isArray(settings.deliveryZones))return {status:'unconfigured',fee:10,minimum:0,zone:null};
    if(!point)return {status:'point',fee:null,minimum:0,zone:null};
    const zone=settings.deliveryZones.find(z=>z.enabled&&zoneContains(z.polygon,point));
    if(!zone)return {status:'outside',fee:null,minimum:0,zone:null};
    const total=Math.round(subtotal*100),minimum=Math.round(zone.minimum*100),fee=zone.freeFrom!=null&&total>=Math.round(zone.freeFrom*100)?0:zone.fee;
    return {status:total<minimum?'minimum':'ok',fee,minimum:zone.minimum,missing:Math.max(0,minimum-total)/100,zone};
  }
  function cleanTranslations(rows){
    if(!Array.isArray(rows)||rows.length>5000)throw Error('Неверный формат переводов (максимум 5000 строк).');
    const seen=new Set(),out=[];
    for(const row of rows){
      const source=text(row?.source,4000).trim().normalize('NFC');if(!source||seen.has(source))throw Error('Повторяющийся или пустой исходный текст перевода.');seen.add(source);
      const entry={source};for(const lang of ['pl','en','uk','ru']){const value=text(row?.[lang],4000).trim();if(value)entry[lang]=value}
      if(Object.keys(entry).length>1)out.push(entry);
    }return out;
  }
  const clean=(raw)=>{
    if(!raw||raw.schema!==1||!Array.isArray(raw.categories)||!Array.isArray(raw.products)||!Array.isArray(raw.banners)||!raw.settings||typeof raw.settings!=='object')throw Error('Неверный формат каталога.');
    if(JSON.stringify(raw).length>MAX)throw Error('Каталог превышает 4 МБ. Уменьшите изображения или используйте ссылки.');
    const seen=new Set(), unique=(value)=>{if(!id(value)||seen.has(value))throw Error('Неверный или повторяющийся ID: '+value);seen.add(value);return value};
    if(raw.categories.length>100||raw.products.length>2000||raw.banners.length>100)throw Error('Превышен лимит записей.');
    const categories=raw.categories.map(c=>({id:unique(c.id),name:text(c.name,120),visible:c.visible!==false,quick:!!c.quick,quickName:text(c.quickName,120),tile:tile(c.tile),image:checkedImagePath(c.image),...seoFields(c)}));
    if(categories.some(c=>!c.name.trim()||!(/^(sets|rolls|tempura|baked|maki|nigiri|starters|salads|drinks|extras)$/.test(c.id)||c.id.startsWith('cat-'))))throw Error('Неверное название или ID категории.');
    const ids=new Set(categories.map(c=>c.id));
    const products=raw.products.map(p=>{
      if(!text(p.name,160).trim()||typeof p.price!=='number'||!Number.isFinite(p.price)||p.price<0||p.price>100000)throw Error('Неверное название или цена товара.');
      if(!ids.has(p.category))throw Error('Товар без категории: '+p.name);
      return {id:unique(p.id),category:p.category,name:text(p.name,160),quantity:text(p.quantity,80),description:text(p.description,1000),price:number(p.price),tile:tile(p.tile),image:image(p.image),weight:text(p.weight,80),energy:text(p.energy,80),ingredients:text(p.ingredients,3000),allergens:text(p.allergens,2000),protein:text(p.protein,80),fat:text(p.fat,80),carbs:text(p.carbs,80),salt:text(p.salt,80),visible:p.visible!==false,available:p.available!==false,newProduct:!!p.newProduct,verified:!!p.verified,...seoFields(p),...(Array.isArray(p.extraIds)?{extraIds:[...new Set(p.extraIds.filter(id))].slice(0,2000)}:{})};
    });
    const banners=raw.banners.map(b=>({id:unique(b.id),title:text(b.title,150),subtitle:text(b.subtitle,100),category:ids.has(b.category)?b.category:'',button:text(b.button,80),tile:tile(b.tile),image:image(b.image),visible:b.visible!==false}));
    const s=raw.settings, settings={};for(const k of ['brand','phone','phoneNote','address','city','about','delivery','seoTitle','seoDescription','footer'])settings[k]=text(s[k],k==='about'||k==='delivery'?4000:300);
    for(const k of ['seoSiteUrl','seoMapsUrl'])if(typeof s[k]==='string'&&s[k].trim())settings[k]=text(s[k].trim(),512);
    if(s.seoIndexEnabled===true)settings.seoIndexEnabled=true;
    settings.logo=image(s.logo);
    for(const k of Object.values(defaultImageKeys))settings[k]=checkedImagePath(s[k]);
    for(const kind of ['ingredients','allergens']){const k=catalogKey(kind);if(s[k]!=null)settings[k]=cleanCatalog(s[k])}
    if(s.pickupLocations!=null){
      if(!Array.isArray(s.pickupLocations)||s.pickupLocations.length>100)throw Error('Неверный список пунктов самовывоза.');
      const seenPickups=new Set();
      settings.pickupLocations=s.pickupLocations.map(x=>{
        if(!id(x?.id)||seenPickups.has(x.id)||!text(x.address,300).trim())throw Error('Укажите уникальный пункт самовывоза и его адрес.');
        seenPickups.add(x.id);
        const point=x.point;
        if(point!=null&&(!Number.isFinite(point.lat)||!Number.isFinite(point.lng)||Math.abs(point.lat)>90||Math.abs(point.lng)>180))throw Error('Неверные координаты пункта самовывоза.');
        return {id:x.id,name:text(x.name,160).trim(),address:text(x.address,300).trim(),city:text(x.city,160).trim(),hours:text(x.hours,120).trim(),point:point?{lat:point.lat,lng:point.lng}:null};
      });
    }
    if(s.localeTranslations!=null){const rows=cleanTranslations(s.localeTranslations);if(rows.length)settings.localeTranslations=rows;}
    if(s.deliveryZones!=null)settings.deliveryZones=cleanDeliveryZones(s.deliveryZones,settings.pickupLocations||[]);
    if(s.socialLinks!=null)settings.socialLinks=socialLinks(s);
    const cleaned={schema:1,categories,products,banners,settings};root.RolloniSEO?.checkSlugs(cleaned);return cleaned;
  };
  const socialNetworks=Object.freeze({instagram:{label:'Instagram',hosts:['instagram.com']},facebook:{label:'Facebook',hosts:['facebook.com','fb.com','fb.me']},youtube:{label:'YouTube',hosts:['youtube.com','youtu.be']},telegram:{label:'Telegram',hosts:['t.me','telegram.me','telegram.dog']}});
  function socialUrl(network,value){
    if(!Object.hasOwn(socialNetworks,network)||typeof value!=='string'||value.length>512)return '';
    try{const u=new URL(value.trim());if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&socialNetworks[network].hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return u.href}catch{}
    return '';
  }
  function socialLinks(settings){
    const rows=[],seen=new Set();
    if(Array.isArray(settings?.socialLinks))for(const x of settings.socialLinks){
      if(!x||typeof x.id!=='string'||!Object.hasOwn(socialNetworks,x.id)||seen.has(x.id))continue;
      seen.add(x.id);rows.push({id:x.id,url:socialUrl(x.id,x.url),enabled:x.enabled!==false});
    }
    for(const id of Object.keys(socialNetworks))if(!seen.has(id))rows.push({id,url:'',enabled:true});
    return rows;
  }
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const publicKey=k=>{if(typeof k!=='string')return false;if(k.startsWith('sb_publishable_'))return true;try{return JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}};
  const cfg=()=>{const c=root.ROLLONI_CONFIG||{};try{const u=new URL(c.supabaseUrl);if(u.protocol==='https:'&&publicKey(c.publishableKey))return {url:u.origin,key:c.publishableKey}}catch{}return null};
  async function request(path,options={}){
    const c=cfg();if(!c)throw Error('Supabase ещё не подключён.');
    const {token,headers,timeoutMs=10000,...rest}=options;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
    try{
    const r=await fetch(c.url+path,{...rest,headers:{apikey:c.key,...(token?{Authorization:'Bearer '+token}:{}),...headers},signal:controller.signal});
    if(!r.ok){let msg='Сервер отклонил запрос ('+r.status+'). Проверьте подключение, права доступа и версию каталога.';
      if(path==='/auth/v1/token?grant_type=password'){
        let code='';try{const x=await r.json();code=typeof x.error_code==='string'?x.error_code:typeof x.code==='string'?x.code:'';if(!code&&x.error==='invalid_grant')code='invalid_credentials';if(!code&&typeof x.msg==='string'&&/invalid login credentials/i.test(x.msg))code='invalid_credentials'}catch{}
        const messages={invalid_credentials:'Неверный email или пароль. Проверьте данные и раскладку клавиатуры.',email_not_confirmed:'Email не подтверждён. Подтвердите адрес электронной почты.',user_banned:'Доступ к этой учётной записи заблокирован.',email_provider_disabled:'Вход по email отключён в настройках авторизации.',captcha_failed:'Не удалось пройти проверку безопасности. Обратитесь к администратору.',over_request_rate_limit:'Слишком много попыток входа. Подождите и попробуйте снова.',over_email_send_rate_limit:'Слишком много запросов. Попробуйте позже.'};
        msg=Object.hasOwn(messages,code)?messages[code]:r.status===429?'Слишком много попыток входа. Подождите и попробуйте снова.':r.status===400?'Сервис авторизации отклонил вход (400)'+(/^[a-z0-9_]{1,60}$/.test(code)?' — '+code:'')+'. Проверьте данные или настройки учётной записи.':'Сервис авторизации недоступен ('+r.status+'). Попробуйте позже.';
      }
      if(path.startsWith('/rest/v1/rolloni_admins'))msg='Не удалось проверить права администратора ('+r.status+'). Обратитесь к владельцу сайта.';
if(path==='/functions/v1/rolloni-publish-seo'){if(r.status===404)msg='Функция rolloni-publish-seo ещё не развёрнута.';else{try{const x=await r.json();if(typeof x.error==='string'&&x.error.length<300)msg=x.error}catch{}}}if(path==='/functions/v1/rolloni-upload-images'){if(r.status===404)msg='Функция загрузки фото ещё не развёрнута в Supabase.';else{try{const x=await r.json();if(typeof x.error==='string'&&x.error.length<300)msg=x.error}catch{}}}if(path==='/functions/v1/rolloni-translate'){if(r.status===404)msg='Функция автоперевода ещё не развёрнута.';else{try{const x=await r.json();if(typeof x.error==='string'&&x.error.length<300)msg=x.error}catch{}}}const er=Error(msg);er.status=r.status;throw er}
    return r.status===204?null:await r.json();
    }finally{clearTimeout(timer)}
  }
  async function defaults(){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    try{const r=await fetch(new URL('content.json',base),{cache:'no-cache',signal:controller.signal});if(!r.ok)throw Error('Не удалось загрузить исходное меню.');return clean(await r.json())}finally{clearTimeout(timer)}
  }
  async function published(){
    if(cfg()){try{const rows=await request('/rest/v1/rolloni_content?id=eq.site&select=payload,revision');if(rows[0]?.payload)return {content:clean(rows[0].payload),revision:rows[0].revision,remote:true};if(rows[0])return {content:await defaults(),revision:rows[0].revision,remote:true}}catch(e){console.warn('ROLLONI: published content unavailable',e)}}
    return {content:await defaults(),revision:null,remote:false};
  }
  function readSession(){
    try{const x=JSON.parse(root.sessionStorage.getItem(SESSION)||'null');return x&&typeof x.access_token==='string'&&typeof x.refresh_token==='string'&&Number.isFinite(x.expires_at)&&typeof x.user_id==='string'?x:null}catch{return null}
  }
  function forgetSession(){try{root.sessionStorage.removeItem(SESSION)}catch{}}
  function sessionValue(r,previousId){
    const x={access_token:r?.access_token,refresh_token:r?.refresh_token,expires_at:Number(r?.expires_at)||Math.floor(Date.now()/1000)+Number(r?.expires_in),user_id:r?.user?.id||previousId};
    if(typeof x.access_token!=='string'||typeof x.refresh_token!=='string'||!Number.isFinite(x.expires_at)||typeof x.user_id!=='string')throw Error('Не удалось получить сессию.');
    return x;
  }
  function saveSession(s){root.sessionStorage.setItem(SESSION,JSON.stringify(s));return s}
  function draftKey(){const x=readSession();return x?LOCAL+'-'+x.user_id:LOCAL}
  function migrateDraft(){const key=draftKey();if(key===LOCAL)return;const old=root.localStorage.getItem(LOCAL);if(old&&!root.localStorage.getItem(key))root.localStorage.setItem(key,old);if(old)root.localStorage.removeItem(LOCAL)}
  function draft(){try{const x=root.localStorage.getItem(draftKey());if(x){const p=JSON.parse(x);return {content:clean(p.content),revision:p.revision??null,base:p.base?clean(p.base):null}}}catch{}return null}
  function save(content,revision,base=null){const p={content:clean(content),revision:revision??null,base:base?clean(base):null};root.localStorage.setItem(draftKey(),JSON.stringify(p));return p}
  function backupDraft(content,revision,base){const p={content:clean(content),revision,base:base?clean(base):null};root.localStorage.setItem(draftKey()+'-recovery',JSON.stringify(p));return p}
  function recovery(){try{const p=JSON.parse(root.localStorage.getItem(draftKey()+'-recovery')||'null');return p?clean(p.content):null}catch{return null}}
  function clear(){root.localStorage.removeItem(draftKey())}
  async function isAdmin(token,userId){if(!token)return false;const r=await request('/rest/v1/rolloni_admins?select=user_id',{token});return Array.isArray(r)&&r.some(x=>typeof x.user_id==='string'&&(!userId||x.user_id===userId))}
  async function revoke(s){if(!s?.access_token)return;await request('/auth/v1/logout?scope=local',{method:'POST',token:s.access_token})}
  async function login(email,password){
    forgetSession();
    const r=await request('/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
    const x=sessionValue(r);
    try{if(!await isAdmin(x.access_token,x.user_id))throw Error('У этой учётной записи нет доступа администратора.');saveSession(x);return x}
    catch(err){forgetSession();try{await revoke(x)}catch{}throw err}
  }
  let verifying=null;
  function verifySession(){
    if(verifying)return verifying;
    verifying=(async()=>{
      const old=readSession();if(!old)return null;
      try{
        let x=old;
        if(x.expires_at<=Date.now()/1000+90){
          const r=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh_token:x.refresh_token})});
          x=sessionValue(r,old.user_id);if(x.user_id!==old.user_id)throw Error('Сессия изменена.');
        }
        if(!await isAdmin(x.access_token,x.user_id))throw Error('Нет доступа администратора.');
        if(readSession()?.access_token!==old.access_token)return null;
        return saveSession(x);
      }catch(err){if(readSession()?.access_token===old.access_token)forgetSession();return null}
    })().finally(()=>{verifying=null});
    return verifying;
  }
  async function logout(){const s=readSession();forgetSession();await revoke(s)}
  async function publishDelta(delta,revision,token){
    if(!token||!Number.isInteger(revision))throw Error('Войдите как администратор и загрузите актуальную версию.');
    if(!delta||typeof delta!=='object'||Array.isArray(delta)||!Object.keys(delta).length)throw Error('Нет изменений для публикации.');
    let response;
    try{response=await request('/rest/v1/rpc/rolloni_apply_changes',{method:'POST',token,headers:{'Content-Type':'application/json'},body:JSON.stringify({p_revision:revision,p_changes:delta})})}
    catch(err){if(err.status===404)throw Error('Обновление базы ещё не установлено. Выполните SQL-миграцию 003_publish_delta.sql в Supabase.');throw err}
    const next=Number(response);if(next!==revision+1)throw Error('Сервер не подтвердил новую версию. Обновите список изменений.');
    return next;
  }
  async function uploadMedia(files,token){
    if(!token||!Array.isArray(files)||!files.length)throw Error('Нет файлов или нет доступа.');
    const result=await request('/functions/v1/rolloni-upload-images',{method:'POST',token,timeoutMs:100000,headers:{'Content-Type':'application/json'},body:JSON.stringify({files})});
    if(!Array.isArray(result?.paths)||files.some(f=>!result.paths.includes(f.path)))throw Error('GitHub не подтвердил загрузку всех фото.');
    return result;
  }
  async function publishSeo(token){if(!token)throw Error("Войдите как администратор.");return request("/functions/v1/rolloni-publish-seo",{method:"POST",token,timeoutMs:100000,headers:{"Content-Type":"application/json"},body:"{}"})}
  async function translate(body,token){if(!token)throw Error('Войдите как администратор.');return request('/functions/v1/rolloni-translate',{method:'POST',token,timeoutMs:80000,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
  root.RolloniContent={socialNetworks,socialLinks,socialUrl,translate,publishSeo,clean,applyLogo,cleanDeliveryZones,zoneContains,deliveryQuote,esc,image,filePath,defaultImageKeys,resolveImage,splitList,nameKey,catalogKey,catalog,productExtraIds,assertFilePaths,draft,save,backupDraft,recovery,clear,defaults,published,configured:()=>!!cfg(),login,isAdmin,verifySession,logout,forgetSession,migrateDraft,publishDelta,uploadMedia};
})(window);

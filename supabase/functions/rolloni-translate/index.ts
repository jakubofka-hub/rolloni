// @ts-nocheck
// Supabase Edge Function: rolloni-translate. Deploy independently of other functions.
const langs=new Set(['pl','en','uk','ru']);
const origins=new Set(['https://jakubofka-hub.github.io','https://rolloni.pl','https://www.rolloni.pl']);
const url=Deno.env.get('SUPABASE_URL');
const anon=Deno.env.get('SUPABASE_ANON_KEY')||JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default;
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const google=Deno.env.get('GOOGLE_TRANSLATION_API_KEY');
const chars=s=>[...s].length;
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const decode=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,k)=>{if(k[0]==='#'){const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):m}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[k.toLowerCase()]??m});
async function sb(path,key,token,options={}){
 const res=await fetch(url+path,{...options,headers:{apikey:key,Authorization:'Bearer '+token,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('db '+res.status);
 return res.status===204||options.headers?.Prefer?.includes('return=minimal')?null:res.json();
}
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'',cors={'Access-Control-Allow-Origin':origins.has(origin)?origin:'https://jakubofka-hub.github.io','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
 const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 if(!url||!anon||!service)return reply({error:'Сервер переводов не настроен.'},503);
 const token=(req.headers.get('authorization')||'').match(/^Bearer (.+)$/i)?.[1];
 if(!token)return reply({error:'Unauthorized'},401);
 try{
   const user=await sb('/auth/v1/user',anon,token);
   if(!user?.id)return reply({error:'Unauthorized'},401);
   const admins=await sb('/rest/v1/rolloni_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id),anon,token);
   if(!Array.isArray(admins)||!admins.some(x=>x.user_id===user.id))return reply({error:'Forbidden'},403);
 }catch{return reply({error:'Unauthorized'},401)}
 let body;try{const raw=await req.text();if(raw.length>30000)return reply({error:'Запрос слишком большой.'},413);body=JSON.parse(raw)}catch{return reply({error:'Неверный запрос.'},400)}
 if(body?.status===true)return reply({ready:!!google});
 if(!google)return reply({error:'Добавьте GOOGLE_TRANSLATION_API_KEY в Secrets Supabase.'},503);
 const {target,sourceLanguage='auto',texts}=body||{};
 if(!langs.has(target)||!(sourceLanguage==='auto'||langs.has(sourceLanguage))||sourceLanguage===target||!Array.isArray(texts)||!texts.length||texts.length>100||texts.some(s=>typeof s!=='string'||!s.trim()||s.length>4000)||new Set(texts).size!==texts.length||texts.reduce((n,s)=>n+chars(s),0)>5000)return reply({error:'Некорректный список текстов.'},400);
 try{
   const ids=await Promise.all(texts.map(s=>hash(JSON.stringify([sourceLanguage,target,s]))));
   const hits=await sb('/rest/v1/rolloni_translation_cache?select=id,translation&id=in.('+ids.join(',')+')',service,service);
   const cache=new Map(hits.map(x=>[x.id,x.translation]));
   const missing=texts.map((s,i)=>({s,id:ids[i]})).filter(x=>!cache.has(x.id));
   if(missing.length){
     const n=missing.reduce((total,x)=>total+chars(x.s),0);
     const used=await sb('/rest/v1/rpc/rolloni_reserve_translation',service,service,{method:'POST',body:JSON.stringify({p_chars:n})});
     if(used===-1)return reply({error:'Месячный лимит перевода 450 000 символов исчерпан. Уже сохранённые переводы работают.'},429);
     if(!Number.isInteger(used)||used<n||used>450000)throw Error('quota');
     const translated=await fetch('https://translation.googleapis.com/language/translate/v2?key='+encodeURIComponent(google),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:missing.map(x=>x.s),target,format:'text',...(sourceLanguage==='auto'?{}:{source:sourceLanguage})}),signal:AbortSignal.timeout(20000)});
     if(!translated.ok)return reply({error:'Google Translation отклонил запрос. Проверьте ключ, подключение, API и биллинг.'},502);
     const payload=await translated.json(),results=payload?.data?.translations;
     if(!Array.isArray(results)||results.length!==missing.length)return reply({error:'Неполный ответ переводчика.'},502);
     const rows=missing.map((x,i)=>({id:x.id,translation:results[i].detectedSourceLanguage===target?x.s:decode(String(results[i].translatedText||'')).trim()}));
     if(rows.some(x=>!x.translation||x.translation.length>4000))return reply({error:'Перевод отсутствует или слишком длинный.'},502);
     await sb('/rest/v1/rolloni_translation_cache?on_conflict=id',service,service,{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify(rows)});
     rows.forEach(x=>cache.set(x.id,x.translation));
   }
   return reply({translations:ids.map(id=>cache.get(id))});
 }catch{return reply({error:'Не удалось получить перевод. Проверьте SQL-миграцию и настройки сервера.'},503)}
});

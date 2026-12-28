/* Translate only missing catalog strings. The server owns the key, shared cache and monthly budget. */
(function(root){
 'use strict';
 const langs=['pl','en','uk','ru'],norm=s=>String(s||'').trim().normalize('NFC');
 const preference='rolloni-translation-source',autoKey='rolloni-translation-auto';
 function sourceLanguage(){try{const x=localStorage.getItem(preference);return langs.includes(x)?x:'auto'}catch{return 'auto'}}
 function setSource(x){try{localStorage.setItem(preference,langs.includes(x)?x:'auto')}catch{}}
 function enabled(){try{return localStorage.getItem(autoKey)!=='off'}catch{return true}}
 function setEnabled(v){try{localStorage.setItem(autoKey,v?'on':'off')}catch{}}
 function sources(content,C){
  const out=new Map(),add=(raw,group)=>{const s=norm(raw);if(!s||!/[\p{L}]/u.test(s)||s.length>4000)return;if(!out.has(s))out.set(s,new Set());out.get(s).add(group)};
  const list=(items,keys,group)=>{for(const x of items||[])for(const k of keys)add(x[k],group)};
  list(content.categories,['name','quickName','seoTitle','seoDescription','seoAlt'],'Категории');
  for(const p of content.products){const group=p.category==='extras'?'Добавки':'Товары';for(const k of ['name','description','seoTitle','seoDescription','seoAlt'])add(p[k],group);
    for(const k of ['ingredients','allergens'])for(const x of C.splitList(p[k]))add(x,k==='ingredients'?'Составляющие':'Аллергены');
    // Keep actual quantities unchanged; only natural-language units may need a translation.
    if(/[\p{L}]/u.test(p.quantity||'')&&!/^\s*[\d.,]+\s*(szt\.|pcs|шт\.|шт|g|ml|г|мл)\s*$/iu.test(p.quantity))add(p.quantity,group);
  }
  for(const kind of ['ingredients','allergens'])list(C.catalog(content,kind),['name'],kind==='ingredients'?'Составляющие':'Аллергены');
  list(content.banners,['title','subtitle','button'],'Слайд-шоу');
  for(const k of ['phoneNote','city','about','delivery','footer','seoTitle','seoDescription'])add(content.settings[k],'Настройки сайта');
  list(content.settings.pickupLocations,['name'],'Пункты самовывоза');
  list(content.settings.deliveryZones,['name'],'Зоны доставки');
  return out;
 }
 function plan(content,C,I,source=sourceLanguage()){
  const entries=new Map((content.settings.localeTranslations||[]).map(r=>[norm(r.source),{...r}]));
  const known=(s,l)=>I.known(s,l,new Map()),pending=new Map(),identities=[];
  for(const s of sources(content,C).keys()){
   const row=entries.get(s)||{source:s};
   const isPolish=langs.slice(1).some(l=>known(s,l)!=null);
   const from=isPolish?'pl':source;
   for(const target of langs){
    if(row[target]||target!=='pl'&&known(s,target)!=null||target==='pl'&&isPolish)continue;
    if(from===target){
     // Store identity for unknown source texts: later auto runs won't translate it again.
     identities.push({source:s,target,value:s});continue;
    }
    const key=from+'|'+target;if(!pending.has(key))pending.set(key,[]);
    pending.get(key).push(s);
   }
  }
  const batches=[];
  for(const [key,texts] of pending){
   const [sourceLanguage,target]=key.split('|');let batch=[],n=0;
   for(const s of texts){const count=[...s].length;if(batch.length&&(n+count>5000||batch.length>=100)){batches.push({sourceLanguage,target,texts:batch});batch=[];n=0}batch.push(s);n+=count}
   if(batch.length)batches.push({sourceLanguage,target,texts:batch});
  }
  return {entries,identities,batches,count:batches.reduce((n,b)=>n+b.texts.length,0)};
 }
 function merge(content,updates){
  const entries=new Map((content.settings.localeTranslations||[]).map(r=>[norm(r.source),{...r}]));
  for(const u of updates){const row=entries.get(u.source)||{source:u.source};if(!row[u.target]){row[u.target]=u.value;entries.set(u.source,row)}}
  return {...content,settings:{...content.settings,localeTranslations:[...entries.values()].sort((a,b)=>a.source.localeCompare(b.source,'pl'))}};
 }
 root.RolloniAutoTranslate={sourceLanguage,setSource,enabled,setEnabled,sources,plan,merge};
})(typeof window==='undefined'?globalThis:window);

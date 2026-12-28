// @ts-nocheck
/* Shared stable URLs and static SEO renderer. Used by storefront and server publisher. */
(function(root){
'use strict';
const DEFAULT_ROOT='https://jakubofka-hub.github.io/rolloni/';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slugify=x=>String(x??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[а-яё]/g,c=>({а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'})[c]).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80).replace(/-$/,'');
const validSlug=x=>typeof x==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x)&&x.length<=100;
function slug(x){return validSlug(x.seoSlug)?x.seoSlug:(slugify(x.name)||'pozycja').slice(0,Math.max(1,99-String(x.id).length)).replace(/-$/,'')+'-'+x.id}
const productPath=x=>'menu/'+slug(x)+'/';
const categoryPath=x=>'menu/kategorie/'+slug(x)+'/';
function rootURL(settings){try{const u=new URL(settings?.seoSiteUrl||DEFAULT_ROOT);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash)return u.href.replace(/\/?$/,'/')}catch{}return DEFAULT_ROOT}
const pathImage=x=>typeof x==='string'&&/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(x)&&!x.includes('..')?x:'';
const label=x=>String(x||'').trim();
const split=x=>String(x||'').split(',').map(s=>s.trim()).filter(Boolean);
const money=x=>Number(x).toFixed(2).replace('.',',')+' zł';
const json=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
function canIndex(s){return s.seoIndexEnabled===true&&!/przykładow|demonstrac|robocza|prototyp/i.test([s.city,s.address,s.seoDescription,s.about,s.phoneNote,s.footer].join(' '))&&!/000[ -]*000[ -]*000/.test(s.phone||'')&&!!label(s.address)&&!!label(s.city)}
function checkSlugs(c){for(const [list,kind] of [[c.products,'towar'],[c.categories,'kategoria']]){const seen=new Set();for(const x of list){if(x.seoSlug&&!validSlug(x.seoSlug))throw Error('Nieprawidłowy adres: '+x.name);const key=slug(x);if(seen.has(key)||kind==='towar'&&key==='kategorie')throw Error('Powtórzony adres: '+x.name);seen.add(key)}}}
function generate(c,home,revision=0){
 if(!c||!Array.isArray(c.products)||!Array.isArray(c.categories)||!c.settings)throw Error('Invalid public catalog');
 checkSlugs(c);
 const settings=c.settings,base=rootURL(settings),index=canIndex(settings),brand=label(settings.brand)||'ROLLONI',files={},urls=[],manifest={revision,products:{},categories:{},pages:[]};
 const categories=c.categories.filter(x=>x.visible!==false),ids=new Set(categories.map(x=>x.id)),products=c.products.filter(x=>x.visible!==false&&ids.has(x.category));
 const full=path=>new URL(path,base).href, rel=(path,depth)=>'../'.repeat(depth)+path;
 const photo=(x,kind)=>pathImage(x.image)||pathImage(settings[{category:'defaultCategoryImage',product:'defaultProductImage',addon:'defaultAddonImage'}[kind]]);
 const title=(x)=>label(x.seoTitle)||x.name+' | '+brand;
 const description=x=>label(x.seoDescription)||[label(x.description),label(x.quantity),label(x.weight),brand].filter(Boolean).join(' · ').slice(0,300);
 function meta(path,t,d,img='',structured=null,allow=index){
  const u=full(path);
  return '<title>'+esc(t)+'</title>\n<meta name="description" content="'+esc(d)+'">\n<meta name="robots" content="'+(allow?'index,follow':'noindex,follow')+'">\n<link rel="canonical" href="'+esc(u)+'">\n<meta property="og:type" content="website"><meta property="og:title" content="'+esc(t)+'"><meta property="og:description" content="'+esc(d)+'"><meta property="og:url" content="'+esc(u)+'">'+(img?'<meta property="og:image" content="'+esc(full(img))+'">':'')+(structured?'<script type="application/ld+json">'+json(structured)+'</script>':'');
 }
 const logo=pathImage(settings.logo);
 const image=(src,alt,depth,cls='seo-photo')=>src?'<img class="'+cls+'" src="'+esc(rel(src,depth))+'" alt="'+esc(alt)+'" width="600" height="600" loading="lazy" decoding="async">':'<div class="'+cls+' seo-no-photo" role="img" aria-label="Brak zdjęcia"></div>';
 const catLinks=depth=>categories.map(x=>'<a href="'+esc(rel(categoryPath(x),depth))+'">'+esc(x.name)+'</a>').join('');
 const brandLink=depth=>'<a class="seo-brand" href="'+rel('',depth)+'">'+(logo?'<img src="'+esc(rel(logo,depth))+'" alt="'+esc(brand)+'" width="180" height="80">':esc(brand))+'</a>';
 function layout(path,t,d,body,{img='',structured=null,allow=index,kind='',id=''}={}){
  const depth=path.split('/').filter(Boolean).length;
  return '<!doctype html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+meta(path,t,d,img,structured,allow)+'<link rel="stylesheet" href="'+rel('style.css?v=33',depth)+'"><link rel="stylesheet" href="'+rel('seo-pages.css?v=3',depth)+'"><script>try{const theme=localStorage.getItem("rolloni-theme");document.documentElement.dataset.theme=["mint","red","purple","gold","orange","amethyst"].includes(theme)?theme:"mint"}catch{document.documentElement.dataset.theme="mint"}</script></head><body class="seo-page" data-seo-kind="'+esc(kind)+'" data-seo-id="'+esc(id)+'"><svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;pointer-events:none"><defs><filter id="rolloni-purple-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="0.43 0.1 0 0 0  0.22 0.1 0 0 0  0.72 0.1 0 0 0  0 0 0 1 0" result="purplePixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="purplePixels" in2="redMask" operator="in" result="purpleOnly"/><feComposite in="originalPixels" in2="purpleOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter><filter id="rolloni-gold-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="1.15 0.12 0 0 0.08  0.86 0.14 0 0 0.03  0.025 0.05 0 0 0  0 0 0 1 0" result="goldPixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="goldPixels" in2="redMask" operator="in" result="goldOnly"/><feComposite in="originalPixels" in2="goldOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter><filter id="rolloni-fuchsia-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="0.83 0.10 0 0 0  0.10 0.08 0 0 0  0.77 0.10 0 0 0  0 0 0 1 0" result="fuchsiaPixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="fuchsiaPixels" in2="redMask" operator="in" result="fuchsiaOnly"/><feComposite in="originalPixels" in2="fuchsiaOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter><filter id="rolloni-amethyst-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="0.59 0.10 0 0 0  0.38 0.10 0 0 0  0.79 0.10 0 0 0  0 0 0 1 0" result="amethystPixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="amethystPixels" in2="redMask" operator="in" result="amethystOnly"/><feComposite in="originalPixels" in2="amethystOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter></defs></svg><header class="seo-header wrap">'+brandLink(depth)+'<nav aria-label="Menu"><a href="'+rel('',depth)+'">Menu</a><a href="'+rel('dostawa/',depth)+'">Dostawa i odbiór</a><a href="'+rel('kontakt/',depth)+'">Kontakt</a><a class="seo-cart-link" href="'+rel('',depth)+'?cart=1"><svg class="bag-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg> Koszyk <b data-seo-cart-count>0</b></a></nav></header><main class="wrap seo-main">'+body+'</main><footer><div class="wrap seo-footer"><nav aria-label="Kategorie menu">'+catLinks(depth)+'</nav><span>'+esc(brand)+'</span></div></footer><div class="seo-cart-toast" role="status" aria-live="polite"></div><script src="'+rel('i18n-dictionary.js?v=7',depth)+'"></script><script src="'+rel('i18n.js?v=1',depth)+'"></script><script src="'+rel('site-config.js?v=2',depth)+'"></script><script src="'+rel('content-store.js?v=13',depth)+'"></script><script src="'+rel('seo-page-live.js?v=14',depth)+'"></script></body></html>\n';
 }
 const breadcrumb=(depth,category=null)=>'<nav class="seo-breadcrumb" aria-label="Ścieżka"><a href="'+rel('',depth)+'">Menu</a>'+(category?' <span>›</span> <a href="'+rel(categoryPath(category),depth)+'">'+esc(category.name)+'</a>':'')+'</nav>';
 function add(path,html,allow=index){files[path+'index.html']=html;manifest.pages.push(path+'index.html');if(allow)urls.push(full(path))}
 function card(x,depth){const src=photo(x,x.category==='extras'?'addon':'product');return '<article class="seo-card"><a href="'+rel(productPath(x),depth)+'">'+image(src,x.seoAlt||x.name,depth)+'<h2>'+esc(x.name)+'</h2></a><p>'+esc([x.quantity,x.weight].filter(Boolean).join(' · '))+'</p><p>'+esc(x.description)+'</p><div class="seo-card-bottom"><strong>'+esc(money(x.price))+'</strong>'+(x.available===false?'<button class="add seo-card-add" disabled>Niedostępne</button>':'<a class="add seo-card-add" data-seo-add="'+esc(x.id)+'" href="'+esc(rel('',depth)+'?product='+encodeURIComponent(x.id))+'" aria-label="Dodaj '+esc(x.name)+' do koszyka"><svg class="bag-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span>Do koszyka</span></a>')+'</div></article>'}
 for(const cat of categories){
  manifest.categories[cat.id]=categoryPath(cat);
  const items=products.filter(p=>p.category===cat.id),path=categoryPath(cat),depth=3,allow=index&&items.length>0;
  add(path,layout(path,title(cat),description(cat),breadcrumb(depth)+'<h1>'+esc(cat.name)+'</h1>'+(cat.seoDescription?'<p>'+esc(cat.seoDescription)+'</p>':'')+'<div class="seo-grid">'+items.map(x=>card(x,depth)).join('')+'</div>',{img:photo(cat,'category'),allow,kind:'category',id:cat.id}),allow);
 }
 for(const p of products){
  const path=productPath(p),depth=2,cat=categories.find(x=>x.id===p.category),src=photo(p,p.category==='extras'?'addon':'product');
  manifest.products[p.id]=path;
  const allergens=split(p.allergens).map(name=>{const x=(settings.allergenCatalog||[]).find(x=>label(x.name).toLowerCase()===name.toLowerCase()),icon=pathImage(x?.image);return '<span class="allergen-chip">'+(icon?'<img class="allergen-icon" src="'+esc(rel(icon,depth))+'" alt="" width="20" height="20">':'')+esc(name)+'</span>'}).join('');
  const order=rel('',depth)+'?product='+encodeURIComponent(p.id);
  const nutrition=[['Kalorie',p.energy],['Białko',p.protein],['Tłuszcz',p.fat],['Węglowodany',p.carbs]].filter(x=>x[1]).map(x=>'<div><dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd></div>').join('');
  const productBody=breadcrumb(depth,cat)+'<div class="seo-detail">'+image(src,p.seoAlt||p.name,depth)+'<div><h1>'+esc(p.name)+'</h1><p class="seo-meta">'+esc([p.quantity,p.weight,p.energy].filter(Boolean).join(' · '))+'</p><p>'+esc(p.description)+'</p>'+(p.ingredients?'<h2>Skład</h2><p>'+esc(p.ingredients)+'</p>':'')+(nutrition?'<h2>Wartość odżywcza</h2><dl class="nutrition-tiles">'+nutrition+'</dl>':'')+(allergens?'<h2>'+(p.verified?'Alergeny':'Możliwe alergeny')+'</h2><div class="allergen-list">'+allergens+'</div>':'')+'<div class="seo-order"><strong>'+esc(money(p.price))+'</strong>'+(p.available!==false?'<a class="seo-button" href="'+esc(order)+'">Wybierz i dodaj do koszyka</a>':'<span>Niedostępne</span>')+'</div></div></div>';
  const candidates=products.filter(x=>x.id!==p.id&&x.available!==false),categoryOrder=categories.map(x=>x.id),position=categoryOrder.indexOf(p.category);
  const related=[...candidates.filter(x=>x.category===p.category),...candidates.filter(x=>x.category!==p.category).sort((a,b)=>Number(['extras','drinks'].includes(a.category))-Number(['extras','drinks'].includes(b.category))||Math.abs(categoryOrder.indexOf(a.category)-position)-Math.abs(categoryOrder.indexOf(b.category)-position))].slice(0,6);
  const relatedTitle=related.every(x=>x.category===p.category)?'Inne produkty z kategorii':'Polecane produkty';
  const schema=index&&p.image&&src?{'@context':'https://schema.org','@type':'Product',name:p.name,description:description(p),image:[full(src)],sku:p.id,offers:{'@type':'Offer',url:full(path),priceCurrency:'PLN',price:Number(p.price).toFixed(2),availability:'https://schema.org/'+(p.available===false?'OutOfStock':'InStock')}}:null;
  add(path,layout(path,title(p),description(p),productBody+(related.length?'<section class="seo-related" aria-label="'+relatedTitle+'"><h2>'+relatedTitle+'</h2><div class="seo-grid seo-related-grid">'+related.map(x=>card(x,depth)).join('')+'</div></section>':''),{img:src,structured:schema,kind:'product',id:p.id}));
 }
 const contact='<h1>Kontakt</h1><p>'+esc(brand)+'</p><p>'+esc([settings.address,settings.city].filter(Boolean).join(', '))+'</p><p>'+esc(settings.phone)+'</p>'+(settings.seoMapsUrl&&/^https:\/\/(?:maps\.app\.goo\.gl|www\.google\.com|maps\.google\.com)\//i.test(settings.seoMapsUrl)?'<p><a class="seo-button" href="'+esc(settings.seoMapsUrl)+'" rel="noopener">Otwórz w Google Maps</a></p>':'')+(settings.about?'<p>'+esc(settings.about)+'</p>':'');
 add('kontakt/',layout('kontakt/','Kontakt | '+brand,'Kontakt i adres '+brand,contact));
 add('dostawa/',layout('dostawa/','Dostawa i odbiór | '+brand,'Informacje o dostawie i odbiorze '+brand,'<h1>Dostawa i odbiór</h1><p>'+esc(settings.delivery)+'</p><a class="seo-button" href="../">Zobacz menu</a>'));
 const local=index?{'@context':'https://schema.org','@type':'Restaurant',name:brand,url:base,telephone:settings.phone,address:{'@type':'PostalAddress',streetAddress:settings.address,addressLocality:settings.city,addressCountry:'PL'},servesCuisine:'Sushi',...(logo?{image:full(logo)}:{})}:null;
 const head=meta('',settings.seoTitle||brand,settings.seoDescription||brand,logo,local);
 if(!home.includes('<!--SEO_HEAD_START-->')||!home.includes('<!--SEO_LINKS_START-->'))throw Error('Missing SEO markers in index.html');
 files['index.html']=home.replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/,()=> '<!--SEO_HEAD_START-->\n'+head+'\n<!--SEO_HEAD_END-->').replace(/<!--SEO_LINKS_START-->[\s\S]*?<!--SEO_LINKS_END-->/,()=> '<!--SEO_LINKS_START--><nav class="seo-home-links" aria-label="Strony menu">'+catLinks(0)+'<a href="dostawa/">Dostawa</a><a href="kontakt/">Kontakt</a></nav><!--SEO_LINKS_END-->');
 if(index)urls.unshift(base);
 files['sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>\n';
 files['robots.txt']='User-agent: *\nAllow: /\nSitemap: '+full('sitemap.xml')+'\n';
 manifest.indexEnabled=index;manifest.pages.sort();files['seo-manifest.json']=JSON.stringify(manifest,null,2)+'\n';return files;
}
const api={DEFAULT_ROOT,slug,slugify,validSlug,productPath,categoryPath,rootURL,canIndex,checkSlugs,generate};
root.RolloniSEO=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
const GH_REPO='jakubofka-hub/rolloni', BRANCH='gh-pages';
const origins=new Set(['https://jakubofka-hub.github.io','https://rolloni.pl','https://www.rolloni.pl']);
const supabaseURL=Deno.env.get('SUPABASE_URL')||'https://cjaqxjpulbqavotzuplf.supabase.co';
const publicKey=Deno.env.get('SUPABASE_ANON_KEY')||'sb_publishable_6_CSCXxF11prCYC1iHoXXw_aFG6hThJ';
const ghToken=()=>Deno.env.get('ROLLONI_GITHUB_TOKEN')||Deno.env.get('GITHUB_TOKEN')||Deno.env.get('GITHUB_PAT')||'';
const gh=async(path,method='GET',body)=>{
 const response=await fetch('https://api.github.com/repos/'+GH_REPO+path,{method,headers:{Authorization:'Bearer '+ghToken(),Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 if(!response.ok){const e=new Error('GitHub API: '+response.status);e.status=response.status;throw e}return response.json();
};
const sb=async(path,token)=>{
 const r=await fetch(supabaseURL+path,{headers:{apikey:publicKey,...(token?{Authorization:'Bearer '+token}:{})},cache:'no-store'});
 if(!r.ok)throw Error('Supabase: '+r.status);return r.json();
};
const published=async()=>{const rows=await sb('/rest/v1/rolloni_content?id=eq.site&select=payload,revision');if(!rows[0]?.payload||!Number.isInteger(rows[0].revision))throw Error('Нет опубликованного каталога');return rows[0]};
const decode=base64=>new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g,'')),c=>c.charCodeAt(0)));
async function readBlob(sha){const r=await gh('/git/blobs/'+sha);return decode(r.content)}
async function blobSha(content){const bytes=new TextEncoder().encode(content),header=new TextEncoder().encode('blob '+bytes.length+'\0'),all=new Uint8Array(header.length+bytes.length);all.set(header);all.set(bytes,header.length);return [...new Uint8Array(await crypto.subtle.digest('SHA-1',all))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const managed=p=>/^(?:menu\/[a-z0-9-]+|menu\/kategorie\/[a-z0-9-]+|dostawa|kontakt)\/index\.html$/.test(p);
async function publish(){
 if(!ghToken())throw Error('Не настроен серверный GitHub token.');
 for(let attempt=0;attempt<3;attempt++){
  const catalog=await published(),head=await gh('/git/ref/heads/'+BRANCH),parent=head.object.sha,commit=await gh('/git/commits/'+parent),tree=await gh('/git/trees/'+commit.tree.sha+'?recursive=1');
  if(tree.truncated)throw Error('Дерево репозитория слишком большое.');
  const old=new Map(tree.tree.filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));
  if(!old.has('index.html'))throw Error('Не найден index.html.');
  const home=await readBlob(old.get('index.html')),next=globalThis.RolloniSEO.generate(catalog.payload,home,catalog.revision),entries=[];
  for(const [path,content] of Object.entries(next)){if(await blobSha(content)!==old.get(path))entries.push({path,mode:'100644',type:'blob',content})}
  if(old.has('seo-manifest.json')){
   const manifest=JSON.parse(await readBlob(old.get('seo-manifest.json')));
   for(const path of manifest.pages||[])if(managed(path)&&old.has(path)&&!Object.hasOwn(next,path))entries.push({path,mode:'100644',type:'blob',sha:null});
  }
  if((await published()).revision!==catalog.revision)continue;
  if(!entries.length)return {revision:catalog.revision,changed:0};
  const newTree=await gh('/git/trees','POST',{base_tree:commit.tree.sha,tree:entries});
  const newCommit=await gh('/git/commits','POST',{message:'Update SEO pages · catalog '+catalog.revision,tree:newTree.sha,parents:[parent]});
  if((await published()).revision!==catalog.revision)continue;
  try{await gh('/git/refs/heads/'+BRANCH,'PATCH',{sha:newCommit.sha,force:false});return {revision:catalog.revision,changed:entries.length,commit:newCommit.sha}}
  catch(err){if(![409,422].includes(err.status)||attempt===2)throw err}
 }
 throw Error('Каталог изменился во время обновления. Повторите публикацию SEO.');
}
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'',cors={'Access-Control-Allow-Origin':origins.has(origin)?origin:'https://jakubofka-hub.github.io','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'};
 const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST'||origin&&!origins.has(origin))return reply({error:'Forbidden'},403);
 const auth=req.headers.get('authorization')||'';if(!auth.startsWith('Bearer '))return reply({error:'Unauthorized'},401);
 const token=auth.slice(7);
 try{const user=await sb('/auth/v1/user',token);if(!user.id)return reply({error:'Unauthorized'},401);const admins=await sb('/rest/v1/rolloni_admins?select=user_id&user_id=eq.'+encodeURIComponent(user.id),token);if(!admins.some(x=>x.user_id===user.id))return reply({error:'Forbidden'},403)}
 catch{return reply({error:'Unauthorized'},401)}
 try{return reply(await publish())}catch(err){console.error('SEO publication:',err.message);return reply({error:String(err.message).slice(0,250)},500)}
});

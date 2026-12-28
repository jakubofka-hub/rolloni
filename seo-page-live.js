/* Shared browser cart, with published-catalog validation and stale-page protection. */
(async()=>{
 // Keep the selected palette on pages emitted by earlier generator deployments.
 if(!document.getElementById('rolloni-gold-logo'))document.body.insertAdjacentHTML('afterbegin','<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;pointer-events:none"><defs><filter id="rolloni-gold-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="1.15 0.12 0 0 0.08  0.86 0.14 0 0 0.03  0.025 0.05 0 0 0  0 0 0 1 0" result="goldPixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="goldPixels" in2="redMask" operator="in" result="goldOnly"/><feComposite in="originalPixels" in2="goldOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter></defs></svg>');
 if(!document.getElementById('rolloni-fuchsia-logo'))document.body.insertAdjacentHTML('afterbegin','<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;pointer-events:none"><defs><filter id="rolloni-fuchsia-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="0.83 0.10 0 0 0  0.10 0.08 0 0 0  0.77 0.10 0 0 0  0 0 0 1 0" result="fuchsiaPixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="fuchsiaPixels" in2="redMask" operator="in" result="fuchsiaOnly"/><feComposite in="originalPixels" in2="fuchsiaOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter></defs></svg>');
 if(!document.getElementById('rolloni-amethyst-logo'))document.body.insertAdjacentHTML('afterbegin','<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;pointer-events:none"><defs><filter id="rolloni-amethyst-logo" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.30" result="redMask"/><feColorMatrix in="SourceGraphic" type="matrix" values="0.59 0.10 0 0 0  0.38 0.10 0 0 0  0.79 0.10 0 0 0  0 0 0 1 0" result="amethystPixels"/><feComposite in="SourceGraphic" in2="redMask" operator="out" result="originalPixels"/><feComposite in="amethystPixels" in2="redMask" operator="in" result="amethystOnly"/><feComposite in="originalPixels" in2="amethystOnly" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter></defs></svg>');
 const applyTheme=()=>{try{const theme=localStorage.getItem('rolloni-theme');document.documentElement.dataset.theme=['mint','red','purple','gold','orange','amethyst'].includes(theme)?theme:'mint'}catch{document.documentElement.dataset.theme='mint'}};
 applyTheme();window.addEventListener('storage',e=>{if(e.key==='rolloni-theme'||e.key===null)applyTheme()});window.addEventListener('pageshow',applyTheme);
 const b=document.body,kind=b.dataset.seoKind,id=b.dataset.seoId;
 const root=new URL('.',document.currentScript?.src||document.querySelector('script[src*="seo-page-live.js"]').src);
 // Older published HTML may still contain the original placeholder glyph.
 for(const node of document.querySelectorAll('.bag-icon,.seo-cart-link span[aria-hidden="true"]'))if(node.textContent.trim()==='▱')node.outerHTML='<svg class="bag-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>';
 const themeSheet=[...document.querySelectorAll('link[rel="stylesheet"]')].find(x=>new URL(x.href).pathname.endsWith('/style.css'));
 if(themeSheet&&themeSheet.href!==new URL('style.css?v=33',root).href)themeSheet.href=new URL('style.css?v=33',root).href;
 const key='atelier-cart',readCart=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}};
 const count=()=>{const n=Object.values(readCart()).reduce((a,v)=>a+(Number.isInteger(v)&&v>0?v:0),0);document.querySelectorAll('[data-seo-cart-count]').forEach(x=>x.textContent=n)};
 count();window.addEventListener('storage',e=>{if(e.key===key||e.key===null)count()});window.addEventListener('pageshow',count);
 const [r,manifest]=await Promise.all([RolloniContent.published(),fetch(new URL('seo-manifest.json',root),{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null)]);
 // Support pages emitted by previously deployed SEO generators.
 if(!window.RolloniI18n){
  const loadScript=name=>new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL(name,root).href;script.onload=resolve;script.onerror=reject;document.head.append(script)});
  try{await loadScript('i18n-dictionary.js?v=7');await loadScript('i18n.js?v=3');
    if(!themeSheet){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('style.css?v=33',root).href;document.head.insertBefore(css,document.querySelector('link[href*="seo-pages.css"]'));}
  }catch(err){console.warn('Language resources unavailable:',err.message)}
 }
 window.RolloniI18n?.setCatalog(r.content.settings.localeTranslations);
 if(window.RolloniI18n){const t=window.RolloniI18n.t;document.title=t(document.title);for(const node of document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[name="twitter:title"],meta[name="twitter:description"]')){const value=node.getAttribute('content');if(value)node.setAttribute('content',t(value))}}
 const cat=x=>r.content.categories.find(c=>c.id===x&&c.visible);
 const product=x=>r.content.products.find(p=>p.id===x&&p.visible&&cat(p.category));
 if(kind&&id&&r.remote&&manifest?.revision!==r.revision){
  if(kind==='product'){if(product(id))root.searchParams.set('product',id)}
  else if(cat(id))root.hash=id;
  location.replace(root.href);return;
 }

 // Old SEO generator versions may still emit four cards. Hydrate only that
 // recommendation section from the verified published catalog; no data writes.
 if(kind==='product'&&r.remote&&manifest?.revision===r.revision&&!document.querySelector('.seo-related-grid')){
  const p=product(id),detail=document.querySelector('.seo-detail'),C=RolloniContent;
  if(p&&detail){
   const cats=r.content.categories.filter(c=>c.visible).map(c=>c.id),pos=cats.indexOf(p.category);
   const candidates=r.content.products.filter(x=>x.id!==p.id&&x.visible&&x.available&&cat(x.category));
   const recs=[...candidates.filter(x=>x.category===p.category),...candidates.filter(x=>x.category!==p.category).sort((a,b)=>Number(['extras','drinks'].includes(a.category))-Number(['extras','drinks'].includes(b.category))||Math.abs(cats.indexOf(a.category)-pos)-Math.abs(cats.indexOf(b.category)-pos))].slice(0,6);
   const oldGrid=document.querySelector('.seo-main .seo-grid');if(oldGrid){const h=oldGrid.previousElementSibling;if(h?.tagName==='H2')h.remove();oldGrid.remove()}
   if(recs.length){
    const e=C.esc,heading=recs.every(x=>x.category===p.category)?'Inne produkty z kategorii':'Polecane produkty';
    const section=document.createElement('section');section.className='seo-related';section.setAttribute('aria-label',heading);
    const card=x=>{const src=C.filePath(C.resolveImage(r.content.settings,x.category==='extras'?'addon':'product',x.image)),path=manifest?.products?.[x.id];const ordinary=new URL(root.href);ordinary.searchParams.set('product',x.id);const href=typeof path==='string'&&/^menu\/[a-z0-9-]+\/$/.test(path)?new URL(path,root).href:ordinary.href;
     return '<article class="seo-card"><a href="'+e(href)+'">'+(src?'<img class="seo-photo" src="'+e(new URL(src,root).href)+'" alt="'+e(x.seoAlt||x.name)+'" width="600" height="600" loading="lazy" decoding="async">':'<div class="seo-photo seo-no-photo" role="img" aria-label="Brak zdjęcia"></div>')+'<h2>'+e(x.name)+'</h2></a><p>'+e([x.quantity,x.weight].filter(Boolean).join(' · '))+'</p><p>'+e(x.description)+'</p><div class="seo-card-bottom"><strong>'+e(Number(x.price).toFixed(2).replace('.',',')+' zł')+'</strong><a class="add seo-card-add" data-seo-add="'+e(x.id)+'" href="'+e(ordinary.href)+'" aria-label="Dodaj '+e(x.name)+' do koszyka"><svg class="bag-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span>Do koszyka</span></a></div></article>'};
    section.innerHTML='<h2>'+heading+'</h2><div class="seo-grid seo-related-grid">'+recs.map(card).join('')+'</div>';detail.after(section);
   }
  }
 }
 // Only add directly when the live catalog confirms product availability.
 // Before this check (or if offline), the link opens the ordinary product dialog.
 if(!r.remote)return;
 let timer;
 function notify(message){const el=document.querySelector('.seo-cart-toast');if(!el)return;el.textContent=message;el.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('visible'),1800)}
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-seo-add]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const p=product(a.dataset.seoAdd);
  if(!p||!p.available){e.preventDefault();notify('Produkt niedostępny');return}
  const cart=readCart(),n=Object.hasOwn(cart,p.id)&&Number.isSafeInteger(cart[p.id])&&cart[p.id]>0?cart[p.id]:0;
  Object.defineProperty(cart,p.id,{value:n+1,writable:true,enumerable:true,configurable:true});
  try{localStorage.setItem(key,JSON.stringify(cart))}catch{return}
  e.preventDefault();count();notify('Dodano do koszyka');
 });
})().catch(err=>console.warn('SEO live check:',err.message));

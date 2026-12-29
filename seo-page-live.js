/* Shared browser cart, with published-catalog validation and stale-page protection. */
(async()=>{
 // Keep the selected palette on pages emitted by earlier generator deployments.
 document.documentElement.dataset.theme='amethyst';
 try{localStorage.setItem('rolloni-theme','amethyst')}catch{}
 const b=document.body,kind=b.dataset.seoKind,id=b.dataset.seoId;
 const root=new URL('.',document.currentScript?.src||document.querySelector('script[src*="seo-page-live.js"]').src);
 // Older published HTML may still contain the original placeholder glyph.
 for(const node of document.querySelectorAll('.bag-icon,.seo-cart-link span[aria-hidden="true"]'))if(node.textContent.trim()==='▱')node.outerHTML='<svg class="bag-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>';
 const themeSheet=[...document.querySelectorAll('link[rel="stylesheet"]')].find(x=>new URL(x.href).pathname.endsWith('/style.css'));
 if(themeSheet&&themeSheet.href!==new URL('style.css?v=41',root).href)themeSheet.href=new URL('style.css?v=41',root).href;
 const key='atelier-cart',readCart=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}};
 let renderControls=()=>{};
 const count=()=>{const n=Object.values(readCart()).reduce((a,v)=>a+(Number.isInteger(v)&&v>0?v:0),0);document.querySelectorAll('[data-seo-cart-count]').forEach(x=>x.textContent=n);renderControls()};
 count();window.addEventListener('storage',e=>{if(e.key===key||e.key===null)count()});window.addEventListener('pageshow',count);
 const [r,manifest]=await Promise.all([RolloniContent.published(),fetch(new URL('seo-manifest.json',root),{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null)]);
 // Public SEO pages use the same current logo. Compatible with older cached catalog scripts.
 if(RolloniContent.applyLogo)RolloniContent.applyLogo(r.content.settings);
 else for(const img of document.querySelectorAll('.seo-brand img')){
   const logo=r.content.settings.logo;img.alt=r.content.settings.brand;
   if(logo){const url=new URL(logo,root).href;if(img.src!==url)img.src=url}else img.removeAttribute('src');
 }
 // Support pages emitted by previously deployed SEO generators.
 if(!window.RolloniI18n){
  const loadScript=name=>new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=new URL(name,root).href;script.onload=resolve;script.onerror=reject;document.head.append(script)});
  try{await loadScript('i18n-dictionary.js?v=12');await loadScript('i18n.js?v=3');
    if(!themeSheet){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('style.css?v=41',root).href;document.head.insertBefore(css,document.querySelector('link[href*="seo-pages.css"]'));}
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
 const label=v=>window.RolloniI18n?.t(v)||v;
 const quantityFor=(cart,pid)=>Object.hasOwn(cart,pid)&&Number.isSafeInteger(cart[pid])&&cart[pid]>0?cart[pid]:0;
 for(const a of document.querySelectorAll('a[data-seo-add]')){
  const p=product(a.dataset.seoAdd);if(!p?.available)continue;
  const control=document.createElement('div');control.className='card-cart-control';control.dataset.seoCart=p.id;
  a.before(control);control.append(a);
  const step=document.createElement('div');step.className='card-quantity';step.hidden=true;step.setAttribute('role','group');step.setAttribute('aria-label',label('W koszyku'));
  for(const delta of [-1,0,1]){
   const node=document.createElement(delta?'button':'span');
   if(delta){node.type='button';node.dataset.seoQty=p.id;node.dataset.delta=delta;node.textContent=delta<0?'−':'+';node.setAttribute('aria-label',label(delta<0?'Zmniejsz ilość':'Zwiększ ilość'))}
   else{node.className='card-quantity-value';node.textContent='0';node.setAttribute('aria-live','polite')}
   step.append(node);
  }
  control.append(step);
  const photo=a.closest('.seo-card')?.querySelector('.seo-photo');
  if(photo){
   const wrap=document.createElement('span');wrap.className='seo-photo-wrap';photo.before(wrap);wrap.append(photo);
   const overlay=document.createElement('span');overlay.className='cart-photo-overlay';overlay.hidden=true;overlay.setAttribute('aria-hidden','true');
   const badge=document.createElement('span');badge.className='cart-photo-count';badge.textContent='0';overlay.append(badge);wrap.append(overlay);
  }
 }
 const orderButton=kind==='product'?document.querySelector('.seo-order .seo-button'):null;
 let orderStatus;if(orderButton){orderStatus=document.createElement('small');orderStatus.className='seo-cart-status';orderStatus.hidden=true;orderButton.append(orderStatus)}
 renderControls=()=>{
  const cart=readCart();
  for(const control of document.querySelectorAll('[data-seo-cart]')){
   const n=quantityFor(cart,control.dataset.seoCart),a=control.querySelector('[data-seo-add]'),step=control.querySelector('.card-quantity'),value=step.querySelector('.card-quantity-value');
   const focus=document.activeElement,wasAdd=focus===a,wasStep=step.contains(focus);
   a.hidden=n>0;step.hidden=!n;if(value.textContent!==String(n))value.textContent=n;
   const overlay=control.closest('.seo-card')?.querySelector('.cart-photo-overlay'),badge=overlay?.querySelector('.cart-photo-count');
   if(overlay&&badge){overlay.hidden=!n;if(badge.textContent!==String(n))badge.textContent=n;badge.toggleAttribute('data-wide',n>=100)}
   if(n&&wasAdd)step.querySelector('[data-delta="1"]').focus({preventScroll:true});
   if(!n&&wasStep)a.focus({preventScroll:true});
  }
  if(orderStatus){const n=quantityFor(cart,id);orderStatus.hidden=!n;orderStatus.textContent=n?label('W koszyku')+': '+n:''}
 };
 count();
 let timer;
 function notify(message){const el=document.querySelector('.seo-cart-toast');if(!el)return;el.textContent=message;el.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('visible'),1800)}
 document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-seo-qty]'),a=e.target.closest('a[data-seo-add]');
  if((!a&&!button)||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const p=product(button?button.dataset.seoQty:a.dataset.seoAdd);
  if(!p||!p.available){e.preventDefault();notify('Produkt niedostępny');return}
  const cart=readCart(),n=quantityFor(cart,p.id),delta=button?Number(button.dataset.delta):1;
  if(delta!==1&&delta!==-1)return;
  if(n+delta<=0)delete cart[p.id];else Object.defineProperty(cart,p.id,{value:n+delta,writable:true,enumerable:true,configurable:true});
  try{localStorage.setItem(key,JSON.stringify(cart))}catch{return}
  e.preventDefault();count();if(delta>0&&!button)notify('Dodano do koszyka');
 });
})().catch(err=>console.warn('SEO live check:',err.message));

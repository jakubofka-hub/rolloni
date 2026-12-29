(async function initRolloni(){
const contentStore=window.RolloniContent, esc=contentStore.esc;
const SEO=window.RolloniSEO;
let seoManifest=null;
const manifestController=new AbortController(),manifestTimer=setTimeout(()=>manifestController.abort(),8000);
const manifestRequest=fetch('seo-manifest.json',{cache:'no-cache',signal:manifestController.signal}).then(r=>r.ok?r.json():null).then(m=>{seoManifest=m;return m}).catch(()=>null).finally(()=>clearTimeout(manifestTimer));
const previewRequested=new URLSearchParams(location.search).get('preview')==='1';
const previewSession=previewRequested?await contentStore.verifySession():null;
const preview=!!previewSession;
if(preview){try{await RolloniMedia.open(previewSession.user_id)}catch(err){console.warn('ROLLONI: preview images unavailable',err.message)}}
if(previewRequested&&!preview){const u=new URL(location.href);u.searchParams.delete('preview');history.replaceState(null,'',u)}
const draft=preview?contentStore.draft():null;
const publishedState=await contentStore.published();const cms=draft?draft.content:publishedState.content;
contentStore.applyLogo(cms.settings,src=>preview?(RolloniMedia.url(src)||src):src);
document.querySelector('.top .brand')?.setAttribute('aria-label',cms.settings.brand+', strona główna');
const I=window.RolloniI18n;I?.setCatalog(cms.settings.localeTranslations);const tr=value=>I?I.t(value):value;
window.RolloniSocial?.render(cms.settings);

const queryProduct=id=>'?'+new URLSearchParams({...preview?{preview:'1'}:{},product:id});
const liveProductPath=p=>!preview&&seoManifest?.revision===publishedState.revision&&seoManifest?.products?.[p.id]===SEO.productPath(p)?SEO.productPath(p):'';
const productHref=p=>liveProductPath(p)||queryProduct(p.id);
const categoryHref=c=>!preview&&seoManifest?.revision===publishedState.revision&&seoManifest?.categories?.[c.id]===SEO.categoryPath(c)?SEO.categoryPath(c):'#'+c.id;
const modified=e=>e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0;
if(preview){const m=document.querySelector('meta[name=robots]');if(m)m.content='noindex,nofollow'}
if(preview){let checking=false;const recheckPreview=async()=>{if(checking)return;checking=true;try{if(!await contentStore.verifySession()){const u=new URL(location.href);u.searchParams.delete('preview');location.replace(u.href)}}finally{checking=false}};window.addEventListener('focus',recheckPreview);window.addEventListener('pageshow',e=>{if(e.persisted)recheckPreview()});setInterval(recheckPreview,60000)}
const visibleCategories=cms.categories.filter(c=>c.visible), categoryIds=new Set(visibleCategories.map(c=>c.id));
const data=visibleCategories.map(c=>[c.id,c.name,cms.products.filter(p=>p.visible&&p.category===c.id).map(p=>[p.name,p.quantity,p.description,p.price,p.tile,p.id,p])]);
const productMeta=p=>[p[1],p[6].weight,p[6].energy].filter(Boolean).join(' / ');
const imageSource=src=>preview?(RolloniMedia.url(src)||src):src;
const bgStyle=src=>src?' style="background-image:url(&quot;'+esc(imageSource(src))+'&quot;)"':'';
const s=cms.settings;
document.title=tr(s.seoTitle||s.brand||'Rolloni.pl');
document.querySelector('meta[name=description]').content=s.seoDescription;
document.querySelector('.header-phone span').textContent=s.phone;
document.querySelector('.header-phone small').textContent=s.phoneNote;
document.querySelector('.header-phone').title=s.phoneNote;
document.querySelector('.footer-inner p').textContent=s.footer;
if(preview){const notice=document.createElement('a');notice.href='admin/';notice.className='cms-preview-notice';notice.textContent='PODGLĄD • Черновик виден только в этом браузере — вернуться в админку';document.body.prepend(notice)}
document.querySelector('.quick-links').innerHTML=visibleCategories.filter(c=>c.quick).map(c=>{const src=contentStore.resolveImage(s,'category',c.image);return '<button data-go="'+esc(c.id)+'" class="quick-link"><span class="photo '+(src?'category-photo':'photo-missing')+'"'+bgStyle(src)+' aria-hidden="true"></span><span>'+esc(c.quickName||c.name)+'</span></button>'}).join('');
document.querySelector('.quick-links-rail').hidden=!visibleCategories.some(c=>c.quick);
const publishedBanners=cms.banners.filter(b=>b.visible);
document.getElementById('promoTrack').innerHTML=publishedBanners.map((b,i)=>'<article class="promo p'+(i+1)+'" data-slide="'+i+'"><div class="promo-img photo '+(b.image?'cms-banner-image':'photo-missing')+'"'+bgStyle(b.image)+'></div><div class="promo-copy"><small>'+esc(b.subtitle)+'</small><h2>'+esc(tr(b.title)).replace(/\n/g,'<br>')+'</h2>'+(categoryIds.has(b.category)&&b.button?'<button data-go="'+esc(b.category)+'">'+esc(b.button)+'</button>':'')+'</div></article>').join('');
document.querySelector('.promo-carousel').hidden=!publishedBanners.length;
if(publishedBanners.length===1){document.querySelector('.promo-carousel').classList.add('single-promo');document.getElementById('promoPrev').hidden=true;document.getElementById('promoNext').hidden=true;}
const categories=document.getElementById('categories'),compactCategories=document.getElementById('compactCategories'),sections=document.getElementById('sections'),items=new Map(),pages={};let cart={};try{cart=JSON.parse(localStorage.getItem((preview?'rolloni-preview-cart':'atelier-cart'))||'{}')||{}}catch{};let drawerType='',prevFocus;
const money=x=>x.toFixed(2).replace('.',',')+' zł';
for(const [id,title,products] of data){categories.insertAdjacentHTML('beforeend',`<a href="${esc(categoryHref(visibleCategories.find(c=>c.id===id)))}" data-cat="${id}">${esc(title)}</a>`);sections.insertAdjacentHTML('beforeend',`<section class="section" id="${id}"><div class="section-heading"><h2><a class="category-page-link" href="${esc(categoryHref(visibleCategories.find(c=>c.id===id)))}">${esc(title)}</a></h2></div><div class="cards" id="cards-${id}"></div></section>`);products.forEach(p=>items.set(p[5],p));pages[id]=0}
compactCategories.innerHTML=categories.innerHTML;
const compactCategoryRail=document.getElementById('compactCategoryRail'),backToTop=document.getElementById('backToTop');
const reducedNavigationMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function setupCategoryNavigation(nav,step=null){
 const rail=nav.parentElement,prev=rail.querySelector('[data-category-scroll="-1"]'),next=rail.querySelector('[data-category-scroll="1"]');
 const update=()=>{const max=Math.max(0,nav.scrollWidth-nav.clientWidth),visible=nav.clientWidth>0;prev.disabled=!visible||nav.scrollLeft<=2;next.disabled=!visible||nav.scrollLeft>=max-2};
 const move=direction=>{nav.scrollBy({left:direction*Math.max(1,step?step():Math.floor(nav.clientWidth*.8)),behavior:reducedNavigationMotion.matches?'instant':'smooth'});update()};
 prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
 nav.addEventListener('scroll',update,{passive:true});
 nav.addEventListener('wheel',e=>{if(nav.scrollWidth>nav.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){const before=nav.scrollLeft;nav.scrollLeft+=e.deltaY;if(nav.scrollLeft!==before)e.preventDefault()}},{passive:false});
 const observer=new ResizeObserver(update);observer.observe(nav);for(const child of nav.children)observer.observe(child);
 update();return update;
}
const quickLinks=document.getElementById('quickLinks');
setupCategoryNavigation(quickLinks,()=>{
 const first=quickLinks.firstElementChild,next=first?.nextElementSibling;
 return first&&next?next.getBoundingClientRect().left-first.getBoundingClientRect().left:quickLinks.clientWidth;
});
const updateCategoryArrows=[setupCategoryNavigation(categories),setupCategoryNavigation(compactCategories)];
backToTop.addEventListener('click',e=>{if(e.detail===0)document.querySelector('.top .brand')?.focus({preventScroll:true});window.scrollTo({top:0,behavior:reducedNavigationMotion.matches?'instant':'smooth'})});
const favoritesKey=preview?'rolloni-preview-favorites':'atelier-favorites';
function readFavorites(){try{const saved=JSON.parse(localStorage.getItem(favoritesKey)||'[]');return Array.isArray(saved)?[...new Set(saved.filter(k=>items.has(k)))]:[]}catch{return []}}
let favorites=readFavorites();
function productImage(p){return contentStore.resolveImage(cms.settings,p[6].category==='extras'?'addon':'product',p[6].image)}
function productPhotoClass(key,p){return productImage(p)?'photo cutout cms-image'+(p[6].image?'':' default-photo'):'photo photo-missing'}
function photoMarkup(key,p,label=false){return '<div class="'+productPhotoClass(key,p)+'"'+(label?' role="img" aria-label="'+esc(p[0])+'"':'')+bgStyle(productImage(p))+'></div>'}
function cardPhotoMarkup(key,p){const n=cartCountFor(p);return '<div class="product-photo">'+photoMarkup(key,p,true)+'<span class="cart-photo-overlay" aria-hidden="true"'+(n?'':' hidden')+'><span class="cart-photo-count"'+(n>=100?' data-wide':'')+'>'+n+'</span></span>'+(p[6].newProduct?'<span class="product-tag">Nowość</span>':'')+'</div>'}
function unavailable(p){return !p[6].available}
function cartCountFor(p){const n=cart[p[5]];return !unavailable(p)&&Number.isSafeInteger(n)&&n>0?n:0}
function renderCardCart(p){const key=p[5],n=cartCountFor(p);return `<div class="card-cart-control" data-card-cart="${key}"><button type="button" class="add" data-add="${key}" ${n>0?'hidden':''} ${unavailable(p)?'disabled':''} aria-label="Dodaj ${esc(p[0])} do koszyka"><svg class="bag-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span class="add-label">${unavailable(p)?'Niedostępne':'Do koszyka'}</span></button><div class="card-quantity" ${n>0?'':'hidden'} role="group" aria-label="W koszyku"><button type="button" data-qty="${key}" data-delta="-1" aria-label="Zmniejsz ilość">−</button><span class="card-quantity-value" aria-live="polite">${n}</span><button type="button" data-qty="${key}" data-delta="1" aria-label="Zwiększ ilość">+</button></div></div>`}
function updateCardControls(){
 for(const control of document.querySelectorAll('[data-card-cart]')){
  const p=items.get(control.dataset.cardCart);if(!p)continue;
  const n=cartCountFor(p),add=control.querySelector('[data-add]'),quantity=control.querySelector('.card-quantity'),value=quantity.querySelector('.card-quantity-value');
  const focus=document.activeElement,wasAdd=focus===add,wasQuantity=quantity.contains(focus);
  add.hidden=n>0;quantity.hidden=n===0;if(value.textContent!==String(n))value.textContent=n;
  const overlay=control.closest('.product')?.querySelector('.cart-photo-overlay'),badge=overlay?.querySelector('.cart-photo-count');
  if(overlay&&badge){overlay.hidden=n===0;if(badge.textContent!==String(n))badge.textContent=n;badge.toggleAttribute('data-wide',n>=100)}
  if(n>0&&wasAdd)quantity.querySelector('[data-delta="1"]').focus({preventScroll:true});
  if(n===0&&wasQuantity&&!add.disabled)add.focus({preventScroll:true});
 }
 if(document.getElementById('productDialog').open)updateDetailCartStatus();
}
function renderProductCard(p){const key=p[5],fav=favorites.includes(key),meta=productMeta(p);return `<article class="product" data-product="${key}">${cardPhotoMarkup(key,p)}<div class="product-body"><h3><a href="${esc(productHref(p[6]))}" class="product-title" data-open-product="${key}" aria-label="Szczegóły: ${esc(p[0])}">${esc(p[0])}</a></h3><p class="weight">${esc(meta)}</p><p class="card-description">${esc(p[2])}</p><div class="product-bottom"><span class="price">${p[3].toLocaleString('pl-PL',{maximumFractionDigits:2})} <small>zł</small></span><div class="product-actions"><button class="favorite ${fav?'selected':''}" data-favorite="${key}" aria-label="Ulubione: ${esc(p[0])}" aria-pressed="${fav}">${fav?'♥':'♡'}</button>${renderCardCart(p)}</div></div></div></article>`}
function renderSection(id){const [,title,products]=data.find(x=>x[0]===id);document.querySelector('#cards-'+id).innerHTML=products.map(renderProductCard).join('')}
data.forEach(x=>renderSection(x[0]));
function updateCart(){for(const k of Object.keys(cart))if(!items.has(k)||unavailable(items.get(k))||!Number.isInteger(cart[k])||cart[k]<1)delete cart[k];localStorage.setItem((preview?'rolloni-preview-cart':'atelier-cart'),JSON.stringify(cart));document.getElementById('cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);updateCardControls();if(drawerType==='cart')renderCart()}
const overlay=document.getElementById('overlay'),drawer=document.getElementById('drawer'),body=document.getElementById('drawerBody'),title=document.getElementById('drawerTitle');
const siteShell=document.getElementById('siteShell'),narrowDrawer=()=>window.matchMedia('(max-width: 860px)').matches;
function syncDrawerMode(){const open=!drawer.hidden,modal=open&&narrowDrawer();overlay.hidden=!modal;siteShell.inert=modal;drawer.setAttribute('aria-modal',String(modal));document.body.style.overflow=modal?'hidden':'';}
function openDrawer(type){if(!drawer.hidden&&drawerType===type){closeDrawer();return}if(drawer.hidden)prevFocus=document.activeElement;const left=type==='menu'||(!drawer.hidden&&drawer.dataset.side==='left'&&['info','points'].includes(type));const side=left?'left':'right';if(drawer.dataset.side!==side){drawer.style.transition='none';drawer.dataset.side=side;void drawer.offsetWidth;drawer.style.removeProperty('transition');void drawer.offsetWidth}document.body.classList.toggle('drawer-left',left);drawerType=type;drawer.hidden=false;drawer.inert=false;drawer.setAttribute('aria-hidden','false');document.body.classList.add('drawer-open');syncDrawerMode();if(type==='cart')renderCart();if(type==='account')renderAccount();if(type==='points')renderPoints();if(type==='info')renderInfo(infoType);if(type==='menu'){title.textContent='Menu';body.innerHTML=data.map(x=>`<button class="drawer-link" data-go="${x[0]}">${esc(x[1])}</button>`).join('')+'<hr><button class="drawer-link" data-points="true">Program lojalnościowy</button><button class="drawer-link" data-info="delivery">Dostawa i odbiór</button><button class="drawer-link" data-info="offers">Promocje</button><button class="drawer-link" data-info="about">O nas</button>'}document.getElementById('closeDrawer').focus({preventScroll:true})}
function closeDrawer(){if(drawer.hidden)return;drawer.hidden=true;drawer.inert=true;drawer.setAttribute('aria-hidden','true');drawerType='';document.body.classList.remove('drawer-open','drawer-left');syncDrawerMode();if(prevFocus instanceof HTMLElement&&prevFocus.getClientRects().length)prevFocus.focus({preventScroll:true});else document.getElementById('cartBtn').focus({preventScroll:true});prevFocus=null}
window.addEventListener('resize',()=>{if(!drawer.hidden)syncDrawerMode()});
function renderCart(){title.textContent='Koszyk';let total=0;let html='';for(const [key,n] of Object.entries(cart)){const p=items.get(key);total+=p[3]*n;html+=`<div class="cart-line">${photoMarkup(key,p)}<div><h3>${esc(p[0])}</h3><div class="cart-details"><div class="quantity"><button aria-label="Zmniejsz ilość" data-qty="${key}" data-delta="-1">−</button><span>${n}</span><button aria-label="Zwiększ ilość" data-qty="${key}" data-delta="1">+</button></div><b>${money(p[3]*n)}</b></div></div></div>`}const q=currentDeliveryQuote();body.innerHTML=html?`<div class="checkout-fulfillment"><div><b>${checkoutMode==='delivery'?'Dostawa':'Odbiór osobisty'}</b><br><span>${esc(fulfillmentSummary())}</span></div><button type="button" data-open-fulfillment>Zmień</button></div>`+html+`<div class="checkout-zone-summary">${esc(quoteSummary(q))}${quoteMessage(q)?'<p class="muted">'+esc(quoteMessage(q))+'</p>':''}</div><div class="total"><span>Dostawa</span><span>${q.fee==null?'—':money(q.fee)}</span></div><div class="total"><span>Razem</span><span>${q.fee==null?money(total)+' + dostawa':money(total+q.fee)}</span></div><button class="full" id="checkout">Przejdź do zamówienia</button><p class="muted">Prototyp: nie wysyła zamówień ani nie pobiera płatności.</p>`:'<p>Twój koszyk jest pusty.</p><button class="full" id="continue">Wróć do menu</button>'}
let toastTimer;function toast(message){const all=[document.getElementById('toast'),document.getElementById('searchDialog')?.open?document.getElementById('searchToast'):null].filter(Boolean);for(const t of all){t.textContent=message;t.classList.add('visible')}clearTimeout(toastTimer);toastTimer=setTimeout(()=>all.forEach(t=>t.classList.remove('visible')),1600)}
function activate(id){for(const nav of [categories,compactCategories]){nav.querySelectorAll('a').forEach(a=>{const active=a.dataset.cat===id;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}const selected=compactCategories.querySelector('.active');if(selected&&document.body.classList.contains('compact-header')){const r=selected.getBoundingClientRect(),n=compactCategories.getBoundingClientRect();if(r.left<n.left)compactCategories.scrollLeft-=n.left-r.left+8;else if(r.right>n.right)compactCategories.scrollLeft+=r.right-n.right+8}}
function go(id){if(isFavoritesPage())navigateFavorites(false,{scroll:false});if(drawerType!=='cart'||narrowDrawer())closeDrawer();activate(id);document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}
document.addEventListener('click',e=>{const b=e.target.closest('button,a[data-cat]');if(!b)return;if(b.dataset.cat){if(modified(e))return;e.preventDefault();go(b.dataset.cat);return}if(b.dataset.page){pages[b.dataset.page]+=Number(b.dataset.direction);renderSection(b.dataset.page)}if(b.dataset.favorite)toggleFavorite(b.dataset.favorite);if(b.dataset.add&&items.has(b.dataset.add)&&!unavailable(items.get(b.dataset.add))){cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;updateCart();toast('Dodano do koszyka')}if(b.dataset.qty&&items.has(b.dataset.qty)&&!unavailable(items.get(b.dataset.qty))){const delta=Number(b.dataset.delta),n=cartCountFor(items.get(b.dataset.qty));if(delta===1||delta===-1){cart[b.dataset.qty]=Math.max(0,n+delta);updateCart()}}if(b.dataset.go)go(b.dataset.go);if(b.id==='cartBtn')openDrawer('cart');if(b.id==='accountBtn')openDrawer('account');if(b.id==='menuBtn')openDrawer('menu');if(['closeDrawer','continue'].includes(b.id))closeDrawer();if(b.id==='checkout')renderCheckout();if(b.id==='backCart'){drawerType='cart';renderCart()}});overlay.addEventListener('click',closeDrawer);document.addEventListener('keydown',e=>{if(document.getElementById('productDialog').open||document.getElementById('fulfillmentDialog')?.open)return;if(e.key==='Escape'&&!drawer.hidden)closeDrawer();if(e.key==='Tab'&&!drawer.hidden&&narrowDrawer()){const fs=[...drawer.querySelectorAll('button:not(:disabled),a,input,select,textarea')].filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===fs[0]){e.preventDefault();fs.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===fs.at(-1)){e.preventDefault();fs[0]?.focus()}}});
let scheduled=false;
const originalCatbar=document.querySelector('.catbar'),header=document.querySelector('.sticky');
function refreshHeader(){
 const style=getComputedStyle(header),normalHeight=parseFloat(style.getPropertyValue('--utility-height'))+parseFloat(style.getPropertyValue('--normal-main-height')),compact=!isFavoritesPage()&&originalCatbar.getBoundingClientRect().top<=normalHeight+1;
 const wasCompact=document.body.classList.contains('compact-header');
 document.body.classList.toggle('compact-header',compact);const h=header.getBoundingClientRect().height;
 compactCategoryRail.inert=!compact;compactCategoryRail.setAttribute('aria-hidden',String(!compact));
 originalCatbar.inert=compact;originalCatbar.setAttribute('aria-hidden',String(compact));
 if(compact&&!wasCompact)compactCategories.scrollLeft=categories.scrollLeft;
 else if(!compact&&wasCompact)categories.scrollLeft=compactCategories.scrollLeft;
 const compactHeight=parseFloat(getComputedStyle(header).getPropertyValue('--compact-main-height'));
 if(Number.isFinite(compactHeight))document.documentElement.style.setProperty('--sticky-height',compactHeight+'px');
 backToTop.style.setProperty('--back-to-top-offset',Math.round(h+20)+'px');
 backToTop.hidden=window.scrollY<240;updateCategoryArrows.forEach(update=>update());
 if(isFavoritesPage()||sections.hidden)return;
 let active='';for(const [id] of data){if(document.getElementById(id).getBoundingClientRect().top<=h+44)active=id}activate(active);
}
function scheduleHeader(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;refreshHeader()})}
window.addEventListener('scroll',scheduleHeader,{passive:true});window.addEventListener('resize',scheduleHeader);
new ResizeObserver(scheduleHeader).observe(siteShell);
refreshHeader();updateCart();

/* Continuous promotional carousel: one slide every five seconds. */
(()=>{
 const track=document.getElementById('promoTrack'), viewport=document.getElementById('promoViewport'), dots=document.getElementById('promoDots');
 const slides=[...track.children], count=slides.length;
 if(!count)return;
 const originals=slides.map(s=>s.cloneNode(true));
 track.prepend(...originals.map(s=>s.cloneNode(true)));
 track.append(...originals.map(s=>s.cloneNode(true)));
 const all=[...track.children];
 const mod=n=>(n%count+count)%count;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const mobile=()=>window.innerWidth<=720||count===1;
 let current=0,position=count,timer,settleTimer,dragStart=null;
 const dotButtons=slides.map((_,i)=>{
   const dot=document.createElement('button');
   dot.className='promo-dot';dot.type='button';
   dot.setAttribute('aria-label','Przejdź do slajdu '+(i+1));
   dot.onclick=()=>{let delta=i-current;if(delta>count/2)delta-=count;if(delta<-count/2)delta+=count;move(delta);auto()};
   dots.append(dot);return dot;
 });
 const stride=()=>all.length>1?all[1].getBoundingClientRect().left-all[0].getBoundingClientRect().left:all[0].getBoundingClientRect().width;
 function update(){
   const visible=mobile()?1:Math.min(count,2);
   all.forEach((s,i)=>{const active=i>=position&&i<position+visible;s.setAttribute('aria-hidden',String(!active));s.inert=!active;s.querySelectorAll('button').forEach(b=>b.tabIndex=active?0:-1)});
   dotButtons.forEach((dot,i)=>dot.setAttribute('aria-current',String(i===current)));
 }
 function place(animate){
   track.classList.toggle('no-motion',!animate||reduced.matches);
   track.style.setProperty('--promo-offset',(-position*stride())+'px');
   update();
 }
 function settle(){
   clearTimeout(settleTimer);settleTimer=undefined;
   position=count+current;place(false);
   // Commit the invisible loop reset before a new animated movement.
   void track.offsetWidth;
 }
 function move(delta){
   if(!delta)return;
   if(settleTimer)settle();
   current=mod(current+delta);
   position+=delta;
   place(true);
   settleTimer=setTimeout(settle,reduced.matches?0:600);
 }
 function auto(){clearInterval(timer);if(!document.hidden&&count>1)timer=setInterval(()=>move(1),5000)}
 document.getElementById('promoPrev').onclick=()=>{move(-1);auto()};
 document.getElementById('promoNext').onclick=()=>{move(1);auto()};
 viewport.addEventListener('pointerdown',e=>{dragStart={x:e.clientX,y:e.clientY}});
 viewport.addEventListener('pointercancel',()=>{dragStart=null});
 viewport.addEventListener('pointerup',e=>{if(!dragStart)return;const x=e.clientX-dragStart.x,y=e.clientY-dragStart.y;dragStart=null;if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)){move(x<0?1:-1);auto()}});
 window.addEventListener('resize',settle);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(settle).observe(viewport);
 document.addEventListener('visibilitychange',auto);
 settle();auto();
})();
/* Product details. Recipe and nutrition data are sample content only. */
const productDialog=document.getElementById('productDialog'),detailScroll=document.getElementById('detailScroll');
let detailKey=null,detailCount=1,detailReturn=null,detailKeyboard=false,previousOverflow='';
const detailExtraQuantities=new Map();
function toggleFavorite(key){
 if(!items.has(key))return;
 const active=!favorites.includes(key);
 favorites=active?[...favorites,key]:favorites.filter(x=>x!==key);
 try{localStorage.setItem(favoritesKey,JSON.stringify(favorites))}catch{}
 syncFavoriteUI();
}
function paintFavorite(b,active){b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));b.textContent=active?'♥':'♡'}
// Generic ingredient photographs are matched only to ingredients with known names.
// An unrecognised ingredient is shown as text, never with an unrelated photograph.
const ingredientPhotos=new Map(Object.entries({
 'ryz':0,'nori':1,'losos':2,'krewetka':3,'krewetki':3,'awokado':4,'serek kremowy':5,'serek philadelphia':5,'ser philadelphia':5,'ogorek':6,'tunczyk':7,'sos sojowy':8,'marynowany imbir':9,'imbir':9,'wasabi':10,'edamame':11,'sezam':12,'wodorosty wakame':13,'wakame':13,'kurczak':14,'surimi':15
}));
function ingredientArt(name){const normalized=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').trim(),i=ingredientPhotos.get(normalized);
 return i===undefined?'':'<span class="ingredient-art" aria-hidden="true" style="--sprite-x:'+((i%4)*100/3)+'%;--sprite-y:'+(Math.floor(i/4)*100/3)+'%"></span>';
}
function detailRail(id,body){
 return '<div class="detail-rail"><button class="rail-arrow rail-prev" type="button" aria-label="Przewiń w lewo" aria-controls="'+id+'" hidden>‹</button><div class="rail-items" id="'+id+'" tabindex="0">'+body+'</div><button class="rail-arrow rail-next" type="button" aria-label="Przewiń w prawo" aria-controls="'+id+'" hidden>›</button></div>';
}
function setupDetailRails(){
 detailScroll.querySelectorAll('.detail-rail').forEach(rail=>{
  const track=rail.querySelector('.rail-items'),prev=rail.querySelector('.rail-prev'),next=rail.querySelector('.rail-next');
  const update=()=>{const max=track.scrollWidth-track.clientWidth,overflow=max>2;prev.hidden=!overflow;next.hidden=!overflow;prev.disabled=track.scrollLeft<=2;next.disabled=track.scrollLeft>=max-2};
  const step=()=>{const first=track.firstElementChild,second=first?.nextElementSibling;return first&&second?second.offsetLeft-first.offsetLeft:track.clientWidth};
  prev.onclick=()=>track.scrollBy({left:-step(),behavior:'smooth'});
  next.onclick=()=>track.scrollBy({left:step(),behavior:'smooth'});
  track.addEventListener('scroll',update,{passive:true});rail.updateArrows=update;update();
 });
}
window.addEventListener('resize',()=>{if(productDialog.open)detailScroll.querySelectorAll('.detail-rail').forEach(rail=>rail.updateArrows?.())});
function renderDetailSections(p){
 const m=p[6],ingredients=contentStore.splitList(m.ingredients),allergens=contentStore.splitList(m.allergens),ingredientCatalog=contentStore.catalog(cms,'ingredients');
 document.getElementById('detailIngredients').innerHTML=ingredients.length?detailRail('ingredientRail',ingredients.map(name=>{const own=ingredientCatalog.find(x=>contentStore.nameKey(x.name)===contentStore.nameKey(name))?.image,photo=contentStore.resolveImage(cms.settings,'ingredient',own);const art=photo?'<span class="ingredient-art ingredient-custom"'+bgStyle(photo)+'></span>':ingredientArt(name);return '<div class="ingredient-card'+(art?'':' ingredient-text-only')+'">'+art+'<span>'+esc(name)+'</span></div>'}).join('')):'<p class="detail-missing">Nie podano składu.</p>';
 const rawEnergy=m.energy||'',energyMatch=rawEnergy.match(/(\d+(?:[.,]\d+)?)\s*kcal/i),basis=rawEnergy.match(/100\s*(ml|g)\b/i),energy=energyMatch?energyMatch[1]+' kcal':rawEnergy||'—';
 const entries=[['Kalorie',energy],['Białko',m.protein||'—'],['Tłuszcz',m.fat||'—'],['Węglowodany',m.carbs||'—']];
 document.getElementById('detailNutrition').innerHTML=(basis?'<p class="nutrition-head">Na 100 '+esc(basis[1])+' produktu</p>':'')+'<dl class="nutrition-tiles">'+entries.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
 document.getElementById('detailAllergensTitle').textContent=allergens.length&&!m.verified?'Możliwe alergeny':'Alergeny';
 const allergenCatalog=new Map(contentStore.catalog(cms,'allergens').map(x=>[contentStore.nameKey(x.name),x.image]));
 const allergenBlock=document.getElementById('detailAllergens');
 allergenBlock.innerHTML=allergens.length?'<div class="allergen-list">'+allergens.map(name=>{const src=allergenCatalog.get(contentStore.nameKey(name));return '<span class="allergen-chip">'+(src?'<img class="allergen-icon" src="'+esc(imageSource(src))+'" alt="" width="20" height="20">':'')+'<span>'+esc(name)+'</span></span>'}).join('')+'</div>':'<p class="detail-missing">Brak danych o alergenach.</p>';
 allergenBlock.querySelectorAll('.allergen-icon').forEach(img=>{const hide=()=>{img.hidden=true};img.addEventListener('error',hide,{once:true});if(img.complete&&!img.naturalWidth)hide()});
}
function refreshDetailQty(){const p=items.get(detailKey);document.getElementById('detailQty').textContent=detailCount;document.getElementById('detailMinus').disabled=detailCount<=1;document.getElementById('detailPlus').disabled=detailCount>=99;document.getElementById('detailTotal').textContent=money(p[3]*detailCount+extraCost())}
function updateDetailCartStatus(){
 const p=items.get(detailKey);if(!p)return;
 const n=cartCountFor(p),status=document.getElementById('detailCartStatus');
 document.getElementById('detailAddLabel').textContent=unavailable(p)?'Niedostępne':n?'Dodaj więcej':'Do koszyka';
 status.hidden=!n;status.textContent=n?tr('W koszyku')+': '+n:'';
}
function openProduct(key,trigger,keyboard=false){
 const p=items.get(key);if(!p||productDialog.open)return;
 detailKey=key;detailCount=1;detailExtraQuantities.clear();detailReturn=trigger||document.activeElement;detailKeyboard=keyboard;
 const sample=[p[6].weight,p[6].energy];
 document.getElementById('productDialogTitle').textContent=p[0];
 document.getElementById('detailMeta').textContent=[p[1],...sample].filter(Boolean).join(' / ');
 const pageLink=document.getElementById('detailPageLink'),share=document.getElementById('detailShare'),path=liveProductPath(p[6]);pageLink.hidden=!path;pageLink.href=path||'#';share.hidden=preview;share.dataset.url=new URL(productHref(p[6]),location.href).href;
 if(!preview){const u=new URL(location.href);u.searchParams.set('product',key);history.replaceState(null,'',u)}

 const img=document.getElementById('detailPhoto');img.className=productPhotoClass(key,p);const src=productImage(p);img.style.backgroundImage=src?'url('+JSON.stringify(imageSource(src))+')':'';img.setAttribute('aria-label',p[0]);document.getElementById('detailAdd').disabled=unavailable(p);updateDetailCartStatus();
 paintFavorite(document.getElementById('detailFavorite'),favorites.includes(key));
 renderDetailSections(p);renderDetailExtras();refreshDetailQty();
 previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';productDialog.showModal();detailScroll.scrollTop=0;setupDetailRails();document.getElementById('detailClose').focus({preventScroll:true});
}
function handleProductClick(e){const card=e.target.closest('[data-product]');if(!card||e.target.closest('[data-add],[data-favorite],.card-cart-control')||modified(e))return;const link=e.target.closest('[data-open-product]');if(link)e.preventDefault();openProduct(card.dataset.product,card.querySelector('.product-title'),e.detail===0)}
sections.addEventListener('click',handleProductClick);
document.getElementById('detailShare').addEventListener('click',async e=>{const url=e.currentTarget.dataset.url;if(!url)return;try{if(navigator.share){await navigator.share({title:items.get(detailKey)?.[0]||'ROLLONI',url});return}await navigator.clipboard.writeText(url);toast('Skopiowano link')}catch(err){if(err.name!=='AbortError')window.prompt(tr('Skopiuj link'),url)}});
document.getElementById('detailClose').addEventListener('click',()=>productDialog.close());
productDialog.addEventListener('click',e=>{if(e.target===productDialog){const r=productDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)productDialog.close()}});
productDialog.addEventListener('close',()=>{document.body.style.overflow=previousOverflow;if(detailReturn?.isConnected)detailReturn.focus({preventScroll:true});else if(isFavoritesPage())document.getElementById('favoritesTitle').focus({preventScroll:true});if(!detailKeyboard&&document.activeElement===detailReturn)detailReturn.blur();if(!preview){const u=new URL(location.href);u.searchParams.delete('product');history.replaceState(null,'',u)}detailKey=null});
document.getElementById('detailMinus').addEventListener('click',()=>{if(detailCount>1){detailCount--;refreshDetailQty()}});
document.getElementById('detailPlus').addEventListener('click',()=>{if(detailCount<99){detailCount++;refreshDetailQty()}});
document.getElementById('detailFavorite').addEventListener('click',()=>toggleFavorite(detailKey));
document.getElementById('detailAdd').addEventListener('click',()=>{if(!detailKey||unavailable(items.get(detailKey)))return;cart[detailKey]=(cart[detailKey]||0)+detailCount;for(const [id,count] of detailExtraQuantities){if(count>0&&items.has(id)&&!unavailable(items.get(id)))cart[id]=(cart[id]||0)+count}updateCart();productDialog.close();toast('Dodano do koszyka')});

/* Original ordering workflow, operating locally as an explicitly labelled demo. */
const searchTrigger=document.getElementById('catalogSearch');
const searchDialog=document.getElementById('searchDialog'),searchInput=document.getElementById('searchQuery'),searchDialogResults=document.getElementById('searchDialogResults'),searchDialogEmpty=document.getElementById('searchDialogEmpty'),searchDialogMessage=document.getElementById('searchDialogMessage'),searchDialogScroll=document.getElementById('searchDialogScroll'),searchClear=document.getElementById('searchClear');
let searchReturn=null,searchPreviousOverflow='';
let infoType='about',demoOrder=null,checkoutMode='delivery';
const fulfillmentModeKey=preview?'rolloni-preview-fulfillment':'rolloni-fulfillment';
try{if(localStorage.getItem(fulfillmentModeKey)==='pickup')checkoutMode='pickup'}catch{}
const fulfillment=RolloniFulfillment.create({settings:s,preview,onChange:mode=>{setFulfillment(mode);if(drawerType==='cart')renderCart();if(drawerType==='checkout')updateCheckoutFulfillment()}});
function currentDeliveryQuote(){return RolloniContent.deliveryQuote(s,fulfillment.delivery().point,cartTotal(),checkoutMode)}
function quoteMessage(q){if(q.status==='unconfigured')return 'Strefy dostawy nie są jeszcze skonfigurowane (cena testowa).';if(q.status==='point')return 'Wybierz adres z wyników lub punkt na mapie.';if(q.status==='outside')return 'Adres poza strefą dostawy. Wybierz odbiór osobisty.';if(q.status==='minimum')return 'Do minimalnej kwoty zamówienia brakuje '+money(q.missing)+'.';return ''}
function quoteSummary(q){return q.zone?[q.zone.name,q.zone.minMinutes+'–'+q.zone.maxMinutes+' min',q.zone.freeFrom!=null?'Bezpłatna dostawa od '+money(q.zone.freeFrom):''].filter(Boolean).join(' · '):''}
function fulfillmentSummary(){const d=checkoutMode==='delivery'?fulfillment.displayAddress(fulfillment.delivery()):fulfillment.pickup()?.address;return d||(checkoutMode==='delivery'?'Wybierz adres dostawy':'Wybierz punkt odbioru')}
function setFulfillment(mode){checkoutMode=mode==='pickup'?'pickup':'delivery';document.querySelectorAll('.mode-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===checkoutMode)));try{localStorage.setItem(fulfillmentModeKey,checkoutMode)}catch{}}
document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>fulfillment.open(b.dataset.mode)));
document.addEventListener('click',e=>{if(e.target.closest('[data-open-fulfillment]'))fulfillment.open(checkoutMode)});setFulfillment(checkoutMode);
function normalizeText(x){return String(x??'').toLocaleLowerCase('pl').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ł/g,'l')}
const favoritesPage=document.getElementById('favoritesPage'),catalogPage=document.getElementById('catalogPage'),favoritesGrid=document.getElementById('favoritesGrid'),favoritesEmpty=document.getElementById('favoritesEmpty'),headerFavorites=document.getElementById('headerFavorites');
const defaultTitle=document.title,robotsMeta=document.querySelector('meta[name=robots]'),defaultRobots=robotsMeta?.content;
let catalogScroll=0,displayedFavorites=false;
function isFavoritesPage(){return document.documentElement.dataset.view==='favorites'}
function favoritesURL(active){const u=new URL(location.href);u.searchParams.delete('product');u.searchParams.delete('cart');if(active)u.searchParams.set('favorites','1');else u.searchParams.delete('favorites');u.hash='';return u}
headerFavorites.href=favoritesURL(true).href;
function renderFavorites(){
 const results=favorites.map(key=>items.get(key)).filter(Boolean);
 const current=document.activeElement,wasInGrid=favoritesGrid.contains(current),focusedKey=current?.dataset?.favorite;
 favoritesEmpty.hidden=results.length>0;
 favoritesGrid.hidden=results.length===0;
 favoritesGrid.innerHTML=results.map(renderProductCard).join('');
 if(wasInGrid){const next=[...favoritesGrid.querySelectorAll('[data-favorite]')].find(x=>x.dataset.favorite===focusedKey)||favoritesGrid.querySelector('[data-favorite]')||document.getElementById('favoritesBrowse');next?.focus({preventScroll:true})}
}
function syncFavoriteUI(){
 document.querySelectorAll('[data-favorite]').forEach(b=>paintFavorite(b,favorites.includes(b.dataset.favorite)));
 headerFavorites.classList.toggle('has-favorites',favorites.length>0);
 if(detailKey&&productDialog.open)paintFavorite(document.getElementById('detailFavorite'),favorites.includes(detailKey));
 if(isFavoritesPage())renderFavorites();
}
function showFavoriteRoute(active,{scroll=true,focus=false}={}){
 if(active&&!displayedFavorites)catalogScroll=window.scrollY;
 const changed=active!==displayedFavorites;
 if(active)document.documentElement.dataset.view='favorites';else delete document.documentElement.dataset.view;
 displayedFavorites=active;catalogPage.hidden=active;favoritesPage.hidden=!active;
 if(active){headerFavorites.setAttribute('aria-current','page');document.title=tr('Ulubione dania')+' | '+s.brand;robotsMeta?.setAttribute('content','noindex,nofollow');renderFavorites()}
 else{headerFavorites.removeAttribute('aria-current');document.title=defaultTitle;if(robotsMeta&&defaultRobots!=null)robotsMeta.content=defaultRobots}
 if(changed&&scroll)window.scrollTo({top:active?0:catalogScroll,behavior:'instant'});
 refreshHeader();
 if(active&&focus)document.getElementById('favoritesTitle').focus({preventScroll:true});
}
function navigateFavorites(active,options={}){
 if(active!==isFavoritesPage()){history.pushState(null,'',favoritesURL(active));showFavoriteRoute(active,options)}
 else if(active&&options.focus)document.getElementById('favoritesTitle').focus({preventScroll:true});
}
headerFavorites.addEventListener('click',e=>{if(modified(e))return;e.preventDefault();if(!drawer.hidden)closeDrawer();navigateFavorites(true,{focus:true})});
document.getElementById('favoritesBack').addEventListener('click',()=>navigateFavorites(false));
document.getElementById('favoritesBrowse').addEventListener('click',()=>navigateFavorites(false));
favoritesGrid.addEventListener('click',handleProductClick);
window.addEventListener('popstate',()=>{const active=new URLSearchParams(location.search).get('favorites')==='1';if(active!==displayedFavorites){if(productDialog.open)productDialog.close();showFavoriteRoute(active)}});
syncFavoriteUI();
showFavoriteRoute(new URLSearchParams(location.search).get('favorites')==='1',{scroll:false});
const searchIndex=[...items.values()].map(p=>{
 const cat=cms.categories.find(c=>c.id===p[6].category);
 const values=[p[0],p[2],p[6].ingredients,cat?.name,cat?.quickName].filter(Boolean);
 return [p,normalizeText([...values,...values.map(v=>tr(v))].join(' '))];
});
function renderDialogSearch(){
 const q=normalizeText(searchInput.value.trim()),terms=q.split(/\s+/).filter(Boolean);
 const results=terms.length?searchIndex.filter(([,haystack])=>terms.every(term=>haystack.includes(term))).map(([p])=>p):[];
 searchClear.hidden=!searchInput.value;
 searchDialogEmpty.hidden=results.length>0;
 searchDialogResults.hidden=!results.length;
 searchDialogMessage.textContent=terms.length?'Nie znaleziono dań. Spróbuj innego hasła lub wróć do menu.':'Wpisz zapytanie…';
 searchDialogResults.innerHTML=results.map(renderProductCard).join('');
 document.getElementById('searchDialogStatus').textContent=terms.length?tr('Wyniki wyszukiwania')+': '+results.length:'';
 searchDialogScroll.scrollTop=0;
}
function openSearch(trigger){
 if(searchDialog.open)return;
 searchReturn=trigger||document.activeElement;
 if(!drawer.hidden)closeDrawer();
 searchPreviousOverflow=document.body.style.overflow;
 searchInput.value='';document.getElementById('searchToast').classList.remove('visible');renderDialogSearch();document.body.style.overflow='hidden';
 searchDialog.showModal();searchInput.focus({preventScroll:true});
}
function closeSearch(){if(searchDialog.open)searchDialog.close()}
searchDialog.addEventListener('close',()=>{document.body.style.overflow=searchPreviousOverflow;searchDialogResults.replaceChildren();if(searchReturn instanceof HTMLElement)searchReturn.focus({preventScroll:true});searchReturn=null;});
searchDialog.addEventListener('cancel',event=>{event.preventDefault();closeSearch()});
searchDialog.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeSearch()}});
searchInput.addEventListener('input',renderDialogSearch);
searchInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();searchInput.blur()}});
searchClear.addEventListener('click',()=>{searchInput.value='';renderDialogSearch();searchInput.focus({preventScroll:true})});
document.getElementById('searchBack').addEventListener('click',closeSearch);
document.getElementById('searchClose').addEventListener('click',closeSearch);
searchDialogResults.addEventListener('click',handleProductClick);
document.querySelector('#searchBtn').addEventListener('click',e=>openSearch(e.currentTarget));
searchTrigger.addEventListener('click',e=>openSearch(e.currentTarget));

document.addEventListener('click',e=>{if(e.target.closest('[data-points]'))openDrawer('points');const b=e.target.closest('[data-info]');if(b){infoType=b.dataset.info;openDrawer('info')}});
function detailExtraOptions(){
 const current=items.get(detailKey)?.[6];if(!current)return [];
 const allowed=contentStore.productExtraIds(current,cms.products);
 return (data.find(d=>d[0]==='extras')?.[2]||[]).filter(p=>allowed.includes(p[5])&&!unavailable(p));
}
function renderDetailExtras(){
 const el=document.querySelector('#detailExtras');
 const extras=detailExtraOptions();
 el.hidden=!extras.length;
 if(!extras.length){el.innerHTML='';return}
 el.innerHTML='<h3>Dodatki</h3>'+detailRail('extrasRail',extras.map(p=>{
  const id=esc(p[5]),name=esc(p[0]),src=contentStore.resolveImage(cms.settings,'addon',p[6].image),picture=src?'<span class="extra-art actual-photo"'+bgStyle(src)+'></span>':ingredientArt(p[0]);
  return '<div class="extra-card" data-extra-id="'+id+'" data-count="0"><button class="extra-select" type="button" data-extra-action="select" aria-pressed="false" aria-label="Dodaj '+name+'">'+
   '<span class="extra-image">'+(picture||'<span class="extra-no-photo" aria-hidden="true"></span>')+'</span><span class="extra-name">'+name+'</span><span class="extra-portion">'+esc([p[1],p[6].weight].filter(Boolean).join(' / '))+'</span><span class="extra-price">'+money(p[3])+'</span></button>'+
   '<div class="extra-controls-slot"><button class="extra-select-hint" type="button" data-extra-action="select" aria-label="Dodaj '+name+'">+</button><div class="extra-stepper" hidden><button type="button" data-extra-action="minus" aria-label="Zmniejsz ilość: '+name+'">−</button><span class="extra-count" aria-live="polite">0</span><button type="button" data-extra-action="plus" aria-label="Zwiększ ilość: '+name+'">+</button></div></div></div>';
 }).join(''));
}
function extraCost(){let total=0;for(const [id,count] of detailExtraQuantities){const p=items.get(id);if(p&&!unavailable(p))total+=p[3]*count}return total}
function changeExtraQuantity(id,action){
 const extra=items.get(id),current=detailExtraQuantities.get(id)||0;
 if(!extra||!detailExtraOptions().some(p=>p[5]===id))return current;
 const next=action==='select'?(current||1):action==='plus'?Math.min(99,current+1):action==='minus'?Math.max(0,current-1):current;
 if(next)detailExtraQuantities.set(id,next);else detailExtraQuantities.delete(id);
 return next;
}
document.querySelector('#detailExtras').addEventListener('click',e=>{
 const button=e.target.closest('[data-extra-action]'),card=button?.closest('[data-extra-id]');
 if(!card||!detailKey)return;
 const count=changeExtraQuantity(card.dataset.extraId,button.dataset.extraAction);
 card.dataset.count=String(count);
 const select=card.querySelector('.extra-select'),stepper=card.querySelector('.extra-stepper'),hint=card.querySelector('.extra-select-hint');
 select.setAttribute('aria-pressed',String(count>0));stepper.hidden=!count;hint.hidden=!!count;
 card.querySelector('.extra-count').textContent=count;
 stepper.querySelector('[data-extra-action="plus"]').disabled=count>=99;
 if(count===0&&button.dataset.extraAction==='minus')select.focus({preventScroll:true});
 else if(count>0&&button===hint&&document.activeElement===button)stepper.querySelector('[data-extra-action="plus"]').focus({preventScroll:true});
 refreshDetailQty();
});
function cartTotal(){return Object.entries(cart).reduce((s,[k,n])=>s+(items.get(k)?.[3]||0)*n,0)}
function updateCheckoutFulfillment(){
 const form=document.querySelector('#orderForm');if(!form)return;const d=checkoutMode==='delivery',address=fulfillment.delivery(),pickup=fulfillment.pickup();form.elements.mode.value=checkoutMode;form.elements.address.value=fulfillment.displayAddress(address);document.querySelector('#checkoutModeLabel').textContent=d?'Dostawa':'Odbiór osobisty';document.querySelector('#checkoutAddressLabel').textContent=fulfillmentSummary();document.querySelector('#orderAddress').hidden=!d;document.querySelector('#pickupInfo').hidden=d;document.querySelector('#checkoutAddressDetails').textContent=fulfillment.details();document.querySelector('#checkoutPickupDetails').textContent=pickup?[pickup.city,pickup.hours].filter(Boolean).join(' · '):'';const q=currentDeliveryQuote();document.querySelector('#deliveryCost').textContent=q.fee==null?'—':money(q.fee);document.querySelector('#checkoutTotal').textContent=q.fee==null?'—':money(cartTotal()+q.fee);document.querySelector('#checkoutZoneDetails').textContent=[quoteSummary(q),quoteMessage(q)].filter(Boolean).join(' · ');form.querySelector('button[type=submit]').disabled=['outside','minimum','point'].includes(q.status)
}
function renderCheckout(){
 if(!Object.keys(cart).length)return;drawerType='checkout';title.textContent='Zamówienie';
 body.innerHTML='<div class="demo-banner">Tryb demonstracyjny · nie wysyłamy zamówień ani nie pobieramy płatności. Nie wpisuj prawdziwych danych osobowych.</div><form id="orderForm" class="order-form"><h3>Sposób odbioru</h3><input type="hidden" name="mode"><div class="checkout-fulfillment"><div><b id="checkoutModeLabel"></b><br><span id="checkoutAddressLabel"></span></div><button type="button" data-open-fulfillment>Zmień</button></div><div id="orderAddress"><input type="hidden" name="address"><p id="checkoutAddressDetails" class="checkout-address-details"></p></div><div id="pickupInfo" hidden><p id="checkoutPickupDetails" class="checkout-address-details"></p></div><p id="checkoutZoneDetails" class="checkout-address-details" role="status"></p><h3>Dane zamówienia</h3><label>Imię (testowe)<input name="name" placeholder="np. Jan Testowy" required></label><label>Telefon (testowy)<input name="phone" type="tel" placeholder="np. 000 000 000" required></label><label>Termin<select name="time"><option>Jak najszybciej</option><option>Za 60 minut</option><option>Za 90 minut</option><option>Za 120 minut</option></select></label><label>Liczba kompletów pałeczek<input name="sticks" type="number" min="0" max="20" value="1" required></label><label>Uwagi<textarea name="comment" rows="2" placeholder="Opcjonalnie"></textarea></label><h3>Płatność (symulacja)</h3><div class="order-choice"><label><input type="radio" name="payment" value="cash" checked> Gotówka</label><label><input type="radio" name="payment" value="card"> Karta / online</label></div><div class="order-summary"><p>Produkty <b>'+money(cartTotal())+'</b></p><p>Dostawa <b id="deliveryCost">'+'—'+'</b></p><p class="order-total">Razem <b id="checkoutTotal">'+'—'+'</b></p></div><button class="full" type="submit">Złóż zamówienie testowe</button><button class="secondary-btn" id="backCart" type="button">Wróć do koszyka</button></form>';
 const form=document.querySelector('#orderForm');updateCheckoutFulfillment();
 form.addEventListener('submit',e=>{e.preventDefault();if(checkoutMode==='delivery'?!fulfillment.displayAddress(fulfillment.delivery()):!fulfillment.pickup()){fulfillment.open(checkoutMode);return}const q=currentDeliveryQuote();if(['outside','point','minimum'].includes(q.status)){toast(quoteMessage(q));return}demoOrder={id:'TEST-'+Date.now().toString().slice(-6),total:cartTotal()+q.fee,lines:Object.entries(cart).map(([k,n])=>({name:items.get(k)[0],n})),mode:checkoutMode};cart={};updateCart();title.textContent='Zamówienie testowe';body.innerHTML='<div class="order-success"><span>✓</span><h3>Symulacja zakończona</h3><p>'+demoOrder.id+'</p><b>'+money(demoOrder.total)+'</b><p>To nie jest prawdziwe zamówienie. Nie wysłano zamówienia do restauracji ani nie pobrano płatności.</p><button id="continue" class="full">Wróć do menu</button></div>'});
}
function renderAccount(){title.textContent='Moje konto';body.innerHTML='<div class="demo-banner">Konto demonstracyjne. Prawdziwe logowanie i historia wymagają serwera.</div><button class="drawer-link" id="accountFavorites">♡ Ulubione ('+favorites.length+')</button><h3>Ostatnie zamówienie testowe</h3>'+(demoOrder?'<div class="account-order"><b>'+demoOrder.id+'</b><p>'+demoOrder.lines.map(l=>l.n+' × '+esc(l.name)).join('<br>')+'</p><strong>'+money(demoOrder.total)+'</strong></div>':'<p class="muted">Brak zamówień w tej sesji.</p>');document.querySelector('#accountFavorites').onclick=()=>{closeDrawer();navigateFavorites(true,{focus:true})}}
function renderPoints(){title.textContent='Program lojalnościowy';body.innerHTML='<div class="demo-banner">Program demonstracyjny · zasady i naliczanie punktów nie są jeszcze aktywne.</div><div class="points-card"><span>Twój stan punktów</span><strong>0 pkt</strong><small>Połączymy z kontem klienta w kolejnej wersji.</small></div>'}
function renderInfo(type){const content={location:['Adres restauracji',''+s.address+', '+s.city+''],delivery:['Dostawa i odbiór',''+s.delivery+''],offers:['Promocje','Aktualne propozycje znajdziesz na banerach na stronie głównej. Zasady rzeczywistych promocji zostaną dodane po zatwierdzeniu oferty.'],about:['O nas',''+s.about+'']};const [heading,copy]=content[type]||content.about;title.textContent=heading;body.innerHTML='<p>'+esc(copy)+'</p>'}

document.querySelector('header .brand').addEventListener('click',e=>{if(isFavoritesPage()){e.preventDefault();navigateFavorites(false,{scroll:false});window.scrollTo({top:0,behavior:'instant'})}});

/* The storefront uses a single permanent brand palette. */


// Keep the same cart when returning from a product/category page or another tab.
function syncSharedCart(){try{const saved=JSON.parse(localStorage.getItem(preview?'rolloni-preview-cart':'atelier-cart')||'{}');cart=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};for(const k of Object.keys(cart))if(!items.has(k)||unavailable(items.get(k))||!Number.isInteger(cart[k])||cart[k]<1)delete cart[k];document.getElementById('cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);updateCardControls();if(drawerType==='cart')renderCart()}catch{}}
window.addEventListener('storage',e=>{if(e.key===(preview?'rolloni-preview-cart':'atelier-cart')||e.key===null)syncSharedCart();if(e.key===favoritesKey||e.key===null){favorites=readFavorites();syncFavoriteUI()}});
window.addEventListener('pageshow',e=>{if(e.persisted){syncSharedCart();favorites=readFavorites();syncFavoriteUI()}});
// SEO links enhance the catalogue but must never block ordering or search.
void manifestRequest.then(m=>{
  if(!m||preview||m.revision!==publishedState.revision)return;
  for(const a of document.querySelectorAll('[data-open-product]')){const p=items.get(a.dataset.openProduct);if(p)a.href=productHref(p[6])}
  for(const c of visibleCategories){
    for(const a of [...categories.querySelectorAll('[data-cat]'),...compactCategories.querySelectorAll('[data-cat]')])if(a.dataset.cat===c.id)a.href=categoryHref(c);
    const a=document.getElementById(c.id)?.querySelector('.category-page-link');if(a)a.href=categoryHref(c);
  }
  if(productDialog.open&&detailKey&&items.has(detailKey)){
    const p=items.get(detailKey)[6],path=liveProductPath(p),link=document.getElementById('detailPageLink'),share=document.getElementById('detailShare');
    link.hidden=!path;link.href=path||'#';share.dataset.url=new URL(productHref(p),location.href).href;
  }
}).catch(err=>console.warn('SEO links:',err.message));
document.getElementById('menuLoading')?.remove();
document.getElementById('siteShell')?.removeAttribute('aria-busy');
const initialParams=new URLSearchParams(location.search),initialProduct=initialParams.get('product');if(initialProduct&&items.has(initialProduct))openProduct(initialProduct,null,false);else if(initialParams.get('cart')==='1'){const u=new URL(location.href);u.searchParams.delete('cart');history.replaceState(null,'',u);openDrawer('cart')}
})().catch(err=>{console.error(err);document.getElementById('siteShell')?.removeAttribute('aria-busy');const loading=document.getElementById('menuLoading'),message="Nie udało się załadować menu. Odśwież stronę.";if(loading){loading.classList.add('menu-load-error');loading.textContent=message;const retry=document.createElement('button');retry.type='button';retry.textContent='Odśwież';retry.onclick=()=>location.reload();loading.append(retry)}else{const p=document.createElement("p");p.className="empty-state";p.textContent=message;document.getElementById("sections")?.append(p)}});

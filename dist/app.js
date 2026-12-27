const data=[
['sets','Zestawy', [['Atelier Set','32 szt.','Łosoś, krewetka, awokado i klasyczne rolki',129,3],['Tokyo Set','24 szt.','Wybrane rolki z łososiem i tuńczykiem',99,3],['Family Set','48 szt.','Zestaw na wspólny wieczór',179,3],['Party Set','56 szt.','Duży wybór rolek i nigiri',219,3],['Mix Set','20 szt.','Klasyczne smaki sushi',89,3],['Premium Set','40 szt.','Selekcja rolek i sashimi',169,3]]],
['rolls','Rolki klasyczne',[['Philadelphia','8 szt.','Łosoś, kremowy serek, awokado',38,0],['California','8 szt.','Surimi, ogórek, sezam',32,5],['Sake Avocado','8 szt.','Łosoś, awokado, ryż',36,0],['Maguro Roll','8 szt.','Tuńczyk, ogórek, sezam',39,4],['Ebi Roll','8 szt.','Krewetki, awokado, sos',40,1],['Green Roll','8 szt.','Awokado, ogórek, sezam',27,5]]],
['tempura','Tempura',[['Ebi Tempura','8 szt.','Chrupiąca krewetka i sos spicy',42,1],['Sake Tempura','8 szt.','Łosoś, tempura, serek',40,1],['Crispy Roll','8 szt.','Warzywa w chrupiącej tempurze',34,1],['Spicy Ebi','8 szt.','Krewetka, chili, sos',43,1]]],
['baked','Rolki pieczone',[['Grill Salmon','8 szt.','Pieczony łosoś i sos unagi',44,2],['Baked Ebi','8 szt.','Krewetka i kremowy sos',43,2],['Hot California','8 szt.','Surimi i zapiekany sos',37,2]]],
['maki','Hosomaki',[['Sake Maki','6 szt.','Łosoś i ryż',21,5],['Kappa Maki','6 szt.','Świeży ogórek',16,5],['Avocado Maki','6 szt.','Dojrzałe awokado',19,5]]],
['nigiri','Nigiri i sashimi',[['Sake Nigiri','2 szt.','Łosoś na ryżu',22,4],['Maguro Nigiri','2 szt.','Tuńczyk na ryżu',25,4],['Sashimi Mix','6 szt.','Plastry świeżych ryb',49,4]]],
['starters','Przystawki',[['Gyoza z kurczakiem','6 szt.','Japońskie pierożki',26,6],['Edamame','150 g','Soja z solą morską',17,7],['Gyoza warzywne','6 szt.','Pierożki z warzywami',24,6]]],
['salads','Sałatki',[['Wakame','120 g','Sałatka z wodorostów',19,7],['Edamame Salad','150 g','Edamame i sezam',23,7],['Green Salad','150 g','Zielone warzywa i dressing',21,7]]],
['drinks','Napoje',[['Yuzu Lemonade','330 ml','Orzeźwiająca lemoniada',15,8],['Ice Tea','330 ml','Herbata na zimno',12,8],['Lemoniada cytrynowa','330 ml','Cytryna i mięta',13,8]]],
['extras','Dodatki',[['Sos sojowy','30 ml','Klasyczny dodatek do sushi',4,7],['Imbir','30 g','Marynowany imbir',4,7],['Wasabi','15 g','Pikantny dodatek',4,7]]]
];
const categories=document.getElementById('categories'),compactCategories=document.getElementById('compactCategories'),sections=document.getElementById('sections'),items=new Map(),pages={};let cart={};try{cart=JSON.parse(localStorage.getItem('atelier-cart')||'{}')||{}}catch{};let drawerType='',prevFocus;
const money=x=>x.toFixed(2).replace('.',',')+' zł';
for(const [id,title,products] of data){categories.insertAdjacentHTML('beforeend',`<a href="#${id}" data-cat="${id}">${title}</a>`);sections.insertAdjacentHTML('beforeend',`<section class="section" id="${id}"><div class="section-heading"><h2>${title}</h2></div><div class="cards" id="cards-${id}"></div></section>`);products.forEach((p,i)=>items.set(id+'-'+i,p));pages[id]=0}
compactCategories.innerHTML=categories.innerHTML;
compactCategories.addEventListener('wheel',e=>{if(compactCategories.scrollWidth>compactCategories.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){const before=compactCategories.scrollLeft;compactCategories.scrollLeft+=e.deltaY;if(compactCategories.scrollLeft!==before)e.preventDefault()}},{passive:false});
let favorites=[];try{const saved=JSON.parse(localStorage.getItem('atelier-favorites')||'[]');if(Array.isArray(saved))favorites=saved.filter(k=>items.has(k))}catch{}
const sampleDetails={sets:[['780 g','190 kcal / 100 g'],['590 g','185 kcal / 100 g'],['1180 g','195 kcal / 100 g']],rolls:[['280 g','189 kcal / 100 g'],['250 g','172 kcal / 100 g'],['270 g','181 kcal / 100 g']],tempura:[['290 g','224 kcal / 100 g'],['280 g','218 kcal / 100 g'],['260 g','202 kcal / 100 g']],baked:[['290 g','210 kcal / 100 g'],['280 g','215 kcal / 100 g'],['270 g','198 kcal / 100 g']],maki:[['120 g','165 kcal / 100 g'],['110 g','125 kcal / 100 g'],['115 g','148 kcal / 100 g']],nigiri:[['80 g','172 kcal / 100 g'],['80 g','158 kcal / 100 g'],['150 g','141 kcal / 100 g']],starters:[['150 g','203 kcal / 100 g'],['','122 kcal / 100 g'],['145 g','183 kcal / 100 g']],salads:[['','105 kcal / 100 g'],['','123 kcal / 100 g'],['','82 kcal / 100 g']],drinks:[['','42 kcal / 100 ml'],['','29 kcal / 100 ml'],['','40 kcal / 100 ml']],extras:[['','55 kcal / 100 ml'],['','64 kcal / 100 g'],['','109 kcal / 100 g']]};
const productCutouts={"nigiri-0":"nigiri-fish","nigiri-1":"nigiri-tuna","rolls-3":"roll-tuna","rolls-4":"roll-shrimp","tempura-2":"roll-crispy","rolls-2":"roll-salmon"};
function productPhotoClass(key,p){return productCutouts[key]?'photo cutout cutout-'+productCutouts[key]:'photo tile'+p[4]}
function renderSection(id){const [,title,products]=data.find(x=>x[0]===id);document.querySelector('#cards-'+id).innerHTML=products.map((p,i)=>{const index=i,key=id+'-'+index,details=sampleDetails[id]?.[index]||[],fav=favorites.includes(key),meta=[p[1],...details].filter(Boolean).join(' / ');return `<article class="product" data-product="${key}"><div class="product-photo" role="img" aria-label="${p[0]}"><div class="${productPhotoClass(key,p)}"></div></div><div class="product-body"><h3><button type="button" class="product-title" data-open-product="${key}" aria-label="Szczegóły: ${p[0]}">${p[0]}</button></h3>${id==='tempura'&&index===0?'<span class="product-tag">Nowość</span>':''}<p class="weight">${meta}</p><p class="card-description">${p[2]}</p><div class="product-bottom"><span class="price">${p[3].toLocaleString('pl-PL',{maximumFractionDigits:2})} <small>zł</small></span><div class="product-actions"><button class="favorite ${fav?'selected':''}" data-favorite="${key}" aria-label="Ulubione: ${p[0]}" aria-pressed="${fav}">${fav?'♥':'♡'}</button><button class="add" data-add="${key}" aria-label="Dodaj ${p[0]} do koszyka"><span class="bag-icon" aria-hidden="true">▱</span><span class="add-label">Do koszyka</span></button></div></div></div></article>`}).join('')}
data.forEach(x=>renderSection(x[0]));
function updateCart(){for(const k of Object.keys(cart))if(!items.has(k)||!Number.isInteger(cart[k])||cart[k]<1)delete cart[k];localStorage.setItem('atelier-cart',JSON.stringify(cart));document.getElementById('cartCount').textContent=Object.values(cart).reduce((a,b)=>a+b,0);if(drawerType==='cart')renderCart()}
const overlay=document.getElementById('overlay'),drawer=document.getElementById('drawer'),body=document.getElementById('drawerBody'),title=document.getElementById('drawerTitle');
const siteShell=document.getElementById('siteShell'),narrowDrawer=()=>window.matchMedia('(max-width: 860px)').matches;
function syncDrawerMode(){const open=!drawer.hidden,modal=open&&narrowDrawer();overlay.hidden=!modal;siteShell.inert=modal;drawer.setAttribute('aria-modal',String(modal));document.body.style.overflow=modal?'hidden':'';}
function openDrawer(type){if(!drawer.hidden&&drawerType===type){closeDrawer();return}if(drawer.hidden)prevFocus=document.activeElement;drawerType=type;drawer.hidden=false;drawer.inert=false;drawer.setAttribute('aria-hidden','false');document.body.classList.add('drawer-open');syncDrawerMode();if(type==='cart')renderCart();if(type==='account')renderAccount();if(type==='points')renderPoints();if(type==='info')renderInfo(infoType);if(type==='menu'){title.textContent='Menu';body.innerHTML=data.map(x=>`<button class="drawer-link" data-go="${x[0]}">${x[1]}</button>`).join('')+'<hr><button class="drawer-link" data-points="true">Program lojalnościowy</button><button class="drawer-link" data-info="delivery">Dostawa i odbiór</button><button class="drawer-link" data-info="offers">Promocje</button><button class="drawer-link" data-info="about">O nas</button>'}document.getElementById('closeDrawer').focus({preventScroll:true})}
function closeDrawer(){if(drawer.hidden)return;drawer.hidden=true;drawer.inert=true;drawer.setAttribute('aria-hidden','true');drawerType='';document.body.classList.remove('drawer-open');syncDrawerMode();if(prevFocus instanceof HTMLElement&&prevFocus.getClientRects().length)prevFocus.focus({preventScroll:true});else document.getElementById('cartBtn').focus({preventScroll:true});prevFocus=null}
window.addEventListener('resize',()=>{if(!drawer.hidden)syncDrawerMode()});
function renderCart(){title.textContent='Koszyk';let total=0;let html='';for(const [key,n] of Object.entries(cart)){const p=items.get(key);total+=p[3]*n;html+=`<div class="cart-line"><div class="${productPhotoClass(key,p)}"></div><div><h3>${p[0]}</h3><div class="cart-details"><div class="quantity"><button aria-label="Zmniejsz ilość" data-qty="${key}" data-delta="-1">−</button><span>${n}</span><button aria-label="Zwiększ ilość" data-qty="${key}" data-delta="1">+</button></div><b>${money(p[3]*n)}</b></div></div></div>`}body.innerHTML=html?html+`<div class="total"><span>Razem</span><span>${money(total)}</span></div><button class="full" id="checkout">Przejdź do zamówienia</button><p class="muted">Prototyp: nie wysyła zamówień ani nie pobiera płatności.</p>`:'<p>Twój koszyk jest pusty.</p><button class="full" id="continue">Wróć do menu</button>'}
let toastTimer;function toast(message){const t=document.getElementById('toast');t.textContent=message;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),1600)}
function activate(id){for(const nav of [categories,compactCategories]){nav.querySelectorAll('a').forEach(a=>{const active=a.dataset.cat===id;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}const selected=compactCategories.querySelector('.active');if(selected&&document.body.classList.contains('compact-header')){const r=selected.getBoundingClientRect(),n=compactCategories.getBoundingClientRect();if(r.left<n.left)compactCategories.scrollLeft-=n.left-r.left+8;else if(r.right>n.right)compactCategories.scrollLeft+=r.right-n.right+8}}
function go(id){resetSearch();if(drawerType!=='cart'||narrowDrawer())closeDrawer();activate(id);document.getElementById(id)?.scrollIntoView({behavior:'smooth'})}
document.addEventListener('click',e=>{const b=e.target.closest('button,a[data-cat]');if(!b)return;if(b.dataset.cat){e.preventDefault();go(b.dataset.cat);return}if(b.dataset.page){pages[b.dataset.page]+=Number(b.dataset.direction);renderSection(b.dataset.page)}if(b.dataset.favorite)toggleFavorite(b.dataset.favorite);if(b.dataset.add){cart[b.dataset.add]=(cart[b.dataset.add]||0)+1;updateCart();toast('Dodano do koszyka')}if(b.dataset.qty){cart[b.dataset.qty]+=Number(b.dataset.delta);updateCart()}if(b.dataset.go)go(b.dataset.go);if(b.id==='cartBtn')openDrawer('cart');if(b.id==='accountBtn')openDrawer('account');if(b.id==='menuBtn')openDrawer('menu');if(['closeDrawer','continue'].includes(b.id))closeDrawer();if(b.id==='checkout')renderCheckout();if(b.id==='backCart'){drawerType='cart';renderCart()}});overlay.addEventListener('click',closeDrawer);document.addEventListener('keydown',e=>{if(document.getElementById('productDialog').open)return;if(e.key==='Escape'&&!drawer.hidden)closeDrawer();if(e.key==='Tab'&&!drawer.hidden&&narrowDrawer()){const fs=[...drawer.querySelectorAll('button:not(:disabled),a,input,select,textarea')].filter(el=>el.getClientRects().length);if(e.shiftKey&&document.activeElement===fs[0]){e.preventDefault();fs.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===fs.at(-1)){e.preventDefault();fs[0]?.focus()}}});
let scheduled=false;
const originalCatbar=document.querySelector('.catbar'),header=document.querySelector('.sticky');
function refreshHeader(){
 const style=getComputedStyle(header),normalHeight=parseFloat(style.getPropertyValue('--utility-height'))+parseFloat(style.getPropertyValue('--normal-main-height')),compact=originalCatbar.getBoundingClientRect().top<=normalHeight+1;
 document.body.classList.toggle('compact-header',compact);const h=header.getBoundingClientRect().height;
 compactCategories.inert=!compact;compactCategories.setAttribute('aria-hidden',String(!compact));
 originalCatbar.inert=compact;originalCatbar.setAttribute('aria-hidden',String(compact));
 if(sections.hidden)return;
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
 const mobile=()=>window.innerWidth<=720;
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
const recipeSamples={
 sets:[
 ['Łosoś, krewetka, awokado, ryż, nori, serek kremowy','Ryby, skorupiaki, mleko, soja, sezam'],
 ['Łosoś, tuńczyk, ryż, nori, ogórek','Ryby, soja, sezam'],
 ['Łosoś, tuńczyk, krewetka, ryż, nori, awokado','Ryby, skorupiaki, soja, sezam'],
 ['Łosoś, tuńczyk, krewetka, ryż, nori','Ryby, skorupiaki, soja'],
 ['Ryż, nori, łosoś, ogórek, awokado','Ryby, soja'],
 ['Ryż, łosoś, tuńczyk, krewetka, nori','Ryby, skorupiaki, soja']],
 rolls:[
 ['Łosoś, serek kremowy, awokado, ryż, nori','Ryby, mleko'],
 ['Surimi, ogórek, sezam, ryż, nori','Ryby, sezam, jaja, soja, gluten'],
 ['Łosoś, awokado, ryż, nori','Ryby'],
 ['Tuńczyk, ogórek, sezam, ryż, nori','Ryby, sezam'],
 ['Krewetki, awokado, ryż, nori, sos','Skorupiaki, soja, jaja'],
 ['Awokado, ogórek, sezam, ryż, nori','Sezam']],
 tempura:[
 ['Krewetka, ryż, nori, ciasto tempura, sos spicy','Skorupiaki, gluten, jaja, soja'],
 ['Łosoś, ryż, nori, tempura, serek kremowy','Ryby, gluten, jaja, mleko'],
 ['Warzywa, ryż, nori, ciasto tempura','Gluten, jaja'],
 ['Krewetka, chili, ryż, nori, sos','Skorupiaki, gluten, jaja, soja']],
 baked:[
 ['Łosoś, ryż, nori, sos unagi','Ryby, soja, gluten'],
 ['Krewetka, ryż, nori, kremowy sos','Skorupiaki, mleko, jaja'],
 ['Surimi, ryż, nori, zapiekany sos','Ryby, jaja, soja, gluten']],
 maki:[['Łosoś, ryż, nori','Ryby'],['Ogórek, ryż, nori',''],['Awokado, ryż, nori','']],
 nigiri:[['Łosoś, ryż','Ryby'],['Tuńczyk, ryż','Ryby'],['Łosoś, tuńczyk','Ryby']],
 starters:[['Kurczak, ciasto pszenne, kapusta, przyprawy','Gluten, soja'],['Edamame, sól morska','Soja'],['Warzywa, ciasto pszenne, przyprawy','Gluten, soja']],
 salads:[['Wodorosty wakame, sezam, sos','Sezam, soja'],['Edamame, sezam, dressing','Soja, sezam'],['Zielone warzywa, dressing','']],
 drinks:[['Yuzu, cytryna, woda, cukier',''],['Herbata, cytryna, woda, cukier',''],['Cytryna, mięta, woda, cukier','']],
 extras:[['Sos sojowy','Soja, gluten'],['Marynowany imbir',''],['Wasabi','']]
};
const productDialog=document.getElementById('productDialog'),detailPanel=document.getElementById('detailPanel');
let detailKey=null,detailCount=1,detailTab='ingredients',detailReturn=null,previousOverflow='';
function toggleFavorite(key){
 if(!items.has(key))return;
 const active=!favorites.includes(key);
 favorites=active?[...favorites,key]:favorites.filter(x=>x!==key);
 try{localStorage.setItem('atelier-favorites',JSON.stringify(favorites))}catch{}
 document.querySelectorAll('[data-favorite]').forEach(b=>{if(b.dataset.favorite===key)paintFavorite(b,active)});
 if(detailKey===key&&productDialog.open)paintFavorite(document.getElementById('detailFavorite'),active);if(searchMode==='favorites')renderSearch();
}
function paintFavorite(b,active){b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));b.textContent=active?'♥':'♡'}
function renderDetailTab(tab){
 detailTab=tab;const [group,n]=detailKey.split('-'),p=items.get(detailKey),index=Number(n),recipe=recipeSamples[group]?.[index]||[p[2],''],sample=sampleDetails[group]?.[index]||[];
 const activeTab=document.querySelector('[data-detail-tab="'+tab+'"]');
 document.querySelectorAll('[data-detail-tab]').forEach(b=>{b.setAttribute('aria-selected',String(b===activeTab));b.tabIndex=b===activeTab?0:-1});
 detailPanel.setAttribute('aria-labelledby',activeTab.id);
 const demo='<p class="detail-disclaimer">Dane demonstracyjne — wymagają potwierdzenia na podstawie receptury.</p>';
 if(tab==='ingredients'){
  detailPanel.innerHTML='<div class="ingredient-list">'+recipe[0].split(',').map(x=>'<span class="ingredient-chip">'+x.trim()+'</span>').join('')+'</div>'+demo;
 }else if(tab==='nutrition'){
  const kcalMatch=sample[1]?.match(/^(\d+) kcal/),energy=kcalMatch?Number(kcalMatch[1]):null,basis=sample[1]?.includes('100 ml')?'100 ml':'100 g';
  detailPanel.innerHTML='<div class="nutrition-head">Na '+basis+'</div><dl class="nutrition-list"><div><dt>Wartość energetyczna</dt><dd>'+(energy===null?'—':Math.round(energy*4.184)+' kJ / '+energy+' kcal')+'</dd></div><div><dt>Białko</dt><dd>—</dd></div><div><dt>Tłuszcz</dt><dd>—</dd></div><div><dt>Węglowodany</dt><dd>—</dd></div><div><dt>Sól</dt><dd>—</dd></div></dl>'+demo;
 }else{
  detailPanel.innerHTML='<p class="allergen-intro">Potencjalne alergeny w przykładowej recepturze</p>'+(recipe[1]?'<div class="allergen-list">'+recipe[1].split(',').map(x=>'<span class="allergen-chip">'+x.trim()+'</span>').join('')+'</div>':'<p class="muted">Lista nie została jeszcze uzupełniona.</p>')+'<p class="detail-disclaimer">Informacja nie jest zweryfikowana. Nie należy traktować jej jako zapewnienia o braku alergenów. Przed zamówieniem zapytaj obsługę.</p>';
 }
}
function refreshDetailQty(){const p=items.get(detailKey);document.getElementById('detailQty').textContent=detailCount;document.getElementById('detailMinus').disabled=detailCount<=1;document.getElementById('detailPlus').disabled=detailCount>=99;document.getElementById('detailTotal').textContent=money(p[3]*detailCount+extraCost())}
function openProduct(key,trigger){
 const p=items.get(key);if(!p||productDialog.open)return;
 detailKey=key;detailCount=1;detailReturn=trigger||document.activeElement;
 const [group,index]=key.split('-'),sample=sampleDetails[group]?.[Number(index)]||[];
 document.getElementById('productDialogTitle').textContent=p[0];
 document.getElementById('detailMeta').textContent=[p[1],...sample].filter(Boolean).join(' / ');
 document.getElementById('detailPrice').textContent=money(p[3]);
 const img=document.getElementById('detailPhoto');img.className=productPhotoClass(key,p);img.setAttribute('aria-label',p[0]);
 paintFavorite(document.getElementById('detailFavorite'),favorites.includes(key));
 renderDetailTab('ingredients');renderDetailExtras();refreshDetailQty();
 previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';productDialog.showModal();document.getElementById('detailClose').focus();
}
sections.addEventListener('click',e=>{const card=e.target.closest('[data-product]');if(!card||e.target.closest('[data-add],[data-favorite]'))return;openProduct(card.dataset.product,card.querySelector('.product-title'))});
document.getElementById('detailClose').addEventListener('click',()=>productDialog.close());
productDialog.addEventListener('click',e=>{if(e.target===productDialog){const r=productDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)productDialog.close()}});
productDialog.addEventListener('close',()=>{document.body.style.overflow=previousOverflow;detailReturn?.focus({preventScroll:true});detailKey=null});
document.querySelectorAll('[data-detail-tab]').forEach(b=>b.addEventListener('click',()=>renderDetailTab(b.dataset.detailTab)));
document.querySelector('.detail-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...document.querySelectorAll('[data-detail-tab]')];let i=tabs.findIndex(t=>t.dataset.detailTab===detailTab);i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;renderDetailTab(tabs[i].dataset.detailTab);tabs[i].focus()});
document.getElementById('detailMinus').addEventListener('click',()=>{if(detailCount>1){detailCount--;refreshDetailQty()}});
document.getElementById('detailPlus').addEventListener('click',()=>{if(detailCount<99){detailCount++;refreshDetailQty()}});
document.getElementById('detailFavorite').addEventListener('click',()=>toggleFavorite(detailKey));
document.getElementById('detailAdd').addEventListener('click',()=>{if(!detailKey)return;cart[detailKey]=(cart[detailKey]||0)+detailCount;document.querySelectorAll('#detailExtras input:checked').forEach(el=>{cart[el.value]=(cart[el.value]||0)+1});updateCart();productDialog.close();toast('Dodano do koszyka')});

/* Original ordering workflow, operating locally as an explicitly labelled demo. */
const searchInput=document.getElementById('catalogSearch'),searchResults=document.getElementById('searchResults');
let searchMode='all',infoType='about',demoOrder=null,checkoutMode='delivery';
try{if(localStorage.getItem('rolloni-fulfillment')==='pickup')checkoutMode='pickup'}catch{}
function setFulfillment(mode){checkoutMode=mode==='pickup'?'pickup':'delivery';document.querySelectorAll('.mode-btn').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===checkoutMode)));try{localStorage.setItem('rolloni-fulfillment',checkoutMode)}catch{}}
document.querySelectorAll('.mode-btn').forEach(b=>b.addEventListener('click',()=>{setFulfillment(b.dataset.mode);const form=document.querySelector('#orderForm');if(form){form.elements.mode.value=checkoutMode;form.dispatchEvent(new Event('change'))}}));setFulfillment(checkoutMode);
function resetSearch(){searchMode='all';searchInput.value='';renderSearch()}
function normalizeText(x){return x.toLocaleLowerCase('pl').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ł/g,'l')}
function renderSearch(){
 const q=normalizeText(searchInput.value.trim()),filter=searchMode==='favorites'||q;
 sections.hidden=!!filter;searchResults.hidden=!filter;document.querySelector('#favoritesBtn').classList.toggle('filter-active',searchMode==='favorites');
 if(!filter)return;
 const results=[...items].filter(([key,p])=>(searchMode!=='favorites'||favorites.includes(key))&&(!q||normalizeText(p[0]+' '+p[2]).includes(q)));
 searchResults.innerHTML='<h2 class="results-heading">'+(searchMode==='favorites'?'Ulubione':'Wyniki wyszukiwania')+' <small>'+results.length+'</small></h2>'+ (results.length?'<div class="cards search-grid">'+results.map(([key,p])=>'<article class="product" data-product="'+key+'"><div class="product-photo" role="img" aria-label="'+p[0]+'"><div class="'+productPhotoClass(key,p)+'"></div></div><div class="product-body"><h3><button class="product-title" data-open-product="'+key+'">'+p[0]+'</button></h3><p class="weight">'+p[1]+'</p><p class="card-description">'+p[2]+'</p><div class="product-bottom"><span class="price">'+p[3]+' <small>zł</small></span><div class="product-actions"><button class="favorite '+(favorites.includes(key)?'selected':'')+'" data-favorite="'+key+'" aria-pressed="'+favorites.includes(key)+'" aria-label="Ulubione: '+p[0]+'">'+(favorites.includes(key)?'♥':'♡')+'</button><button class="add" data-add="'+key+'">Do koszyka</button></div></div></div></article>').join('')+'</div>':'<div class="empty-state">Nie znaleziono dań. Spróbuj innego hasła lub wróć do menu.</div>');
}
searchInput.addEventListener('input',renderSearch);
searchResults.addEventListener('click',e=>{const card=e.target.closest('[data-product]');if(card&&!e.target.closest('[data-add],[data-favorite]'))openProduct(card.dataset.product,card.querySelector('.product-title'))});
document.querySelector('#searchBtn').addEventListener('click',()=>{searchInput.scrollIntoView({block:'center',behavior:'smooth'});searchInput.focus({preventScroll:true})});
document.querySelector('#favoritesBtn').addEventListener('click',()=>{searchMode=searchMode==='favorites'?'all':'favorites';renderSearch()});
document.querySelector('#allProducts').addEventListener('click',resetSearch);

document.addEventListener('click',e=>{if(e.target.closest('[data-points]'))openDrawer('points');const b=e.target.closest('[data-info]');if(b){infoType=b.dataset.info;openDrawer('info')}});
function renderDetailExtras(){
 const el=document.querySelector('#detailExtras');
 if(detailKey.startsWith('extras-')||detailKey.startsWith('drinks-')){el.innerHTML='';return}
 el.innerHTML='<h3>Dodatki do zamówienia</h3>'+data.find(d=>d[0]==='extras')[2].map((p,i)=>'<label class="extra-option"><input type="checkbox" value="extras-'+i+'"><span>'+p[0]+' <small>'+p[1]+'</small></span><b>+'+money(p[3])+'</b></label>').join('');
}
function extraCost(){return [...document.querySelectorAll('#detailExtras input:checked')].reduce((sum,el)=>sum+items.get(el.value)[3],0)}
document.querySelector('#detailExtras').addEventListener('change',()=>refreshDetailQty());
function cartTotal(){return Object.entries(cart).reduce((s,[k,n])=>s+(items.get(k)?.[3]||0)*n,0)}
function renderCheckout(){
 if(!Object.keys(cart).length)return;drawerType='checkout';title.textContent='Zamówienie';
 body.innerHTML='<div class="demo-banner">Tryb demonstracyjny · nie wysyłamy zamówień ani nie pobieramy płatności. Nie wpisuj prawdziwych danych osobowych.</div><form id="orderForm" class="order-form"><h3>Sposób odbioru</h3><div class="order-choice"><label><input type="radio" name="mode" value="delivery" checked> Dostawa</label><label><input type="radio" name="mode" value="pickup"> Odbiór osobisty</label></div><div id="orderAddress"><label>Adres dostawy (testowy)<input name="address" placeholder="np. Testowa 12" required></label></div><div id="pickupInfo" hidden><p>ul. Przykładowa 12, Warszawa (adres demonstracyjny).</p></div><h3>Dane zamówienia</h3><label>Imię (testowe)<input name="name" placeholder="np. Jan Testowy" required></label><label>Telefon (testowy)<input name="phone" type="tel" placeholder="np. 000 000 000" required></label><label>Termin<select name="time"><option>Jak najszybciej</option><option>Za 60 minut</option><option>Za 90 minut</option><option>Za 120 minut</option></select></label><label>Liczba kompletów pałeczek<input name="sticks" type="number" min="0" max="20" value="1" required></label><label>Uwagi<textarea name="comment" rows="2" placeholder="Opcjonalnie"></textarea></label><h3>Płatność (symulacja)</h3><div class="order-choice"><label><input type="radio" name="payment" value="cash" checked> Gotówka</label><label><input type="radio" name="payment" value="card"> Karta / online</label></div><div class="order-summary"><p>Produkty <b>'+money(cartTotal())+'</b></p><p>Dostawa <b id="deliveryCost">'+money(10)+'</b></p><p class="order-total">Razem <b id="checkoutTotal">'+money(cartTotal()+10)+'</b></p></div><button class="full" type="submit">Złóż zamówienie testowe</button><button class="secondary-btn" id="backCart" type="button">Wróć do koszyka</button></form>';
 const form=document.querySelector('#orderForm');form.elements.mode.value=checkoutMode;
 form.addEventListener('change',()=>{setFulfillment(form.elements.mode.value);const d=checkoutMode==='delivery';document.querySelector('#orderAddress').hidden=!d;document.querySelector('#pickupInfo').hidden=d;form.elements.address.required=d;document.querySelector('#deliveryCost').textContent=money(d?10:0);document.querySelector('#checkoutTotal').textContent=money(cartTotal()+(d?10:0))});form.dispatchEvent(new Event('change'));
 form.addEventListener('submit',e=>{e.preventDefault();demoOrder={id:'TEST-'+Date.now().toString().slice(-6),total:cartTotal()+(checkoutMode==='delivery'?10:0),lines:Object.entries(cart).map(([k,n])=>({name:items.get(k)[0],n})),mode:checkoutMode};cart={};updateCart();title.textContent='Zamówienie testowe';body.innerHTML='<div class="order-success"><span>✓</span><h3>Symulacja zakończona</h3><p>'+demoOrder.id+'</p><b>'+money(demoOrder.total)+'</b><p>To nie jest prawdziwe zamówienie. Dane kontaktowe nie zostały zapisane ani wysłane.</p><button id="continue" class="full">Wróć do menu</button></div>'});
}
function renderAccount(){title.textContent='Moje konto';body.innerHTML='<div class="demo-banner">Konto demonstracyjne. Prawdziwe logowanie i historia wymagają serwera.</div><button class="drawer-link" id="accountFavorites">♡ Ulubione ('+favorites.length+')</button><h3>Ostatnie zamówienie testowe</h3>'+(demoOrder?'<div class="account-order"><b>'+demoOrder.id+'</b><p>'+demoOrder.lines.map(l=>l.n+' × '+l.name).join('<br>')+'</p><strong>'+money(demoOrder.total)+'</strong></div>':'<p class="muted">Brak zamówień w tej sesji.</p>');document.querySelector('#accountFavorites').onclick=()=>{closeDrawer();searchMode='favorites';searchInput.value='';renderSearch();searchResults.scrollIntoView({behavior:'smooth',block:'center'})}}
function renderPoints(){title.textContent='Program lojalnościowy';body.innerHTML='<div class="demo-banner">Program demonstracyjny · zasady i naliczanie punktów nie są jeszcze aktywne.</div><div class="points-card"><span>Twój stan punktów</span><strong>0 pkt</strong><small>Połączymy z kontem klienta w kolejnej wersji.</small></div>'}
function renderInfo(type){const content={location:['Adres restauracji','ul. Przykładowa 12, Warszawa. Adres demonstracyjny — rzeczywisty lokal zostanie podany przed uruchomieniem sprzedaży.'],delivery:['Dostawa i odbiór','Wybierz dostawę lub odbiór osobisty podczas składania zamówienia. Obszary, opłaty i godziny zostaną ustalone dla konkretnego lokalu.'],offers:['Promocje','Aktualne propozycje znajdziesz na banerach na stronie głównej. Zasady rzeczywistych promocji zostaną dodane po zatwierdzeniu oferty.'],about:['O nas','Rolloni.pl to robocza marka naszego projektu restauracji. Menu, ceny i zdjęcia są demonstracyjne. Dane lokalu zostaną uzupełnione przed uruchomieniem sprzedaży.']};const [heading,copy]=content[type]||content.about;title.textContent=heading;body.innerHTML='<p>'+copy+'</p>'}

document.querySelector('header .brand').addEventListener('click',resetSearch);

/* Brand palette preference, kept locally in this browser. */
(()=>{
 const root=document.documentElement;
 const buttons=[...document.querySelectorAll('[data-theme-choice]')];
 function applyTheme(theme,persist=false){
   const selected=theme==='red'?'red':'mint';
   root.dataset.theme=selected;
   buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.themeChoice===selected)));
   if(persist)try{localStorage.setItem('rolloni-theme',selected)}catch{}
 }
 applyTheme(root.dataset.theme);
 buttons.forEach(button=>button.addEventListener('click',()=>applyTheme(button.dataset.themeChoice,true)));
 window.addEventListener('storage',event=>{if(event.key==='rolloni-theme')applyTheme(event.newValue)});
})();

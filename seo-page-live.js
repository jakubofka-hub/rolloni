/* Shared browser cart, with published-catalog validation and stale-page protection. */
(async()=>{
 const b=document.body,kind=b.dataset.seoKind,id=b.dataset.seoId;
 const root=new URL('.',document.currentScript?.src||document.querySelector('script[src*="seo-page-live.js"]').src);
 const key='atelier-cart',readCart=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}};
 const count=()=>{const n=Object.values(readCart()).reduce((a,v)=>a+(Number.isInteger(v)&&v>0?v:0),0);document.querySelectorAll('[data-seo-cart-count]').forEach(x=>x.textContent=n)};
 count();window.addEventListener('storage',e=>{if(e.key===key||e.key===null)count()});window.addEventListener('pageshow',count);
 const [r,manifest]=await Promise.all([RolloniContent.published(),fetch(new URL('seo-manifest.json',root),{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null)]);
 const cat=x=>r.content.categories.find(c=>c.id===x&&c.visible);
 const product=x=>r.content.products.find(p=>p.id===x&&p.visible&&cat(p.category));
 if(kind&&id&&r.remote&&manifest?.revision!==r.revision){
  if(kind==='product'){if(product(id))root.searchParams.set('product',id)}
  else if(cat(id))root.hash=id;
  location.replace(root.href);return;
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

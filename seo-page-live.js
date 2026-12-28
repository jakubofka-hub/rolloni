/* A stale static product page must not advertise hidden products or old prices. */
(async()=>{
 const b=document.body,kind=b.dataset.seoKind,id=b.dataset.seoId;
 if(!kind||!id)return;
 const root=new URL('.',document.currentScript?.src||document.querySelector('script[src*="seo-page-live.js"]').src);
 const [r,manifest]=await Promise.all([RolloniContent.published(),fetch(new URL('seo-manifest.json',root),{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null)]);
 if(!r.remote||manifest?.revision===r.revision)return;
 const cat=x=>r.content.categories.find(c=>c.id===x&&c.visible);
 if(kind==='product'){const p=r.content.products.find(x=>x.id===id&&x.visible&&cat(x.category));if(p)root.searchParams.set('product',id)}
 else if(cat(id))root.hash=id;
 location.replace(root.href);
})().catch(err=>console.warn('SEO live check:',err.message));

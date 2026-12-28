/* Localised storefront presentation; catalog IDs, prices, URLs and input values stay unchanged. */
(function(root){
 'use strict';
 const languages=['pl','en','uk','ru'],codes={pl:'PL',en:'EN',uk:'UA',ru:'RU'},key='rolloni-language';
 let language='pl';try{const saved=localStorage.getItem(key);if(languages.includes(saved))language=saved}catch{}
 const base=new Map(Object.entries(root.RolloniDictionary||{}));
 const norm=s=>String(s||'').trim().normalize('NFC').replace(/\s+/g,' ');
 const normalized=new Map([...base].map(([s,v])=>[norm(s).toLocaleLowerCase('pl'),v]));
 let custom=new Map();
 function exact(s,lang,overrides=custom){
   const value=overrides.get(norm(s))?.[lang]??base.get(s)?.[lang]??normalized.get(norm(s).toLocaleLowerCase('pl'))?.[lang];
   return typeof value==='string'&&value?value:null;
 }
 function t(value,lang=language,overrides=custom){
   const original=String(value??'');if(!languages.includes(lang)||!original.trim())return original;
   const s=original.trim(),white=original.slice(0,original.indexOf(s)),end=original.slice(original.indexOf(s)+s.length);
   const get=x=>exact(x,lang,overrides), direct=get(s);if(direct)return white+direct+end;
   if(lang==='pl'){const separator=[' | ',' · ',' / ',', '].find(x=>s.includes(x));if(separator)return white+s.split(separator).map(x=>t(x,lang,overrides)).join(separator)+end;const prefix=s.match(/^(Dodaj |Szczegóły: |Ulubione: |Zmniejsz ilość: |Zwiększ ilość: )/);return prefix?white+prefix[0]+t(s.slice(prefix[0].length),lang,overrides)+end:original;}
   let out=s;
   const multi='Wpisz adres lub wskaż punkt na mapie.';
   if(s.startsWith(multi+' '))out=t(multi,lang,overrides)+' '+t(s.slice(multi.length+1),lang,overrides);
   else if(/^Przejdź do slajdu \d+$/.test(s))out=get('Przejdź do slajdu')+' '+s.split(' ').pop();
   else if(/^Za \d+ minut$/.test(s))out=get('Za')+' '+s.match(/\d+/)[0]+' '+get('minut');
   else if(/^Dodaj .+ do koszyka$/.test(s)){const name=t(s.slice(6,-11),lang,overrides);out=lang==='en'?'Add '+name+' to cart':lang==='uk'?'Додати '+name+' до кошика':'Добавить '+name+' в корзину'}
   else if(/^♡ Ulubione \(\d+\)$/.test(s))out=get('♡ Ulubione')+' '+s.match(/\(\d+\)/)[0];
   else if(/^Do minimalnej kwoty zamówienia brakuje /.test(s))out=get('Do minimalnej kwoty zamówienia brakuje')+' '+s.slice('Do minimalnej kwoty zamówienia brakuje '.length);
   else if(/^(Bezpłatna dostawa od|Bezpłatnie od|Dodaj|Szczegóły:|Ulubione:|Zmniejsz ilość:|Zwiększ ilość:|Punkt na mapie:|Klatka:|Kod:|Piętro:|Mieszkanie:|Uwagi:) /.test(s)){
     const prefix=s.match(/^(Bezpłatna dostawa od|Bezpłatnie od|Dodaj|Szczegóły:|Ulubione:|Zmniejsz ilość:|Zwiększ ilość:|Punkt na mapie:|Klatka:|Kod:|Piętro:|Mieszkanie:|Uwagi:) /)[1];
     const tail=s.slice(prefix.length+1),label=get(prefix.replace(/:$/,''));if(label)out=label+(prefix.endsWith(':')?':':'')+' '+(/^(Dodaj|Szczegóły:|Ulubione:|Zmniejsz ilość:|Zwiększ ilość:)$/.test(prefix)?t(tail,lang,overrides):tail);
   }
   else if(s.includes(' | '))out=s.split(' | ').map(x=>t(x,lang,overrides)).join(' | ');
   else if(s.includes(' · '))out=s.split(' · ').map(x=>t(x,lang,overrides)).join(' · ');
   else if(s.includes(' / '))out=s.split(' / ').map(x=>t(x,lang,overrides)).join(' / ');
   else if(/^Dostawa \d/.test(s))out=get('Dostawa')+s.slice(7);
   else if(s.includes(', ')&&!/\d, \d/.test(s)){const parts=s.split(', ');if(parts.some(x=>get(x)))out=parts.map(x=>get(x)||x).join(', ')}
   if(out===s||/\d/.test(out)){
     const u={en:{pcs:'pcs',g:'g',ml:'ml',kcal:'kcal',min:'min'},uk:{pcs:'шт.',g:'г',ml:'мл',kcal:'ккал',min:'хв'},ru:{pcs:'шт.',g:'г',ml:'мл',kcal:'ккал',min:'мин'}}[lang];
     out=out.replace(/(\d)\s*szt\./g,'$1 '+u.pcs).replace(/(\d)\s*(kcal|ml|g|min)\b/g,(_,n,k)=>n+' '+u[k]).replace(/(\d)\s*pkt\b/g,'$1 '+get('pkt')).replace(/ \+ dostawa$/,' + '+get('dostawa'));
   }
   return white+out+end;
 }
 function overrideMap(rows){return new Map((Array.isArray(rows)?rows:[]).filter(r=>r&&typeof r.source==='string').map(r=>[norm(r.source),r]))}
 function setCatalog(rows){custom=overrideMap(rows);if(started)scan(document.body)}
 const sourceText=new WeakMap(),sourceAttr=new WeakMap(),attrs=['aria-label','aria-roledescription','title','placeholder','alt'];
 const skip='script,style,svg,textarea,[data-language-switch],[data-no-translate],#fulfillmentResults,.leaflet-attribution-flag,.leaflet-control-attribution';
 function translatable(el){return el&&!el.closest(skip)}
 function updateText(n){if(!translatable(n.parentElement))return;const old=sourceText.get(n),raw=old&&n.data===old.rendered?old.raw:n.data,result=t(raw);sourceText.set(n,{raw,rendered:result});if(n.data!==result)n.data=result}
 function updateAttr(el){if(!translatable(el))return;let records=sourceAttr.get(el);if(!records){records={};sourceAttr.set(el,records)}for(const attr of attrs){if(!el.hasAttribute(attr)){delete records[attr];continue}const value=el.getAttribute(attr),prior=records[attr],raw=prior&&value===prior.rendered?prior.raw:value,result=t(raw);records[attr]={raw,rendered:result};if(result!==value)el.setAttribute(attr,result)}}
 function scan(node){if(!node)return;if(node.nodeType===3){updateText(node);return}if(node.nodeType!==1||!translatable(node))return;updateAttr(node);const walker=document.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode(n){if(n.nodeType===1&&!translatable(n))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});while(walker.nextNode()){const n=walker.currentNode;if(n.nodeType===3)updateText(n);else updateAttr(n)}}
 function mountSelector(){if(document.querySelector('[data-language-switch]'))return;const phone=document.querySelector('.utility-inner .header-phone'),anchor=phone||document.querySelector('#menuBtn')||document.querySelector('.seo-brand');if(!anchor)return;
    const widget=document.createElement('details');widget.className='language-switch';widget.dataset.languageSwitch='';
    const icon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>';
    widget.innerHTML='<summary aria-label="'+t('Język')+'">'+icon+'<span>'+codes[language]+'</span></summary><div class="language-options" role="group" aria-label="'+t('Język')+'">'+[['pl','Polski'],['en','English'],['uk','Українська'],['ru','Русский']].map(([id,name])=>'<button type="button" lang="'+id+'" data-lang="'+id+'" aria-pressed="'+(id===language)+'"><b>'+codes[id]+'</b><span>'+name+'</span>'+(id===language?'<span aria-hidden="true">✓</span>':'')+'</button>').join('')+'</div>';
    if(phone)phone.before(widget);else anchor.after(widget);
    widget.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(!b)return;widget.open=false;if(b.dataset.lang===language)return;try{localStorage.setItem(key,b.dataset.lang)}catch{}language=b.dataset.lang;location.reload()});
    document.addEventListener('click',e=>{if(widget.open&&!widget.contains(e.target))widget.open=false});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&widget.open){widget.open=false;widget.querySelector('summary').focus()}});
 }
 let started=false;
 function start(){if(started||!document.body)return;started=true;document.documentElement.lang=language;mountSelector();scan(document.body);{const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')updateText(r.target);else if(r.type==='attributes')updateAttr(r.target);else for(const n of r.addedNodes)scan(n)}});observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});}}
 root.RolloniI18n={t,known:exact,language,setCatalog,overrideMap,start,codes};
 // Admin uses the dictionary for suggested translations only; its own UI stays Russian.
 if(!document.currentScript?.hasAttribute('data-admin')){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start()}
})(window);

/* Compute a minimal catalog delta and a human-readable publication list. */
(function(root){
  'use strict';
  const labels={name:'Название',category:'Категория',quantity:'Количество',description:'Описание',price:'Цена',image:'Фото',weight:'Вес',energy:'Калорийность',ingredients:'Состав',allergens:'Аллергены',protein:'Белки',fat:'Жиры',carbs:'Углеводы',salt:'Соль',extraIds:'Добавки',ingredientCatalog:'Справочник составляющих',allergenCatalog:'Справочник аллергенов',visible:'Видимость',available:'Доступность',newProduct:'Новинка',verified:'Информация проверена',quick:'Быстрый переход',quickName:'Подпись',title:'Заголовок',subtitle:'Подзаголовок',button:'Кнопка',brand:'Название',phone:'Телефон',phoneNote:'Подпись телефона',address:'Адрес',city:'Город',about:'О ресторане',delivery:'Доставка',pickupLocations:'Пункты самовывоза',seoSlug:'Адрес страницы',seoAlt:'Описание фото (ALT)',seoSiteUrl:'Основной URL',seoMapsUrl:'Google Maps',seoIndexEnabled:'Индексация',seoTitle:'SEO-заголовок',seoDescription:'SEO-описание',footer:'Подвал',logo:'Логотип',defaultCategoryImage:'Стандартное фото категорий',defaultProductImage:'Стандартное фото товаров',defaultIngredientImage:'Стандартное фото составляющих',defaultAddonImage:'Стандартное фото добавок'};
  const names={products:'Товары',categories:'Категории',banners:'Слайд-шоу',settings:'Настройки сайта'};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const title=x=>x?.name||x?.title||x?.id||'Без названия';
  const fieldLabel=k=>labels[k]||k;
  function value(k,x,categories,products){
    if(x===undefined||x===null||x==='')return '—';
    if(k==='category')return categories.get(x)||x;
    if(k==='price')return Number(x).toFixed(2).replace('.',',')+' zł';
    if(k==='visible')return x?'Показывается':'Скрыт';
    if(k==='available')return x?'В наличии':'Стоп-лист';
    if(k==='pickupLocations'&&Array.isArray(x))return x.map(p=>[p.name,p.address,p.city,p.hours,p.point?'('+p.point.lat+', '+p.point.lng+')':''].filter(Boolean).join(' · ')).join('; ')||'—';
    if(Array.isArray(x))return x.map(v=>typeof v==='object'?v.name+(v.image?' — '+v.image:''):k==='extraIds'?(products.get(v)||v):v).join(', ')||'—';
    if(typeof x==='boolean')return x?'Да':'Нет';
    if(typeof x==='string'&&x.startsWith('data:image/'))return 'Встроенное фото';
    return String(x);
  }
  function build(base,draft){
    const delta={},rows=[];
    if(!base||!draft)return {delta,rows};
    const oldCats=new Map(base.categories.map(c=>[c.id,c.name])), newCats=new Map(draft.categories.map(c=>[c.id,c.name]));
    const oldProducts=new Map(base.products.map(p=>[p.id,p.name])),newProducts=new Map(draft.products.map(p=>[p.id,p.name]));
    const detail=(k,a,b)=>({label:fieldLabel(k),before:value(k,a,oldCats,oldProducts),after:value(k,b,newCats,newProducts)});
    for(const group of ['products','categories','banners']){
      const before=base[group],after=draft[group],old=new Map(before.map(x=>[x.id,x])),next=new Map(after.map(x=>[x.id,x])),ops={};
      const removed=before.filter(x=>!next.has(x.id));
      if(removed.length){ops.remove=removed.map(x=>x.id);for(const x of removed)rows.push({group:names[group],kind:'remove',title:title(x),details:[]})}
      const added=after.filter(x=>!old.has(x.id));
      if(added.length){ops.add=added;for(const x of added)rows.push({group:names[group],kind:'add',title:title(x),details:(group==='products'?['category','price','visible']:['visible']).map(k=>detail(k,undefined,x[k]))})}
      for(const x of after){
        const prev=old.get(x.id);if(!prev)continue;
        const set={},details=[];
        for(const k of new Set([...Object.keys(prev),...Object.keys(x)])){if(k!=='id'&&k!=='tile'&&!same(prev[k],x[k])){set[k]=x[k]??null;details.push(detail(k,prev[k],x[k]))}}
        if(details.length){(ops.update||=[]).push({id:x.id,set});rows.push({group:names[group],kind:'update',title:title(x),details})}
      }
      const natural=before.filter(x=>next.has(x.id)).map(x=>x.id).concat(added.map(x=>x.id));
      const finalOrder=after.map(x=>x.id);
      if(!same(natural,finalOrder)){ops.order=finalOrder;rows.push({group:names[group],kind:'order',title:'Порядок отображения',details:[{label:'Порядок',before:natural.map(id=>title(next.get(id)||old.get(id))).join(' → '),after:after.map(title).join(' → ')}]})}
      if(Object.keys(ops).length)delta[group]=ops;
    }
    const settings={},details=[];
    for(const k of new Set([...Object.keys(base.settings),...Object.keys(draft.settings)])){if(!same(base.settings[k],draft.settings[k])){settings[k]=draft.settings[k]??null;details.push(detail(k,base.settings[k],draft.settings[k]))}}
    if(details.length){delta.settings=settings;rows.push({group:names.settings,kind:'update',title:'Настройки сайта',details})}
    return {delta,rows};
  }
  // Three-way merge against the exact published snapshot used to create the draft.
  // Older drafts without a base require explicit selection of every difference.
  function merge(base,local,remote,choices=new Set()){
    const result=structuredClone(remote),conflicts=[],legacy=!base;
    const cats=new Map([...remote.categories,...local.categories].map(x=>[x.id,x.name]));
    const products=new Map([...remote.products,...local.products].map(x=>[x.id,x.name]));
    const show=(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?title(x):value(k,x,cats,products);
    function pick(key,group,label,old,ours,theirs,field){
      if(same(ours,theirs))return theirs;
      if(!legacy&&same(ours,old))return theirs;
      if(!legacy&&same(theirs,old))return ours;
      conflicts.push({key,group,label,local:show(field,ours),remote:show(field,theirs)});
      return choices.has(key)?ours:theirs;
    }
    for(const group of ['categories','products','banners']){
      const before=base?.[group]||[],mine=local[group],latest=remote[group];
      const b=new Map(before.map(x=>[x.id,x])),l=new Map(mine.map(x=>[x.id,x])),r=new Map(latest.map(x=>[x.id,x])),merged=new Map();
      for(const id of new Set([...r.keys(),...l.keys(),...b.keys()])){
        const old=b.get(id),ours=l.get(id),theirs=r.get(id),label=title(ours||theirs||old),prefix=group+'/'+id;
        let item;
        if(!ours||!theirs||(!old&&!legacy)){
          if(!ours&&!theirs)continue;
          item=pick(prefix,names[group],label+' — '+(!ours?'удаление':!theirs?'добавление / восстановление':'запись'),old,ours,theirs,'name');
        }else{
          item={id};
          for(const k of new Set([...Object.keys(ours),...Object.keys(theirs),...Object.keys(old||{})])){
            if(k==='id')continue;
            if(k==='tile'){if(theirs[k]!==undefined)item[k]=theirs[k];continue;}
            const x=pick(prefix+'/'+k,names[group],label+' · '+fieldLabel(k),old?.[k],ours[k],theirs[k],k);
            if(x!==undefined)item[k]=structuredClone(x);
          }
        }
        if(item)merged.set(id,structuredClone(item));
      }
      // Compare only relative ordering of shared, surviving IDs. New records do not
      // count as reordering; append other side's new items without dropping them.
      const common=mine.filter(x=>r.has(x.id)&&merged.has(x.id)&&(!base||b.has(x.id))).map(x=>x.id),shared=new Set(common);
      const oldOrder=before.map(x=>x.id).filter(id=>shared.has(id)),localOrder=mine.map(x=>x.id).filter(id=>shared.has(id)),remoteOrder=latest.map(x=>x.id).filter(id=>shared.has(id));
      let preferLocal=false;
      if(!same(localOrder,remoteOrder)){
        const selected=pick(group+'/order',names[group],'Порядок отображения',oldOrder,localOrder,remoteOrder,'order');
        preferLocal=same(selected,localOrder);
      }
      const order=[...(preferLocal?mine:latest),...(preferLocal?latest:mine),...before].map(x=>x.id);
      result[group]=[...new Set(order)].filter(id=>merged.has(id)).map(id=>merged.get(id));
    }
    for(const k of new Set([...Object.keys(local.settings),...Object.keys(remote.settings),...Object.keys(base?.settings||{})])){
      const x=pick('settings/'+k,names.settings,fieldLabel(k),base?.settings[k],local.settings[k],remote.settings[k],k);
      if(x===undefined)delete result.settings[k];else result.settings[k]=structuredClone(x);
    }
    return {content:result,conflicts,legacy};
  }
  root.RolloniChanges={build,merge};
})(typeof window==='undefined'?globalThis:window);

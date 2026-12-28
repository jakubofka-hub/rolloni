/* Compute a minimal catalog delta and a human-readable publication list. */
(function(root){
  'use strict';
  const labels={socialLinks:'Социальные сети',localeTranslations:'Переводы',name:'Название',category:'Категория',quantity:'Количество',description:'Описание',price:'Цена',image:'Фото',weight:'Вес',energy:'Калорийность',ingredients:'Состав',allergens:'Аллергены',protein:'Белки',fat:'Жиры',carbs:'Углеводы',salt:'Соль',extraIds:'Добавки',ingredientCatalog:'Справочник составляющих',allergenCatalog:'Справочник аллергенов',visible:'Видимость',available:'Доступность',newProduct:'Новинка',verified:'Информация проверена',quick:'Быстрый переход',quickName:'Подпись',title:'Заголовок',subtitle:'Подзаголовок',button:'Кнопка',brand:'Название',phone:'Телефон',phoneNote:'Подпись телефона',address:'Адрес',city:'Город',about:'О ресторане',delivery:'Доставка',pickupLocations:'Пункты самовывоза',deliveryZones:'Зоны доставки',seoSlug:'Адрес страницы',seoAlt:'Описание фото (ALT)',seoSiteUrl:'Основной URL',seoMapsUrl:'Google Maps',seoIndexEnabled:'Индексация',seoTitle:'SEO-заголовок',seoDescription:'SEO-описание',footer:'Подвал',logo:'Логотип',defaultCategoryImage:'Стандартное фото категорий',defaultProductImage:'Стандартное фото товаров',defaultIngredientImage:'Стандартное фото составляющих',defaultAddonImage:'Стандартное фото добавок'};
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
    if(k==='deliveryZones'&&Array.isArray(x))return x.map(z=>z.name+' · '+(z.enabled?'активна':'отключена')+' · '+z.fee+' zł · мин. '+z.minimum+' zł · бесплатно от '+(z.freeFrom??'—')+' · '+z.minMinutes+'–'+z.maxMinutes+' мин · '+(z.pickupId||'все рестораны')+' · цвет '+z.color+' · граница '+z.polygon.map(p=>p.join(',')).join(' / ')).join('; ')||'—';
    if(k==='socialLinks'&&Array.isArray(x))return x.map(v=>v.id+' · '+(v.enabled?'показывается':'скрыта')+' · '+(v.url||'без ссылки')).join('; ')||'—';
    if(k==='pickupLocations'&&Array.isArray(x))return x.map(p=>[p.name,p.address,p.city,p.hours,p.point?'('+p.point.lat+', '+p.point.lng+')':''].filter(Boolean).join(' · ')).join('; ')||'—';
    if(k==='localeTranslations'&&Array.isArray(x))return x.map(v=>v.source+' — '+['pl','en','uk','ru'].filter(l=>v[l]).map(l=>l.toUpperCase()+': '+v[l]).join(' / ')).join('; ')||'—';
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
    for(const k of new Set([...Object.keys(base.settings),...Object.keys(draft.settings)])){
      if(same(base.settings[k],draft.settings[k]))continue;settings[k]=draft.settings[k]??null;
      if(k==='localeTranslations'){
        const a=new Map((base.settings[k]||[]).map(v=>[v.source,v])),b=new Map((draft.settings[k]||[]).map(v=>[v.source,v]));
        for(const source of new Set([...a.keys(),...b.keys()])){
          const changes=['pl','en','uk','ru'].filter(l=>!same(a.get(source)?.[l],b.get(source)?.[l])).map(l=>({label:l==='uk'?'UA':l.toUpperCase(),before:a.get(source)?.[l]||'—',after:b.get(source)?.[l]||'—'}));
          if(changes.length)rows.push({group:'Переводы',kind:'update',title:source,details:changes});
        }continue;
      }
      if(k!=='deliveryZones'){details.push(detail(k,base.settings[k],draft.settings[k]));continue}
      const a=base.settings[k]||[],b=draft.settings[k]||[],old=new Map(a.map(z=>[z.id,z])),next=new Map(b.map(z=>[z.id,z]));
      const zoneFields={name:'Название',color:'Цвет',enabled:'Активна',pickupId:'Ресторан',fee:'Стоимость доставки',minimum:'Минимальный заказ',freeFrom:'Бесплатная доставка от',minMinutes:'Время от (мин)',maxMinutes:'Время до (мин)',polygon:'Граница'};
      const fmt=(key,v)=>v==null||v===''?'—':key==='polygon'?v.length+' точек':typeof v==='boolean'?(v?'Да':'Нет'):['fee','minimum','freeFrom'].includes(key)?Number(v).toFixed(2)+' zł':String(v);
      for(const z of a)if(!next.has(z.id))rows.push({group:'Зоны доставки',kind:'remove',title:z.name,details:[]});
      for(const z of b){const p=old.get(z.id);const fields=Object.keys(zoneFields).filter(key=>!p||!same(p[key],z[key]));if(fields.length)rows.push({group:'Зоны доставки',kind:p?'update':'add',title:z.name,details:fields.map(key=>({label:zoneFields[key],before:fmt(key,p?.[key]),after:fmt(key,z[key])+(key==='polygon'&&p?' (изменена)':'')}))})}
      const natural=a.filter(z=>next.has(z.id)).map(z=>z.id).concat(b.filter(z=>!old.has(z.id)).map(z=>z.id));
      if(!same(natural,b.map(z=>z.id)))rows.push({group:'Зоны доставки',kind:'order',title:'Приоритет зон',details:[{label:'Порядок',before:natural.map(id=>next.get(id).name).join(' → '),after:b.map(z=>z.name).join(' → ')}]});
      if(!a.length&&!b.length)rows.push({group:'Зоны доставки',kind:'update',title:'Настройка доставки',details:[{label:'Режим',before:base.settings[k]?'Нет доступных зон':'Тестовый',after:draft.settings[k]?'Нет доступных зон':'Тестовый'}]});
    }
    if(Object.keys(settings).length)delta.settings=settings;
    if(details.length)rows.push({group:names.settings,kind:'update',title:'Настройки сайта',details})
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
      if(k==='localeTranslations'){
        const maps=[base?.settings[k],local.settings[k],remote.settings[k]].map(rows=>new Map((rows||[]).map(r=>[r.source,r])));
        const [b,l,r]=maps, rows=[];
        for(const source of new Set([...r.keys(),...l.keys(),...b.keys()])){
          const entry={source};
          for(const lang of ['pl','en','uk','ru']){
            const value=pick('settings/'+k+'/'+encodeURIComponent(source)+'/'+lang,'Переводы',source+' · '+(lang==='uk'?'UA':lang.toUpperCase()),b.get(source)?.[lang],l.get(source)?.[lang],r.get(source)?.[lang],lang);
            if(value!==undefined)entry[lang]=value;
          }
          if(Object.keys(entry).length>1)rows.push(entry);
        }
        if(rows.length)result.settings[k]=rows.sort((a,b)=>a.source.localeCompare(b.source,'pl'));else delete result.settings[k];
        continue;
      }
      const x=pick('settings/'+k,names.settings,fieldLabel(k),base?.settings[k],local.settings[k],remote.settings[k],k);
      if(x===undefined)delete result.settings[k];else result.settings[k]=structuredClone(x);
    }
    return {content:result,conflicts,legacy};
  }
  root.RolloniChanges={build,merge};
})(typeof window==='undefined'?globalThis:window);

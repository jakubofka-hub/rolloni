/* Compute a minimal catalog delta and a human-readable publication list. */
(function(root){
  'use strict';
  const labels={name:'Название',category:'Категория',quantity:'Количество',description:'Описание',price:'Цена',tile:'Демо-фото',image:'Фото',weight:'Вес',energy:'Калорийность',ingredients:'Состав',allergens:'Аллергены',protein:'Белки',fat:'Жиры',carbs:'Углеводы',salt:'Соль',extraIds:'Добавки',ingredientCatalog:'Справочник составляющих',allergenCatalog:'Справочник аллергенов',visible:'Видимость',available:'Доступность',newProduct:'Новинка',verified:'Информация проверена',quick:'Быстрый переход',quickName:'Подпись',title:'Заголовок',subtitle:'Подзаголовок',button:'Кнопка',brand:'Название',phone:'Телефон',phoneNote:'Подпись телефона',address:'Адрес',city:'Город',about:'О ресторане',delivery:'Доставка',seoTitle:'SEO-заголовок',seoDescription:'SEO-описание',footer:'Подвал',logo:'Логотип'};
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
        for(const k of Object.keys(x)){if(k!=='id'&&!same(prev[k],x[k])){set[k]=x[k];details.push(detail(k,prev[k],x[k]))}}
        if(details.length){(ops.update||=[]).push({id:x.id,set});rows.push({group:names[group],kind:'update',title:title(x),details})}
      }
      const natural=before.filter(x=>next.has(x.id)).map(x=>x.id).concat(added.map(x=>x.id));
      const finalOrder=after.map(x=>x.id);
      if(!same(natural,finalOrder)){ops.order=finalOrder;rows.push({group:names[group],kind:'order',title:'Порядок отображения',details:[{label:'Порядок',before:natural.map(id=>title(next.get(id)||old.get(id))).join(' → '),after:after.map(title).join(' → ')}]})}
      if(Object.keys(ops).length)delta[group]=ops;
    }
    const settings={},details=[];
    for(const k of Object.keys(draft.settings)){if(!same(base.settings[k],draft.settings[k])){settings[k]=draft.settings[k];details.push(detail(k,base.settings[k],draft.settings[k]))}}
    if(details.length){delta.settings=settings;rows.push({group:names.settings,kind:'update',title:'Настройки сайта',details})}
    return {delta,rows};
  }
  root.RolloniChanges={build};
})(typeof window==='undefined'?globalThis:window);

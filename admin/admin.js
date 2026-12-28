(async()=>{
'use strict';
const SEO=window.RolloniSEO, C=window.RolloniContent, M=window.RolloniMedia, e=C.esc, panel=document.querySelector('#panel'), dialog=document.querySelector('#editor'), form=document.querySelector('#editorForm'), fields=document.querySelector('#editorFields');
const names={products:'Товары',categories:'Категории',ingredients:'Составляющие',allergens:'Аллергены',addons:'Добавки',banners:'Слайд-шоу',pickups:'Пункты самовывоза',zones:'Зоны доставки',social:'Социальные сети',settings:'Настройки сайта',translations:'Переводы',publish:'Публикация'};
let tab='products',search='',categoryFilter='',content,publishedContent,draftBase=null,publishedRevision=null,revision=null,token=null,remote=false,edit=null,toastTimer,unlocked=false,checking=false,generation=0,publishing=false,publishMessage='';
const $=s=>document.querySelector(s), id=prefix=>prefix+'-'+(crypto.randomUUID?.().replaceAll('-','')||Date.now().toString(36)+Math.random().toString(36).slice(2));
const imagePath=x=>M.url(x)||(x.startsWith('data:')||x.startsWith('https:')?x:'../'+x);
const thumb=x=>x?'<div class="thumb"><img src="'+e(imagePath(x))+'" alt=""></div>':'<div class="thumb no-photo" aria-label="Нет фото"></div>';
const status=x=>x.visible===false?'<span class="pill off">Скрыт</span>':x.available===false?'<span class="pill stop">Стоп-лист</span>':'<span class="pill">Активен</span>';
function notify(msg,error=false){const t=$('#toast');t.textContent=msg;t.classList.toggle('error',error);t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},3800)}
function needsSync(){return remote&&revision!==publishedRevision}
function currentChanges(){return RolloniChanges.build(needsSync()?draftBase:publishedContent,content)}
function environment(){
 const n=$('#environment'),count=currentChanges().rows.length;n.classList.toggle('connected',remote);
 n.textContent=remote?(needsSync()?'Есть новая опубликованная версия. Согласуйте черновик в разделе «Публикация».':count?'Ожидают публикации: '+count+' изменений.':'Нет неопубликованных изменений.'):'База недоступна. Публикация временно невозможна.';
 $('#sideStatus').textContent=remote?'База подключена':'База недоступна';
 $('#openPublish').textContent=needsSync()?'Синхронизация':count?'Публикация ('+count+')':'Публикация';
}
function persist(next){if(!unlocked||needsSync())return false;try{const saved=C.save(next,revision,draftBase);content=saved.content;environment();notify('Черновик сохранён');return true}catch(err){notify(err.name==='QuotaExceededError'?'Память браузера заполнена. Экспортируйте каталог и уменьшите изображения.':err.message,true);return false}}
function keep(){return persist(content)}
const btn=(action,label,x='',cls='')=>'<button type="button" class="icon-button '+cls+'" data-action="'+action+'" data-id="'+e(x)+'">'+label+'</button>';
const actions=(x,order=false)=>'<div class="row-actions">'+(order?btn('up','↑',x.id)+btn('down','↓',x.id):'')+btn('edit','Изменить',x.id)+btn('toggle',x.visible?'Скрыть':'Показать',x.id)+btn('delete','Удалить',x.id,'danger')+'</div>';
function categoryOptions(selected,all=false){return (all?'<option value="">Все категории</option>':'')+content.categories.map(c=>'<option value="'+e(c.id)+'" '+(c.id===selected?'selected':'')+'>'+e(c.name)+(c.visible?'':' (скрыта)')+'</option>').join('')}
function productRows(){const list=content.products.filter(p=>(!categoryFilter||p.category===categoryFilter)&&(!search||[p.name,p.description,p.ingredients].join(' ').toLowerCase().includes(search.toLowerCase())));$('#productRows').innerHTML=list.map(p=>'<tr><td><div class="item-cell">'+thumb(C.resolveImage(content.settings,p.category==='extras'?'addon':'product',p.image))+'<div><div class="item-name">'+e(p.name)+'</div><div class="muted">'+e([p.quantity,p.weight].filter(Boolean).join(' · '))+'</div></div></div></td><td>'+e(content.categories.find(c=>c.id===p.category)?.name||'')+'</td><td class="price">'+p.price.toFixed(2).replace('.',',')+' zł</td><td>'+status(p)+'</td><td><div class="row-actions">'+btn('stock',p.available?'В стоп-лист':'Возвратить',p.id)+btn('edit','Изменить',p.id)+btn('toggle',p.visible?'Скрыть':'Показать',p.id)+btn('delete','Удалить',p.id,'danger')+'</div></td></tr>').join('')||'<tr><td colspan="5" class="empty">Товары не найдены.</td></tr>';$('#count').textContent='Показано '+list.length+' из '+content.products.length}
function products(){panel.innerHTML='<div class="surface"><div class="toolbar"><div class="toolbar-left"><input aria-label="Поиск товара" class="search" id="searchBox" placeholder="Поиск товара…" value="'+e(search)+'"><select id="categoryFilter" aria-label="Категория">'+categoryOptions(categoryFilter,true)+'</select></div><button class="button primary" data-action="add">+ Добавить товар</button></div><div class="table-wrap"><table><thead><tr><th>Товар</th><th>Категория</th><th>Цена</th><th>Статус</th><th></th></tr></thead><tbody id="productRows"></tbody></table></div><div class="foot-count" id="count"></div></div>';productRows();$('#searchBox').oninput=ev=>{search=ev.target.value;productRows()};$('#categoryFilter').onchange=ev=>{categoryFilter=ev.target.value;productRows()}}
function categories(){panel.innerHTML='<div class="surface"><div class="toolbar"><b>'+content.categories.length+' категорий</b><button class="button primary" data-action="add">+ Добавить категорию</button></div><div class="table-wrap"><table><thead><tr><th>Категория</th><th>Товаров</th><th>Статус</th><th>Быстрый переход</th><th></th></tr></thead><tbody>'+content.categories.map(c=>'<tr><td><div class="item-cell">'+thumb(C.resolveImage(content.settings,'category',c.image))+'<b>'+e(c.name)+'</b></div></td><td>'+content.products.filter(p=>p.category===c.id).length+'</td><td>'+status(c)+'</td><td>'+(c.quick?'Да':'—')+'</td><td>'+actions(c,true)+'</td></tr>').join('')+'</tbody></table></div></div>'}
function banners(){panel.innerHTML='<div class="surface"><div class="toolbar"><div><b>'+content.banners.filter(x=>x.visible).length+' активных баннеров</b><div class="muted">Смена каждые 5 секунд. Порядок задаётся стрелками.</div></div><button class="button primary" data-action="add">+ Добавить баннер</button></div><div class="banner-grid">'+content.banners.map(b=>'<article class="banner-card"><div class="banner-image">'+thumb(b.image)+'<div><small>'+e(b.subtitle)+'</small><h3>'+e(b.title)+'</h3></div></div><div class="banner-meta">'+status(b)+actions(b,true)+'</div></article>').join('')+'</div></div>'}
const field=(key,label,value='',opts={})=>'<label class="field '+(opts.full?'full':'')+'"><span>'+label+'</span>'+(opts.area?'<textarea name="'+key+'" rows="'+(opts.rows||3)+'" maxlength="'+(opts.max||3000)+'" '+(opts.required?'required':'')+'>'+e(value)+'</textarea>':'<input name="'+key+'" type="'+(opts.type||'text')+'" value="'+e(value)+'" maxlength="'+(opts.max||300)+'" '+(opts.required?'required':'')+' '+(opts.type==='number'?'min="0" max="100000" step="0.01"':'')+' placeholder="'+e(opts.placeholder||'')+'">')+'</label>';
const checkbox=(key,label,value)=>'<label class="check-row"><input type="checkbox" name="'+key+'" '+(value?'checked':'')+'>'+label+'</label>';
const seoEditor=(item,kind)=>section('SEO и ссылка')+field('seoSlug','Адрес страницы (slug)',item.seoSlug||'',{full:true,max:100,placeholder:item.id&&!item.name?'Автоматически':SEO.slug(item)})+field('seoTitle','SEO-заголовок',item.seoTitle||'',{full:true,max:150,placeholder:item.name+' | '+content.settings.brand})+field('seoDescription','SEO-описание',item.seoDescription||'',{full:true,area:true,max:300})+field('seoAlt','Описание изображения (ALT)',item.seoAlt||'',{full:true,max:300,placeholder:item.name});
const section=label=>'<div class="form-section">'+label+'</div>';
function imageEditor(value,name='image',label='Изображение'){return '<div class="image-editor"><div class="image-preview">'+thumb(value)+'</div><div class="image-controls"><b>'+e(label)+'</b><input type="hidden" name="'+name+'" value="'+e(value)+'"><input type="file" data-upload accept="image/png,image/jpeg,image/webp" hidden><button type="button" class="photo-drop" data-pick-image><span class="photo-drop-icon" aria-hidden="true">↑</span><strong>'+(value?'Заменить фото':'Загрузить фото')+'</strong><small>или перетащить сюда · PNG, JPG, WebP</small></button><span class="image-upload-status" role="status">'+(M.url(value)?'Подготовлено к публикации':'')+'</span><details class="image-path-details"><summary>Указать путь к существующему файлу</summary><input type="text" data-image-url placeholder="products/filename.webp" value="'+e(C.filePath(value))+'"></details><div><button type="button" class="icon-button" data-clear-image>Убрать фото</button></div></div></div>'}
function bindImage(container,name='image'){
 const block=container.querySelector('input[type="hidden"][name="'+name+'"]')?.closest('.image-editor');if(!block)return;
 const hidden=block.querySelector('input[name="'+name+'"]'),url=block.querySelector('[data-image-url]'),upload=block.querySelector('[data-upload]'),pick=block.querySelector('[data-pick-image]'),status=block.querySelector('.image-upload-status'),clear=block.querySelector('[data-clear-image]');
 let busy=false;
 function setImage(value){hidden.value=value;url.value=C.filePath(value);block.querySelector('.image-preview').innerHTML=thumb(value);status.textContent=M.url(value)?'Подготовлено к публикации':'';pick.querySelector('strong').textContent=value?'Заменить фото':'Загрузить фото'}
 async function select(file){if(!file||busy||!unlocked)return;busy=true;upload.disabled=true;pick.disabled=true;clear.disabled=true;status.textContent='Подготавливаем фото…';
   try{const x=await M.prepare(file,name==='logo'?'logo':tab==='allergens'?'allergen':tab==='banners'?'banner':'product');if(!block.isConnected||!unlocked)return;setImage(x.path);status.textContent='WebP · '+Math.ceil(x.size/1024)+' КБ · готово к публикации';notify('Фото подготовлено. Сохраните изменения.')}
   catch(err){if(block.isConnected){status.textContent=err.message;notify(err.message,true)}}
   finally{busy=false;upload.disabled=false;pick.disabled=false;clear.disabled=false;upload.value=''}
 }
 pick.onclick=()=>upload.click();upload.onchange=()=>select(upload.files[0]);
 pick.ondragover=ev=>{ev.preventDefault();if(!busy)pick.classList.add('drag-over')};pick.ondragleave=()=>pick.classList.remove('drag-over');pick.ondrop=ev=>{ev.preventDefault();pick.classList.remove('drag-over');select(ev.dataTransfer.files[0])};
 url.onchange=()=>{if(busy)return;const v=C.filePath(url.value.trim());if(url.value.trim()&&!v){notify('Укажите относительный путь к изображению на сайте.',true);url.value=C.filePath(hidden.value);return}setImage(v)};
 clear.onclick=()=>{if(!busy)setImage('')};
}
const defaultImageLabels={defaultCategoryImage:'Категории',defaultProductImage:'Товары',defaultIngredientImage:'Составляющие',defaultAddonImage:'Добавки'};
function defaultImageEditors(s){return section('Изображения по умолчанию')+'<div class="default-images">'+Object.entries(defaultImageLabels).map(([key,label])=>imageEditor(s[key]||'',key,label)).join('')+'</div>'}
function settings(){const s=content.settings;panel.innerHTML='<form class="surface form-surface" id="settingsForm"><div class="fields">'+section('Бренд и контакты')+field('brand','Название',s.brand,{required:true})+field('phone','Телефон',s.phone)+field('phoneNote','Подпись к телефону',s.phoneNote)+field('address','Адрес ресторана',s.address)+field('city','Город / подпись к адресу',s.city)+imageEditor(s.logo,'logo')+field('about','О ресторане',s.about,{area:true,full:true})+field('delivery','Доставка и самовывоз',s.delivery,{area:true,full:true})+field('footer','Текст в подвале',s.footer,{full:true})+section('Пункты самовывоза')+'<div class="full"><button type="button" class="button secondary" id="managePickups">Настроить пункты самовывоза и карту →</button></div>'+defaultImageEditors(s)+section('SEO главной страницы')+field('seoTitle','Заголовок страницы',s.seoTitle,{full:true})+field('seoDescription','Описание для поиска',s.seoDescription,{area:true,full:true,max:300})+field('seoSiteUrl','Основной URL сайта (после подключения домена)',s.seoSiteUrl||'',{full:true,max:512,placeholder:SEO.DEFAULT_ROOT})+field('seoMapsUrl','Ссылка на ресторан в Google Maps',s.seoMapsUrl||'',{full:true,max:512})+checkbox('seoIndexEnabled','Разрешить индексацию (только после проверки реального меню и контактов)',s.seoIndexEnabled===true)+'</div><div class="form-bottom"><button class="button primary" type="submit">Сохранить настройки</button></div></form>';const sf=$('#settingsForm');bindImage(sf,'logo');Object.keys(defaultImageLabels).forEach(key=>bindImage(sf,key));sf.querySelector('#managePickups').onclick=()=>changeTab('pickups');sf.onsubmit=ev=>{ev.preventDefault();if(sf.querySelector('[data-upload]:disabled')){notify('Дождитесь подготовки фото.',true);return}const obj=Object.fromEntries(new FormData(sf));obj.seoIndexEnabled=sf.elements.seoIndexEnabled.checked;if(obj.seoSiteUrl&&SEO.rootURL({seoSiteUrl:obj.seoSiteUrl})===SEO.DEFAULT_ROOT&&obj.seoSiteUrl.replace(/\/?$/,'/')!==SEO.DEFAULT_ROOT){notify('Укажите действующий HTTPS-адрес сайта.',true);return}if(persist({...content,settings:{...s,...obj}}))render()}}
const isRegistry=kind=>kind==='ingredients'||kind==='allergens';
const ingredientNames=(value)=>C.splitList(value);
function registryRows(kind){
 const rows=C.catalog(content,kind),list=rows.map((entry,i)=>{
   const used=content.products.filter(p=>ingredientNames(p[kind]).some(n=>C.nameKey(n)===C.nameKey(entry.name))).length;
   return '<tr data-registry-name="'+e(entry.name.toLowerCase())+'"><td><div class="item-cell">'+(kind==='allergens'?thumb(entry.image):(C.resolveImage(content.settings,'ingredient',entry.image)?thumb(C.resolveImage(content.settings,'ingredient',entry.image)):''))+'<b>'+e(entry.name)+'</b></div></td><td>'+used+'</td><td><div class="row-actions">'+btn('registry-edit','Изменить',String(i))+btn('registry-delete','Удалить',String(i),'danger')+'</div></td></tr>';
 }).join('');
 panel.innerHTML='<div class="surface"><div class="toolbar"><input class="search" id="registrySearch" placeholder="Поиск…" aria-label="Поиск по справочнику"><button class="button primary" data-action="registry-add">+ Добавить '+(kind==='ingredients'?'составляющую':'аллерген')+'</button></div><div class="table-wrap"><table><thead><tr><th>Название на польском</th><th>Товаров</th><th></th></tr></thead><tbody>'+list+'</tbody></table></div>'+(rows.length?'':'<p class="empty">Справочник пуст.</p>')+'</div>';
 $('#registrySearch').oninput=ev=>{const q=C.nameKey(ev.target.value);panel.querySelectorAll('[data-registry-name]').forEach(row=>row.hidden=!C.nameKey(row.dataset.registryName).includes(q))};
}
function addons(){
 const list=content.products.filter(p=>p.category==='extras');
 panel.innerHTML='<div class="surface"><div class="toolbar"><input class="search" id="addonSearch" placeholder="Поиск добавки…" aria-label="Поиск добавки"><button class="button primary" data-action="add">+ Добавить добавку</button></div><div class="table-wrap"><table><thead><tr><th>Добавка</th><th>Порция</th><th>Цена</th><th>Статус</th><th></th></tr></thead><tbody>'+list.map(p=>'<tr data-addon-name="'+e(p.name)+'"><td><div class="item-cell">'+thumb(C.resolveImage(content.settings,'addon',p.image))+'<b>'+e(p.name)+'</b></div></td><td>'+e([p.quantity,p.weight].filter(Boolean).join(' · '))+'</td><td class="price">'+p.price.toFixed(2).replace('.',',')+' zł</td><td>'+status(p)+'</td><td><div class="row-actions">'+btn('stock',p.available?'В стоп-лист':'Возвратить',p.id)+btn('edit','Изменить',p.id)+btn('toggle',p.visible?'Скрыть':'Показать',p.id)+btn('delete','Удалить',p.id,'danger')+'</div></td></tr>').join('')+'</tbody></table></div>'+(list.length?'':'<p class="empty">Добавок пока нет.</p>')+'</div>';
 $('#addonSearch').oninput=ev=>{const q=C.nameKey(ev.target.value);panel.querySelectorAll('[data-addon-name]').forEach(row=>row.hidden=!C.nameKey(row.dataset.addonName).includes(q))};
}
function picker(kind,selected,options){
 const chosen=new Set(selected.map(C.nameKey)),rows=[...options];
 for(const value of selected)if(!rows.some(x=>C.nameKey(x.value)===C.nameKey(value)))rows.push({value,label:value});
 rows.sort((a,b)=>Number(chosen.has(C.nameKey(b.value)))-Number(chosen.has(C.nameKey(a.value))));
 return '<div class="catalog-picker full" data-picker="'+kind+'"><input type="search" placeholder="Поиск в списке…" aria-label="Поиск в списке"><div class="picker-list">'+rows.map(x=>'<label class="picker-option" data-choice-label="'+e(x.label)+'"><input type="checkbox" data-choice value="'+e(x.value)+'" '+(chosen.has(C.nameKey(x.value))?'checked':'')+'><span>'+e(x.label)+'</span></label>').join('')+'</div>'+(rows.length?'':'<div class="muted">Список пуст. Добавьте позиции в справочник.</div>')+'</div>';
}
function recipePicker(kind,value){
 const selected=ingredientNames(value);
 return picker(kind,selected,C.catalog(content,kind).map(x=>({value:selected.find(n=>C.nameKey(n)===C.nameKey(x.name))||x.name,label:x.name})));
}
function addonPicker(item){
 const ids=C.productExtraIds(item,content.products),enabled=ids.length>0;
 return section('Добавки')+checkbox('withExtras','Предлагать добавки к товару',enabled)+'<div class="full" id="addonChoices" '+(enabled?'':'hidden')+'>'+picker('extraIds',ids,content.products.filter(p=>p.category==='extras').map(p=>({value:p.id,label:p.name+' · '+p.price.toFixed(2).replace('.',',')+' zł'+(!p.visible||!p.available?' (недоступна)':'')})))+'</div>';
}
function bindPickers(){
 fields.querySelectorAll('[data-picker]').forEach(box=>{if(box.dataset.picker!=='extraIds')box.onchange=ev=>{if(ev.target.matches('[data-choice]')){const verified=fields.querySelector('[name=verified]');if(verified)verified.checked=false}};box.querySelector('input[type=search]').oninput=ev=>{const q=C.nameKey(ev.target.value);box.querySelectorAll('[data-choice-label]').forEach(row=>row.hidden=!C.nameKey(row.dataset.choiceLabel).includes(q))}});
 const enabled=fields.querySelector('[name=withExtras]'),category=fields.querySelector('[name=category]'),choices=fields.querySelector('#addonChoices');
 if(enabled&&choices){const sync=()=>{const disabled=category?.value==='extras';enabled.disabled=disabled;if(disabled)enabled.checked=false;choices.hidden=!enabled.checked||disabled};enabled.onchange=sync;if(category)category.onchange=sync;sync()}
}
const selectedValues=kind=>[...fields.querySelectorAll('[data-picker="'+kind+'"] [data-choice]:checked')].map(x=>x.value);
function openRegistry(kind,index){
 const rows=C.catalog(content,kind),item=index===null?{name:'',image:''}:rows[index];if(!item)return;
 edit={tab:kind,registry:true,index,item:structuredClone(item),isNew:index===null};
 $('#modalHeading').textContent=(index===null?'Добавить ':'Редактировать ')+(kind==='ingredients'?'составляющую':'аллерген');
 $('#formError').textContent='';fields.innerHTML='<div class="fields">'+field('name','Название на польском',item.name,{required:true,full:true,max:160})+imageEditor(item.image,'image',kind==='allergens'?'Иконка аллергена':'Изображение')+'</div>';bindImage(fields);dialog.showModal();
}
function saveRegistry(){
 const kind=edit.tab,rows=structuredClone(C.catalog(content,kind)),fd=new FormData(form),name=String(fd.get('name')||'').trim();
 if(!name||name.includes(',')||rows.some((x,i)=>i!==edit.index&&C.nameKey(x.name)===C.nameKey(name))){$('#formError').textContent='Введите уникальное название без запятых.';return false}
 const entry={name,image:String(fd.get('image')||'')},next=structuredClone(content);
 if(edit.isNew)rows.push(entry);else{
   const previous=rows[edit.index];rows[edit.index]=entry;
   if(previous.name!==name)for(const p of next.products){const values=ingredientNames(p[kind]);if(values.some(n=>C.nameKey(n)===C.nameKey(previous.name))){p[kind]=values.map(n=>C.nameKey(n)===C.nameKey(previous.name)?name:n).join(', ');p.verified=false}}
 }
 next.settings[C.catalogKey(kind)]=rows;return persist(next);
}
function newItem(){
 if(tab==='products'||tab==='addons'){if(tab==='addons'&&!content.categories.some(c=>c.id==='extras')){notify('Сначала создайте или восстановите категорию Dodatki.',true);return null}if(!content.categories.length){notify('Сначала создайте категорию.',true);return null}return {id:id('product'),category:tab==='addons'?'extras':categoryFilter||content.categories[0].id,name:'',quantity:'',description:'',price:0,tile:0,image:'',weight:'',energy:'',ingredients:'',allergens:'',protein:'',fat:'',carbs:'',visible:true,available:true,newProduct:false,verified:false,extraIds:[]}}
 if(tab==='categories')return {id:id('cat'),name:'',visible:true,quick:false,quickName:'',tile:0,image:''};
 return {id:id('banner'),title:'',subtitle:'',button:'Zobacz menu',category:content.categories[0]?.id||'',image:'',tile:0,visible:true}
}
function openEditor(item,isNew=false){if(!unlocked)return;edit={tab:tab==='addons'?'products':tab,id:item.id,item:structuredClone(item),isNew};$('#modalHeading').textContent=(isNew?'Добавить ':'Редактировать ')+({products:'товар',categories:'категорию',banners:'баннер',addons:'добавку'}[tab]);$('#formError').textContent='';let f='';
 if(tab==='products'||tab==='addons')f=field('name','Название блюда',item.name,{required:true,full:true})+'<label class="field"><span>Категория</span><select name="category" required>'+(tab==='addons'?'<option value="extras">Dodatki</option>':categoryOptions(item.category))+'</select></label>'+field('price','Цена, zł',item.price,{type:'number',required:true})+field('quantity','Порция (например, 8 szt.)',item.quantity)+field('weight','Вес / объём',item.weight)+field('description','Краткое описание',item.description,{area:true,full:true,max:1000})+imageEditor(item.image)+section('Состав')+recipePicker('ingredients',item.ingredients)+section('Аллергены')+recipePicker('allergens',item.allergens)+(item.category==='extras'&&tab==='addons'?'':addonPicker(item))+section('Пищевая ценность')+field('energy','Энергия (например, 189 kcal / 100 g)',item.energy)+field('protein','Белки',item.protein)+field('fat','Жиры',item.fat)+field('carbs','Углеводы',item.carbs)+checkbox('verified','Состав и пищевая ценность проверены по реальной рецептуре',item.verified)+section('Видимость товара')+checkbox('visible','Показывать на сайте',item.visible)+checkbox('available','Доступен к заказу (снять галочку для стоп-листа)',item.available)+checkbox('newProduct','Метка «Новинка»',item.newProduct);
 else if(tab==='categories')f=field('name','Название категории',item.name,{required:true,full:true})+checkbox('visible','Показывать категорию на сайте',item.visible)+checkbox('quick','Показывать в быстрых переходах под баннерами',item.quick)+field('quickName','Подпись быстрого перехода',item.quickName,{full:true})+imageEditor(item.image||'');
 else f=field('title','Заголовок (можно в несколько строк)',item.title,{area:true,full:true,required:true,max:150})+field('subtitle','Подзаголовок',item.subtitle,{full:true})+field('button','Текст кнопки',item.button)+'<label class="field"><span>Переход в категорию</span><select name="category"><option value="">Без ссылки</option>'+categoryOptions(item.category)+'</select></label>'+imageEditor(item.image)+checkbox('visible','Показывать баннер',item.visible);
 if(tab==='products'||tab==='addons'||tab==='categories')f+=seoEditor(item,tab);fields.innerHTML='<div class="fields">'+f+'</div>';bindImage(fields);bindPickers();dialog.showModal();
}
form.onsubmit=ev=>{ev.preventDefault();if(!unlocked||!edit||needsSync())return;if(fields.querySelector('[data-upload]:disabled')){$('#formError').textContent='Дождитесь загрузки фото.';return}if(edit.registry){if(saveRegistry()){dialog.close();edit=null;render()}return}
 const o={...edit.item,...Object.fromEntries(new FormData(form))};for(const ch of fields.querySelectorAll('input[type=checkbox][name]'))o[ch.name]=ch.checked;
 if(edit.tab==='products'){
   for(const kind of ['ingredients','allergens']){
     const selected=selectedValues(kind),previous=ingredientNames(edit.item[kind]);
     if(selected.length===previous.length&&selected.every(n=>previous.includes(n)))o[kind]=edit.item[kind];else{o[kind]=selected.join(', ')}
   }
   const ids=o.withExtras&&o.category!=='extras'?selectedValues('extraIds'):[];
   if(o.withExtras&&o.category!=='extras'&&!ids.length){$('#formError').textContent='Выберите хотя бы одну добавку или снимите галочку.';return}
   o.extraIds=ids;
   delete o.withExtras;
 }if('price'in o)o.price=Number(o.price);if(edit.tab==='products'||edit.tab==='categories'){if(o.seoSlug&&!SEO.validSlug(o.seoSlug)){ $('#formError').textContent='Адрес: только латинские буквы, цифры и дефисы.';return}if(!edit.isNew&&!o.seoSlug&&o.name!==edit.item.name)o.seoSlug=SEO.slug(edit.item);}for(const k of ['name','title'])if(k in o&&!o[k].trim()){$('#formError').textContent='Введите название.';return}const list=[...content[edit.tab]],i=list.findIndex(x=>x.id===o.id);if(i<0)list.push(o);else list[i]=o;if(persist({...content,[edit.tab]:list})){dialog.close();edit=null;render()}};
$('#closeEditor').onclick=$('#cancelEditor').onclick=()=>{dialog.close();edit=null};
function publicationRows(rows){
 const kinds={add:['Добавление','change-add'],update:['Изменение','change-update'],remove:['Удаление','change-remove'],order:['Порядок','change-order']};
 return rows.map(row=>{const [label,cls]=kinds[row.kind];return '<article class="change-row"><div class="change-head"><div><div class="change-context">'+e(row.group)+'</div><h3>'+e(row.title)+'</h3></div><span class="change-badge '+cls+'">'+label+'</span></div>'+(row.details.length?'<div class="change-details">'+row.details.map(d=>'<div class="change-field"><span class="change-label">'+e(d.label)+'</span>'+(row.kind==='add'?'<span class="change-new">'+e(d.after)+'</span>':'<div class="change-values"><span class="change-old">'+e(d.before)+'</span><span class="change-arrow" aria-hidden="true">→</span><span class="change-new">'+e(d.after)+'</span></div>')+'</div>').join('')+'</div>':'')+'</article>'}).join('');
}
function acceptMerged(next,backup=false){
 const clean=C.clean(next);
 if(backup)C.backupDraft(content,revision,draftBase);
 const saved=C.save(clean,publishedRevision,publishedContent);
 content=saved.content;revision=saved.revision;draftBase=saved.base;
}
function synchronize(r){
 setPublishedBrand(r.content.settings);
 if(revision===r.revision){
   publishedContent=r.content;publishedRevision=r.revision;remote=true;draftBase=r.content;
   C.save(content,revision,draftBase);return;
 }
 publishedContent=r.content;publishedRevision=r.revision;remote=true;
 const plan=RolloniChanges.merge(draftBase,content,publishedContent);
 if(!plan.conflicts.length){
   try{acceptMerged(plan.content);if(unlocked)notify('Черновик синхронизирован с актуальной версией.');return}catch(err){console.warn('ROLLONI: review required',err.message)}
 }
}
function reconcilePlan(choices=new Set()){
 let base=draftBase;
 if(base){try{C.clean(RolloniChanges.merge(base,content,publishedContent).content)}catch{base=null}}
 return RolloniChanges.merge(base,content,publishedContent,choices);
}
function reconcileView(){
 const plan=reconcilePlan();
 const intro=!plan.legacy?'Совместимые изменения уже будут объединены. Выберите спорные значения, которые хотите взять из своего черновика. Остальные останутся как на сайте.':'Черновик создан до сохранения исходной версии. Нельзя определить, какие отличия сделал ты, а какие появились после публикации другом. Отметь только свои изменения, которые нужно перенести. Ничего не отмечено — останется актуальная версия сайта.';
 panel.innerHTML='<div class="surface publish-card changes-card"><div class="changes-heading"><h2>Синхронизация черновика</h2></div><p class="changes-warning" role="status">'+e(intro)+'</p>'+
 '<div class="change-list sync-list">'+plan.conflicts.map((c,i)=>'<label class="change-row sync-choice"><input type="checkbox" data-sync-choice="'+i+'"><div><div class="change-context">'+e(c.group)+'</div><h3>'+e(c.label)+'</h3><div class="sync-values"><div><small>На сайте сейчас</small><span>'+e(c.remote)+'</span></div><div><small>Мой черновик</small><span>'+e(c.local)+'</span></div></div></div></label>').join('')+'</div>'+
 '<div class="publish-actions changes-actions"><button class="button primary" data-action="reconcile">Синхронизировать выбранное</button><button class="button secondary" data-action="export">Скачать старый черновик JSON</button></div><p class="muted">Синхронизация сохранит резервную копию черновика в этом браузере. На сайт ничего не публикуется до отдельного подтверждения.</p></div>';
 panel.querySelector('[data-action="reconcile"]').onclick=async ev=>{
   ev.stopPropagation();if(publishing||!unlocked)return;
   const chosen=new Set([...panel.querySelectorAll('[data-sync-choice]:checked')].map(el=>plan.conflicts[Number(el.dataset.syncChoice)]?.key).filter(Boolean));
   const g=generation,expected=publishedRevision,button=ev.currentTarget;button.disabled=true;
   try{
     const fresh=await C.published();if(g!==generation||!unlocked)return;
     if(!fresh.remote)throw Error('База недоступна. Черновик не изменён.');
     if(fresh.revision!==expected){synchronize(fresh);render();notify('Версия сайта снова изменилась. Проверьте список.',true);return}
     const merged=reconcilePlan(chosen);acceptMerged(merged.content,true);environment();render();notify('Черновик синхронизирован. Проверьте изменения перед публикацией.');
   }catch(err){if(g===generation&&unlocked){notify(err.message,true);button.disabled=false}}
 };
}
function publishView(){
 if(needsSync()){reconcileView();return}
 const {rows}=currentChanges(),count=rows.length,photos=M.pending(publishedContent,content),conflict=count>0&&revision!==publishedRevision,blocked=!count||!remote||conflict||publishing;
 panel.innerHTML='<div class="surface publish-card changes-card"><div class="changes-heading"><h2>Изменения к публикации</h2><span class="change-total">'+count+'</span></div>'+
 (count?'<div class="change-list">'+publicationRows(rows)+'</div>':'<div class="changes-empty"><span class="changes-check" aria-hidden="true">✓</span><h3>Нет изменений</h3></div>')+
 (photos.length?'<p class="media-publish-info">Новых файлов: '+photos.length+' · '+Math.ceil(photos.reduce((sum,f)=>sum+f.size,0)/1024)+' КБ. Остальные фото не загружаются.</p>':'')+(publishing&&publishMessage?'<p role="status" class="media-publish-info">'+e(publishMessage)+'</p>':'')+(conflict?'<p class="changes-warning" role="alert">Опубликованная версия изменилась. Экспортируйте черновик, затем загрузите актуальную версию и внесите изменения повторно.</p>':'')+
 '<div class="publish-actions changes-actions"><button class="button primary" data-action="publish" '+(blocked?'disabled':'')+'>'+(publishing?'Публикуем…':'Опубликовать изменения'+(count?' ('+count+')':''))+'</button>'+(count?'<button class="button secondary danger" data-action="reset" '+(publishing?'disabled':'')+'>Отменить все изменения</button>':'')+'</div></div>'+
 '<div class="surface publish-card"><h2>SEO-страницы</h2><p>Обновляются из опубликованного каталога. Индексация: '+(SEO.canIndex(publishedContent.settings)?'включена':'выключена')+'.</p><button class="button secondary" data-action="seo-refresh" '+(publishing||!remote?'disabled':'')+'>Обновить SEO-страницы</button></div>'+
 '<details class="surface publish-card backup-card"><summary>Резервная копия и импорт</summary><div class="publish-actions"><button class="button secondary" data-action="export">Экспортировать каталог JSON</button><button class="button secondary" data-action="import" '+(publishing?'disabled':'')+'>Импорт</button>'+(C.recovery()?'<button class="button secondary" data-action="recovery">Скачать предыдущий черновик JSON</button>':'')+'</div></details>';
}

const A=window.RolloniAutoTranslate;
let flushTranslations=null;
const translationView={group:'Товары',category:'',query:'',page:0};
function translations(){
 const I=window.RolloniI18n,langs=['pl','en','uk','ru'],sources=A.sources(content,C),groups=['Товары','Категории','Составляющие','Аллергены','Добавки','Слайд-шоу','Настройки сайта','Пункты самовывоза','Зоны доставки'];
 const current=new Map((content.settings.localeTranslations||[]).map(r=>[r.source,{...r}]));
 const rows=[...sources].sort((a,b)=>a[0].localeCompare(b[0],'pl')),byGroup=new Map(groups.map(g=>[g,rows.filter(([,k])=>k.has(g))])),blank=new Map(),pageSize=25;
 const suggestion=(s,lang)=>I.known(s,lang,blank)||(lang==='pl'?s:'');
 let dirty=false;
 if(!byGroup.has(translationView.group))translationView.group=groups[0];
 if(!content.categories.some(c=>c.id===translationView.category))translationView.category='';
 panel.innerHTML='<form class="surface translations-surface" id="translationForm"><div class="translation-tabs" role="group" aria-label="Разделы переводов">'+groups.map(g=>'<button type="button" data-translation-group="'+e(g)+'" aria-pressed="'+(g===translationView.group)+'">'+e(g)+' <span>'+byGroup.get(g).length+'</span></button>').join('')+'</div>'+
 '<div class="toolbar translation-toolbar"><div class="toolbar-left"><select id="translationCategory" aria-label="Категория товаров" '+(translationView.group==='Товары'?'':'hidden')+'><option value="">Все категории товаров</option>'+content.categories.filter(c=>c.id!=='extras').map(c=>'<option value="'+e(c.id)+'" '+(c.id===translationView.category?'selected':'')+'>'+e(c.name)+'</option>').join('')+'</select><input id="translationSearch" class="search" type="search" value="'+e(translationView.query)+'" placeholder="Поиск текста или перевода" aria-label="Поиск текста или перевода"></div><span id="translationDirty" class="muted" role="status"></span><button class="button primary" id="saveTranslations" type="submit">Сохранить переводы</button></div>'+
 '<div class="table-wrap translation-table-wrap"><table class="translation-table"><colgroup><col class="translation-original-col">'+langs.map(()=>'<col>').join('')+'</colgroup><thead><tr><th scope="col">Исходный текст</th>'+langs.map(lang=>'<th scope="col">'+I.codes[lang]+'</th>').join('')+'</tr></thead><tbody id="translationRows"></tbody></table></div>'+
 '<div class="translation-footer"><span id="translationCount" class="muted"></span><div class="translation-pagination"><button type="button" class="icon-button" id="translationPrev" aria-label="Предыдущая страница">‹</button><span id="translationPage" class="muted"></span><button type="button" class="icon-button" id="translationNext" aria-label="Следующая страница">›</button></div></div></form>';
 const form=$('#translationForm'),body=$('#translationRows');
 function filtered(){
  let list=byGroup.get(translationView.group)||[];
  if(translationView.group==='Товары'&&translationView.category){
   const allowed=A.sources({...content,products:content.products.filter(p=>p.category===translationView.category)},C);
   list=list.filter(([s])=>allowed.get(s)?.has('Товары'));
  }
  const q=translationView.query.trim().toLocaleLowerCase();
  return q?list.filter(([s])=>[s,...langs.map(l=>current.get(s)?.[l]||suggestion(s,l))].some(v=>String(v).toLocaleLowerCase().includes(q))):list;
 }
 let visibleRows=[];
 function draw(){
  const list=filtered(),pages=Math.max(1,Math.ceil(list.length/pageSize));
  translationView.page=Math.min(Math.max(0,translationView.page),pages-1);
  const offset=translationView.page*pageSize;visibleRows=list.slice(offset,offset+pageSize);
  body.innerHTML=visibleRows.map(([s],i)=>'<tr><th scope="row" class="translation-original">'+e(s)+'</th>'+langs.map(lang=>'<td><textarea rows="2" maxlength="4000" lang="'+lang+'" aria-label="'+I.codes[lang]+': '+e(s)+'" data-translation-row="'+i+'" data-translation-lang="'+lang+'" placeholder="'+e(suggestion(s,lang))+'">'+e(current.get(s)?.[lang]||'')+'</textarea></td>').join('')+'</tr>').join('')||'<tr><td colspan="5" class="empty">Нет текстов в этом разделе.</td></tr>';
  $('#translationCount').textContent=list.length?'Показано '+(offset+1)+'–'+Math.min(offset+pageSize,list.length)+' из '+list.length:'0 текстов';
  $('#translationPage').textContent=(translationView.page+1)+' / '+pages;
  $('#translationPrev').disabled=translationView.page===0;$('#translationNext').disabled=translationView.page>=pages-1;
 }
 form.querySelector('.translation-tabs').onclick=ev=>{
  const b=ev.target.closest('[data-translation-group]');if(!b)return;translationView.group=b.dataset.translationGroup;translationView.page=0;
  form.querySelectorAll('[data-translation-group]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  $('#translationCategory').hidden=translationView.group!=='Товары';draw();
 };
 $('#translationCategory').onchange=ev=>{translationView.category=ev.target.value;translationView.page=0;draw()};
 $('#translationSearch').oninput=ev=>{translationView.query=ev.target.value;translationView.page=0;draw()};
 $('#translationPrev').onclick=()=>{translationView.page--;draw()};$('#translationNext').onclick=()=>{translationView.page++;draw()};
 body.oninput=ev=>{
  const input=ev.target.closest('[data-translation-lang]');if(!input)return;
  const source=visibleRows[Number(input.dataset.translationRow)]?.[0],lang=input.dataset.translationLang;
  if(!source||!langs.includes(lang))return;
  const entry={...current.get(source),source};
  if(input.value.trim())entry[lang]=input.value;else delete entry[lang];
  if(Object.keys(entry).length>1)current.set(source,entry);else current.delete(source);
  dirty=true;$('#translationDirty').textContent='Есть несохранённые изменения';
 };
 flushTranslations=()=>{
  if(!dirty)return true;if(publishing)return false;
  const settings={...content.settings},list=[...current.values()].map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v.trim()]))).sort((a,b)=>a.source.localeCompare(b.source,'pl'));
  if(list.length)settings.localeTranslations=list;else delete settings.localeTranslations;
  if(!persist({...content,settings}))return false;
  dirty=false;$('#translationDirty').textContent='Сохранено в черновик';return true;
 };
 form.onsubmit=ev=>{ev.preventDefault();flushTranslations()};
 draw();
}

function social(){
 const rows=C.socialLinks(content.settings);
 panel.innerHTML='<form class="surface form-surface" id="socialForm"><p class="muted">Укажите ссылки на свои страницы. Пустая ссылка отображается как неактивная иконка; скрытые соцсети не показываются.</p><div id="socialRows"></div><div class="form-bottom"><button class="button primary" type="submit">Сохранить соцсети</button></div></form>';
 const form=document.querySelector('#socialForm'),list=document.querySelector('#socialRows');
 const read=()=>{for(const r of rows){r.url=form.elements['url-'+r.id].value.trim();r.enabled=form.elements['show-'+r.id].checked}};
 const draw=()=>{list.innerHTML=rows.map((r,i)=>'<div class="social-admin-row"><span class="social-admin-icon">'+RolloniSocial.icon(r.id)+'</span><label class="field"><span>'+C.socialNetworks[r.id].label+'</span><input type="url" maxlength="512" name="url-'+r.id+'" value="'+e(r.url)+'" placeholder="https://…"></label><label class="check-row"><input type="checkbox" name="show-'+r.id+'" '+(r.enabled?'checked':'')+'> Показывать</label><div class="social-order"><button type="button" class="icon-button" data-social-move="-1" data-index="'+i+'" aria-label="Выше" '+(!i?'disabled':'')+'>↑</button><button type="button" class="icon-button" data-social-move="1" data-index="'+i+'" aria-label="Ниже" '+(i===rows.length-1?'disabled':'')+'>↓</button></div></div>').join('')};
 list.onclick=ev=>{const b=ev.target.closest('[data-social-move]');if(!b)return;read();const i=Number(b.dataset.index),j=i+Number(b.dataset.socialMove);if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]];draw()};
 form.onsubmit=ev=>{ev.preventDefault();read();for(const r of rows){if(r.url&&!C.socialUrl(r.id,r.url)){notify('Укажите HTTPS-ссылку на '+C.socialNetworks[r.id].label+'.',true);form.elements['url-'+r.id].focus();return}}if(persist({...content,settings:{...content.settings,socialLinks:rows}}))render()};
 draw();
}
function render(){if(!unlocked)return;RolloniZonesAdmin.dispose();RolloniPickupsAdmin.dispose();document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));$('#pageTitle').textContent=names[tab];({products,categories,ingredients:()=>registryRows('ingredients'),allergens:()=>registryRows('allergens'),addons,banners,pickups:()=>RolloniPickupsAdmin.mount({panel,settings:content.settings,save:rows=>persist({...content,settings:{...content.settings,pickupLocations:rows}}),notify,id,refresh:render}),zones:()=>RolloniZonesAdmin.mount({panel,settings:content.settings,save:rows=>persist({...content,settings:{...content.settings,deliveryZones:rows}}),notify,id,refresh:render}),settings,social,translations,publish:publishView}[tab])()}
let fetchingPublished=false;
async function refreshPublished(){
  if(!unlocked||fetchingPublished||publishing||dialog.open)return;fetchingPublished=true;const g=generation;
  try{const r=await C.published();if(g!==generation||!unlocked||publishing||tab!=='publish')return;if(!r.remote){remote=false;environment();if(tab==='publish')render();return}
    const changed=r.revision!==publishedRevision||!remote;
    if(changed)synchronize(r);
    environment();if(tab==='publish'&&changed)render();
  }catch(err){if(g===generation&&unlocked)notify(err.message,true)}finally{fetchingPublished=false}
}
function changeTab(next){if(publishing)return;if(tab==='translations'&&flushTranslations&&!flushTranslations())return;flushTranslations=null;if(needsSync()&&next!=='publish'){notify('Сначала синхронизируйте черновик с сайтом.',true);next='publish'}tab=next;render();if(next==='publish')refreshPublished()}
$('#nav').onclick=ev=>{const b=ev.target.closest('[data-tab]');if(b)changeTab(b.dataset.tab)};$('#openPublish').onclick=()=>changeTab('publish');
function download(snapshot=content,filename='content.json'){const blob=new Blob([JSON.stringify(C.clean(snapshot),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
$('#importFile').onchange=async ev=>{const f=ev.target.files[0];if(!unlocked||publishing||!f)return;try{const imported=C.clean(JSON.parse(await f.text()));if(confirm('Заменить текущий черновик содержимым файла?')&&persist(imported))render()}catch(err){notify(err.message,true)}finally{ev.target.value=''}};
panel.onclick=async ev=>{if(!unlocked||publishing)return;const b=ev.target.closest('[data-action]');if(!b)return;const action=b.dataset.action, key=b.dataset.id;
 if(action==='export'){download();return}if(action==='recovery'){const saved=C.recovery();if(saved)download(saved,'content-recovery.json');return}if(action==='import'){$('#importFile').click();return}
 if(action==='reset'){
   if(publishing||!confirm('Отменить все неопубликованные изменения?'))return;
   const g=generation;
   try{const r=await C.published();if(g!==generation||!unlocked)return;if(!r.remote)throw Error('База недоступна. Черновик сохранён.');publishedContent=r.content;publishedRevision=r.revision;revision=r.revision;draftBase=r.content;remote=true;setPublishedBrand(r.content.settings);if(persist(r.content)){try{await M.discardUnused(r.content)}catch{}if(g!==generation||!unlocked)return;notify('Изменения отменены');render()}}catch(err){notify(err.message,true)}return;
 }
 if(action==='seo-refresh'){
   if(publishing||!remote)return;const g=generation;publishing=true;publishMessage='Обновляем SEO-страницы…';render();
   try{const session=await C.verifySession();if(g!==generation||!unlocked)return;if(!session)throw Error('Сессия истекла');await C.publishSeo(session.access_token);if(g===generation&&unlocked)notify('SEO-страницы обновлены')}
   catch(err){if(g===generation&&unlocked)notify('SEO: '+err.message,true)}
   finally{if(g===generation){publishing=false;publishMessage='';render()}}return;
 }
 if(action==='publish'){
   if(publishing)return;const initial=currentChanges();if(!initial.rows.length||!remote||revision!==publishedRevision)return;
   if(!confirm('Опубликовать '+initial.rows.length+' изменений для всех посетителей сайта?'))return;
   const g=generation, expected=revision;let snapshot=C.clean(content),delta=initial.delta,failed=false;publishing=true;publishMessage='Проверяем изменения…';render();
   const active=()=>g===generation&&unlocked;
   const progress=message=>{publishMessage=message;if(active()){if(tab==='publish')render();else notify(message)}};
   try{
     C.assertFilePaths(snapshot);
     const session=await C.verifySession();if(g!==generation||!unlocked)return;
     if(!session){lock('Сессия завершена. Войдите снова.');return}token=session.access_token;
     const latest=await C.published();if(!active())return;if(!latest.remote||latest.revision!==expected)throw Error('Опубликованная версия изменилась. Обновите список изменений.');
     const newPaths=M.newPaths(publishedContent,snapshot);
     if(newPaths.length){
       const files=await M.filesFor(publishedContent,snapshot);if(!active())return;
       for(const batch of M.batches(files)){
         progress('Загружаем новые фото в GitHub…');
         const session=await C.verifySession();if(!active())return;if(!session){lock('Сессия завершена. Войдите снова.');return}token=session.access_token;
         await C.uploadMedia(batch,token);if(!active())return;
       }
       progress('Проверяем появление фото на GitHub Pages…');
       await M.waitForSite(newPaths,new URL('../',location.href),{active,onProgress:n=>progress('Ждём публикацию '+n+' фото на GitHub Pages…')});if(!active())return;
     }
     progress('Публикуем изменения каталога…');
     const freshSession=await C.verifySession();if(!active())return;if(!freshSession){lock('Сессия завершена. Войдите снова.');return}token=freshSession.access_token;
     const rev=await C.publishDelta(delta,expected,token);if(g!==generation||!unlocked)return;
     publishedContent=snapshot;setPublishedBrand(snapshot.settings);publishedRevision=rev;revision=rev;draftBase=snapshot;C.save(content,revision,draftBase);try{await M.finish(snapshot,content)}catch{}if(!active())return;environment();progress('Обновляем SEO-страницы…');try{const session=await C.verifySession();if(!active())return;if(!session)throw Error('Сессия истекла');await C.publishSeo(session.access_token);if(active())notify('Изменения и SEO-страницы опубликованы')}catch(err){if(active())notify('Каталог опубликован. SEO-страницы пока не обновились: '+err.message,true)}
   }catch(err){if(g===generation&&unlocked){failed=true;notify(err.message,true)}}
   finally{if(g===generation){publishing=false;publishMessage='';render();if(failed)void refreshPublished()}}return;
 }
 if(isRegistry(tab)){
   const index=Number(key),rows=C.catalog(content,tab),entry=rows[index];
   if(action==='registry-add'){openRegistry(tab,null);return}
   if(action==='registry-edit'){openRegistry(tab,index);return}
   if(action==='registry-delete'&&entry){
     if(content.products.some(p=>ingredientNames(p[tab]).some(n=>C.nameKey(n)===C.nameKey(entry.name)))){notify('Сначала уберите эту позицию из состава товаров.',true);return}
     if(!confirm('Удалить «'+entry.name+'» из справочника?'))return;
     if(persist({...content,settings:{...content.settings,[C.catalogKey(tab)]:rows.filter((_,i)=>i!==index)}}))render();
   }
   return;
 }
 if(!['products','categories','banners','addons'].includes(tab))return;
 const group=tab==='addons'?'products':tab;
 const list=content[group],idx=list.findIndex(x=>x.id===key),item=list[idx];
 if(action==='add'){const x=newItem();if(x)openEditor(x,true);return}
 if(!item)return;if(action==='edit'){openEditor(item);return}
 let next=structuredClone(content), rows=next[group],x=rows[idx];
 if(action==='toggle')x.visible=!x.visible;
 else if(action==='stock')x.available=!x.available;
 else if(action==='delete'){if(tab==='categories'&&next.products.some(p=>p.category===key)){notify('Сначала переместите товары из этой категории.',true);return}if(!confirm('Удалить «'+(item.name||item.title)+'» из черновика?'))return;rows.splice(idx,1);if(group==='products'&&item.category==='extras')next.products.forEach(p=>{if(Array.isArray(p.extraIds))p.extraIds=p.extraIds.filter(id=>id!==key)});if(tab==='categories')next.banners.forEach(b=>{if(b.category===key)b.category=''});}
 else if(action==='up'||action==='down'){const n=idx+(action==='up'?-1:1);if(n<0||n>=rows.length)return;[rows[idx],rows[n]]=[rows[n],rows[idx]]}
 else return;
 if(persist(next))render();
};
const authScreen=$('#authScreen'),authForm=$('#authForm'),authChecking=$('#authChecking'),authError=$('#authError'),layout=$('#adminLayout');
function setPublishedBrand(settings){C.applyLogo(settings);const name=settings.brand||'ROLLONI.PL';document.title=name+' · Редактор сайта';$('.breadcrumb').textContent=name+' / Сайт'}
// The login screen uses the same public settings; no admin credentials needed.
void C.published().then(r=>{if(!unlocked)setPublishedBrand(r.content.settings)}).catch(()=>{});
function showError(message){authError.textContent=message||'';authError.hidden=!message}
function lock(message=''){
  generation++;flushTranslations=null;RolloniZonesAdmin.dispose();RolloniPickupsAdmin.dispose();M.release();unlocked=false;token=null;content=undefined;publishedContent=undefined;draftBase=null;publishedRevision=null;revision=null;edit=null;remote=false;publishing=false;
  layout.hidden=true;layout.inert=true;if(dialog.open)dialog.close();panel.innerHTML='';fields.innerHTML='';
  $('#toast').hidden=true;authScreen.hidden=false;authChecking.hidden=true;authForm.hidden=false;authForm.reset();showError(message);
}
async function unlock(session){
  const g=++generation;authForm.hidden=true;authChecking.hidden=false;authChecking.textContent='Загружаем каталог…';showError('');
  C.migrateDraft();try{await M.open(session.user_id)}catch(err){console.warn('ROLLONI: local photo storage unavailable',err.message)}const r=await C.published();if(g!==generation)return;
  if(!r.remote)throw Error('База недоступна. Попробуйте войти позже.');
  const d=C.draft();content=d?.content||r.content;revision=d?(d.revision??(r.revision===0?0:null)):r.revision;draftBase=d?.base||(!d||revision===r.revision?r.content:null);remote=true;token=session.access_token;
  synchronize(r);tab=needsSync()?'publish':'products';search='';categoryFilter='';unlocked=true;environment();render();
  layout.inert=false;layout.hidden=false;authScreen.hidden=true;
}
authForm.onsubmit=async ev=>{
  ev.preventDefault();if(checking)return;checking=true;const g=generation,submit=authForm.querySelector('button');submit.disabled=true;showError('');
  const fd=new FormData(authForm),email=String(fd.get('email')||'').trim();
  try{const session=await C.login(email,String(fd.get('password')||''));authForm.reset();if(g!==generation){await C.logout();return}await unlock(session)}
  catch(err){C.forgetSession();lock(err.message||'Не удалось войти.');authForm.elements.email.value=email;authForm.elements.password.focus();}
  finally{checking=false;submit.disabled=false;}
};
$('#logoutBtn').onclick=async()=>{lock();try{await C.logout()}catch{showError('Вы вышли из редактора. Сервер не подтвердил завершение сессии.')}};
async function recheck(){
  if(!unlocked||checking)return;checking=true;const g=generation;
  try{const session=await C.verifySession();if(g!==generation)return;if(!session)lock('Сессия завершена или доступ отозван. Войдите снова.');else{token=session.access_token;if(tab==='publish'&&!publishing)void refreshPublished()}}
  finally{checking=false;}
}
window.addEventListener('focus',recheck);setInterval(recheck,60000);
window.addEventListener('pagehide',()=>{layout.hidden=true;layout.inert=true});
window.addEventListener('pageshow',async ev=>{if(ev.persisted){lock();authForm.hidden=true;authChecking.hidden=false;authChecking.textContent='Проверяем доступ…';try{const session=await C.verifySession();if(session)await unlock(session);else lock()}catch(err){lock(err.message)}}});
try{const session=await C.verifySession();if(session)await unlock(session);else lock()}catch(err){lock(err.message||'Не удалось проверить доступ.')}
})();

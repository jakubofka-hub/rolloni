/* Configure restaurant pickup points in the existing authenticated draft. */
(function(root){
'use strict';
const e=root.RolloniContent.esc;
let active=null,sequence=0;
function dispose(){
 sequence++;
 if(!active)return;
 const old=active;active=null;old.controller?.abort();old.map?.remove();
 if(old.row.isConnected){old.row.querySelector('[data-pickup-map]').hidden=true;old.row.querySelector('[data-pickup-open]').hidden=false;old.row.querySelector('[data-pickup-search]').disabled=true}
}
function validPoint(lat,lng){return lat!=null&&lng!=null&&lat!==''&&lng!==''&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lng))&&Math.abs(Number(lat))<=90&&Math.abs(Number(lng))<=180}
function rowHTML(x){
 const input=(key,label,value,attrs='')=>'<label class="field"><span>'+label+'</span><input data-pickup-field="'+key+'" value="'+e(value??'')+'" '+attrs+'></label>';
 return '<article class="pickup-editor-row" data-pickup-row="'+e(x.id)+'"><div class="pickup-heading"><h3>'+e(x.name||x.address||'Новый пункт')+'</h3><button type="button" class="icon-button danger" data-pickup-remove>Удалить</button></div><div class="pickup-layout"><div class="pickup-details">'+input('name','Название точки',x.name,'maxlength="160"')+input('address','Улица и номер дома',x.address,'required maxlength="300"')+input('city','Город',x.city,'maxlength="160"')+input('hours','Часы работы',x.hours,'maxlength="120" placeholder="12:00–22:00"')+'<details class="pickup-coordinates"><summary>Координаты вручную</summary><div class="pickup-coordinate-fields">'+input('lat','Широта',x.point?.lat,'type="number" step="any" min="-90" max="90"')+input('lng','Долгота',x.point?.lng,'type="number" step="any" min="-180" max="180"')+'</div></details><div class="pickup-map-status" data-pickup-coordinates role="status">'+(x.point?'Точка настроена: '+Number(x.point.lat).toFixed(6)+', '+Number(x.point.lng).toFixed(6):'Точка ещё не настроена')+'</div></div><div class="pickup-map-pane"><div class="pickup-map-tools"><button type="button" class="button secondary" data-pickup-search disabled>Найти адрес на карте</button></div><div data-pickup-map class="pickup-map" hidden aria-label="Карта пункта самовывоза"></div><button type="button" class="button secondary pickup-map-placeholder" data-pickup-open>Открыть карту</button><div class="pickup-map-status" data-pickup-status role="status">Нажмите на карту или перетащите метку.</div></div></div></article>';
}
function read(row){
 const values=Object.fromEntries([...row.querySelectorAll('[data-pickup-field]')].map(x=>[x.dataset.pickupField,x.value.trim()]));
 const {lat,lng,...fields}=values;if(!fields.address)throw Error('Введите адрес пункта самовывоза.');
 if(!validPoint(lat,lng))throw Error('Укажите точку на карте для пункта «'+(fields.name||fields.address)+'».');
 return {id:row.dataset.pickupRow,...fields,point:{lat:Number(lat),lng:Number(lng)}};
}
function mount({panel,settings,save,notify,id,refresh}){
 dispose();
 const items=settings.pickupLocations||[],key=root.ROLLONI_CONFIG?.geoapifyKey;
 panel.innerHTML='<form class="surface form-surface" id="pickupForm"><div class="toolbar"><div><b>Пункты самовывоза</b><div class="muted">Укажите адрес и поставьте метку на карте для каждого ресторана.</div></div><button class="button secondary" type="button" data-pickup-add>+ Добавить пункт</button></div><div id="pickupRows">'+items.map(rowHTML).join('')+'</div><p data-pickup-empty class="empty" '+(items.length?'hidden':'')+'>Пунктов пока нет. На сайте используется основной адрес без метки.</p><div class="form-bottom"><button class="button primary" type="submit">Сохранить пункты</button></div></form>';
 const form=panel.querySelector('#pickupForm'),rows=form.querySelector('#pickupRows');
 const empty=()=>form.querySelector('[data-pickup-empty]').hidden=!!rows.children.length;
 async function open(row){
  if(active?.row===row)return;
  dispose();const n=sequence,mapEl=row.querySelector('[data-pickup-map]'),openBtn=row.querySelector('[data-pickup-open]'),searchBtn=row.querySelector('[data-pickup-search]'),status=row.querySelector('[data-pickup-status]'),coord=row.querySelector('[data-pickup-coordinates]');
  const f=k=>row.querySelector('[data-pickup-field="'+k+'"]');
  const current=()=>n===sequence&&row.isConnected&&active?.row===row;
  const state={row,map:null,marker:null,controller:null};active=state;mapEl.hidden=false;openBtn.hidden=true;status.textContent='Загружаем карту…';
  let map,L;
  function showPoint(lat,lng,recenter=false){
   if(!validPoint(lat,lng)||!current())return;
   lat=Number(lat);lng=Number(lng);f('lat').value=lat.toFixed(7);f('lng').value=lng.toFixed(7);
   coord.textContent='Точка настроена: '+lat.toFixed(6)+', '+lng.toFixed(6);
   if(!map)return;
   if(!state.marker){state.marker=L.marker([lat,lng],{draggable:true,icon:L.divIcon({className:'pickup-pin-wrap',html:'<div class="pickup-pin"></div>',iconSize:[24,24],iconAnchor:[12,24]}),alt:'Пункт самовывоза'}).addTo(map);
    state.marker.on('dragstart',()=>state.controller?.abort());state.marker.on('dragend',()=>{const p=state.marker.getLatLng();showPoint(p.lat,p.lng);status.textContent='Метка перемещена.'});
   }else state.marker.setLatLng([lat,lng]);
   if(recenter)map.setView([lat,lng],17);
  }
  try{
   L=await root.RolloniZonesAdmin.loadLeaflet();if(!current())return;
   map=L.map(mapEl,{minZoom:3,maxZoom:19});state.map=map;
   const lat=f('lat').value,lng=f('lng').value,known=validPoint(lat,lng);
   const other=(settings.pickupLocations||[]).find(p=>p.point)?.point;
   map.setView(known?[Number(lat),Number(lng)]:other?[other.lat,other.lng]:[52.1,19.4],known?17:other?13:7);
   const osm='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
   L.tileLayer(key?'https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey='+encodeURIComponent(key):'https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:key?'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | © OpenMapTiles | '+osm:osm}).addTo(map);
   map.on('click',ev=>{state.controller?.abort();showPoint(ev.latlng.lat,ev.latlng.lng);status.textContent='Метка установлена.'});
   if(known)showPoint(lat,lng);status.textContent='Нажмите на карту или перетащите метку.';searchBtn.disabled=!key;
   for(const k of ['lat','lng'])f(k).onchange=()=>{state.controller?.abort();if(validPoint(f('lat').value,f('lng').value))showPoint(f('lat').value,f('lng').value,true);else{state.marker?.remove();state.marker=null;coord.textContent='Укажите обе координаты.'}};
   searchBtn.onclick=async()=>{
    const query=[f('address').value.trim(),f('city').value.trim()].filter(Boolean).join(', ');
    if(!query){status.textContent='Сначала введите адрес.';return}
    state.controller?.abort();const controller=new AbortController();state.controller=controller;searchBtn.disabled=true;status.textContent='Ищем адрес…';
    try{const params=new URLSearchParams({text:query,filter:'countrycode:pl',limit:'1',format:'json',apiKey:key});const r=await fetch('https://api.geoapify.com/v1/geocode/search?'+params,{signal:controller.signal,referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw Error('Ошибка поиска');const data=await r.json();if(!current()||controller.signal.aborted)return;const p=data.results?.[0];if(!p||!validPoint(p.lat,p.lon))throw Error('Адрес не найден');showPoint(p.lat,p.lon,true);status.textContent='Найдено: '+(p.formatted||query)+'. Проверьте положение метки.'}
    catch(err){if(current()&&!controller.signal.aborted)status.textContent='Не удалось найти адрес. Укажите точку на карте вручную.'}
    finally{if(current()&&state.controller===controller)searchBtn.disabled=false}
   };
   map.invalidateSize();
  }catch(err){if(current()){status.textContent='Карта недоступна. Можно ввести координаты вручную.';mapEl.hidden=true;openBtn.hidden=false;active=null}}
 }
 form.addEventListener('click',ev=>{
  if(ev.target.closest('[data-pickup-add]')){const first=!rows.children.length;rows.insertAdjacentHTML('beforeend',rowHTML({id:id('pickup'),name:'',address:first?settings.address:'',city:first?settings.city:'',hours:'',point:null}));empty();open(rows.lastElementChild);return}
  const row=ev.target.closest('[data-pickup-row]');if(!row)return;
  if(ev.target.closest('[data-pickup-remove]')){if(!confirm('Удалить пункт самовывоза из черновика?'))return;if(active?.row===row)dispose();row.remove();empty();return}
  if(ev.target.closest('[data-pickup-open]'))open(row);
 });
 form.addEventListener('change',ev=>{const row=ev.target.closest('[data-pickup-row]');if(!row||active?.row===row||!['lat','lng'].includes(ev.target.dataset.pickupField))return;const lat=row.querySelector('[data-pickup-field=lat]').value,lng=row.querySelector('[data-pickup-field=lng]').value;row.querySelector('[data-pickup-coordinates]').textContent=validPoint(lat,lng)?'Точка настроена: '+Number(lat).toFixed(6)+', '+Number(lng).toFixed(6):'Укажите обе координаты.'});
 form.onsubmit=ev=>{ev.preventDefault();try{const result=[...rows.children].map(read);if(save(result))refresh()}catch(err){notify(err.message,true)}};
 if(rows.firstElementChild)open(rows.firstElementChild);
}
root.RolloniPickupsAdmin={mount,dispose};
})(window);

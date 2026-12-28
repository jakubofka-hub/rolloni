/* Admin-only polygon editor. The existing authenticated draft/publish workflow
   owns persistence; this component never writes to the remote database. */
(function(root){
'use strict';
let activeMap=null,library=null,seq=0;
const C=root.RolloniContent,e=C.esc;
const money=n=>Number(n).toFixed(2).replace('.',',')+' zł';
function dispose(){seq++;if(activeMap){activeMap.remove();activeMap=null}}
function loadLeaflet(){
 if(root.L)return Promise.resolve(root.L);
 if(!library)library=new Promise((res,rej)=>{const css=document.createElement('link');css.rel='stylesheet';css.href='../vendor/leaflet/leaflet.css';document.head.append(css);const js=document.createElement('script');js.src='../vendor/leaflet/leaflet.js';js.onload=()=>res(root.L);js.onerror=()=>rej(Error('Не удалось загрузить карту'));document.head.append(js)}).catch(e=>{library=null;throw e});
 return library;
}
function mount({panel,settings,save,notify,id,refresh}){
 dispose();
 const zones=settings.deliveryZones||[],pickups=settings.pickupLocations||[];
 const persist=rows=>{try{return save(C.cleanDeliveryZones(rows,pickups))}catch(err){notify(err.message,true);return false}};
 const branch=z=>pickups.find(p=>p.id===z.pickupId)?.name||pickups.find(p=>p.id===z.pickupId)?.address||'Все рестораны';
 panel.innerHTML='<div class="surface zone-list"><div class="toolbar"><div><b>'+zones.length+' зон доставки</b><div class="muted">Если зоны пересекаются, действует первая активная зона в списке.</div></div><button class="button primary" id="zoneAdd">+ Добавить зону</button></div><div class="table-wrap"><table><thead><tr><th>Зона</th><th>Доставка</th><th>Мин. заказ</th><th>Бесплатно от</th><th>Время</th><th>Статус</th><th></th></tr></thead><tbody>'+(zones.map((z,i)=>'<tr><td><div class="zone-name"><span class="zone-color" style="background:'+e(z.color)+'"></span><div><b>'+e(z.name)+'</b><small>'+e(branch(z))+'</small></div></div></td><td>'+money(z.fee)+'</td><td>'+money(z.minimum)+'</td><td>'+(z.freeFrom==null?'—':money(z.freeFrom))+'</td><td>'+z.minMinutes+'–'+z.maxMinutes+' мин</td><td><span class="pill '+(z.enabled?'':'off')+'">'+(z.enabled?'Активна':'Отключена')+'</span></td><td><div class="row-actions"><button class="icon-button" data-z="up" data-i="'+i+'" '+(!i?'disabled':'')+' aria-label="Выше">↑</button><button class="icon-button" data-z="down" data-i="'+i+'" '+(i===zones.length-1?'disabled':'')+' aria-label="Ниже">↓</button><button class="icon-button" data-z="edit" data-i="'+i+'">Изменить</button><button class="icon-button" data-z="toggle" data-i="'+i+'">'+(z.enabled?'Отключить':'Включить')+'</button><button class="icon-button danger" data-z="delete" data-i="'+i+'">Удалить</button></div></td></tr>').join('')||'<tr><td colspan="7" class="empty">Зоны доставки ещё не настроены.</td></tr>')+'</tbody></table></div></div><div id="zoneEditor" hidden></div>';
 // Correct the empty table case without relying on HTML parser recovery.
 const tbody=panel.querySelector('tbody');if(!zones.length)tbody.innerHTML='<tr><td colspan="7" class="empty">Зоны доставки ещё не настроены.</td></tr>';
 const list=panel.querySelector('.zone-list'),editor=panel.querySelector('#zoneEditor');
 function edit(index){
  dispose();const g=seq;const z=index<0?{id:id('zone'),name:'',color:'#16a34a',enabled:true,pickupId:'',fee:0,minimum:0,freeFrom:null,minMinutes:30,maxMinutes:60,polygon:[]}:structuredClone(zones[index]);let ring=z.polygon.map(p=>[...p]),map,drawLayer,otherLayer,markers=[],pending=false;
  list.hidden=true;editor.hidden=false;
  const field=(label,key,value,opts='')=>'<label class="field"><span>'+label+'</span><input name="'+key+'" value="'+e(value??'')+'" '+opts+'></label>';
  editor.innerHTML='<form class="surface zone-editor"><div class="zone-editor-head"><h2>'+(index<0?'Новая зона':'Редактирование зоны')+'</h2><button class="button secondary" type="button" id="zoneCancel">Отмена</button></div><div class="zone-editor-grid"><div class="zone-fields">'+field('Название','name',z.name,'required maxlength="100"')+'<label class="field"><span>Цвет</span><input type="color" name="color" value="'+z.color+'"></label><label class="field"><span>Ресторан</span><select name="pickupId"><option value="">Все рестораны</option>'+pickups.map(p=>'<option value="'+e(p.id)+'" '+(z.pickupId===p.id?'selected':'')+'>'+e(p.name||p.address)+'</option>').join('')+'</select></label>'+field('Доставка, zł','fee',z.fee,'required type="number" min="0" max="100000" step="0.01"')+field('Минимальный заказ, zł','minimum',z.minimum,'required type="number" min="0" max="100000" step="0.01"')+field('Бесплатно от, zł (необязательно)','freeFrom',z.freeFrom,'type="number" min="0" max="100000" step="0.01"')+'<div class="zone-time">'+field('Время от, мин','minMinutes',z.minMinutes,'required type="number" min="1" max="1440"')+field('Время до, мин','maxMinutes',z.maxMinutes,'required type="number" min="1" max="1440"')+'</div><label class="zone-enable"><input type="checkbox" name="enabled" '+(z.enabled?'checked':'')+'> Зона активна</label></div><div class="zone-map-column"><div class="zone-map-tools"><input id="zoneFindAddress" placeholder="Город или адрес в Польше" aria-label="Найти адрес на карте"><button type="button" class="button secondary" id="zoneFind">Найти</button></div><div id="zoneMap" aria-label="Карта границ зоны"></div><div class="zone-map-tools"><span id="zonePointCount"></span><button type="button" class="button secondary" id="zoneUndo">Удалить последнюю точку</button><button type="button" class="button secondary" id="zoneClear">Очистить границу</button></div><p class="muted">Нажимайте на карту, чтобы добавить вершины границы. Перетаскивайте точки, чтобы изменить форму. Граница замыкается автоматически.</p></div></div><p id="zoneError" role="status" class="zone-error"></p><div class="form-bottom"><button class="button primary" type="submit">Сохранить зону</button></div></form>';
  const f=editor.querySelector('form'),$=x=>editor.querySelector(x),err=msg=>{$('#zoneError').textContent=msg||''};
  function redraw(){
   $('#zonePointCount').textContent=ring.length+' точек';$('#zoneUndo').disabled=!ring.length;$('#zoneClear').disabled=!ring.length;if(!map)return;
   drawLayer.clearLayers();markers=[];
   if(ring.length>1)(ring.length>2?root.L.polygon(ring,{color:f.elements.color.value,fillOpacity:.18,interactive:false}):root.L.polyline(ring,{color:f.elements.color.value,interactive:false})).addTo(drawLayer);
   ring.forEach((p,i)=>{const marker=root.L.marker(p,{draggable:true,icon:root.L.divIcon({className:'zone-vertex',html:'<span>'+(i+1)+'</span>',iconSize:[25,25],iconAnchor:[12,12]})}).addTo(drawLayer);marker.on('dragend',ev=>{const p=ev.target.getLatLng();ring[i]=[p.lat,p.lng];redraw()});markers.push(marker)});
  }
  $('#zoneCancel').onclick=()=>refresh();$('#zoneUndo').onclick=()=>{ring.pop();redraw();err()};$('#zoneClear').onclick=()=>{ring=[];redraw();err()};f.elements.color.oninput=redraw;
  const key=root.ROLLONI_CONFIG?.geoapifyKey;
  async function find(){const q=$('#zoneFindAddress').value.trim();if(!key||!q||!map||pending)return;pending=true;$('#zoneFind').disabled=true;try{const params=new URLSearchParams({text:q,filter:'countrycode:pl',limit:'1',format:'json',apiKey:key});const r=await fetch('https://api.geoapify.com/v1/geocode/search?'+params,{referrerPolicy:'strict-origin-when-cross-origin'});if(!r.ok)throw Error('Ошибка поиска');const x=(await r.json()).results?.[0];if(g!==seq)return;if(!x)throw Error('Адрес не найден');map.setView([x.lat,x.lon],15);err()}catch(e){if(g===seq)err(e.message)}finally{pending=false;if(g===seq)$('#zoneFind').disabled=false}}
  $('#zoneFind').onclick=find;$('#zoneFindAddress').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();find()}};
  f.onsubmit=ev=>{ev.preventDefault();const n=k=>Number(f.elements[k].value),v={id:z.id,name:f.elements.name.value,color:f.elements.color.value,enabled:f.elements.enabled.checked,pickupId:f.elements.pickupId.value,fee:n('fee'),minimum:n('minimum'),freeFrom:f.elements.freeFrom.value===''?null:n('freeFrom'),minMinutes:n('minMinutes'),maxMinutes:n('maxMinutes'),polygon:ring};const rows=structuredClone(zones);if(index<0)rows.push(v);else rows[index]=v;if(persist(rows))refresh()};
  redraw();
  loadLeaflet().then(L=>{if(g!==seq||!editor.isConnected)return;map=L.map($('#zoneMap'),{minZoom:3,maxZoom:19});activeMap=map;const center=pickups.find(p=>p.id===z.pickupId&&p.point)?.point||pickups.find(p=>p.point)?.point;map.setView(center?[center.lat,center.lng]:[52.1,19.4],center?13:7);
   const attr='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';const url=key?'https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey='+encodeURIComponent(key):'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
   L.tileLayer(url,{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:key?'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | © OpenMapTiles | '+attr:attr}).addTo(map);
   otherLayer=L.layerGroup().addTo(map);zones.filter((_,i)=>i!==index).forEach(o=>L.polygon(o.polygon,{color:o.color,fillOpacity:.08,dashArray:'5 5',interactive:false}).addTo(otherLayer));
   pickups.filter(p=>p.point).forEach(p=>L.circleMarker([p.point.lat,p.point.lng],{radius:6,color:'#05796d',fillOpacity:1}).bindTooltip(e(p.name||p.address)).addTo(otherLayer));
   drawLayer=L.layerGroup().addTo(map);map.on('click',ev=>{if(ring.length>=200){err('Максимум 200 точек');return}ring.push([ev.latlng.lat,ev.latlng.lng]);redraw();err()});redraw();if(ring.length)map.fitBounds(ring,{padding:[35,35],maxZoom:17});else if(zones.length)map.fitBounds(zones.flatMap(z=>z.polygon),{padding:[35,35],maxZoom:15});
  }).catch(err2=>{if(g===seq)err(err2.message)});
 }
 panel.querySelector('#zoneAdd').onclick=()=>edit(-1);
 list.onclick=ev=>{const b=ev.target.closest('[data-z]');if(!b)return;const i=Number(b.dataset.i),z=zones[i];if(!z)return;if(b.dataset.z==='edit'){edit(i);return}const rows=structuredClone(zones);if(b.dataset.z==='delete'){if(!confirm('Удалить зону «'+z.name+'» из черновика?'))return;rows.splice(i,1)}else if(b.dataset.z==='toggle')rows[i].enabled=!z.enabled;else{const j=i+(b.dataset.z==='up'?-1:1);if(j<0||j>=rows.length)return;[rows[i],rows[j]]=[rows[j],rows[i]]}if(persist(rows))refresh()};
}
root.RolloniZonesAdmin={mount,dispose,loadLeaflet};
})(window);

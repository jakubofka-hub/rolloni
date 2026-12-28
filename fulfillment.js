/* Modal address / pickup selector. Addresses remain in the current browser session.
   Geoapify is optional; only typed street addresses or selected coordinates
   are sent for geocoding. Building details and courier comments never leave the form. */
(function(root){
'use strict';
const text=(x,max=300)=>typeof x==='string'?x.slice(0,max):'';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validPoint=x=>x&&Number.isFinite(x.lat)&&Number.isFinite(x.lng)&&Math.abs(x.lat)<=90&&Math.abs(x.lng)<=180;
const point=x=>validPoint(x)?{lat:Number(x.lat.toFixed(6)),lng:Number(x.lng.toFixed(6))}:null;
const normalizeDelivery=x=>({address:text(x?.address),point:point(x?.point),house:!!x?.house,entrance:text(x?.entrance,60),door:text(x?.door,60),floor:text(x?.floor,60),apartment:text(x?.apartment,60),note:text(x?.note,500)});
const blank=()=>normalizeDelivery({});
const coordinateText=p=>p?p.lat.toFixed(5)+', '+p.lng.toFixed(5):'';
const label=d=>d?.address||coordinateText(d?.point)||'';
const demo=x=>/przykładow|demonstrac|testow|prototyp/i.test(x||'');
const locations=s=>Array.isArray(s.pickupLocations)&&s.pickupLocations.length?s.pickupLocations.map(x=>({...x,point:point(x.point)})):(s.address?[{id:'main',name:s.brand||'ROLLONI',address:s.address,city:s.city,hours:'',point:null}]:[]);
const truck='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h12v12H3zM15 10h4l3 4v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M2 9h6M1 13h5"/></svg>';
const bag='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l2 13H3L5 8Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>';
const pin='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const geo='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3 3 10l8 3 3 8 7-18Z"/></svg>';
let libraryPromise;
function leaflet(){
 if(root.L)return Promise.resolve(root.L);
 if(!libraryPromise)libraryPromise=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='vendor/leaflet/leaflet.css';document.head.append(link);
  const script=document.createElement('script');script.src='vendor/leaflet/leaflet.js';script.onload=()=>root.L?resolve(root.L):reject(Error('Mapa niedostępna'));script.onerror=()=>reject(Error('Mapa niedostępna'));document.head.append(script);
 }).catch(err=>{libraryPromise=null;throw err});
 return libraryPromise;
}
function create({settings,preview=false,onChange=()=>{}}){
 const list=locations(settings),key='rolloni-'+(preview?'preview-':'')+'address-v1',mapKey=text(root.ROLLONI_CONFIG?.geoapifyKey,150);
 let saved={delivery:blank(),pickupId:''},mode='delivery',draft=blank(),selectedId='',map,marker,branchMarkers=[],lastFocus,previousOverflow='',generation=0,requestNo=0,geocodeController,searchTimer,queryResults=[],loadedTiles=0;
 try{const x=JSON.parse(sessionStorage.getItem(key)||'null');if(x)saved={delivery:normalizeDelivery(x.delivery),pickupId:list.some(p=>p.id===x.pickupId)?x.pickupId:''}}catch{}
 const currentPickup=()=>list.find(x=>x.id===saved.pickupId)||null;
 const dialog=document.createElement('dialog');dialog.id='fulfillmentDialog';dialog.className='fulfillment-dialog';dialog.setAttribute('aria-labelledby','fulfillmentTitle');
 dialog.innerHTML='<div class="fulfillment-layout"><form class="fulfillment-panel" id="fulfillmentForm" novalidate><div class="fulfillment-dialog-switch" role="group" aria-label="Sposób odbioru"><button type="button" data-choice="delivery" aria-pressed="true">'+truck+' Dostawa</button><button type="button" data-choice="pickup" aria-pressed="false">'+bag+' Odbiór</button></div><div class="fulfillment-content"><h2 id="fulfillmentTitle">Nowy adres</h2><div class="fulfillment-mode-content" data-content="delivery"><div class="fulfillment-address-row"><label>Miasto, ulica, numer domu<input id="fulfillmentAddress" autocomplete="off" maxlength="300" placeholder="Wpisz adres" /></label><button type="button" id="fulfillmentFind" class="fulfillment-find"'+(mapKey?'':' hidden')+'>Szukaj</button></div><p class="fulfillment-hint" id="fulfillmentHint">Wpisz adres lub wskaż punkt na mapie. '+(mapKey?'Podczas wpisywania adresu lub wyboru punktu Geoapify wyszukuje lokalizację. Dane mieszkania i uwagi nie są przekazywane.':'')+'</p><div id="fulfillmentResults" class="fulfillment-results" hidden></div><div id="fulfillmentPoint" class="fulfillment-point" hidden><span></span><button type="button" id="fulfillmentClearPoint" aria-label="Usuń punkt z mapy">×</button></div><label class="fulfillment-check"><input id="fulfillmentHouse" type="checkbox"> Dom jednorodzinny</label><div class="fulfillment-apartment" id="fulfillmentApartment"><label>Klatka<input data-part="entrance" maxlength="60" placeholder="Opcjonalnie"></label><label>Kod do drzwi<input data-part="door" maxlength="60" placeholder="Opcjonalnie"></label><label>Piętro<input data-part="floor" maxlength="60" placeholder="Opcjonalnie"></label><label>Mieszkanie<input data-part="apartment" maxlength="60" placeholder="Opcjonalnie"></label></div><label>Uwagi dla kuriera<textarea data-part="note" maxlength="500" rows="2" placeholder="Opcjonalnie"></textarea></label><p class="fulfillment-hint">Tryb testowy – nie wpisuj prawdziwych danych osobowych.</p></div><div class="fulfillment-mode-content" data-content="pickup" hidden><div id="fulfillmentPickupList"></div></div><div id="fulfillmentStatus" class="fulfillment-status" role="status" aria-live="polite"></div></div><button type="submit" class="fulfillment-confirm" id="fulfillmentConfirm">Dodaj adres</button></form><div class="fulfillment-map-panel"><div id="fulfillmentMap" class="fulfillment-map" aria-label="Mapa wyboru adresu" role="region"></div><button type="button" id="fulfillmentClose" class="fulfillment-close" aria-label="Zamknij wybór adresu">×</button><div class="fulfillment-map-fallback" id="fulfillmentMapFallback"><b>Ładowanie mapy…</b></div><div class="fulfillment-map-tools" id="fulfillmentMapTools" hidden><button type="button" id="fulfillmentLocation">'+geo+' Moja lokalizacja</button><button type="button" id="fulfillmentCenter">'+pin+' Wybierz środek mapy</button></div></div></div>';
 document.body.append(dialog);
 const $=sel=>dialog.querySelector(sel),input=$('#fulfillmentAddress'),house=$('#fulfillmentHouse'),form=$('#fulfillmentForm'),confirm=$('#fulfillmentConfirm'),results=$('#fulfillmentResults'),status=$('#fulfillmentStatus'),mapFallback=$('#fulfillmentMapFallback');
 function message(msg='',error=false){status.textContent=msg;status.dataset.error=String(error)}
 function updateControls(){confirm.textContent=mode==='delivery'?'Dodaj adres':'Wybierz';confirm.disabled=mode==='pickup'&&!list.some(p=>p.id===selectedId);$('#fulfillmentTitle').textContent=mode==='delivery'?'Nowy adres':'Odbiór osobisty';dialog.querySelectorAll('[data-choice]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.choice===mode)));dialog.querySelectorAll('[data-content]').forEach(x=>x.hidden=x.dataset.content!==mode);$('#fulfillmentCenter').hidden=mode!=='delivery';$('#fulfillmentLocation').hidden=mode!=='delivery'}
 function collect(){draft.address=input.value.trim();draft.house=house.checked;dialog.querySelectorAll('[data-part]').forEach(x=>draft[x.dataset.part]=x.value.trim());if(draft.house)for(const k of ['entrance','door','floor','apartment'])draft[k]='';return draft}
 function updatePoint(){const el=$('#fulfillmentPoint');el.hidden=!draft.point;el.querySelector('span').textContent=draft.point?'Punkt na mapie: '+coordinateText(draft.point):''}
 function loadForm(){input.value=draft.address;house.checked=draft.house;dialog.querySelectorAll('[data-part]').forEach(x=>x.value=draft[x.dataset.part]||'');$('#fulfillmentApartment').hidden=draft.house;updatePoint()}
 function drawPickup(){const wrap=$('#fulfillmentPickupList');wrap.innerHTML=list.length?list.map(p=>'<button type="button" class="fulfillment-pickup-card" data-pickup="'+esc(p.id)+'" aria-pressed="'+(p.id===selectedId)+'">'+pin+'<span><strong>'+esc(p.address)+'</strong><small>'+esc([p.city,p.hours].filter(Boolean).join(' · '))+'</small>'+(p.name&&p.name!==settings.brand?'<small>'+esc(p.name)+'</small>':'')+'</span></button>').join(''):'<p class="fulfillment-hint">Brak dostępnych punktów odbioru.</p>'}
 function clearMapMarkers(){if(marker&&map)marker.remove();marker=null;branchMarkers.forEach(m=>m.remove());branchMarkers=[]}
 function makeMarker(p,pickup=false){return root.L.marker([p.lat,p.lng],{icon:root.L.divIcon({className:'fulfillment-map-marker',html:'<div class="fulfillment-pin-inner'+(pickup?' pickup-pin':'')+'"></div>',iconSize:[30,30],iconAnchor:[15,30]}),keyboard:true,alt:pickup?'Punkt odbioru':'Wybrany adres'}).addTo(map)}
 function syncMap(recenter=true){
  if(!map)return;clearMapMarkers();
  if(mode==='delivery'){if(draft.point){marker=makeMarker(draft.point);if(recenter)map.setView([draft.point.lat,draft.point.lng],17)}}
  else {for(const p of list){if(!p.point)continue;const m=makeMarker(p.point,true);m.on('click',()=>selectPickup(p.id));branchMarkers.push(m)}
   const p=list.find(x=>x.id===selectedId);if(recenter&&p?.point)map.setView([p.point.lat,p.point.lng],16);else if(recenter&&branchMarkers.length)map.fitBounds(root.L.featureGroup(branchMarkers).getBounds(),{padding:[35,35],maxZoom:16});}
 }
 async function ensureMap(g){
  try{const L=await leaflet();if(!dialog.open||g!==generation)return;if(!map){
   map=L.map($('#fulfillmentMap'),{zoomControl:false,attributionControl:true,maxZoom:19,minZoom:3,worldCopyJump:true});L.control.zoom({position:'topright'}).addTo(map);
   const defaultPoint=list.find(x=>x.point)?.point;map.setView(defaultPoint?[defaultPoint.lat,defaultPoint.lng]:[52.15,19.4],defaultPoint?13:6);
   const osm='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',attr=mapKey?'Powered by <a href="https://www.geoapify.com/">Geoapify</a> | © <a href="https://openmaptiles.org/">OpenMapTiles</a> | '+osm:osm;
   const tiles=mapKey?'https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}.png?apiKey='+encodeURIComponent(mapKey):'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
   const layer=L.tileLayer(tiles,{attribution:attr,maxZoom:19});layer.on('tileload',()=>{loadedTiles++;mapFallback.hidden=true;$('#fulfillmentMapTools').hidden=false});layer.on('tileerror',()=>{if(!loadedTiles&&!mapFallback.hidden)mapFallback.innerHTML='<b>Mapa chwilowo niedostępna</b>Możesz wpisać adres ręcznie.'});layer.addTo(map);
   map.on('click',e=>{if(mode==='delivery'&&loadedTiles)choosePoint(e.latlng)});
  } $('#fulfillmentMapTools').hidden=!loadedTiles;mapFallback.hidden=!!loadedTiles;map.invalidateSize();syncMap();}catch{if(g===generation&&dialog.open){mapFallback.hidden=false;mapFallback.innerHTML='<b>Mapa chwilowo niedostępna</b>Możesz wpisać adres ręcznie.'}}
 }
 function cancelLookup(){clearTimeout(searchTimer);requestNo++;geocodeController?.abort();results.hidden=true;queryResults=[];$('#fulfillmentFind').disabled=false}
 async function lookup(kind,params){
  if(!mapKey)return;cancelLookup();const n=requestNo,g=generation;geocodeController=new AbortController();const button=$('#fulfillmentFind');button.disabled=true;message('Wyszukiwanie…');
  try{const q=new URLSearchParams({...params,lang:'pl',format:'json',apiKey:mapKey});const response=await fetch('https://api.geoapify.com/v1/geocode/'+(kind==='reverse'?'reverse':'search')+'?'+q,{signal:geocodeController.signal,referrerPolicy:'strict-origin-when-cross-origin'});if(!response.ok)throw Error('Mapa');const data=await response.json();if(n!==requestNo||g!==generation||!dialog.open||mode!=='delivery')return;
   queryResults=(data.results||[]).filter(x=>x.country_code==='pl'&&validPoint({lat:x.lat,lng:x.lon})&&typeof x.formatted==='string').slice(0,5);
   if(!queryResults.length){message('Nie znaleziono adresu. Wpisz go ręcznie.',true);return}
   if(kind==='reverse'){const result=queryResults[0];draft.address=text(result.formatted);input.value=draft.address;message('Sprawdź odczytany adres.');return}
   results.innerHTML=queryResults.map((x,i)=>'<button type="button" data-result="'+i+'">'+esc(x.formatted)+'</button>').join('');results.hidden=false;message('Wybierz właściwy adres.');
  }catch(err){if(err.name!=='AbortError'&&n===requestNo&&g===generation)message('Nie udało się odczytać adresu. Możesz wpisać go ręcznie.',true)}finally{if(n===requestNo)button.disabled=false}
 }
 function choosePoint(p){const v=point(p);if(!v)return;collect();cancelLookup();draft.point=v;if(mapKey){draft.address='';input.value=''}updatePoint();syncMap(false);message('Punkt zapisany.');if(mapKey)lookup('reverse',{lat:String(v.lat),lon:String(v.lng),limit:'1'})}
 function selectPickup(id){const p=list.find(x=>x.id===id);if(!p)return;selectedId=id;drawPickup();updateControls();syncMap();message(p.point?'':demo(p.address+' '+p.city)?'Adres przykładowy – punkt na mapie nie został skonfigurowany.':'Współrzędne punktu nie zostały skonfigurowane.')}
 function switchMode(next){if(mode==='delivery')collect();cancelLookup();mode=next==='pickup'?'pickup':'delivery';message();if(mode==='pickup'){if(!selectedId&&list.length===1)selectedId=list[0].id;drawPickup()}else loadForm();updateControls();syncMap();if(mode==='pickup'&&selectedId){const p=list.find(x=>x.id===selectedId);if(p&&!p.point)message(demo(p.address+' '+p.city)?'Adres przykładowy – punkt na mapie nie został skonfigurowany.':'Współrzędne punktu nie zostały skonfigurowane.')}}
 dialog.querySelectorAll('[data-choice]').forEach(x=>x.addEventListener('click',()=>switchMode(x.dataset.choice)));
 $('#fulfillmentPickupList').addEventListener('click',e=>{const b=e.target.closest('[data-pickup]');if(b)selectPickup(b.dataset.pickup)});
 input.addEventListener('input',()=>{cancelLookup();draft.address=input.value;if(draft.point){draft.point=null;updatePoint();syncMap(false)}message();const q=input.value.trim();if(mapKey&&q.length>=5)searchTimer=setTimeout(()=>{if(dialog.open&&mode==='delivery'&&input.value.trim()===q)lookup('search',{text:q,filter:'countrycode:pl',limit:'5'})},700)});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(mapKey)$('#fulfillmentFind').click()}});
 $('#fulfillmentFind').addEventListener('click',()=>{const q=input.value.trim();if(q.length<3){message('Wpisz miasto, ulicę i numer domu.',true);return}lookup('search',{text:q,filter:'countrycode:pl',limit:'5'})});
 results.addEventListener('click',e=>{const b=e.target.closest('[data-result]'),x=b&&queryResults[Number(b.dataset.result)];if(!x)return;cancelLookup();draft.address=text(x.formatted);input.value=draft.address;draft.point=point({lat:x.lat,lng:x.lon});updatePoint();syncMap();message('Adres zaznaczony na mapie.')});
 house.addEventListener('change',()=>{$('#fulfillmentApartment').hidden=house.checked;if(house.checked)dialog.querySelectorAll('[data-part]:not([data-part="note"])').forEach(x=>x.value='')});
 $('#fulfillmentClearPoint').addEventListener('click',()=>{draft.point=null;cancelLookup();updatePoint();syncMap(false);message()});
 $('#fulfillmentCenter').addEventListener('click',()=>{if(map&&loadedTiles&&mode==='delivery')choosePoint(map.getCenter())});
 $('#fulfillmentLocation').addEventListener('click',()=>{if(!navigator.geolocation){message('Lokalizacja niedostępna.',true);return}const g=generation;message('Oczekiwanie na lokalizację…');navigator.geolocation.getCurrentPosition(pos=>{if(dialog.open&&g===generation&&mode==='delivery'){choosePoint({lat:pos.coords.latitude,lng:pos.coords.longitude});syncMap()}},()=>{if(dialog.open&&g===generation)message('Nie udało się pobrać lokalizacji. Wskaż punkt ręcznie.',true)},{enableHighAccuracy:false,timeout:10000,maximumAge:60000})});
 form.addEventListener('submit',e=>{e.preventDefault();if(mode==='delivery'){collect();if(!draft.address&&!draft.point){message('Wpisz adres lub wskaż punkt na mapie.',true);input.focus();return}saved.delivery=normalizeDelivery(draft)}else{if(!list.some(p=>p.id===selectedId)){message('Wybierz punkt odbioru.',true);return}saved.pickupId=selectedId}
  try{sessionStorage.setItem(key,JSON.stringify(saved))}catch{}onChange(mode,{delivery:saved.delivery,pickup:currentPickup()});dialog.close()});
 $('#fulfillmentClose').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{generation++;cancelLookup();document.body.style.overflow=previousOverflow;if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
 function open(next){if(dialog.open)return;lastFocus=document.activeElement;previousOverflow=document.body.style.overflow;draft=normalizeDelivery(saved.delivery);selectedId=saved.pickupId;mode=next==='pickup'?'pickup':'delivery';loadForm();message();dialog.showModal();document.body.style.overflow='hidden';switchMode(mode);ensureMap(++generation)}
 return {open,delivery:()=>normalizeDelivery(saved.delivery),pickup:currentPickup,displayAddress:label,locations:list,details:()=>{const d=saved.delivery;return [d.house?'Dom jednorodzinny':'',d.entrance?'Klatka: '+d.entrance:'',d.door?'Kod: '+d.door:'',d.floor?'Piętro: '+d.floor:'',d.apartment?'Mieszkanie: '+d.apartment:'',d.note?'Uwagi: '+d.note:''].filter(Boolean).join(' · ')}};
}
root.RolloniFulfillment={create,normalizeDelivery,point,locations,label};
})(globalThis);

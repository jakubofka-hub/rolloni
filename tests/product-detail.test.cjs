const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../dist/style.css'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const elements={};const element=id=>elements[id]??={innerHTML:'',textContent:'',disabled:false};
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const base={name:'Roll',category:'rolls',available:true,ingredients:'Łosoś, Ryż, Nori, unknown <tag>',allergens:'Ryby, mleko',energy:'190 kcal / 100 g',protein:'8 g',fat:'5 g',carbs:'20 g',salt:'0.3 g',verified:false};
const main=['Roll','8 szt.','Opis',45,0,'roll',base],extra=['Wasabi','15 g','',4,0,'wasabi',{category:'extras',available:true,image:''}],disabled=['Unavailable','20g','',5,0,'disabled',{category:'extras',available:false,image:''}];
const detailExtraQuantities=new Map(),cart={};
const model={window:{},document:{currentScript:{src:'https://example.test/content-store.js'}},URL};vm.createContext(model);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/content-store.js'),'utf8'),model);const contentStore=model.window.RolloniContent;
const cms={settings:{},products:[{...base,id:'roll'},{...extra[6],id:'wasabi'},{...disabled[6],id:'disabled'}]};let added=0,closed=0;
const sandbox={contentStore,cms,document:{getElementById:element,querySelector:s=>element(s.slice(1)),querySelectorAll:()=>[]},window:{addEventListener(){}},esc,money:x=>x.toFixed(2),data:[['extras','Dodatki',[extra,disabled]]],items:new Map([['roll',main],['wasabi',extra],['disabled',disabled]]),detailKey:'roll',detailCount:2,detailExtraQuantities,cart,updateCart:()=>added++,productDialog:{close:()=>closed++},toast:()=>{},unavailable:p=>!p[6].available,bgStyle:()=>''};
vm.createContext(sandbox);vm.runInContext(range('const ingredientPhotos=','function openProduct(')+range('function detailExtraOptions()',"document.querySelector('#detailExtras').addEventListener"),sandbox);
test('all sections appear in requested order and no legacy tabs remain',()=>{let prev=0;for(const id of ['productDialogTitle','detailMeta','detailIngredients','detailExtras','detailNutrition','detailAllergens','detailTotal']){const i=html.indexOf('id="'+id+'"');assert.ok(i>prev);prev=i}assert.ok(!html.includes('data-detail-tab'));assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);assert.match(css,/scrollbar-gutter:stable/);assert.match(css,/grid-template-rows:minmax\(0,1fr\) auto/);});
test('ingredient art maps Polish diacritics and unknown labels are text; unverified allergens are labelled without extra warning paragraphs',()=>{vm.runInContext('renderDetailSections(items.get("roll"))',sandbox);assert.match(element('detailIngredients').innerHTML,/ingredient-art/);assert.match(element('detailIngredients').innerHTML,/ingredient-text-only/);assert.match(element('detailIngredients').innerHTML,/&lt;tag&gt;/);assert.doesNotMatch(element('detailIngredients').innerHTML,/demonstracyjne/);assert.match(element('detailNutrition').innerHTML,/190 kcal/);assert.match(element('detailNutrition').innerHTML,/Na 100 g/);assert.doesNotMatch(element('detailNutrition').innerHTML,/0.3 g|Sól/);assert.match(element('detailAllergens').innerHTML,/Ryby/);assert.equal(element('detailAllergensTitle').textContent,'Możliwe alergeny');assert.doesNotMatch(element('detailAllergens').innerHTML,/zweryfikowana|Nie należy traktować/);assert.equal(vm.runInContext('ingredientArt("Nieznany")',sandbox),'');assert.match(vm.runInContext('ingredientArt("Łosoś")',sandbox),/--sprite-x:66.666/);});
test('extras are available catalog items only, total includes every selected extra portion and main dish quantity',()=>{vm.runInContext('renderDetailExtras();refreshDetailQty()',sandbox);assert.match(element('detailExtras').innerHTML,/Wasabi/);assert.doesNotMatch(element('detailExtras').innerHTML,/Unavailable/);assert.equal(element('detailTotal').textContent,'90.00');vm.runInContext('changeExtraQuantity("wasabi","select");changeExtraQuantity("wasabi","plus");changeExtraQuantity("wasabi","plus");refreshDetailQty()',sandbox);assert.equal(element('detailTotal').textContent,'102.00');assert.equal(detailExtraQuantities.get('wasabi'),3);});
test('missing nutritional/allergen data is never invented',()=>{vm.runInContext('renderDetailSections(["x","","",0,0,"x",{ingredients:"",allergens:"",energy:"",verified:true}])',sandbox);assert.match(element('detailNutrition').innerHTML,/—/);assert.doesNotMatch(element('detailNutrition').innerHTML,/Na 100/);assert.match(element('detailAllergens').innerHTML,/Brak danych o alergenach/);assert.equal(element('detailAllergensTitle').textContent,'Alergeny');});

test('quantity selection, removal, bounds, no unavailable extra',()=>{
 detailExtraQuantities.clear();
 assert.equal(vm.runInContext('changeExtraQuantity("wasabi","select")',sandbox),1);
 assert.equal(vm.runInContext('changeExtraQuantity("wasabi","select")',sandbox),1);
 assert.equal(vm.runInContext('changeExtraQuantity("wasabi","minus")',sandbox),0);
 assert.equal(detailExtraQuantities.has('wasabi'),false);
 assert.equal(vm.runInContext('changeExtraQuantity("disabled","plus")',sandbox),0);
 detailExtraQuantities.set('wasabi',99);
 assert.equal(vm.runInContext('changeExtraQuantity("wasabi","plus")',sandbox),99);
});
test('cart receives exact quantities; fixed square and five columns on desktop',()=>{
 detailExtraQuantities.clear();detailExtraQuantities.set('wasabi',3);
 const line=src.split('\n').find(x=>x.startsWith("document.getElementById('detailAdd').addEventListener"));
 const callback=line.slice(line.indexOf('()=>'),line.lastIndexOf(');'));
 vm.runInContext('('+callback+')()',sandbox);
 assert.equal(cart.roll,2);assert.equal(cart.wasabi,3);assert.equal(added,1);assert.equal(closed,1);
 assert.match(css,/height:var\(--detail-side\)/);assert.match(css,/--rail-count:5/);assert.match(css,/\.detail-extras \.detail-rail\{--rail-count:4\}/);
 assert.match(src,/second\.offsetLeft-first\.offsetLeft/);
});

test('salt hidden in admin; existing storage remains compatible',()=>{const admin=fs.readFileSync(path.join(__dirname,'../dist/admin/admin.js'),'utf8'),content=fs.readFileSync(path.join(__dirname,'../dist/content-store.js'),'utf8');assert.doesNotMatch(admin,/field\('salt'/);assert.match(content,/salt:text\(p\.salt,80\)/);assert.doesNotMatch(css,/\.nutrition-tiles div:last-child/);});

test('individual extra options: off, selected subset, legacy and unavailable',()=>{
 detailExtraQuantities.clear();base.extraIds=[];vm.runInContext('renderDetailExtras()',sandbox);assert.equal(element('detailExtras').hidden,true);assert.equal(element('detailExtras').innerHTML,'');assert.equal(vm.runInContext('changeExtraQuantity("wasabi","select")',sandbox),0);
 base.extraIds=['wasabi'];vm.runInContext('renderDetailExtras()',sandbox);assert.equal(element('detailExtras').hidden,false);assert.match(element('detailExtras').innerHTML,/Wasabi/);
 base.extraIds=['disabled'];vm.runInContext('renderDetailExtras()',sandbox);assert.equal(element('detailExtras').hidden,true);delete base.extraIds;
});
test('catalog data persists without migration; legacy recipe names are derived, images remain paths',()=>{
 const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'),'utf8')),legacy=contentStore.clean(raw);
 assert.ok(contentStore.catalog(legacy,'ingredients').some(x=>x.name.toLowerCase()==='ryż'));
 assert.ok(contentStore.catalog(legacy,'allergens').some(x=>x.name.toLowerCase()==='ryby'));
 assert.equal(legacy.settings.ingredientCatalog,undefined);
 raw.settings.ingredientCatalog=[{name:'Ryż',image:'assets/uploads/test.webp'}];raw.settings.allergenCatalog=[{name:'Ryby',image:''}];raw.products[0].extraIds=[];
 const cleaned=contentStore.clean(raw);assert.equal(cleaned.settings.ingredientCatalog[0].image,'assets/uploads/test.webp');assert.equal(cleaned.products[0].extraIds.length,0);assert.doesNotThrow(()=>contentStore.assertFilePaths(cleaned));
 raw.settings.ingredientCatalog[0].image='data:image/png;base64,abc';assert.throws(()=>contentStore.clean(raw));
});
test('one selected card border, not nested outlines; section grouping and admin selectors present',()=>{
 const admin=fs.readFileSync(path.join(__dirname,'../dist/admin/admin.js'),'utf8'),adminHtml=fs.readFileSync(path.join(__dirname,'../dist/admin/index.html'),'utf8');
 for(const tab of ['ingredients','allergens','addons'])assert.ok(adminHtml.includes('data-tab="'+tab+'"'));
 assert.match(admin,/recipePicker\('ingredients'/);assert.match(admin,/checkbox\('withExtras'/);assert.match(admin,/selectedValues\('extraIds'\)/);
 assert.match(css,/\.extra-card\[data-count\]:not\(\[data-count="0"\]\)\{border-color:var\(--accent\);box-shadow:none;background:#fff\}/);assert.match(css,/\.detail-intro,\.detail-section,\.detail-section:first-of-type\{background:white;border:0/);
});

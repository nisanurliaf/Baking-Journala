const $=s=>document.querySelector(s),app=$('#app');
const CATS=['Bread & Bun','Cake & Chiffon','Brownies','Cookies','Pastry','Dessert','Other Experiments'],STATUS=['Testing','Improved','Final Recipe'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
let db,all=[],view='album',cur=null,dirty=false,sel=-1,pending=null,q='',cat='',sort='new';
const req=r=>new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)});
const store=(m='readonly')=>db.transaction('r',m).objectStore('r');
const load=async()=>all=(await req(store().getAll())).filter(r=>r.id!=='_seed');
function put(list){return new Promise((a,b)=>{const t=db.transaction('r','readwrite');list.forEach(r=>t.objectStore('r').put(r));t.oncomplete=a;t.onabort=t.onerror=()=>b(t.error)})}
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(t.h);t.h=setTimeout(()=>t.hidden=true,2600)}
const svg=p=>`<svg viewBox="0 0 48 48"><path d="${p}"/></svg>`;
const ART={whisk:svg('M29 29 42 42M29 29C18 36 4 24 6 8 22 4 36 18 29 29ZM6 8 29 29M7 18 29 29 18 7'),pin:svg('M4 40l6-6M38 10l6-6M8 30 30 8l10 10-22 22Z'),oven:svg('M6 6h36v36H6ZM6 16h36M12 22h24v14H12ZM12 11h2M22 11h2'),mixer:svg('M8 42h32M30 42V22M8 12h26a8 8 0 0 1 0 14H20L8 20ZM15 22v8M8 30h16c0 12-16 12-16 0'),tray:svg('M10 14h28l6 22H4ZM4 36v4h40v-4M15 22h4M28 22h4M20 29h4')};
const LIB={'Baking stickers':'🍞 🥐 🧁 🎂 🍩 🍪 🍫 🍓 🍒 🧈 🥛 🥚 🌾 @whisk @pin @oven @mixer @tray'.split(' '),'Decorative stickers':'💗 🌸 ⭐ ✨ 🎀 🎗️ ➰ 〰️'.split(' '),'Washi tape':['#F5DDE2','#E9E2F5','#DFEBF5','#E5EBDD','#F9DFD1'].map(c=>'~'+c),'Cute & decorative labels':['Yummy!','Homemade','Family fave','Try again','Fresh baked','Secret recipe'].map((s,i)=>'='+['#F5DDE2','#E9E2F5','#DFEBF5','#E5EBDD','#F9DFD1','#FFF5E6'][i]+s)};
const face=c=>c[0]=='@'?(ART[c.slice(1)]||''):c[0]=='~'?`<div class="washi" style="--c:${esc(c.slice(1,8))}"></div>`:c[0]=='='?`<div class="lab" style="--c:${esc(c.slice(1,8))}">${esc(c.slice(8))}</div>`:esc(c);
const libHTML=()=>Object.entries(LIB).map(([k,v])=>`<h3>${k}</h3><div class="grid">${v.map(c=>`<button data-a="stick" data-v="${esc(c)}" aria-label="${esc(c.slice(c[0]=='='?8:0))}">${face(c)}</button>`).join('')}</div>`).join('');
const opts=(a,v)=>a.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('');

function card(r){return `<div class="mini" data-a="open" data-v="${esc(r.id)}" tabindex="0"><div class="tape"></div>${r.photos[0]?`<img class="pic" src="${esc(r.photos[0].data)}" alt="">`:'<div class="pic">🧁</div>'}<button data-a="fav" data-v="${esc(r.id)}" aria-label="Favorite">${r.fav?'💗':'🤍'}</button><h3>${esc(r.name)}</h3><small>${esc(r.date)}, V${esc(r.ver)}</small><small>${esc(r.cat)}</small><small><span class="tag">${esc(r.status)}</span> ${r.demo?'<span class="tag">Sample</span>':''}</small></div>`}
function list(){let l=all.filter(r=>(view!='favs'||r.fav)&&(!cat||(view=='lab'?r.status:r.cat)==cat)&&(r.name+' '+r.ing.map(i=>i.n).join(' ')).toLowerCase().includes(q.toLowerCase()));
l.sort((a,b)=>sort=='az'?a.name.localeCompare(b.name):(sort=='old'?1:-1)*(a.date.localeCompare(b.date)||a.updated-b.updated));
$('#list').innerHTML=!l.length?'<p class="paper">No recipes here yet. Create one, or change your search or filter.</p>':view=='lab'?l.map(r=>`<div class="paper" data-a="open" data-v="${esc(r.id)}"><h2>${esc(r.name)} V${esc(r.ver)}</h2><span class="tag">${esc(r.status)}</span> ${esc(r.date)} ${'★'.repeat(r.rating)}<p><b>To improve:</b> ${esc(r.f.improve||'-')}<br><b>Next:</b> ${esc(r.f.next||'-')}</p></div>`).join(''):`<div class="album">${l.map(card).join('')}</div>`}
function render(){$('#tools').hidden=$('#lib').hidden=true;$('#nav').hidden=!!cur;
if(cur)return editor();
$('#nav').innerHTML=[['album','📖','My Recipe Album'],['favs','💗','Favorites'],['lab','🧪','Baking Experiments'],['stk','🎀','Sticker Collection']].map(([v,i,t])=>`<button data-a="nav" data-v="${v}" class="${view==v?'on':''}"><span>${i}</span>${t}</button>`).join('');
if(view=='stk'){app.innerHTML=`<h1>Sticker Collection</h1><p>Tap a sticker, then choose the recipe to decorate.</p><div class="paper">${libHTML()}</div>`;return}
app.innerHTML=`<div class="paper" style="text-align:center"><div class="tape"></div><h1>My Little Baking Journal</h1><p>A little book of recipes, experiments &amp; sweet discoveries.</p><div style="font-size:2.6rem">🥐 🎂 🍓 🧁 🍪</div><button data-a="new">+ Create New Recipe</button></div>
<input id="q" type="search" placeholder="Search name or ingredient" value="${esc(q)}"><div class="row"><select id="cat"><option value="">${view=='lab'?'All statuses':'All categories'}</option>${opts(view=='lab'?STATUS:CATS,cat)}</select><select id="sort">${[['new','Latest experiment'],['old','Oldest first'],['az','Name A–Z']].map(([v,t])=>`<option value="${v}" ${sort==v?'selected':''}>${t}</option>`).join('')}</select></div><div id="list"></div>
<div class="paper"><h2>Backup</h2><p>Keep a copy outside this phone.</p><div class="row"><button data-a="export">Export backup</button><label class="btn">Import backup<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>`;list()}

const field=(k,t,area=1)=>`<label>${t}${area?`<textarea data-f="${k}">${esc(cur.f[k])}</textarea>`:`<input data-f="${k}" value="${esc(cur.f[k])}">`}</label>`;
const inp=(k,t,type='text')=>`<label>${t}<input data-k="${k}" type="${type}" ${type=='number'?'min="1"':''} value="${esc(cur[k])}"></label>`;
function editor(){const r=cur;app.innerHTML=`<div class="row"><button data-a="back">Back</button><button data-a="save">Save recipe</button><button data-a="lib">🎀 Decorate</button></div>
<div id="page" class="paper fr${+r.frame||0}"><div class="tape"></div>${r.demo?'<span class="tag">Sample recipe, edit or delete freely</span>':''}
${inp('name','Recipe name')}<label>Category<select data-k="cat">${opts(CATS,r.cat)}</select></label><div class="row">${inp('date','Date of experiment','date')}${inp('ver','Version (V)','number')}</div><label>Status<select data-k="status">${opts(STATUS,r.status)}</select></label>
<h2>Baking photos</h2>${r.photos.map((p,i)=>`<div class="pol"><div class="tape"></div><img class="pic" src="${esc(p.data)}" alt=""><input data-cap="${i}" placeholder="Caption" value="${esc(p.cap)}"><div class="row"><label class="btn">Replace<input type="file" accept="image/*" data-rep="${i}" hidden></label><button data-a="delph" data-v="${i}">Remove</button></div></div>`).join('')}<label class="btn">📷 Add photos<input type="file" id="add" accept="image/*" multiple hidden></label>
<h2>Ingredients</h2><div class="ing"><b>Ingredient</b><b>Quantity</b><b>Unit</b></div>${r.ing.map((g,i)=>`<div class="ing">${['n','q','u'].map((k,j)=>`<input data-i="${i}" data-g="${k}" aria-label="${['Ingredient','Quantity','Unit'][j]}" value="${esc(g[k])}">`).join('')}<button data-a="delin" data-v="${i}" aria-label="Remove">✕</button><input class="o" data-i="${i}" data-g="o" placeholder="Notes" value="${esc(g.o)}"></div>`).join('')}<button data-a="addin">+ Add ingredient</button>
<h2>Baking method</h2>${field('prep','Preparation')}${field('mix','Mixing process')}<div class="row">${field('temp','Baking temperature',0)}${field('dur','Baking duration',0)}</div>${field('steps','Baking instructions')}
<h2>Notes &amp; R&amp;D journal</h2>${[['good','What went well?','sage'],['bad',"What didn't work?",'pink'],['eval','Texture &amp; taste evaluation','blue'],['prob','Problems during baking','peach'],['improve','What should be improved?','lav'],['next','Next experiment plan','cream'],['free','Additional notes','sage']].map(([k,t,c])=>`<div class="note" style="background:var(--${c})">${field(k,t)}</div>`).join('')}
<h2>Recipe result</h2><div role="group" aria-label="Rating">${[1,2,3,4,5].map(n=>`<button class="star" data-a="rate" data-v="${n}" aria-label="${n} stars">${n<=r.rating?'★':'☆'}</button>`).join('')}</div>${field('texture','Texture',0)}${field('taste','Taste',0)}${field('aroma','Aroma',0)}${field('look','Appearance',0)}${field('overall','Overall evaluation')}<div id="layer"></div></div>
<label>Paper frame<select data-k="frame">${['Plain','Pink border','Stitched','Lavender double','Blue scallop'].map((t,i)=>`<option value="${i}" ${r.frame==i?'selected':''}>${t}</option>`).join('')}</select></label>
<div class="row"><button data-a="save">Save recipe</button><button data-a="dup">Duplicate as new version</button></div><div class="row"><button data-a="fav" data-v="${esc(r.id)}">${r.fav?'💗 Favorited':'🤍 Add to favorites'}</button><button data-a="del">Delete recipe</button></div>`;stickers()}
function stickers(){const L=$('#page');L.querySelectorAll('.stk').forEach(e=>e.remove());cur.stickers.forEach((s,i)=>{const e=document.createElement('div');e.className='stk'+(i==sel?' sel':'');e.innerHTML=face(s.c);place(e,s);L.append(e);
e.onpointerdown=ev=>{ev.preventDefault();sel=i;L.querySelectorAll('.stk').forEach(x=>x.classList.remove('sel'));e.classList.add('sel');tools();e.setPointerCapture(ev.pointerId);const sx=ev.clientX,sy=ev.clientY,x=s.x,y=s.y;
e.onpointermove=m=>{s.x=Math.max(0,Math.min(88,x+(m.clientX-sx)/L.clientWidth*100));s.y=Math.max(0,Math.min(L.scrollHeight-40,y+m.clientY-sy));place(e,s);dirty=true};e.onpointerup=e.onpointercancel=()=>e.onpointermove=null}})}
const place=(e,s)=>Object.assign(e.style,{left:(+s.x)+'%',top:(+s.y)+'px',fontSize:(+s.s)+'px',transform:`rotate(${+s.r}deg)`});
function tools(){const t=$('#tools');t.hidden=sel<0;$('#lib').hidden=true;t.innerHTML='<div class="row" style="margin:0">'+[['small','Smaller'],['big','Bigger'],['turn','Rotate'],['unstick','Delete'],['done','Done']].map(([a,x])=>`<button style="min-width:60px;padding:4px" data-a="${a}">${x}</button>`).join('')+'</div>'}
function addStick(c){const p=$('#page');cur.stickers.push({c,x:40,y:Math.max(20,Math.min(p.scrollHeight-80,innerHeight/2-p.getBoundingClientRect().top)),s:48,r:0});sel=cur.stickers.length-1;dirty=true;stickers();tools()}

const blank=()=>({id:uid(),name:'',cat:CATS[0],date:today(),ver:1,status:'Testing',fav:false,demo:false,frame:0,rating:0,photos:[],ing:[{n:'',q:'',u:'g',o:''}],f:{},stickers:[],updated:Date.now()});
function open(r){cur=structuredClone(r);sel=-1;history.pushState({e:1},'');render();scrollTo(0,0);if(pending){addStick(pending);pending=null}}
async function save(quiet){const r=cur;r.name=r.name.trim()||'Untitled recipe';r.updated=Date.now();try{await put([r]);dirty=false;await load();if(!quiet)toast('Recipe saved')}catch(e){toast('Could not save. Phone storage may be full; remove a photo and try again.')}}
function close(){cur=null;dirty=false;render()}
onpopstate=()=>{if(!cur)return;if(dirty&&!confirm('Leave without saving your changes?')){history.pushState({e:1},'');return}close()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cur&&dirty)save(true)});
const shrink=file=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image;im.onload=()=>{const k=Math.min(1,1200/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82))};im.onerror=no;im.src=u});
const redraw=()=>{const y=scrollY;render();scrollTo(0,y)};

document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
if(a=='nav'){view=v;q=cat='';render()}
else if(a=='new')open(blank());
else if(a=='open')open(all.find(r=>r.id==v));
else if(a=='fav'){if(cur){cur.fav=!cur.fav;dirty=true;b.textContent=cur.fav?'💗 Favorited':'🤍 Add to favorites';await save()}else{const r=all.find(r=>r.id==v);r.fav=!r.fav;await put([r]);list()}}
else if(a=='back')history.back();
else if(a=='save'){await save()}
else if(a=='lib'){const l=$('#lib');l.hidden=!l.hidden;$('#tools').hidden=true;l.innerHTML='<button data-a="lib">Close</button>'+libHTML()}
else if(a=='stick'){if(cur){$('#lib').hidden=true;addStick(v)}else{pending=v;view='album';q=cat='';render();toast('Now tap a recipe or create a new one')}}
else if(['small','big','turn','unstick','done'].includes(a)){const s=cur.stickers[sel];if(a=='small')s.s=Math.max(20,s.s-8);if(a=='big')s.s=Math.min(160,s.s+8);if(a=='turn')s.r=(s.r+15)%360;if(a=='unstick')cur.stickers.splice(sel,1);if(a=='unstick'||a=='done')sel=-1;if(a!='done')dirty=true;stickers();$('#tools').hidden=sel<0}
else if(a=='addin'){cur.ing.push({n:'',q:'',u:'g',o:''});dirty=true;redraw()}
else if(a=='delin'){cur.ing.splice(v,1);dirty=true;redraw()}
else if(a=='delph'&&confirm('Remove this photo?')){cur.photos.splice(v,1);dirty=true;redraw()}
else if(a=='rate'){cur.rating=+v;dirty=true;redraw()}
else if(a=='dup'){await save(true);if(dirty)return;cur={...structuredClone(cur),id:uid(),ver:+cur.ver+1,status:'Testing',date:today(),demo:false,fav:false};await save(true);redraw();scrollTo(0,0);toast('Version V'+cur.ver+' created')}
else if(a=='del'&&confirm('Delete this recipe permanently?')){await req(store('readwrite').delete(cur.id));await load();dirty=false;history.back()}
else if(a=='export'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify({app:'baking-journal',recipes:all})],{type:'application/json'}));l.download=`baking-journal-${today()}.json`;l.click();toast('Backup downloaded')}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;if(t.id=='q'){q=t.value;list();return}if(!cur||t.type=='file')return;
if(d.k){cur[d.k]=t.value;if(d.k=='frame')$('#page').className='paper fr'+t.value}else if(d.f)cur.f[d.f]=t.value;else if(d.g)cur.ing[d.i][d.g]=t.value;else if(d.cap)cur.photos[d.cap].cap=t.value;else return;dirty=true});
document.addEventListener('change',async e=>{const t=e.target;if(t.id=='cat'){cat=t.value;list()}if(t.id=='sort'){sort=t.value;list()}if(t.type!='file'||!t.files.length)return;
try{if(t.id=='imp'){const d=JSON.parse(await t.files[0].text());if(d.app!='baking-journal'||!Array.isArray(d.recipes))throw 0;
const add=d.recipes.filter(r=>r&&typeof r.id=='string'&&r.id!='_seed'&&Array.isArray(r.ing)&&Array.isArray(r.photos)&&Array.isArray(r.stickers)).map(r=>({...blank(),...r,name:String(r.name),date:String(r.date),rating:Math.min(5,Math.max(0,r.rating|0)),photos:r.photos.filter(p=>String(p.data).startsWith('data:image/'))})).filter(r=>{const o=all.find(x=>x.id==r.id);return !o||r.updated>o.updated});
await put(add);await load();render();toast(add.length+' recipes imported or updated')}
else{const rep=t.dataset.rep;for(const f of t.files){const data=await shrink(f);if(rep!=null)cur.photos[rep].data=data;else cur.photos.push({data,cap:''})}dirty=true;redraw()}}catch(x){toast(t.id=='imp'?'That file is not a valid journal backup.':'That photo could not be read. Try a JPG or PNG.')}});

(async()=>{const o=indexedDB.open('baking-journal',1);o.onupgradeneeded=()=>o.result.createObjectStore('r',{keyPath:'id'});db=await req(o);
if(!await req(store().get('_seed'))){const demo=(id,name,c,ing,temp,dur,steps,good,next)=>({...blank(),id,name,cat:c,demo:true,rating:4,ing:ing.split(';').map(s=>{const[n,q,u]=s.split(',');return{n,q,u,o:''}}),f:{temp,dur,steps,good,next}});
await put([{id:'_seed'},demo('d1','Soft Milk Bread',CATS[0],'Bread flour,250,g;Milk,150,ml;Sugar,30,g;Instant yeast,4,g;Egg,1,pc;Butter,30,g;Salt,4,g','180°C','25 minutes','Knead until elastic, proof 60 minutes, shape, proof 45 minutes, bake.','Soft, fluffy crumb.','Try tangzhong for longer softness.'),
demo('d2','Chocolate Brownies',CATS[2],'Dark chocolate,150,g;Butter,100,g;Sugar,150,g;Eggs,2,pc;Flour,70,g;Cocoa,25,g','175°C','25 minutes','Melt chocolate and butter, whisk eggs with sugar, fold in dry ingredients, bake.','Shiny crust, fudgy center.','Bake 2 minutes less.'),
demo('d3','Vanilla Chiffon Cake',CATS[1],'Egg yolks,4,pc;Egg whites,4,pc;Cake flour,80,g;Sugar,80,g;Milk,60,ml;Oil,45,ml;Vanilla,1,tsp','160°C','45 minutes','Mix yolk batter, fold in meringue, bake in an ungreased pan, cool upside down.','Tall and light.','Lower heat if the top cracks.')])}
await load();render();navigator.storage?.persist?.()})().catch(()=>app.innerHTML='<p class="paper">Storage is unavailable. Open this app in Chrome outside Incognito mode.</p>');
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');

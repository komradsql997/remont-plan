const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'), split=s=>s.split('|'), rooms='Ванная|Туалет|Совмещённый санузел|Кухня|Прихожая|Коридор|Балкон|Гостиная|Спальня|Детская|Постирочная|Гардеробная|Второй санузел|Другое помещение', unknown='Нужна рекомендация', unit=1048576
let a={},files=[],page=0,db,scope='',pages=[],last=1,busy=false
const key=t=>scope?scope+' / '+t:t, val=t=>a[key(t)]||'', selected=()=>a['Какие помещения считаем?']||[]
function save(){
 if(!db){$('statusLine').textContent='Нет автосохранения. Скачай копию';return}
 let t=db.transaction('data','readwrite');t.objectStore('data').put({a,files,last,short:true},'form')
 $('statusLine').textContent='Сохраняем…'
 t.oncomplete=()=>$('statusLine').textContent='Сохранено в этом браузере'
 t.onabort=()=>$('statusLine').textContent='Ошибка сохранения. Скачай копию'
}
function start(){
 let req;try{req=indexedDB.open('remont-plan-v1',1)}catch{render();save();return}
 req.onupgradeneeded=()=>req.result.createObjectStore('data')
 req.onerror=()=>{render();save()}
 req.onsuccess=()=>{db=req.result;let r=db.transaction('data').objectStore('data').get('form');r.onerror=()=>{db=null;render();save()};r.onsuccess=()=>{if(r.result){({a,files,last}=r.result);last=r.result.short&&last>=1&&last<=6?last:1;$('statusLine').textContent='Черновик на этом устройстве'}else $('statusLine').textContent='Ответы хранятся на этом устройстве';render()}}
}
function go(i){$('menu').close();page=i;if(i)last=i;render();save();scrollTo(0,0)}
function text(t,h='',area=false){return '<label>'+esc(t)+'<'+(area?'textarea':'input')+' data-text="'+esc(key(t))+'" placeholder="'+esc(h)+'" '+(area?'>'+esc(val(t))+'</textarea>':'value="'+esc(val(t))+'">')+'</label>'}
function fields(s){return '<section class="fields">'+split(s).map(x=>text(...x.split('~'))).join('')+'</section>'}
function pic(id){let n=+id[1];return '<span class="pic" style="background-image:url('+id[0]+'.webp);background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%"></span>'}
function choice(t,s,m=false,imgs='',hint=''){
 let options=split(s),v=val(t)
 return '<section><h3>'+t+'</h3>'+(m?'<small>Можно выбрать несколько</small>':'')+'<div class="'+(imgs?'grid':'chips')+'" style="margin-top:10px">'+options.map((x,i)=>{
 let on=m?v.includes(x):v===x,id=imgs.slice(i*2,i*2+2),attr=' data-key="'+esc(key(t))+'" data-v="'+esc(x)+'" data-m="'+Number(m)+'" aria-pressed="'+on+'"'
 return id?'<div class="card '+(on?'on':'')+'"><button'+attr+'>'+pic(id)+'<span class="caption">'+x+'</span></button><button class="expand" aria-label="Увеличить" onclick="enlarge(\''+id+'\')">↗</button></div>':'<button class="pill '+(on?'on':'')+'"'+attr+'>'+x+'</button>'
 }).join('')+'</div><small>'+hint+'</small></section>'
}
function enlarge(id){$('zoom').innerHTML=pic(id)+'<button>Закрыть ×</button>';$('zoom').showModal()}
function one(t,s,img='',hint=''){return choice(t,s+'|'+unknown,false,img,hint)}
function many(t,s){return choice(t,s,true)}
function upload(t,h){return '<div class="box"><b>'+t+'</b><small>'+h+'</small><label class="pick">＋ Добавить файлы<input hidden style="display:none" type="file" multiple accept="image/*,application/pdf,video/*" data-file="'+esc(key(t))+'"></label>'+files.map((f,i)=>f.k===key(t)?'<div class="file"><button onclick="download(files['+i+'].blob,files['+i+'].name)">'+esc(f.name)+' ↓</button><button aria-label="Убрать файл" onclick="files.splice('+i+',1);save();render()">×</button></div>':'').join('')+'</div>'}
$('root').oninput=e=>{let k=e.target.dataset.text;if(k){a[k]=e.target.value;save()}}
$('root').onclick=e=>{
 if(e.target.dataset?.remove){delete a[e.target.dataset.remove];save();render();return}
 let b=e.target.closest('[data-key]');if(!b)return
 let {key:k,v,m}=b.dataset, old=a[k]||[],y=b.getBoundingClientRect().top
 a[k]=+m?(old.includes(v)?old.filter(x=>x!==v):[...old,v]):old===v?'':v
 if(k===waterKey&&Array.isArray(a[k])&&a[k].includes('Ничего'))a[k]=v==='Ничего'?['Ничего']:a[k].filter(x=>x!=='Ничего')
 save();render();let same=[...document.querySelectorAll('[data-key]')].find(x=>x.dataset.key===k&&x.dataset.v===v);if(same)scrollBy(0,same.getBoundingClientRect().top-y)
}
$('root').onchange=e=>{let k=e.target.dataset.file;if(!k)return
 for(let blob of e.target.files){if(blob.size+size()>100*unit){alert('Общий лимит 100 МБ. Передай крупные файлы отдельно.');break}files.push({k,name:blob.name,blob})}
 save();render()}
function size(){return files.reduce((n,f)=>n+f.blob.size,0)}
const roomKey='Какие помещения считаем?', waterKey='Что сделать с сантехникой?',workKey='Какие работы нужны?',bathKey='Ванна или душ?',wcKey='Какой унитаз?',kitchenKey='Что сделать на кухне?'
const bath=()=>selected().some(r=>/Ванная|санузел/.test(r))
const wc=()=>selected().some(r=>/Туалет|санузел/.test(r))
const plumbing=()=>bath()||wc()||selected().includes('Постирочная')||selected().includes('Кухня')||val(workKey).includes('Сантехника')
const started=()=>Object.keys(a).length||files.length
function intro(){
 return `<div class="hero"><article><div class="tag">Анкета для сметы · 5–7 минут</div>
 <h1>Спланируем<br>твой ремонт</h1>
 <p>Расскажи, что нужно сделать и какой интерьер тебе нравится. Я подберу материалы и предложу три варианта ремонта с ценами.</p>
 <div class="steps"><div class="step"><span class="num">01</span>Квартира и работы</div><div class="step"><span class="num">02</span>Стиль и бюджет</div><div class="step"><span class="num">＋</span>Фото и размеры<small>По желанию</small></div></div>
 <button class="primary" onclick="go(${started()?last:1})">${started()?'Продолжить':'Начать анкету'} <span>→</span></button>
 <small class="note">Черновик останется в этом браузере. В конце скачай ответы и отправь мне в личном сообщении.</small>
 </article><img src="main.webp" alt="Ванная с каменной плиткой, деревянной тумбой и круглым зеркалом"></div>`
}
function flat(){
 return fields('Город~Например, Калуга|Площадь, м²~Примерно 56')+text('Кто будет жить?','Двое взрослых и ребёнок')+
 choice('Какая сейчас отделка?','Черновая|Предчистовая|Частичный ремонт|Не знаю',false,'a0a1a2')+
 many(roomKey,rooms)
}
function work(){
 let s=many(workKey,'Плитка на полу|Плитка на стенах|Подготовка стен и пола|Сантехника|Покраска или обои|Напольные покрытия|Электрика|Демонтаж|Помоги определить')
 if(bath())s+=choice(bathKey,'Ванна|Душ с поддоном|Душ в уровень пола|Оба|Оставить как есть|Пока не знаю',false,'c0c1c2')
 if(wc())s+=choice(wcKey,'Напольный|Подвесной|Оставить как есть|Пока не знаю',false,'c3c4')
 if(selected().includes('Кухня'))s+=many(kitchenKey,'Фартук|Пол|Стены|Мойка и смеситель|Подключение техники')
 if(plumbing())s+=many(waterKey,'Подключить к готовым выводам|Установить раковину и смеситель|Подключить стиральную машину|Провести или перенести трубы|Проверить по фото|Ничего')
 return s+text('Что ещё учесть по работам?','Например, в ванной плитка до потолка, в туалете только на полу. Электрику сделает другой мастер.',true)
}
function style(){
 return choice('Какие интерьеры нравятся?','Тёплый минимализм|Светлое дерево|Графит|Классика|Зелёный акцент|Терракота',true,'a3a4a5a6a7a8','Можно пропустить. Если ничего не выберешь, предложу свои идеи.')+
 many('Что важнее всего?','Уложиться в бюджет|Легко убирать|Долговечность|Красивые детали|Быстро закончить|Удобство для детей')+
 text('Что обязательно во всех трёх вариантах?','Например, ванна для ребёнка и светлый пол. Сюда можно вставить ссылку на понравившийся интерьер.',true)
}
function money(){
 return fields('Бюджет, ₽~До 350 000 или пока не знаю|Когда нужен готовый ремонт?~К апрелю, сроки гибкие')+
 many('Что входит в бюджет?','Материалы|Работа|Сантехника|Техника|Мебель|Доставка и подъём|Дорога и проживание|Резерв 15%')+
 text('Что уже куплено?','Если что-то есть, укажи модель или количество',true)+
 '<div class="box">Я предложу экономный, средний и дорогой варианты. Для каждого отдельно посчитаю материалы, мою работу, других мастеров и логистику. Резерв 15% покажу отдельной строкой и учту один раз.</div>'
}
function optional(){
 return '<p>Если сейчас нет доступа в квартиру, этот шаг можно пропустить. По плану и фото получится точнее оценить объём работ.</p>'+
 upload('Планировка и дизайн-проект','Подойдёт план застройщика или рисунок от руки. Закрой личные данные.')+
 upload('Фото квартиры','По каждому помещению добавь общий вид от входа, пол и стены. В санузле покажи трубы и выводы воды.')+
 upload('Свои примеры','Если есть, добавь фото интерьера или материалов, которые тебе нравятся.')+
 text('Примерные размеры, см','Ванная 180 × 200, туалет 90 × 150, потолки 270. Можно указать только то, что знаешь.',true)+
 '<small>Все вложения вместе — до 100 МБ. Крупное видео можно отправить отдельно.</small>'
}
function active(k){
 if(k===bathKey)return bath()
 if(k===wcKey)return wc()
 if(k===waterKey)return plumbing()
 if(k===kitchenKey)return selected().includes('Кухня')
 return !k.includes(' / ')||selected().includes(k.split(' / ')[0])
}
function answers(){return Object.fromEntries(Object.entries(a).filter(([k,v])=>active(k)&&v.length))}
function review(){
 const data=answers(), list=files.filter(f=>active(f.k))
 let known=new Set(),sections=''
 for(let i=1;i<=5;i++){
  const keys=[...new Set(Array.from(pages[i][1]().matchAll(/data-(?:key|text)="([^"]+)"/g),x=>x[1]))]
  keys.forEach(k=>known.add(k))
  sections+='<details><summary>'+pages[i][0]+'</summary>'+keys.filter(k=>data[k]).map(k=>line(k,data[k])).join('')+'<button class="link" onclick="go('+i+')">Изменить →</button></details>'
 }
 const legacy=Object.keys(data).filter(k=>!known.has(k))
 if(legacy.length)sections+='<details><summary>Из предыдущей анкеты ('+legacy.length+')</summary><small>Старые сведения тоже попадут в архив. Удали то, что уже не актуально.</small>'+legacy.map(k=>line(k,data[k])+'<button class="link" data-remove="'+esc(k)+'">Убрать</button>').join('')+'</details>'
 const missing=(!selected().length||!String(a['Город']||'').trim())
 return (missing?'<div class="box">Для подбора цен нужны город и помещения. <button class="link" onclick="go(1)">Дополнить →</button></div>':'')+
 '<p>Скачай ZIP и отправь мне в личном чате как файл. Сайт сам ничего не отправляет.</p><section><button class="primary" onclick="pack()">Скачать ответы ↓</button><small id="result" role="status"></small></section>'+
 '<button class="pick" onclick="go(5)">＋ Добавить фото или размеры</button><small>По желанию. Можно прислать позже.</small>'+
 '<section><h3>Твои ответы</h3>'+sections+'</section><h3>Вложения · '+list.length+'</h3>'+
 list.map(f=>'<div class="file">'+esc(f.k)+' · '+esc(f.name)+'<button onclick="files.splice('+files.indexOf(f)+',1);save();render()">Убрать</button></div>').join('')
}
function line(k,v){return '<section><small>'+esc(k)+'</small>'+esc([v].flat().join(', '))+'</section>'}
function render(){
 pages=[['Начало',intro],['О квартире',flat],['Что сделать',work],['Какой интерьер нравится',style],['Бюджет и сроки',money],['Фото и размеры',optional],['Проверка ответов',review]]
 $('menu').innerHTML='<button onclick="menu.close()">Закрыть ×</button>'+pages.map(([t],i)=>'<button onclick="go('+i+')">'+(i===page?'• ':'')+esc(t)+'</button>').join('')+'<hr><label class="pick">Открыть копию ZIP<input style="display:none" type="file" accept=".zip" onchange="restore(this.files[0])"></label><small>Очистка браузера удалит черновик. Скачай копию, чтобы продолжить на другом устройстве.</small><hr><a href="estimate.html">Расчёт сметы</a>'
 let [title,fn]=pages[page]
 $('root').innerHTML=page?`<div class="form"><div class="tag">${page===6?'Финал':page===5?'По желанию':'Шаг '+page+' из 4'}</div><div class="bar"><div style="width:${Math.min(100,page*25)}%"></div></div>
 <h2>${title}</h2>${page===1?'<p>Достаточно города и помещений. Остальные вопросы можно пропустить.</p>':''}${fn()}
 <div class="nav"><button onclick="go(${page>=5?4:page-1})">← Назад</button><button class="primary" onclick="${page===6?'pack()':'next()'}">${page===6?'Скачать ZIP ↓':page>=4?'К ответам →':'Дальше →'}</button></div></div>`:intro()
}
function next(){
 if(page===1&&(!String(a['Город']||'').trim()||!selected().length))return alert('Укажи город и выбери хотя бы одно помещение.')
 go(page===4?6:page+1)
}
function download(blob,name){let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
async function pack(){
 if(busy)return
 if(page===6&&(!selected().length||!String(a['Город']||'').trim())){alert('Для расчёта укажи город и помещения.');go(1);return}
 busy=true
 try{
 $('statusLine').textContent='Готовим архив…'
 let data=answers(),list=files.filter(f=>active(f.k)),entries={},manifest={version:1,short:true,last,answers:data,files:[]}
 for(let [i,f] of list.entries()){
 let path='files/'+(i+1)+'-'+f.name.replace(/[^а-яёa-z0-9._ -]/gi,'_')
 entries[path]=new Uint8Array(await f.blob.arrayBuffer())
 manifest.files.push({path,k:f.k,name:f.name,type:f.blob.type})
 }
 entries['answers.json']=fflate.strToU8(JSON.stringify(manifest,null,2))
 entries['answers.txt']=fflate.strToU8(Object.entries(data).map(([k,v])=>k+' — '+[v].flat().join(', ')).join('\n')+'\n\n'+manifest.files.map(f=>f.k+' — '+f.path).join('\n'))
 download(new Blob([fflate.zipSync(entries,{level:0})],{type:'application/zip'}),'remont-'+Date.now()+'.zip')
 $('statusLine').textContent='Проверь загрузки и передай ZIP лично'
 if($('result'))$('result').textContent='Найди архив в загрузках и отправь мне как файл.'
 }catch{alert('Не удалось собрать архив. Попробуй убрать крупное видео.')}finally{busy=false}
}
async function restore(f){
 if(!f)return
 try{
 if(f.size>105*unit)throw Error()
 let bytes=0,z=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:e=>{bytes+=e.originalSize;if(bytes>105*unit||e.compression!==0)throw Error();return true}})
 let m=JSON.parse(fflate.strFromU8(z['answers.json']))
 if(!m.answers||Array.isArray(m.answers)||typeof m.answers!=='object'||m.version!==1||!Object.values(m.answers).every(x=>typeof x==='string'||Array.isArray(x)&&x.every(y=>typeof y==='string'))||!Array.isArray(m.answers['Какие помещения считаем?']||[])||!(m.answers['Какие помещения считаем?']||[]).every(x=>split(rooms).includes(x)))throw Error()
 let incoming=m.files.map(x=>{if(!(z[x.path] instanceof Uint8Array)||typeof x.k!=='string')throw Error();return {k:x.k,name:String(x.name),blob:new Blob([z[x.path]],{type:'application/octet-stream'})}})
 if((Object.keys(a).length||files.length)&&!confirm('Заменить текущий черновик данными из архива?'))return
 a=m.answers;files=incoming;last=m.short&&Number.isInteger(m.last)&&m.last>0&&m.last<=6?m.last:1;go(0)
 }catch{alert('Нужен исходный ZIP этой анкеты. Текущий черновик сохранён.')}
}
start()


const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'), split=s=>s.split('|'), rooms='Ванная|Туалет|Совмещённый санузел|Кухня|Прихожая|Коридор|Балкон|Гостиная|Спальня|Детская|Постирочная|Гардеробная|Второй санузел|Другое помещение', unknown='Нужна рекомендация', unit=1048576
let a={},files=[],page=0,db,scope='',pages=[],last=1,busy=false
const key=t=>scope?scope+' / '+t:t, val=t=>a[key(t)]||'', selected=()=>a['Какие помещения считаем?']||[]
function save(){
 if(!db){$('statusLine').textContent='Нет автосохранения. Скачай копию';return}
 let t=db.transaction('data','readwrite');t.objectStore('data').put({a,files,last},'form')
 $('statusLine').textContent='Сохраняем…'
 t.oncomplete=()=>$('statusLine').textContent='Сохранено в этом браузере'
 t.onabort=()=>$('statusLine').textContent='Ошибка сохранения. Скачай копию'
}
function start(){
 let req=indexedDB.open('remont-plan-v1',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('data')
 req.onerror=()=>{render();save()}
 req.onsuccess=()=>{db=req.result;let r=db.transaction('data').objectStore('data').get('form');r.onsuccess=()=>{if(r.result){({a,files,last}=r.result);$('statusLine').textContent='Черновик на этом устройстве'}else $('statusLine').textContent='Ответы хранятся на этом устройстве';render()}}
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
 let b=e.target.closest('[data-key]');if(!b)return
 let {key:k,v,m}=b.dataset, old=a[k]||[],y=b.getBoundingClientRect().top
 a[k]=+m?(old.includes(v)?old.filter(x=>x!==v):[...old,v]):old===v?'':v
 save();render();let same=[...document.querySelectorAll('[data-key]')].find(x=>x.dataset.key===k&&x.dataset.v===v);if(same)scrollBy(0,same.getBoundingClientRect().top-y)
}
$('root').onchange=e=>{let k=e.target.dataset.file;if(!k)return
 for(let blob of e.target.files){if(blob.size+size()>100*unit){alert('Общий лимит 100 МБ. Передай крупные файлы отдельно.');break}files.push({k,name:blob.name,blob})}
 save();render()}
function size(){return files.reduce((n,f)=>n+f.blob.size,0)}
function intro(){return '<div class="hero"><article><div class="tag">Анкета для расчёта сметы</div><h1>Спланируем<br>твой ремонт</h1><p>Покажи квартиру и выбери, что нравится. По ответам я подготовлю три варианта сметы с ценами на материалы и работу.</p><div class="steps"><div class="step"><span class="num">01</span>Пожелания и отделка<small>15–25 мин</small></div><div class="step"><span class="num">02</span>Замеры и фото<small>30–60 мин</small></div></div><button class="primary" onclick="go('+Math.min(last,pages.length-1)+')">'+(Object.keys(a).length?'Продолжить':'Начать анкету')+' <span>→</span></button></article><img src="main.webp" alt="Ванная с каменной плиткой, деревянной тумбой и круглым зеркалом"></div>'}
function flat(){return fields('Город~Казань|Жилой комплекс~Без номера квартиры|Площадь, м²~54,5|Комнат~2|Высота потолка, см~270|Этаж~12')+choice('Какая сейчас отделка?','Черновая|Предчистовая|Частичный ремонт|Не знаю',false,'a0a1a2')+choice('Для кого квартира?','Для себя|Под сдачу|Для продажи')+text('Кто будет жить?','Двое взрослых, ребёнок, собака')+upload('Планировка и дизайн-проект','Подойдёт фото плана с размерами или PDF. Закрой личные данные.') }
function style(){return choice('Какие интерьеры нравятся?','Тёплый минимализм|Светлое дерево|Графит|Классика|Зелёный акцент|Терракота',true,'a3a4a5a6a7a8')+choice('Какие фактуры рассмотреть?','Травертин|Мрамор|Бетон|Дерево|Терраццо|Цветная глазурь',true,'b0b1b2b3b4b5')+text('Что точно нравится или не подходит?','Ссылки на товары и примеры интерьеров',true)+upload('Свои примеры','Скриншоты или фото понравившихся решений')}
function room(r){
 let wet=/санузел|Ванная|Туалет|Постирочная/.test(r),k=r==='Кухня', w='Что включить в смету?',work=val(w),has=x=>work.includes(x)
 let s=many(w,'Плитка на полу|Плитка на стенах|'+(k?'Фартук|':'')+'Штукатурка|Стяжка|Гидроизоляция|Демонтаж|Перегородки|Короба и люки|Шпаклёвка|Покраска|Обои|Ламинат|Кварцвинил|Плинтусы|Двери и откосы|Потолок|Сантехника|Электрика|Тёплый пол|Нужно оценить по фото')
 if(wet||has('Сантехника')||k){
 s+=many('Какие работы с водой нужны?','Разводка воды|Канализация|Коллектор|Фильтры|Защита от протечек|Смесители|Раковина|Полотенцесушитель|Бойлер|Стиральная машина|Посудомойка|Пока не знаю')
 if(wet){
 s+=one('Ванна или душ?','Ванна|Готовый поддон|Душ в уровень пола|Оба|Не нужны','c0c1c2','Для душа в уровень пола потребуется проверка высоты слива на месте.')
 if(val('Ванна или душ?')&&!['Не нужны',unknown].includes(val('Ванна или душ?')))s+=fields('Размер ванны или душа, см~170 × 70|Экран или перегородка~Стекло, экран из плитки')
 s+=one('Какой унитаз?','Напольный|Подвесной|Не нужен','c3c4')
 if(val('Какой унитаз?')==='Подвесной')s+=text('Инсталляция и короб','Куплена ли рама, высота короба, доступ к трубам')
 s+=many('Дополнительно','Ниша с полкой|Скрытый люк|Тумба|Накладная раковина|Скрытые смесители|Наружные смесители|Сушильная машина')+text('Размеры и пожелания','Например, ниша 60 × 30 см над ванной')
 }}
 if(k)s+=fields('Гарнитур~Есть проект, монтаж в феврале|Размеры фартука, см~160 × 60 и 320 × 60|Розетки и выключатели, шт.~3 блока по 2 розетки|Вытяжка и техника~Фартук до вытяжки, духовка')+upload('Проект кухни','Приложи развёртки стен с привязкой розеток.')
 if(r==='Балкон')s+=many('Что есть на балконе?','Остекление|Утепление|Отопление|Перепад пола')
 if(has('Электрика')||has('Тёплый пол'))s+=text('Электрика и обогрев','Точки, мощность техники, где нужна тёплая зона',true)
 if(has('Плитка на полу')||has('Плитка на стенах')||has('Фартук')||wet){
 for(let surface of ['Плитка на полу','Плитка на стенах','Фартук'])if(has(surface))s+=one(surface+' · формат, см','10 × 20|20 × 30|30 × 60|60 × 60|60 × 120|Крупнее')+text(surface+' · границы и цвет','Например, бежевый до потолка, за ванной тоже')
 s+=one('Поверхность','Матовая|Глянцевая|Рельефная|Сатиновая')+one('Раскладка','Прямая|Вертикальная|Со смещением|Ёлочка|По диагонали')+one('Какие швы нравятся?','В тон|Контрастные','b6b7')+one('Затирка','Цементная|Эпоксидная|Разная по зонам','c6c7','Цементная доступнее. Эпоксидная лучше сопротивляется пятнам, дороже в работе. Цвет можно подобрать у обоих составов.')+one('Наружные углы','Металлический профиль|Запил 45°|Пластиковый профиль|Нет углов','c8','Профиль закрывает кромки. При запиле две плитки сходятся без накладки, работа сложнее.')
 }
 return s+fields('Что уже выполнено?~Стены оштукатурены|Что сделают другие мастера?~Разводка труб')+text('Остальные пожелания','Площадь, материалы, модели техники, нестандартные работы',true)
}
function money(){return fields('Бюджет, ₽~До 500 000 или пока не знаю|Срок начала~С февраля|Когда нужно закончить?~До переезда в мае|Кто закупает материалы?~Вместе')+many('Что входит в бюджет?','Материалы|Работа|Сантехника|Техника|Мебель|Доставка и подъём|Дорога и проживание')+many('Что важнее всего?','Стоимость|Сроки|Долговечность|Уход|Дизайн|Качество сантехники|Меньше швов')+text('Что обязательно во всех трёх вариантах?','Например, только ванна и подвесной унитаз',true)+text('Что уже куплено?','Название, количество, ссылки, стоимость',true)+upload('Покупки','Фото этикеток и чеки без личных данных')+'<div class="box">Дома всё готово. Скачай копию перед поездкой. На другом устройстве выбери «Меню» → «Открыть копию».</div>'}
function logistics(){return many('Что уже работает?','Холодная вода|Горячая вода|Канализация|Унитаз|Розетки|Освещение|Отопление|Вентиляция|Счётчики|Грузовой лифт')+fields('Лифт, см~Кабина и ширина двери|Подъезд и парковка~Где разгружать плитку|Когда можно шуметь?~Часы и выходные|Где хранить инструмент?~Запираемая комната|Где резать плитку и мыть инструмент?~Отдельное помещение|Кто примет доставку?~Собственник|Вывоз мусора~Есть контейнер для стройотходов|Проживание мастера~На объекте или аренда')+text('Что ещё учесть?','Доступ, другие бригады, ограничения по срокам',true)+upload('Обзор квартиры','Видео или фотографии от входа. Для всех вложений вместе доступно 100 МБ.')}
function measure(r){return '<div class="box">Начни со стены напротив входа. Дальше двигайся по часовой стрелке. Запиши все размеры в сантиметрах.<div class="plan"><b>А</b><b>Б</b><b>В</b><b>Г</b>↑<br>Вход</div></div>'+fields('Стена А, см~210|Стена Б, см~180|Стена В, см~210|Стена Г, см~180|Высоты по углам, см~270, 271, 270, 269|Обе диагонали, см~276 и 277|Двери и окна, см~Вход 80 × 205, от угла 15|Ниши и выступы, см~Короб 40 × 20 × 270')+text('Дополнительные стены и проёмы','Для сложной формы добавь рисунок с размерами',true)+many('Из чего стены?','Бетон|Кирпич|Газоблок|ПГП|Гипсокартон|Гипсовая штукатурка|Цементная штукатурка|Не знаю')+choice('Что на полу?','Плита|Стяжка|Наливной пол|Покрытие|Не знаю')+many('Что заметно при осмотре?','Трещины|Осыпание|Сырость|Перепады|Штробы|Трубы|Явных дефектов нет')+text('Коммуникации и привязки','Расстояния от угла и пола до выводов, высота канализации, количество отверстий',true)+['Общий вид|Сними от двери, чтобы были видны пол и потолок.','Стены А, Б, В, Г|Добавь четыре снимка по порядку, от угла до угла.','Пол, порог и потолок|Покажи стык с соседним помещением и перепад уровней.','Коммуникации|Выводы воды, слива, розетки и стояк. Для масштаба положи рядом рулетку.','Углы и дефекты|Сними крупно трещины, неровности и следы влаги.','План от руки|Подпиши стороны и укажи размеры всех выступов.'].map(x=>upload(...split(x))).join('')}
function active(k){return !k.includes(' / ')||selected().includes(k.split(' / ')[0])}
function answers(){return Object.fromEntries(Object.entries(a).filter(([k,v])=>active(k)&&v.length))}
function review(){
 let data=answers(),missing=[]
 if(!a['Город'])missing.push('Город')
 if(!selected().length)missing.push('Помещения')
 for(let r of selected()){
 let list=['Что включить в смету?','Стена А, см','Стена Б, см','Стена В, см','Стена Г, см','Высоты по углам, см'].filter(k=>!data[r+' / '+k])
 if(!files.some(f=>f.k.startsWith(r+' / ')))list.push('Фото')
 if(list.length)missing.push(r+' — '+list.join(', '))
 }
 return (missing.length?'<div class="box"><b>Что стоит уточнить</b><br>'+missing.map(esc).join('<br>')+'<small>Можно передать неполную анкету и дополнить её позже.</small></div>':'')+['Квартира',...selected()].map((r,i)=>'<details><summary>'+esc(r)+'</summary>'+Object.entries(data).filter(([k])=>i?k.startsWith(r+' / '):!k.includes(' / ')).map(([k,v])=>'<section><small>'+esc(k.split(' / ').pop())+'</small>'+esc([v].flat().join(', '))+'</section>').join('')+'</details>').join('')+'<div class="box">Файлов в архиве — '+files.filter(f=>active(f.k)).length+'. Передай ZIP мастеру в личном чате как файл. Автоматической отправки нет. Сохрани у себя копию до подтверждения получения.</div><h3>Что будет дальше</h3><p>После проверки замеров и цен в твоём городе я подготовлю экономный, средний и дорогой варианты. Отдельно укажу материалы, мою работу, других мастеров, логистику и резерв 15%. Итог уточним после осмотра.</p>'
}
function render(){
 scope=''
 pages=[['Начало',intro],['О квартире',flat],['Помещения',()=>many('Какие помещения считаем?',rooms)+text('Уточни названия комнат','Например, вторая спальня — детская')],['Стиль и материалы',style],...selected().map(r=>[r,()=>room(r),r]),['Бюджет и сроки',money],['На объекте',logistics],...selected().map(r=>['Замеры · '+r,()=>measure(r),r]),['Проверка ответов',review]]
 let end=pages.length-1, second=page>=5+selected().length
 page=Math.min(page,end)
 $('menu').innerHTML='<button onclick="menu.close()">Закрыть ×</button>'+pages.map(([t],i)=>'<button onclick="go('+i+')">'+(i===page?'• ':'')+esc(t)+'</button>').join('')+'<hr><a href="estimate.html">Расчёт сметы</a><br><label class="pick">Открыть копию ZIP<input style="display:none" type="file" accept=".zip" onchange="restore(this.files[0])"></label><small>Черновик хранится в этом браузере. При очистке данных он исчезнет. Архив содержит личные файлы.</small>'
 let [title,fn,r]=pages[page];scope=r||''
 $('root').innerHTML=page?'<div class="form"><div class="row"><span class="tag">'+(page===end?'Финал':second?'02 · Замеры и фото':'01 · Пожелания')+'</span><small>Шаг '+page+' из '+end+'</small></div><div class="bar"><div style="width:'+page/end*100+'%"></div></div><h2>'+esc(title)+'</h2><p>'+(page===end?'Проверь ответы и скачай архив.':second?'Если замер недоступен, оставь поле пустым.':'Можно пропустить вопрос и вернуться через меню.')+'</p>'+fn()+'<div class="nav"><button onclick="go(page-1)">← Назад</button><button class="primary" onclick="'+(page===end?'pack()':'next()')+'">'+(page===end?'Скачать ZIP ↓':'Дальше →')+'</button></div></div>':intro()
}
function next(){if(page===2&&!selected().length)return alert('Выбери хотя бы одно помещение');go(page+1)}
function download(blob,name){let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}
async function pack(){
 if(busy)return;busy=true
 try{
 $('statusLine').textContent='Готовим архив…'
 let data=answers(),list=files.filter(f=>active(f.k)),entries={},manifest={version:1,last,answers:data,files:[]}
 for(let [i,f] of list.entries()){
 let path='files/'+(i+1)+'-'+f.name.replace(/[^а-яёa-z0-9._ -]/gi,'_')
 entries[path]=new Uint8Array(await f.blob.arrayBuffer())
 manifest.files.push({path,k:f.k,name:f.name,type:f.blob.type})
 }
 entries['answers.json']=fflate.strToU8(JSON.stringify(manifest,null,2))
 entries['answers.txt']=fflate.strToU8(Object.entries(data).map(([k,v])=>k+' — '+[v].flat().join(', ')).join('\n')+'\n\n'+manifest.files.map(f=>f.k+' — '+f.path).join('\n'))
 download(new Blob([fflate.zipSync(entries,{level:0})],{type:'application/zip'}),'remont-'+Date.now()+'.zip')
 $('statusLine').textContent='Проверь загрузки и передай ZIP лично'
 }catch{alert('Не удалось собрать архив. Попробуй убрать крупное видео.')}finally{busy=false}
}
async function restore(f){
 if(!f)return
 try{
 if(f.size>105*unit)throw Error()
 let bytes=0,z=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:e=>{bytes+=e.originalSize;if(bytes>105*unit||e.compression!==0)throw Error();return true}})
 let m=JSON.parse(fflate.strFromU8(z['answers.json']))
 if(m.version!==1||!Object.values(m.answers).every(x=>typeof x==='string'||Array.isArray(x)&&x.every(y=>typeof y==='string'))||!Array.isArray(m.answers['Какие помещения считаем?']||[])||!(m.answers['Какие помещения считаем?']||[]).every(x=>split(rooms).includes(x)))throw Error()
 let incoming=m.files.map(x=>{if(!(z[x.path] instanceof Uint8Array)||typeof x.k!=='string')throw Error();return {k:x.k,name:String(x.name),blob:new Blob([z[x.path]],{type:'application/octet-stream'})}})
 if((Object.keys(a).length||files.length)&&!confirm('Заменить текущий черновик данными из архива?'))return
 a=m.answers;files=incoming;last=Number.isInteger(m.last)&&m.last>0?m.last:1;go(0)
 }catch{alert('Нужен исходный ZIP этой анкеты. Текущий черновик сохранён.')}
}
start()

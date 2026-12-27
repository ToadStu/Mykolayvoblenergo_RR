Object.assign(words.ru,{
  officialLoading:'Загружаем официальный график…',
  officialReady:'Официальный график · проверено в',
  officialChanged:'График изменён ·',
  officialError:'Не удалось обновить официальный график.',
  officialStale:'Показаны последние полученные данные. Проверено в',
  officialFile:'Для загрузки официального графика откройте Запуск.cmd.',
  addressError:'Не удалось загрузить адреса. Попробуйте ещё раз.',
  addressLoading:'Загрузка адресов…',searchAddress:'Введите или выберите',showOptions:'Показать варианты',noMatches:'Ничего не найдено',
  queueSettings:'Настроить очереди',queueVisibility:'Видимость очередей',
  resetQueues:'Сбросить',hideAllQueues:'Убрать все',noVisible:'Все очереди скрыты.',
  queueHint:'Отметьте очереди, которые хотите видеть в графике.',close:'Закрыть',regularQueues:'Обычные очереди'
});
Object.assign(words.uk,{
  officialLoading:'Завантажуємо офіційний графік…',
  officialReady:'Офіційний графік · перевірено о',
  officialChanged:'Графік змінено ·',
  officialError:'Не вдалося оновити офіційний графік.',
  officialStale:'Показано останні отримані дані. Перевірено о',
  officialFile:'Для завантаження офіційного графіка відкрийте Запуск.cmd.',
  addressError:'Не вдалося завантажити адреси. Спробуйте ще раз.',
  addressLoading:'Завантаження адрес…',searchAddress:'Введіть або виберіть',showOptions:'Показати варіанти',noMatches:'Нічого не знайдено',
  queueSettings:'Налаштувати черги',queueVisibility:'Видимість черг',
  resetQueues:'Скинути',hideAllQueues:'Прибрати всі',noVisible:'Усі черги приховано.',
  queueHint:'Позначте черги, які хочете бачити у графіку.',close:'Закрити',regularQueues:'Звичайні черги'
});
let lastOfficialCheck=null,lastScheduleChange=null,lastScheduleSignature=null,officialLoadState='loading',scheduleLoading=false,officialAlerts=null;
const savedHiddenQueues=get('gl-hidden-queues',[]);
let hiddenQueues=new Set(Array.isArray(savedHiddenQueues)?savedHiddenQueues:[]);
visibleKeys=function(){return keys().filter(q=>!hiddenQueues.has(q))};
function saveQueueVisibility(){put('gl-hidden-queues',[...hiddenQueues])}
function revealQueue(q){
  if(hiddenQueues.delete(q))saveQueueVisibility();
}
const queueButton=node('button','','');queueButton.type='button';
$('views').append(queueButton);
const queueDialog=node('dialog','queue-dialog'),queueHeading=node('h2'),queueClose=node('button','','×');
queueClose.type='button';
const queueHead=node('div','sectionhead');queueHead.append(queueHeading,queueClose);
const queueHint=node('p'),queueList=node('div','queue-options'),queueActions=node('div','row');
const resetQueues=node('button'),hideQueues=node('button');
resetQueues.type=hideQueues.type='button';queueActions.append(resetQueues,hideQueues);
queueDialog.append(queueHead,queueHint,queueList,queueActions);document.body.append(queueDialog);
function closeOnBackdrop(dialog){
  let pressedOutside=false;
  function outside(e){
    const r=dialog.getBoundingClientRect();
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  }
  dialog.addEventListener('pointerdown',e=>{
    pressedOutside=e.target===dialog&&outside(e);
  });
  dialog.addEventListener('pointercancel',()=>{pressedOutside=false});
  dialog.addEventListener('click',e=>{
    const shouldClose=pressedOutside&&e.target===dialog&&outside(e);
    pressedOutside=false;
    if(shouldClose)dialog.close();
  });
}
closeOnBackdrop($('legendDialog'));
closeOnBackdrop(queueDialog);
function queueLabels(){
  queueButton.textContent=t('queueSettings');queueHeading.textContent=t('queueVisibility');
  queueClose.setAttribute('aria-label',t('close'));queueHint.textContent=t('queueHint');
  resetQueues.textContent=t('resetQueues');hideQueues.textContent=t('hideAllQueues');
}
function queueGroups(){
  return [{name:t('regularQueues'),items:keys().map(q=>({key:q,label:q}))},
    ...['gav','sgav'].map(group=>({name:t(group),items:(officialAlerts?.[group]||[])
      .map(q=>({key:group+':'+q.name,label:t(group)+' '+q.name}))}))];
}
function drawQueueOptions(){
  queueList.replaceChildren();
  for(const group of queueGroups()){
    if(!group.items.length)continue;
    const section=node('section'),heading=node('h3','',group.name),grid=node('div','queue-checks');
    group.items.forEach(item=>{
      const label=node('label','row'),check=node('input');
      check.type='checkbox';check.checked=!hiddenQueues.has(item.key);check.style.width='auto';
      check.onchange=()=>{
        if(check.checked)hiddenQueues.delete(item.key);else hiddenQueues.add(item.key);
        saveQueueVisibility();render();
      };
      label.append(check,node('span','',item.label));grid.append(label);
    });
    section.append(heading,grid);queueList.append(section);
  }
}
function openQueueSettings(){queueLabels();drawQueueOptions();queueDialog.showModal()}
queueButton.onclick=openQueueSettings;queueClose.onclick=()=>queueDialog.close();
resetQueues.onclick=()=>{hiddenQueues.clear();saveQueueVisibility();render();drawQueueOptions()};
hideQueues.onclick=()=>{
  queueGroups().flatMap(g=>g.items).forEach(item=>hiddenQueues.add(item.key));
  saveQueueVisibility();render();drawQueueOptions();
};
$('lang').addEventListener('click',queueLabels);queueLabels();
const alertsPanel=node('section','official-alerts');
$('scheduleContent').after(alertsPanel);
function renderAlerts(){
  alertsPanel.replaceChildren();
  if(!officialAlerts)return;
  for(const group of ['gav','sgav']){
    const rows=officialAlerts[group]?.filter(q=>!hiddenQueues.has(group+':'+q.name));if(!rows?.length)continue;
    const section=node('div','alerts-group');
    section.append(node('h3','',t(group)));
    const chips=node('div','row');
    rows.forEach(q=>{
      const active=Number(q.enabled)===1,state=active?'currentOff':'on';
      const chip=node('span','pill '+(stateVisible(state)?'state-'+state:'state-hidden'),t(group)+' '+q.name);
      chip.title=t(active?'currentOff':'on');chips.append(chip);
    });
    section.append(chips);alertsPanel.append(section);
  }
}
const scheduleWithDays=renderSchedule;
renderSchedule=function(){
  scheduleWithDays();renderAlerts();
  const empty=!visibleKeys().length;
  $('timeline').hidden=empty;$('statusContent').hidden=empty;
};
function kyivDateOf(value){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
    timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date(value)).map(x=>[x.type,x.value]));
  return p.year+'-'+p.month+'-'+p.day;
}
function setNoticeVisible(el,visible){
  if(!el)return;
  if(visible){
    if(el.hidden){
      el.classList.add('notice-out');
      el.hidden=false;
      requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.remove('notice-out')));
    }else el.classList.remove('notice-out');
  }else if(!el.hidden){
    el.classList.add('notice-out');
    setTimeout(()=>{if(el.classList.contains('notice-out'))el.hidden=true},380);
  }
}
function updateNotice(){
  let key={loading:'officialLoading',ready:'officialReady',error:'officialError',
    stale:'officialStale',file:'officialFile'}[officialLoadState];
  let langTag=lang==='ru'?'ru-RU':'uk-UA';
  let stamp=lastOfficialCheck?new Intl.DateTimeFormat(langTag,{
    timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'
  }).format(lastOfficialCheck):'';
  $('notice').textContent=t(key)+(['ready','stale'].includes(officialLoadState)?' '+stamp:'');
  const changeEl=$('changeNotice');
  if(changeEl){
    const freshChange=lastScheduleChange&&kyivDateOf(lastScheduleChange)===today();
    if(freshChange){
      let changeStamp=new Intl.DateTimeFormat(langTag,{
        timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit',second:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'
      }).format(new Date(lastScheduleChange));
      changeEl.textContent=t('officialChanged')+' '+changeStamp;
    }
    setNoticeVisible(changeEl,freshChange);
  }
}
async function localRead(path){
  const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('Source unavailable');
  return r.json();
}
async function loadOfficial(){
  if(location.protocol==='file:'){officialLoadState='file';updateNotice();return}
  if(scheduleLoading)return;
  scheduleLoading=true;
  try{
    const result=await localRead('/official-schedule');
    if(!result.days||typeof result.days!=='object'||!Array.isArray(result.activeQueues))throw Error();
    data={days:result.days,addresses:[]};
    officialAlerts=result.alerts;
    officialDates=new Set(Object.keys(data.days));
    officialActiveQueues=new Set(result.activeQueues);
    lastOfficialCheck=new Date(result.updatedAt);
    const currentSig=JSON.stringify({days:result.days,alerts:result.alerts,activeQueues:result.activeQueues});
    if(lastScheduleSignature&&lastScheduleSignature!==currentSig){
      lastScheduleChange=new Date().toISOString();
    }else if(result.lastChanged){
      lastScheduleChange=result.lastChanged;
    }
    lastScheduleSignature=currentSig;
    put('gl-cached-schedule',result);
    officialLoadState='ready';
    render();
  }catch{
    if(!lastOfficialCheck){
      const cached=get('gl-cached-schedule',null);
      if(cached&&cached.days&&typeof cached.days==='object'&&Array.isArray(cached.activeQueues)){
        data={days:cached.days,addresses:[]};
        officialAlerts=cached.alerts;
        officialDates=new Set(Object.keys(data.days));
        officialActiveQueues=new Set(cached.activeQueues);
        lastOfficialCheck=cached.updatedAt?new Date(cached.updatedAt):null;
        if(cached.lastChanged)lastScheduleChange=cached.lastChanged;
        officialLoadState='stale';
        render();
      }else{
        officialLoadState='error';
      }
    }else{
      officialLoadState='stale';
    }
  }finally{
    scheduleLoading=false;updateNotice();
  }
}
$('lang').addEventListener('click',updateNotice);
// The address choices come from the same official source as the schedule.
const parts=['districts','cities','streets','houses'];
const idFields=['idfilial','idnaspunkt','idstreet','iddom'];
const nameFields=['fullname','naznaspunkt','nazstreet','nazdom'];
const choices=fields.map(()=>[]);
addressOptions=function(){};
function foldAddress(s){
  return String(s||'').normalize('NFKC').toLocaleLowerCase()
    .replace(/[’'ʼ`]/g,'').replace(/\s+/g,' ').trim();
}
const searchFields=fields.map((key,i)=>{
  const select=$(key),label=select.closest('label'),wrap=node('div','address-search');
  const input=node('input');input.type='text';input.id=key+'Search';
  input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls',key+'Suggestions');
  input.autocomplete='off';
  input.placeholder=t('searchAddress');label.htmlFor=input.id;
  const list=node('div','address-suggestions');list.id=key+'Suggestions';
  list.setAttribute('role','listbox');list.hidden=true;
  const button=node('button','address-picker','▾');button.type='button';
  button.setAttribute('aria-label',t('showOptions'));
  select.before(wrap);wrap.append(input,button,list,select);select.hidden=true;
  let matches=[],active=-1;
  function close(){
    list.hidden=true;active=-1;input.setAttribute('aria-expanded','false');
    input.removeAttribute('aria-activedescendant');
  }
  function choose(item){
    const id=String(item[idFields[i]]);
    input.value=String(item[nameFields[i]]);
    if(select.value!==id){select.value=id;select.dispatchEvent(new Event('change',{bubbles:true}))}
    close();
  }
  function highlight(index){
    active=index;
    [...list.querySelectorAll('[role="option"]')].forEach((el,j)=>{
      el.setAttribute('aria-selected',String(j===active));
      if(j===active){input.setAttribute('aria-activedescendant',el.id);el.scrollIntoView({block:'nearest'})}
    });
  }
  function open(all=false){
    if(select.disabled)return;
    const query=all?'':foldAddress(input.value);
    matches=choices[i].filter(item=>foldAddress(item[nameFields[i]]).includes(query)).slice(0,100);
    list.replaceChildren();active=-1;input.removeAttribute('aria-activedescendant');
    if(!matches.length)list.append(node('div','address-empty',t('noMatches')));
    matches.forEach((item,j)=>{
      const option=node('div','address-option',String(item[nameFields[i]]));
      option.id=key+'Option'+j;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
      option.addEventListener('pointerdown',e=>e.preventDefault());
      option.onclick=e=>{e.preventDefault();e.stopPropagation();choose(item)};list.append(option);
    });
    list.hidden=false;input.setAttribute('aria-expanded','true');
  }
  input.addEventListener('input',()=>{
    if(select.value){select.value='';select.dispatchEvent(new Event('change',{bubbles:true}))}
    open();
  });
  input.addEventListener('focus',()=>open());
  input.addEventListener('click',()=>{if(list.hidden)open()});
  input.addEventListener('blur',()=>{
    const query=foldAddress(input.value);
    const exact=query&&choices[i].find(item=>foldAddress(item[nameFields[i]])===query);
    if(exact)choose(exact);
    close();
  });
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){close();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();if(list.hidden)open();
      if(matches.length)highlight((active+(e.key==='ArrowDown'?1:active<0?0:-1)+matches.length)%matches.length);
    }else if(e.key==='Enter'&&!list.hidden&&matches.length){
      e.preventDefault();choose(matches[active<0?0:active]);
    }
  });
  button.onpointerdown=e=>e.preventDefault();
  button.onclick=()=>{const wasOpen=!list.hidden;input.focus();if(wasOpen)close();else open(true)};
  return {input,list,button,close};
});
function syncAddressSearch(i){
  const select=$(fields[i]),{input,list,button}=searchFields[i];
  input.disabled=select.disabled;button.disabled=select.disabled;
  input.value=select.value?select.selectedOptions[0]?.textContent||'':'';
  input.placeholder=t('searchAddress');button.setAttribute('aria-label',t('showOptions'));
  searchFields[i].close();list.replaceChildren();
}
function fillChoice(i,items){
  const el=$(fields[i]);choices[i]=items;
  const prompt=node('option','','— '+t(fields[i])+' —');prompt.value='';
  el.replaceChildren(prompt,...items.map(item=>{
    const option=node('option','',item[nameFields[i]]??'');
    option.value=String(item[idFields[i]]);return option;
  }));
  el.disabled=!items.length;
  syncAddressSearch(i);
}
function clearAfter(i){
  for(let j=i+1;j<fields.length;j++)fillChoice(j,[]);
}
let addressRequest=0;
async function loadChoice(i,parent){
  const token=++addressRequest;
  if(i===0)$('addressResult').textContent=t('addressLoading');
  try{
    const items=await localRead('/official-address/'+parts[i]+(i?'/'+encodeURIComponent(parent):''));
    if(token!==addressRequest)return;
    if(!Array.isArray(items))throw Error();
    fillChoice(i,items);$('addressResult').textContent='';
  }catch{
    if(token===addressRequest)$('addressResult').textContent=t('addressError');
  }
}
fields.forEach((key,i)=>{
  $(key).onchange=()=>{
    ++addressRequest;clearAfter(i);$('addressResult').textContent='';
    if(i<3&&$(key).value)loadChoice(i+1,$(key).value);
  };
});
$('addressForm').onsubmit=async e=>{
  e.preventDefault();
  const id=$('house').value;
  if(!id){$('addressResult').textContent=t('chooseAll');return}
  try{
    const items=await localRead('/official-address/queue/'+encodeURIComponent(id));
    if(id!==$('house').value)return;
    const byType={};
    if(Array.isArray(items))for(const x of items){
      const type=Number(x.outageType?.id),name=x.outage?.name;
      if(name&&[1,2,3].includes(type))byType[type]=name;
    }
    const found=[];
    if(byType[3])found.push(t('found')+' '+byType[3]);
    if(byType[1])found.push(t('gav')+' '+byType[1]);
    if(byType[2])found.push(t('sgav')+' '+byType[2]);
    if(!found.length){$('addressResult').textContent=t('notFound');return}
    $('addressResult').textContent=found.join(' · ');
    const q=byType[3];
    if(q&&keys().includes(q)){revealQueue(q);selected=q;render()}
  }catch{$('addressResult').textContent=t('addressError')}
};
$('saveAddress').onclick=()=>{
  if(fields.some(k=>!$(k).value)){$('addressResult').textContent=t('chooseAll');return}
  put('gl-official-address',fields.map(k=>$(k).value));$('addressResult').textContent=t('saved');
};
$('loadAddress').onclick=async()=>{
  const saved=get('gl-official-address',null);
  if(!Array.isArray(saved)||saved.length!==4){$('addressResult').textContent=t('noSaved');return}
  await loadChoice(0);
  for(let i=0;i<4;i++){
    if(!choices[i].some(item=>String(item[idFields[i]])===saved[i]))return;
    $(fields[i]).value=saved[i];
    syncAddressSearch(i);
    if(i<3)await loadChoice(i+1,saved[i]);
  }
  $('addressForm').requestSubmit();
};
$('lang').addEventListener('click',()=>{
  fields.forEach((key,i)=>{
    const el=$(key),value=el.value;fillChoice(i,choices[i]);el.value=value;syncAddressSearch(i);
  });
});
fields.forEach((_,i)=>fillChoice(i,[]));
if(location.protocol!=='file:')loadChoice(0);
updateNotice();loadOfficial();
setInterval(loadOfficial,60000);
// Reveal the header when the reader scrolls upward.
const siteHeader=document.querySelector('header');
let lastY=window.scrollY,scheduled=false;
function updateHeader(){
  const y=Math.max(0,window.scrollY);
  if(y<60||y<lastY-4)siteHeader.classList.remove('header-away');
  else if(y>lastY+4&&!siteHeader.contains(document.activeElement))siteHeader.classList.add('header-away');
  if(Math.abs(y-lastY)>4||y<60)lastY=y;
  scheduled=false;
}
window.addEventListener('scroll',()=>{
  if(!scheduled){scheduled=true;requestAnimationFrame(updateHeader)}
},{passive:true});

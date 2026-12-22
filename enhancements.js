// Schedule navigation and display preferences.
Object.assign(words.ru,{
  today:'Сегодня',tomorrow:'Завтра',legendTitle:'Обозначения',
  legendSettings:'Настроить обозначения',legendHelp:'Выберите цвет для каждого обозначения. Снимите галочку, чтобы скрыть его из легенды и ячеек.',
  legendReset:'Сбросить настройки',resetColors:'Сбросить цвета',planned:'Прогнозируемое отключение',
  additional:'Дополнительное отключение',switching:'Подача / отключение питания',
  possible:'Отключение возможно',currentOff:'Текущее отключение',
  gav:'ГАВ',sgav:'СГАВ',visible:'Показывать',
  launchHint:'Для проверки дат запустите сайт через «Запуск.cmd».',
  compact:'Компактный вид',compactHelp:'Показывать в ячейках номера очередей. Статус доступен при наведении.',
  switchingNote:'С {time} в течение 30 минут возможна подача или отключение питания.',
  importHelp:'Загрузите JSON или вставьте его ниже. Укажите 48 получасовых или 24 часовых значения для каждой очереди. Допустимые значения перечислены в инструкции.',
  daySummary:'Сводка за день',
  summaryOn:'Со светом',
  summaryOff:'Без света',
  summaryPossible:'Возможно',
  summaryOutages:'Отключений',
  summaryHint:'Чтобы посмотреть сводку для другой очереди, выберите её в блоке «Состояние очереди» выше.'
});
Object.assign(words.uk,{
  today:'Сьогодні',tomorrow:'Завтра',legendTitle:'Позначення',
  legendSettings:'Налаштувати позначення',legendHelp:'Виберіть колір для кожного позначення. Зніміть прапорець, щоб приховати його з легенди та комірок.',
  legendReset:'Скинути налаштування',resetColors:'Скинути кольори',planned:'Прогнозоване відключення',
  additional:'Додаткове відключення',switching:'Заживлення / знеструмлення',
  possible:'Відключення можливе',currentOff:'Поточне відключення',
  gav:'ГАВ',sgav:'СГАВ',visible:'Показувати',
  launchHint:'Для перевірки дат запустіть сайт через «Запуск.cmd».',
  compact:'Компактний вигляд',compactHelp:'Показувати в комірках номери черг. Статус доступний при наведенні.',
  switchingNote:'З {time} протягом 30 хвилин можлива подача або припинення живлення.',
  importHelp:'Завантажте JSON або вставте його нижче. Для кожної черги вкажіть 48 півгодинних або 24 годинні значення. Допустимі значення наведено в інструкції.',
  daySummary:'Зведення за день',
  summaryOn:'Зі світлом',
  summaryOff:'Без світла',
  summaryPossible:'Можливо',
  summaryOutages:'Відключень',
  summaryHint:'Щоб переглянути зведення для іншої черги, виберіть її в блоці «Стан черги» вище.'
});
const palette={
  on:'#d8f2e7',off:'#f8d9d6',planned:'#f9df9b',additional:'#f3b8a9',
  switching:'#d6c6f3',possible:'#faebba',currentOff:'#ec918d',
  gav:'#c4daf6',sgav:'#b8c1ed',unknown:'#e8edf4'
};
const darkPalette={
  on:'#183e34',off:'#492b30',planned:'#40331e',additional:'#493027',
  switching:'#342b4d',possible:'#3b341f',currentOff:'#593037',
  gav:'#26384e',sgav:'#30354f',unknown:'#273447'
};
const darkInk={
  on:'#9ce4c3',off:'#ffb4aa',planned:'#f8d58b',additional:'#ffc0a9',
  switching:'#d9c8ff',possible:'#f5dc9a',currentOff:'#ffc1ba',
  gav:'#b9d6ff',sgav:'#c9d0ff',unknown:'#a0afc2'
};
const stateNames=Object.keys(palette);
let preferences=get('gl-legend',{}),chosenDay=today(),previousToday=today();
let officialDates=new Set(),officialActiveQueues=new Set();
function kyivDateKey(value){
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
    timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(value).map(x=>[x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
function dateTooltip(date){
  const [year,month,day]=date.split('-');
  return `${day}.${month}.${year}`;
}
const stateStyle=document.createElement('style');
document.head.append(stateStyle);
function stateColor(s){
  const value=preferences[s]?.color;
  const defaults=document.documentElement.dataset.theme==='dark'?darkPalette:palette;
  return /^#[0-9a-f]{6}$/i.test(value||'')?value:defaults[s];
}
function stateVisible(s){return preferences[s]?.hidden!==true}
function inkFor(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#182536':'#ffffff';
}
function applyPalette(){
  stateStyle.textContent=stateNames.map(s=>{
    let c=stateColor(s);
    const darkDefault=document.documentElement.dataset.theme==='dark'&&!preferences[s]?.color;
    return `.state-${s}{background:${c}!important;color:${darkDefault?darkInk[s]:inkFor(c)}!important}`;
  }).join('\n')+'\n.state-hidden{background:var(--unknown)!important;color:var(--muted)!important}';
}
function legend(){
  const l=$('legend');l.replaceChildren();
  stateNames.filter(stateVisible).forEach(s=>l.append(node('span','pill state-'+s,t(s))));
}
function drawDays(){
  let now=today();
  if(previousToday!==now){
    if(chosenDay===previousToday||chosenDay===now)chosenDay=now;
    previousToday=now;
  }
  const nextDate=new Date(now+'T12:00:00Z');
  nextDate.setUTCDate(nextDate.getUTCDate()+1);
  const tomorrow=nextDate.toISOString().slice(0,10);
  if(chosenDay!==now&&!officialDates.has(chosenDay))chosenDay=now;
  const bar=$('dayButtons');bar.replaceChildren();
  for(let [date,label] of [[now,'today'],[tomorrow,'tomorrow']]){
    if(date!==now&&!officialDates.has(date))continue;
    const b=node('button',chosenDay===date?'selected':'',t(label));
    b.type='button';b.setAttribute('aria-pressed',String(chosenDay===date));
    b.dataset.date=dateTooltip(date);
    b.setAttribute('aria-label',t(label)+' · '+dateTooltip(date));
    b.onclick=()=>{chosenDay=date;renderSchedule()};
    bar.append(b);
  }
  if(location.protocol==='file:')bar.append(node('span','small',t('launchHint')));
  $('day').value=chosenDay;
}
function slotTime(slot){
  return String(Math.floor(slot/2)).padStart(2,'0')+':'+(slot%2?'30':'00');
}
function slotState(q,slot,date=today()){
  const values=data.days[date]?.[q];
  return values?.[values.length===48?slot:Math.floor(slot/2)]||'unknown';
}
function currentSlot(){
  const p=kyivParts();return +p.hour*2+(+p.minute>=30?1:0);
}
function decorate(el,actual,isCurrent,slot,active=false,queue=''){
  let s=stateNames.includes(actual)?actual:'unknown';
  if(isCurrent&&active)s='currentOff';
  el.classList.add(stateVisible(s)?'state-'+s:'state-hidden');
  el.title=stateVisible(s)?t(s):'';
  if(el.classList.contains('hour')&&Number.isInteger(slot)){
    el.title=slotTime(slot)+(stateVisible(s)?' · '+t(s):'');
  }
  if(el.classList.contains('cell')){
    const visible=stateVisible(s);
    if(preferences.compact&&queue){
      el.textContent=visible?queue:'—';
      const detail=actual==='switching'&&Number.isInteger(slot)
        ?' · '+t('switchingNote').replace('{time}',slotTime(slot)):'';
      el.title=visible?queue+' · '+t(s)+detail:'';
      el.setAttribute('aria-label',visible?queue+' · '+t(s)+detail:'—');
      return;
    }
    el.replaceChildren(node('span','',visible?t(s):'—'));
    if(visible&&actual==='switching'&&Number.isInteger(slot)){
      el.append(node('small','intervalNote',t('switchingNote').replace('{time}',slotTime(slot))));
    }
  }else if(el.classList.contains('pill')){
    el.textContent=stateVisible(s)?t(s):'—';
  }
}
function formatDuration(hours,langCode){
  const h=Math.floor(hours);
  const m=Math.round((hours-h)*60);
  const hUnit=langCode==='ru'?'ч':'год';
  const mUnit=langCode==='ru'?'мин':'хв';
  if(h>0&&m>0)return `${h} ${hUnit} ${m} ${mUnit}`;
  if(h>0)return `${h} ${hUnit}`;
  if(m>0)return `${m} ${mUnit}`;
  return `0 ${hUnit}`;
}
function countIntervals(slots,isMatch){
  let count=0,inside=false;
  for(let i=0;i<slots.length;i++){
    if(isMatch(slots[i])){
      if(!inside){count++;inside=true}
    }else inside=false;
  }
  return count;
}
function renderDaySummary(){
  const summaryEl=$('daySummary');
  if(!summaryEl)return;
  const date=chosenDay||today(),q=selected;
  const slots=data.days[date]?.[q];
  if(!slots||!slots.length||!visibleKeys().length){
    summaryEl.hidden=true;return;
  }
  const isOff=s=>['off','planned','additional','currentOff'].includes(s);
  const isPossible=s=>['possible','switching'].includes(s);
  const isOn=s=>s==='on';
  let onCount=0,offCount=0,possibleCount=0;
  const allSlots=[];
  for(let i=0;i<48;i++){
    const s=slotState(q,i,date);
    allSlots.push(s);
    if(isOn(s))onCount++;
    else if(isOff(s))offCount++;
    else if(isPossible(s))possibleCount++;
  }
  const onHours=onCount*0.5,offHours=offCount*0.5,possibleHours=possibleCount*0.5;
  const outagePeriods=countIntervals(allSlots,isOff);
  const onPct=((onCount/48)*100).toFixed(1);
  const possPct=((possibleCount/48)*100).toFixed(1);
  const offPct=((offCount/48)*100).toFixed(1);

  summaryEl.replaceChildren();
  const head=node('div','daysummary-head');
  head.append(node('span','',t('daySummary')),node('span','daysummary-badge',`${t('queue')} ${q}`));

  const grid=node('div','daysummary-grid');
  const items=[
    ['is-on','💡 '+t('summaryOn'),formatDuration(onHours,lang)],
    ['is-off','⚡ '+t('summaryOff'),formatDuration(offHours,lang)],
    ['is-possible','⚠️ '+t('summaryPossible'),formatDuration(possibleHours,lang)],
    ['','🔄 '+t('summaryOutages'),String(outagePeriods)]
  ];
  items.forEach(([cls,label,val])=>{
    const item=node('div','daysummary-item'+(cls?' '+cls:''));
    item.append(node('div','daysummary-label',label),node('strong','',val));
    grid.append(item);
  });

  const bar=node('div','daysummary-bar');
  bar.title=`${t('summaryOn')}: ${formatDuration(onHours,lang)} (${onPct}%) · ${t('summaryPossible')}: ${formatDuration(possibleHours,lang)} (${possPct}%) · ${t('summaryOff')}: ${formatDuration(offHours,lang)} (${offPct}%)`;
  if(onCount>0){const seg=node('div','daysummary-bar-on');seg.style.width=onPct+'%';bar.append(seg)}
  if(possibleCount>0){const seg=node('div','daysummary-bar-possible');seg.style.width=possPct+'%';bar.append(seg)}
  if(offCount>0){const seg=node('div','daysummary-bar-off');seg.style.width=offPct+'%';bar.append(seg)}

  summaryEl.append(head,grid,bar,node('div','daysummary-hint',t('summaryHint')));
  summaryEl.hidden=false;
}
const basicSchedule=renderSchedule;
renderSchedule=function(){
  drawDays();basicSchedule();renderDaySummary();
  const current=currentSlot(),isToday=chosenDay===today();
  if(keys().length&&!visibleKeys().length){
    const box=$('scheduleContent');box.replaceChildren(node('p','',t('noVisible')));
    const b=node('button','',t('queueSettings'));b.onclick=openQueueSettings;box.append(b);
    return;
  }
  if(view==='table'&&data.days[chosenDay]){
    const box=$('scheduleContent'),qs=visibleKeys(),wrap=node('div','scroll'+(preferences.compact?' compact':'')),table=node('table');
    const head=node('thead'),header=node('tr');header.append(node('th','',t('time')));
    qs.forEach(q=>header.append(node('th',q===selected?'active':'',q)));
    head.append(header);table.append(head);
    const body=node('tbody');
    for(let slot=0;slot<48;slot++){
      const now=isToday&&slot===current,tr=node('tr',now?'now':'');
      tr.append(node('td',now?'now':'',slotTime(slot)+'–'+slotTime((slot+1)%48)));
      qs.forEach(q=>{
        const s=slotState(q,slot,chosenDay),td=node('td'),el=node('span','cell '+s);
        decorate(el,s,now,slot,officialActiveQueues.has(q),q);td.append(el);tr.append(td);
      });
      body.append(tr);
    }
    table.append(body);wrap.append(table);box.replaceChildren(wrap);
  }
  $('scheduleContent').querySelectorAll('.queuecards .timeline').forEach(strip=>{
    const card=strip.closest('.card'),q=card.querySelector('strong').textContent.slice(t('queue').length+1);
    strip.replaceChildren();
    for(let slot=0;slot<48;slot++){
      const s=slotState(q,slot,chosenDay),el=node('div','hour '+s+(isToday&&slot===current?' now':''),slotTime(slot));
      decorate(el,s,isToday&&slot===current,slot,officialActiveQueues.has(q));strip.append(el);
    }
  });
};
const basicTime=renderTime;
renderTime=function(){
  const result=basicTime(),current=currentSlot(),actual=slotState(selected,current);
  const timeline=$('timeline');timeline.replaceChildren();
  for(let slot=0;slot<48;slot++){
    const s=slotState(selected,slot),el=node('div','hour '+s+(slot===current?' now':''),slotTime(slot));
    el.dataset.time=slotTime(slot);
    decorate(el,s,slot===current,slot,officialActiveQueues.has(selected));timeline.append(el);
  }
  const pill=$('statusContent').querySelector('.pill');
  if(pill)decorate(pill,actual,true,current,officialActiveQueues.has(selected));
  let next=-1;
  for(let slot=current+1;slot<48;slot++)if(slotState(selected,slot)!==actual){next=slot;break}
  const nextValue=$('statusContent').querySelectorAll('.stat strong')[1];
  if(nextValue)nextValue.textContent=next<0?t('end'):slotTime(next);
  return result;
};
function drawControls(){
  const controls=$('legendControls');controls.replaceChildren();
  const compactRow=node('div','compact-setting'),compactLabel=node('label','row');
  const compactCheck=node('input');compactCheck.type='checkbox';
  compactCheck.checked=preferences.compact===true;compactCheck.style.width='auto';
  compactCheck.onchange=()=>{
    preferences.compact=compactCheck.checked;put('gl-legend',preferences);renderSchedule();
  };
  compactLabel.append(compactCheck,node('span','',t('compact')));
  compactRow.append(compactLabel,node('p','small',t('compactHelp')));controls.append(compactRow);
  stateNames.forEach(s=>{
    const row=node('div','row');
    row.style.cssText='justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)';
    const name=node('span','',t(s));
    const color=node('input');color.type='color';color.value=stateColor(s);
    color.style.cssText='width:44px;height:34px;padding:2px';
    color.setAttribute('aria-label',t(s));
    color.oninput=()=>{
      preferences[s]={...preferences[s],color:color.value};
      put('gl-legend',preferences);applyPalette();legend();
    };
    const label=node('label','row'),check=node('input');
    check.type='checkbox';check.checked=stateVisible(s);check.style.width='auto';
    check.onchange=()=>{
      preferences[s]={...preferences[s],hidden:!check.checked};
      put('gl-legend',preferences);legend();renderSchedule();renderTime();
    };
    label.append(check,node('span','small',t('visible')));
    const actions=node('div','row');actions.append(color,label);
    row.append(name,actions);controls.append(row);
  });
}
$('legendSettings').onclick=()=>{drawControls();$('legendDialog').showModal()};
$('legendClose').onclick=()=>{$('legendDialog').close();renderSchedule();renderTime()};
$('legendDialog').addEventListener('close',()=>{renderSchedule();renderTime()});
$('legendReset').onclick=()=>{
  preferences={};put('gl-legend',preferences);applyPalette();
  drawControls();legend();renderSchedule();renderTime();
};
const resetColors=node('button','',t('resetColors'));
resetColors.type='button';resetColors.style.marginLeft='8px';
$('legendReset').after(resetColors);
resetColors.onclick=()=>{
  stateNames.forEach(s=>{
    if(preferences[s]?.color){const {color,...rest}=preferences[s];preferences[s]=rest}
  });
  put('gl-legend',preferences);applyPalette();drawControls();legend();
};
$('lang').addEventListener('click',()=>resetColors.textContent=t('resetColors'));
new MutationObserver(()=>{
  applyPalette();
  if($('legendDialog').open)drawControls();
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
applyPalette();
// Translate again after the settings labels have been registered.
translate();
let lastSlotKey=today()+' '+currentSlot();
setInterval(()=>{
  const key=today()+' '+currentSlot();
  if(key!==lastSlotKey){lastSlotKey=key;renderSchedule();renderTime()}
},1000);

// Responsive controls and schedule highlighting.
Object.assign(words.ru,{
  legendHelp:'Выберите цвет для каждого обозначения. Выключите переключатель, чтобы скрыть его из легенды и ячеек.',
  queueHint:'Включите переключатели очередей, которые хотите видеть в графике.'
});
Object.assign(words.uk,{
  legendHelp:'Виберіть колір для кожного позначення. Вимкніть перемикач, щоб приховати його з легенди та комірок.',
  queueHint:'Увімкніть перемикачі черг, які хочете бачити у графіку.'
});
document.querySelector('[data-t="legendHelp"]').textContent=t('legendHelp');
const polishStyle=document.createElement('style');
polishStyle.textContent=`
input[type="checkbox"]{
  appearance:none!important;-webkit-appearance:none!important;
  width:38px!important;min-width:38px;height:22px!important;padding:0!important;
  border:1px solid var(--line);border-radius:999px;background:var(--unknown);
  position:relative;display:inline-block;vertical-align:middle;flex:0 0 38px;
  margin:0;cursor:pointer;transition:background .18s ease,border-color .18s ease;
}
input[type="checkbox"]::after{
  content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;
  border-radius:50%;background:var(--muted);transition:transform .18s ease,background .18s ease;
}
input[type="checkbox"]:checked{background:var(--accent);border-color:var(--accent)}
input[type="checkbox"]:checked::after{transform:translateX(16px);background:#34270d}
#legendControls > .row{
  display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;
}
#legendControls .row .row,#legendControls .row label.row{
  display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;gap:8px;
}
#legendControls .row label.row{font-size:12px}
.compact-setting label.row{flex-direction:row;justify-content:flex-start;align-items:center}
.queue-checks label{justify-content:space-between;gap:8px;flex-wrap:nowrap}
#scheduleContent .cell{text-align:center}
#scheduleContent .intervalNote{margin-inline:auto;min-width:0;max-width:220px}
#scheduleContent .scroll{position:relative}
#scheduleContent tr.now td{border-top:0;border-bottom:1px solid var(--line)}
#scheduleContent tr.now:last-child td{border-bottom:0}
#scheduleContent .now-marker{
  position:absolute;top:0;left:0;pointer-events:none;z-index:2;
  border:2px solid var(--accent);border-radius:3px;box-sizing:border-box;
}
#scheduleContent .scroll.compact table{white-space:nowrap}
#scheduleContent .scroll.compact .cell{font-size:12px;line-height:1.4}
@media(max-width:700px){
  #legendControls > .row{grid-template-columns:minmax(0,1fr) auto}
  #legendControls .row label.row .small{
    position:absolute;width:1px;height:1px;padding:0;margin:-1px;
    overflow:hidden;clip-path:inset(50%);white-space:nowrap;
  }
  #legendControls .row .row{gap:7px}
  #legendControls input[type="color"]{width:36px!important;height:30px!important}
  dialog{width:min(94vw,600px);max-height:90dvh;overflow:auto;padding:15px}
  #scheduleContent .scroll.compact table{min-width:calc(65px + var(--queue-count,1) * 25px)}
  #scheduleContent .scroll.compact th,#scheduleContent .scroll.compact td{
    padding:4px 1px;font-size:11px;
  }
  #scheduleContent .scroll.compact th:first-child{width:65px}
  #scheduleContent .scroll.compact .cell{padding:5px 1px;font-size:11px}
  #scheduleContent .scroll.compact[data-single="true"] .cell,
  #scheduleContent .scroll.compact[data-single="true"] th,
  #scheduleContent .scroll.compact[data-single="true"] td{font-size:14px}
  #scheduleContent .scroll.compact[data-single="true"] th:first-child{width:88px}
  #scheduleContent .scroll.compact[data-single="true"] td:first-child{font-size:12px}
  #scheduleContent .scroll.compact[data-single="true"] .cell{padding:9px 4px}
  .queue-checks{grid-template-columns:repeat(auto-fit,minmax(115px,1fr))}
}
@media(prefers-reduced-motion:reduce){
  input[type="checkbox"],input[type="checkbox"]::after,.stackcard-inner{transition:none}
}
#changeNotice{max-height:120px;overflow:hidden;transition:opacity .3s ease,transform .3s ease,max-height .35s ease,margin-bottom .3s ease,padding-top .3s ease,padding-bottom .3s ease}
#changeNotice.notice-out{opacity:0;transform:translateY(-6px);max-height:0;margin-bottom:0;padding-top:0;padding-bottom:0;pointer-events:none}
button,input,select,textarea,a:not(.dl-btn){outline:3px solid transparent;outline-offset:2px;transition:outline-color .18s ease,border-color .2s ease,background-color .2s ease,background .18s ease,color .2s ease}
@media(prefers-reduced-motion:reduce){#changeNotice{transition:none}}
header{z-index:40}
.queuecards.stackdeck{display:flex;flex-direction:column;gap:12px;padding-bottom:calc(var(--n,1)*var(--peek,48px));--peek:48px}
.stackcard{position:sticky;top:60px;z-index:min(calc(var(--i) + 1),15);padding-top:calc(var(--i)*var(--peek,48px))}
.stackcard-inner{transform-origin:50% 0;transition:transform .25s ease}
.stackcard-covered .stackcard-inner{transform:scale(.94)}
@media(max-width:700px){.queuecards.stackdeck{--peek:32px;gap:10px}}
`;
document.head.append(polishStyle);

// Restore only after the official queues have arrived.
let restoredQueue=false;
const renderBeforePreferences=render;
render=function(){
  const available=visibleKeys();
  if(!restoredQueue&&available.length){
    const saved=get('gl-selected-queue',null);
    if(available.includes(saved))selected=saved;
    restoredQueue=true;
  }
  const result=renderBeforePreferences();
  if(restoredQueue&&available.includes(selected))put('gl-selected-queue',selected);
  return result;
};

let markerPosition=null;
function updateScheduleMarker(animate=true){
  const wrap=$('scheduleContent').querySelector('.scroll');
  const table=wrap?.querySelector('table');
  if(!wrap||!table){markerPosition=null;return}
  const count=table.querySelectorAll('thead th').length-1;
  wrap.style.setProperty('--queue-count',Math.max(1,count));
  wrap.dataset.single=String(count===1);
  wrap.querySelector('.now-marker')?.remove();
  const row=chosenDay===today()?table.querySelector('tbody tr.now'):null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old=markerPosition;
  if(!row){
    markerPosition=null;
    if(old&&animate&&!reduced){
      const marker=node('div','now-marker');
      marker.setAttribute('aria-hidden','true');
      marker.style.width=table.offsetWidth+'px';marker.style.height=old.height+'px';
      wrap.append(marker);
      marker.animate([
        {transform:'translateY('+old.top+'px)',opacity:1},
        {transform:'translateY(0px)',opacity:0}
      ],{duration:350,easing:'ease-in-out'}).onfinish=()=>marker.remove();
    }
    return;
  }
  const rect=row.getBoundingClientRect(),parent=wrap.getBoundingClientRect();
  const top=rect.top-parent.top+wrap.scrollTop-wrap.clientTop;
  const height=rect.height;
  const marker=node('div','now-marker');
  marker.setAttribute('aria-hidden','true');
  marker.style.width=table.offsetWidth+'px';marker.style.height=height+'px';
  marker.style.transform='translateY('+top+'px)';
  wrap.append(marker);
  markerPosition={top,height};
  if(animate&&!reduced&&(!old||Math.abs(old.top-top)>1)){
    marker.animate([
      {transform:'translateY('+(old?.top??0)+'px)',height:(old?.height??height)+'px',opacity:old?1:0},
      {transform:'translateY('+top+'px)',height:height+'px',opacity:1}
    ],{duration:420,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
}
const scheduleBeforeMarker=renderSchedule;
renderSchedule=function(){
  const result=scheduleBeforeMarker();
  updateScheduleMarker();
  return result;
};
let resizeMarkerFrame=0;
window.addEventListener('resize',()=>{
  cancelAnimationFrame(resizeMarkerFrame);
  resizeMarkerFrame=requestAnimationFrame(()=>updateScheduleMarker(false));
});

// Stacked queue cards: shrink a pane once the next card pins over it.
function updateStackedCards(){
  document.querySelectorAll('.stackdeck').forEach(deck=>{
    const peek=parseFloat(getComputedStyle(deck).getPropertyValue('--peek'))||48;
    const stickyTop=parseFloat(getComputedStyle(deck.querySelector('.stackcard')).top)||60;
    const inners=[...deck.querySelectorAll('.stackcard-inner')];
    inners.forEach((inner,i)=>{
      const next=inners[i+1];
      const covered=next?next.getBoundingClientRect().top<=stickyTop+(i+1)*peek+1:false;
      inner.closest('.stackcard').classList.toggle('stackcard-covered',covered);
    });
  });
}
let stackedFrame=0;
const onStackedScroll=()=>{
  if(!stackedFrame)stackedFrame=requestAnimationFrame(()=>{stackedFrame=0;updateStackedCards()});
};
window.addEventListener('scroll',onStackedScroll,{passive:true});
window.addEventListener('resize',onStackedScroll);
const stackedRender=renderSchedule;
renderSchedule=function(){
  const result=stackedRender();
  updateStackedCards();
  return result;
};

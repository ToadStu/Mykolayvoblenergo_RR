// Winter theme: snowfall canvas, snow cover on card tops, cool palette.
Object.assign(words.ru,{winter:'Зимняя тема'});
Object.assign(words.uk,{winter:'Зимова тема'});

const winterStyle=document.createElement('style');
winterStyle.textContent=`
html.winter[data-theme=light]{--bg:#e8eef8;--card:#fbfdff;--line:#d4def0;--unknown:#e2eaf8}
html.winter[data-theme=dark]{--bg:#0c141f;--card:#131e2e;--line:#26344c;--unknown:#1a2740}
#winterSnow{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:55;display:none}
html.winter #winterSnow{display:block}
html.winter .card{position:relative}
html.winter .snowbit{
  position:absolute;top:0;z-index:7;pointer-events:auto;opacity:0;
  background:radial-gradient(circle at 35% 30%,var(--snowbit-hi,#fff) 0%,var(--snowbit,#dceaff) 70%,transparent 100%);
  border-radius:50%;
  box-shadow:0 1px 3px rgba(90,130,190,.22);
  transition:opacity .5s ease;
  -webkit-tap-highlight-color:transparent;
}
html:not(.winter) .snowbit{display:none}
html.winter[data-theme=light] .snowbit{--snowbit:#d3e2fa;--snowbit-hi:#ffffff}
html.winter[data-theme=dark] .snowbit{--snowbit:#eef5ff;--snowbit-hi:#ffffff}
#winterBtn.winter-on{background:var(--soft);border-color:var(--accent);color:#8a6d1f}
html.winter [data-theme=dark] #winterBtn.winter-on{color:var(--accent)}
@media(prefers-reduced-motion:reduce){html.winter .snowbit{transition:none}}
`;
document.head.append(winterStyle);

// ---- Snowfall canvas ----
const canvas=document.createElement('canvas');
canvas.id='winterSnow';
document.body.append(canvas);
const ctx=canvas.getContext('2d');
let flakes=[],raf=0,lastT=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

function resizeSnow(){
  canvas.width=Math.max(1,Math.floor(innerWidth*devicePixelRatio));
  canvas.height=Math.max(1,Math.floor(innerHeight*devicePixelRatio));
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
  const count=Math.min(reduced?24:Math.floor(innerWidth/16),90);
  flakes=Array.from({length:count},()=>({
    x:Math.random()*innerWidth,y:Math.random()*innerHeight,
    r:0.7+Math.random()*2.1,s:0.25+Math.random()*(reduced?0.3:0.9),
    phase:Math.random()*Math.PI*2,alpha:0.35+Math.random()*0.5
  }));
}

function snowFrame(now){
  const dt=Math.min(50,now-lastT||16);lastT=now;
  const w=innerWidth,h=innerHeight;
  const dark=document.documentElement.dataset.theme==='dark';
  ctx.clearRect(0,0,w,h);
  for(const f of flakes){
    f.y+=f.s*dt*0.06;
    f.x+=Math.sin(now*0.001+f.phase)*0.35+Math.cos(now*0.0007+f.phase*2)*0.15;
    if(f.y>h+4){f.y=-4;f.x=Math.random()*w}
    if(f.x<-4)f.x=w+4;else if(f.x>w+4)f.x=-4;
    ctx.beginPath();
    ctx.fillStyle=dark?`rgba(255,255,255,${f.alpha})`:`rgba(140,170,225,${f.alpha})`;
    ctx.arc(f.x,f.y,f.r,0,Math.PI*2);
    ctx.fill();
  }
  raf=requestAnimationFrame(snowFrame);
}
function snowStart(){
  if(raf||!winter||document.hidden)return;
  lastT=0;raf=requestAnimationFrame(snowFrame);
}
function snowStop(){cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,innerWidth,innerHeight)}

// ---- Snow cover on card tops ----
function snowSlots(card){
  const w=card.clientWidth||600;
  const n=Math.max(8,Math.min(48,Math.round(w/20)));
  const arr=[];
  for(let i=0;i<n;i++){
    arr.push({x:(i+0.5)/n+(Math.random()-0.5)/n*0.9,y:-7+Math.random()*17});
  }
  return arr.sort(()=>Math.random()-0.5);
}
function spawnBit(card,slot){
  if(!winter||!card.isConnected)return;
  const max=card._snowMax??0;
  if(card.querySelectorAll('.snowbit').length>=max)return;
  slot=slot||card._slots[Math.floor(Math.random()*card._slots.length)];
  const el=document.createElement('i');
  el.className='snowbit';
  const s=10+Math.random()*13;
  el.style.left=(slot.x*100)+'%';
  el.style.top=slot.y+'px';
  el.style.width=el.style.height=s+'px';
  el.style.marginLeft=(-s/2)+'px';
  card.append(el);
  requestAnimationFrame(()=>{el.style.opacity='1'});
  el.addEventListener('pointerenter',()=>dropBit(el));
  el.addEventListener('pointerdown',()=>dropBit(el));
}
function dropBit(el){
  if(el._falling||!el.isConnected)return;
  el._falling=true;
  const card=el.parentElement;
  const dx=Math.random()*36-18,dy=24+Math.random()*42,rot=Math.random()*60-30;
  const anim=el.animate([
    {transform:'translate(0,0) rotate(0deg)',opacity:1},
    {transform:`translate(${dx}px,${dy}px) rotate(${rot}deg)`,opacity:0}
  ],{duration:520+Math.random()*380,easing:'cubic-bezier(.3,.6,.4,1)'});
  anim.onfinish=()=>{el.remove();scheduleBit(card)};
}
function scheduleBit(card){
  if(!winter)return;
  const delay=1500+Math.random()*3500;
  setTimeout(()=>{if(winter&&card.isConnected)spawnBit(card)},delay);
}
function fillCard(card){
  if(card._snowFilled)return;
  card._snowFilled=true;
  card._slots=snowSlots(card);
  card._snowMax=card._slots.length;
  card._slots.forEach((slot,i)=>{
    setTimeout(()=>spawnBit(card,slot),i*60+Math.random()*120);
  });
}
function ensureSnow(root){
  if(root.nodeType!==1)return;
  if(root.matches?.('.card'))fillCard(root);
  root.querySelectorAll?.('.card').forEach(fillCard);
}
new MutationObserver(muts=>{
  if(!winter)return;
  for(const m of muts)for(const n of m.addedNodes)ensureSnow(n);
}).observe(document.body,{childList:true,subtree:true});

// ---- Toggle ----
let winter=get('gl-winter',true);
function applyWinter(){
  document.documentElement.classList.toggle('winter',winter);
  $('winterBtn').classList.toggle('winter-on',winter);
  $('winterBtn').setAttribute('aria-pressed',String(winter));
  $('winterBtn').title=t('winter');
  if(winter){
    resizeSnow();snowStart();ensureSnow(document.body);
  }else{
    snowStop();
    document.querySelectorAll('.snowbit').forEach(b=>b.remove());
  }
}
$('winterBtn').onclick=()=>{winter=!winter;put('gl-winter',winter);applyWinter()};
window.addEventListener('resize',()=>{if(winter)resizeSnow()});
document.addEventListener('visibilitychange',()=>{winter?(document.hidden?snowStop():snowStart()):snowStop()});

applyWinter();

// Winter theme: snowfall canvas, snow caps on cards, cool palette.
Object.assign(words.ru,{winter:'Зимняя тема'});
Object.assign(words.uk,{winter:'Зимова тема'});

const winterStyle=document.createElement('style');
winterStyle.textContent=`
html.winter[data-theme=light]{--bg:#e8eef8;--card:#fbfdff;--line:#d4def0;--unknown:#e2eaf8}
html.winter[data-theme=dark]{--bg:#0c141f;--card:#131e2e;--line:#26344c;--unknown:#1a2740}
#winterSnow{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:55;display:none}
html.winter #winterSnow{display:block}
html.winter .card{position:relative}
html.winter .card::before{
  content:"";position:absolute;top:0;left:0;right:0;height:16px;z-index:6;pointer-events:none;
  background-image:
    radial-gradient(12px 12px at 20px -4px,var(--snow,#dceaff) 96%,transparent),
    radial-gradient(15px 15px at 82px -6px,var(--snow,#dceaff) 96%,transparent),
    radial-gradient(10px 10px at 158px -4px,var(--snow,#dceaff) 96%,transparent),
    radial-gradient(17px 17px at 262px -8px,var(--snow,#dceaff) 96%,transparent),
    radial-gradient(12px 12px at 384px -5px,var(--snow,#dceaff) 96%,transparent),
    linear-gradient(to bottom,var(--snow,#dceaff),transparent);
  background-repeat:repeat-x;background-size:420px 100%;
  transition:transform .7s ease,opacity .7s ease;
}
html.winter[data-theme=light] .card::before{--snow:#d3e2fa}
html.winter[data-theme=dark] .card::before{--snow:#f2f8ff}
html.winter .card.snow-off::before{transform:translateY(52px);opacity:0}
#winterBtn.winter-on{background:var(--soft);border-color:var(--accent);color:#8a6d1f}
html.winter [data-theme=dark] #winterBtn.winter-on{color:var(--accent)}
@media(prefers-reduced-motion:reduce){html.winter .card::before{transition:none}}
`;
document.head.append(winterStyle);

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
    f.x+=Math.sin(now*0.001+f.phase)*0.35;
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

let winter=get('gl-winter',true);
function applyWinter(){
  document.documentElement.classList.toggle('winter',winter);
  $('winterBtn').classList.toggle('winter-on',winter);
  $('winterBtn').setAttribute('aria-pressed',String(winter));
  $('winterBtn').title=t('winter');
  if(winter){resizeSnow();snowStart()}else snowStop();
}
$('winterBtn').onclick=()=>{winter=!winter;put('gl-winter',winter);applyWinter()};
window.addEventListener('resize',()=>{if(winter)resizeSnow()});
document.addEventListener('visibilitychange',()=>{winter?(document.hidden?snowStop():snowStart()):snowStop()});

// Brushing snow off a card: it slides down and fades, returns after a few seconds.
document.addEventListener('click',e=>{
  if(!winter)return;
  if(e.target.closest('button,a,input,select,textarea,label,[role=button]'))return;
  const card=e.target.closest('.card');
  if(!card)return;
  card.classList.add('snow-off');
  clearTimeout(card._snowTimer);
  card._snowTimer=setTimeout(()=>card.classList.remove('snow-off'),4200);
});

applyWinter();

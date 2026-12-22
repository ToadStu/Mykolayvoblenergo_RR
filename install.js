// Install-app dialog (+ button in the header).
Object.assign(words.ru,{
  installTitle:'Gridlight — приложение',
  installLead:'Скачайте приложение для своего устройства — оно откроет Gridlight в отдельном окне, как обычная программа.',
  dlTitle:'Скачать приложение',
  dlWin:'Скачать для ПК (.exe)',
  dlAndroid:'Скачать APK',
  dlIos:'Для iPhone/iPad файла нет — установите сайт через Safari: «Поделиться» → «На экран "Домой"».',
  dlNote:'Файлы на GitHub Releases. APK подписан отладочным ключом — Android может попросить разрешить «установку из неизвестных источников».',
  tutorialTitle:'Или установите сайт как PWA',
  pcH:'На компьютере (Windows)',
  pc1:'Откройте сайт в Chrome или Edge.',
  pc2:'Нажмите значок установки в адресной строке (справа от адреса) или меню ⋮ → «Установить Gridlight».',
  pc3:'Готово — приложение появится в меню «Пуск» и на рабочем столе.',
  androidH:'На Android',
  android1:'Откройте сайт в Chrome.',
  android2:'Нажмите ⋮ → «Установить приложение» или «Добавить на главный экран».',
  iosH:'На iPhone и iPad',
  ios1:'Откройте сайт в Safari (не в Chrome).',
  ios2:'Нажмите «Поделиться» → «На экран "Домой"».'
});
Object.assign(words.uk,{
  installTitle:'Gridlight — застосунок',
  installLead:'Завантажте застосунок для свого пристрою — він відкриє Gridlight в окремому вікні, як звичайна програма.',
  dlTitle:'Завантажити застосунок',
  dlWin:'Завантажити для ПК (.exe)',
  dlAndroid:'Завантажити APK',
  dlIos:'Для iPhone/iPad файлу немає — установіть сайт через Safari: «Поділитися» → «На екран "Головний"».',
  dlNote:'Файли на GitHub Releases. APK підписано відлагоджувальним ключем — Android може попросити дозвіл «встановлення з невідомих джерел».',
  tutorialTitle:'Або встановіть сайт як PWA',
  pcH:'На комп’ютері (Windows)',
  pc1:'Відкрийте сайт у Chrome або Edge.',
  pc2:'Натисніть значок встановлення в адресному рядку (праворуч від адреси) або меню ⋮ → «Встановити Gridlight».',
  pc3:'Готово — застосунок з’явиться в меню «Пуск» і на робочому столі.',
  androidH:'На Android',
  android1:'Відкрийте сайт у Chrome.',
  android2:'Натисніть ⋮ → «Встановити застосунок» або «Додати на головний екран».',
  iosH:'На iPhone та iPad',
  ios1:'Відкрийте сайт у Safari (не в Chrome).',
  ios2:'Натисніть «Поділитися» → «На екран "Головний"».'
});

const installStyle=document.createElement('style');
installStyle.textContent=`
#installBody h3{font-size:15px;margin:16px 0 6px}
#installBody ol{margin:4px 0 10px;padding-left:22px}
#installBody li{margin:4px 0}
.dl-row{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 10px}
.dl-btn{position:relative;overflow:hidden;display:inline-block;padding:10px 18px;border:1px solid var(--line);border-radius:10px;font-weight:600;text-decoration:none;color:var(--ink);background-color:var(--card);background-image:linear-gradient(var(--accent),var(--accent));background-repeat:no-repeat;background-size:0% 100%;background-position:left center;outline:3px solid transparent;outline-offset:2px;transition:color .25s ease,border-color .25s ease,background-size .35s ease,outline-color .18s ease}
.dl-btn::after{content:"→";display:inline-block;margin-left:8px;opacity:0;transform:translateX(-6px);transition:opacity .25s ease,transform .25s ease}
.dl-btn:hover{color:#241c0d;border-color:var(--accent);background-size:100% 100%}
.dl-btn:hover::after{opacity:1;transform:translateX(0)}
.dl-btn.primary{background-color:var(--accent);color:#241c0d;border-color:transparent;background-image:linear-gradient(rgba(36,28,13,.16),rgba(36,28,13,.16))}
.dl-btn.primary:hover{border-color:transparent}
@media(prefers-reduced-motion:reduce){.dl-btn,.dl-btn::after{transition:none}}
#installBody .platform-first{border-color:var(--accent)}
#installBody .platform-first h3::after{content:" •";color:var(--accent)}
`;
document.head.append(installStyle);

const ua=navigator.userAgent;
const isIOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/Android/.test(ua);

const dialog=$('installDialog');
const body=$('installBody');
const title=$('installTitle');

function section(hKey,steps){
  const box=document.createElement('div');
  const h=document.createElement('h3');h.textContent=t(hKey);
  const list=document.createElement('ol');
  steps.forEach(s=>{const li=document.createElement('li');li.textContent=t(s);list.append(li)});
  box.append(h,list);return box;
}

function orderSteps(key){
  if(key==='pc')return['pc1','pc2','pc3'];
  if(key==='android')return['android1','android2'];
  return['ios1','ios2'];
}

function renderDialog(){
  title.textContent=t('installTitle');
  $('installApp').title=t('installTitle');
  body.replaceChildren();
  const lead=document.createElement('p');lead.textContent=t('installLead');body.append(lead);

  const dlH=document.createElement('h3');dlH.textContent=t('dlTitle');body.append(dlH);
  const dlBase='https://github.com/ToadStu/gridlight-apps/releases/latest/download/';
  const dlRow=document.createElement('div');dlRow.className='dl-row';
  for(const [href,label,primary] of [
    [dlBase+'Gridlight-Setup.exe',t('dlWin'),true],
    [dlBase+'Gridlight.apk',t('dlAndroid'),false]
  ]){
    const a=document.createElement('a');
    a.href=href;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';
    a.className='dl-btn'+(primary?' primary':'');
    dlRow.append(a);
  }
  body.append(dlRow);
  const dlIos=document.createElement('p');dlIos.className='small';dlIos.textContent=t('dlIos');body.append(dlIos);
  const dlNote=document.createElement('p');dlNote.className='small';dlNote.textContent=t('dlNote');body.append(dlNote);

  const tutH=document.createElement('h3');tutH.textContent=t('tutorialTitle');body.append(tutH);
  const order=isIOS?['ios','android','pc']:isAndroid?['android','ios','pc']:['pc','android','ios'];
  for(const key of order){
    const wrap=section(key+'H',orderSteps(key));
    if(key===order[0])wrap.classList.add('platform-first');
    body.append(wrap);
  }
}

$('installApp').onclick=()=>{renderDialog();dialog.showModal();};
$('installClose').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
$('installApp').title=t('installTitle');

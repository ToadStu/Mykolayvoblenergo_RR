// Install-app dialog (+ button in the header).
Object.assign(words.ru,{
  installTitle:'Gridlight — приложение',
  installLead:'Установите сайт как приложение: оно будет открываться в отдельном окне, как обычная программа.',
  pcH:'На компьютере (Windows)',
  pc1:'Откройте сайт в Chrome или Edge.',
  pc2:'Нажмите значок установки в адресной строке (справа от адреса) или меню ⋮ → «Установить Gridlight».',
  pc3:'Готово — приложение появится в меню «Пуск» и на рабочем столе.',
  androidH:'На Android',
  android1:'Откройте сайт в Chrome.',
  android2:'Нажмите ⋮ → «Установить приложение» или «Добавить на главный экран».',
  iosH:'На iPhone и iPad',
  ios1:'Откройте сайт в Safari (не в Chrome).',
  ios2:'Нажмите «Поделиться» → «На экран "Домой"».',
  phoneH:'Открыть на телефоне',
  phoneHint:'Отправьте эту ссылку себе на телефон — она работает из любой сети:',
  copyLink:'Скопировать ссылку',
  copied:'Ссылка скопирована',
  installNow:'Установить',
  dlTitle:'Скачать приложение',
  dlWin:'Скачать для ПК (.exe)',
  dlAndroid:'Скачать APK',
  dlIos:'Для iPhone/iPad — установка через Safari по инструкции выше.',
  dlNote:'Файлы на GitHub Releases. APK подписан отладочным ключом — Android может попросить разрешить «установку из неизвестных источников».',
  localNote:'Сейчас сайт открыт локально через «Запуск.cmd». Чтобы поставить приложение на телефон, скопируйте ссылку выше и откройте её на телефоне.'
});
Object.assign(words.uk,{
  installTitle:'Gridlight — застосунок',
  installLead:'Встановіть сайт як застосунок: він відкриватиметься в окремому вікні, як звичайна програма.',
  pcH:'На комп’ютері (Windows)',
  pc1:'Відкрийте сайт у Chrome або Edge.',
  pc2:'Натисніть значок встановлення в адресному рядку (праворуч від адреси) або меню ⋮ → «Встановити Gridlight».',
  pc3:'Готово — застосунок з’явиться в меню «Пуск» і на робочому столі.',
  androidH:'На Android',
  android1:'Відкрийте сайт у Chrome.',
  android2:'Натисніть ⋮ → «Встановити застосунок» або «Додати на головний екран».',
  iosH:'На iPhone та iPad',
  ios1:'Відкрийте сайт у Safari (не в Chrome).',
  ios2:'Натисніть «Поділитися» → «На екран "Головний"».',
  phoneH:'Відкрити на телефоні',
  phoneHint:'Надішліть це посилання собі на телефон — воно працює з будь-якої мережі:',
  copyLink:'Скопіювати посилання',
  copied:'Посилання скопійовано',
  installNow:'Встановити',
  dlTitle:'Завантажити застосунок',
  dlWin:'Завантажити для ПК (.exe)',
  dlAndroid:'Завантажити APK',
  dlIos:'Для iPhone/iPad — встановлення через Safari за інструкцією вище.',
  dlNote:'Файли на GitHub Releases. APK підписано відлагоджувальним ключем — Android може попросити дозвіл «встановлення з невідомих джерел».',
  localNote:'Зараз сайт відкрито локально через «Запуск.cmd». Щоб установити застосунок на телефон, скопіюйте посилання вище й відкрийте його на телефоні.'
});

const installStyle=document.createElement('style');
installStyle.textContent=`
#installBody h3{font-size:15px;margin:16px 0 6px}
#installBody ol{margin:4px 0 10px;padding-left:22px}
#installBody li{margin:4px 0}
#installBody .install-link{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
#installBody .install-link code{background:var(--unknown);border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:13px;word-break:break-all;flex:1;min-width:180px}
.dl-row{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 10px}
.dl-btn{display:inline-block;padding:10px 18px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;font-weight:600;text-decoration:none}
.dl-btn:hover{border-color:var(--accent)}
.dl-btn.primary{background:var(--accent);color:#241c0d;border-color:transparent}
.dl-btn.primary:hover{filter:brightness(1.05)}
#installBody .platform-first{border-color:var(--accent)}
#installBody .platform-first h3::after{content:" •";color:var(--accent)}
`;
document.head.append(installStyle);

const ua=navigator.userAgent;
const isIOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=/Android/.test(ua);
let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;});

const dialog=$('installDialog');
const body=$('installBody');
const title=$('installTitle');
const copyBtn=document.createElement('button');
const installBtn=document.createElement('button');
installBtn.className='primary';

function section(hKey,steps){
  const box=document.createElement('div');
  const h=document.createElement('h3');h.textContent=t(hKey);
  const list=document.createElement('ol');
  steps.forEach(s=>{const li=document.createElement('li');li.textContent=t(s);list.append(li)});
  box.append(h,list);return box;
}

function renderDialog(){
  title.textContent=t('installTitle');
  $('installApp').title=t('installTitle');
  body.replaceChildren();
  const lead=document.createElement('p');lead.textContent=t('installLead');body.append(lead);

  const order=isIOS?['ios','android','pc']:isAndroid?['android','ios','pc']:['pc','android','ios'];
  const first=order[0];
  for(const key of order){
    const wrap=section(key+'H',orderSteps(key));
    if(key===first)wrap.classList.add('platform-first');
    body.append(wrap);
  }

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

  const ph=document.createElement('h3');ph.textContent=t('phoneH');body.append(ph);
  const hint=document.createElement('p');hint.className='small';hint.textContent=t('phoneHint');body.append(hint);
  const linkRow=document.createElement('div');linkRow.className='install-link';
  const code=document.createElement('code');code.textContent=location.origin;
  copyBtn.textContent=t('copyLink');copyBtn.onclick=async()=>{
    try{await navigator.clipboard.writeText(location.origin)}catch{
      const r=document.createRange();r.selectNode(code);getSelection().removeAllRanges();getSelection().addRange(r);
      try{document.execCommand('copy')}catch{}
    }
    copyBtn.textContent=t('copied');setTimeout(()=>copyBtn.textContent=t('copyLink'),1600);
  };
  linkRow.append(code,copyBtn);body.append(linkRow);

  const actions=document.createElement('div');actions.className='row';actions.style.marginTop='14px';
  if(deferredPrompt){
    installBtn.textContent=t('installNow');
    installBtn.onclick=async()=>{
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt=null;installBtn.remove();
    };
    actions.append(installBtn);
  }
  body.append(actions);

  if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
    const note=document.createElement('p');note.className='small';note.textContent=t('localNote');body.append(note);
  }
}

function orderSteps(key){
  if(key==='pc')return['pc1','pc2','pc3'];
  if(key==='android')return['android1','android2'];
  return['ios1','ios2'];
}

$('installApp').onclick=()=>{renderDialog();dialog.showModal();};
$('installClose').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
$('installApp').title=t('installTitle');

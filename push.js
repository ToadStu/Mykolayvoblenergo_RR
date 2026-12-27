// Background Web Push notification preferences (bell button in the header).
Object.assign(words.ru, {
  pushTitle: 'Уведомления',
  pushLead: 'Получайте уведомления прямо на телефон или компьютер, даже когда сайт закрыт.',
  pushEnable: 'Включить уведомления',
  pushDisable: 'Отключить',
  pushOnChange: 'Сообщать об изменении графика',
  pushBeforeOutage: 'За 15 минут до смены (для выбранной очереди)',
  pushQueueLabel: 'Очередь для оповещений:',
  pushStatusOn: 'Уведомления включены.',
  pushStatusOff: 'Уведомления выключены.',
  pushStatusDenied: 'Уведомления заблокированы в настройках браузера.',
  pushStatusUnsupported: 'Этот браузер не поддерживает фоновые уведомления.',
  pushIosHint: 'На iPhone/iPad фоновые уведомления работают только после добавления сайта на экран «Домой» через Safari.',
  pushStatusError: 'Не удалось включить уведомления. Попробуйте ещё раз.'
});
Object.assign(words.uk, {
  pushTitle: 'Сповіщення',
  pushLead: 'Отримуйте сповіщення прямо на телефон або комп’ютер, навіть коли сайт закритий.',
  pushEnable: 'Увімкнути сповіщення',
  pushDisable: 'Вимкнути',
  pushOnChange: 'Повідомляти про зміну графіка',
  pushBeforeOutage: 'За 15 хвилин до зміни (для вибраної черги)',
  pushQueueLabel: 'Черга для сповіщень:',
  pushStatusOn: 'Сповіщення увімкнено.',
  pushStatusOff: 'Сповіщення вимкнено.',
  pushStatusDenied: 'Сповіщення заблоковано в налаштуваннях браузера.',
  pushStatusUnsupported: 'Цей браузер не підтримує фонові сповіщення.',
  pushIosHint: 'На iPhone/iPad фонові сповіщення працюють лише після додавання сайту на екран «Головний» через Safari.',
  pushStatusError: 'Не вдалося увімкнути сповіщення. Спробуйте ще раз.'
});

(function initPushUI() {
  const actions = document.querySelector('.top .actions');
  if (!actions) return;

  const pushStyle = document.createElement('style');
  pushStyle.textContent = `
    #pushBtn.push-on{border-color:var(--accent);background:var(--soft)}
    #pushDialog .push-opts{display:flex;flex-direction:column;gap:10px;margin:14px 0}
    #pushDialog .push-opts label{display:flex;flex-direction:row;align-items:center;gap:10px;color:var(--ink);font-weight:500;cursor:pointer}
    #pushDialog .push-status{font-size:13px;color:var(--muted);margin-top:10px}
    #pushDialog .push-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
  `;
  document.head.append(pushStyle);

  const btn = node('button', '', '🔔');
  btn.id = 'pushBtn';
  btn.type = 'button';
  btn.title = t('pushTitle');
  btn.setAttribute('aria-label', t('pushTitle'));
  actions.prepend(btn);

  const dialog = node('dialog', '');
  dialog.id = 'pushDialog';
  const head = node('div', 'sectionhead');
  const title = node('h2', '', t('pushTitle'));
  const closeBtn = node('button', '', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close');
  head.append(title, closeBtn);

  const lead = node('p', '', t('pushLead'));
  const queueInfo = node('p', 'small', '');
  const opts = node('div', 'push-opts');

  const changeLabel = node('label');
  const changeCheck = node('input');
  changeCheck.type = 'checkbox';
  const changeText = node('span', '', t('pushOnChange'));
  changeLabel.append(changeCheck, changeText);

  const beforeLabel = node('label');
  const beforeCheck = node('input');
  beforeCheck.type = 'checkbox';
  const beforeText = node('span', '', t('pushBeforeOutage'));
  beforeLabel.append(beforeCheck, beforeText);

  opts.append(changeLabel, beforeLabel);

  const statusText = node('div', 'push-status', '');
  const row = node('div', 'push-actions');
  const enableBtn = node('button', 'primary', t('pushEnable'));
  enableBtn.type = 'button';
  const disableBtn = node('button', '', t('pushDisable'));
  disableBtn.type = 'button';
  row.append(enableBtn, disableBtn);

  dialog.append(head, lead, queueInfo, opts, row, statusText);
  document.body.append(dialog);

  closeBtn.onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });

  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol !== 'file:';
  const prefs = Object.assign({ onChange: true, beforeOutage: true }, get('gl-push-prefs', {}));
  changeCheck.checked = Boolean(prefs.onChange);
  beforeCheck.checked = Boolean(prefs.beforeOutage);

  let currentSub = null;
  let statusKey = 'pushStatusOff';

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    return Uint8Array.from([...raw].map(ch => ch.charCodeAt(0)));
  }

  function refreshLabels() {
    btn.title = t('pushTitle');
    btn.setAttribute('aria-label', t('pushTitle'));
    btn.classList.toggle('push-on', Boolean(currentSub));
    title.textContent = t('pushTitle');
    lead.textContent = t('pushLead');
    changeText.textContent = t('pushOnChange');
    beforeText.textContent = t('pushBeforeOutage');
    enableBtn.textContent = t('pushEnable');
    disableBtn.textContent = t('pushDisable');
    queueInfo.textContent = `${t('pushQueueLabel')} ${selected || '—'}`;
    statusText.textContent = t(statusKey);
    enableBtn.disabled = !supported;
    disableBtn.hidden = !currentSub;
    if (currentSub) enableBtn.hidden = true;
    else enableBtn.hidden = false;
  }

  async function syncToServer(sub) {
    if (!sub) return;
    prefs.onChange = changeCheck.checked;
    prefs.beforeOutage = beforeCheck.checked;
    put('gl-push-prefs', prefs);
    const res = await fetch('/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        queue: selected || '',
        onChange: prefs.onChange,
        beforeOutage: prefs.beforeOutage,
        lang
      })
    });
    if (!res.ok) throw Error('Subscribe failed');
  }

  async function checkExisting() {
    if (!supported) {
      const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      statusKey = isIos ? 'pushIosHint' : 'pushStatusUnsupported';
      refreshLabels();
      return;
    }
    try {
      const reg = await navigator.serviceWorker.ready;
      currentSub = await reg.pushManager.getSubscription();
      if (currentSub) {
        statusKey = 'pushStatusOn';
        syncToServer(currentSub).catch(() => {});
      } else {
        statusKey = Notification.permission === 'denied' ? 'pushStatusDenied' : 'pushStatusOff';
      }
    } catch {
      statusKey = 'pushStatusOff';
    }
    refreshLabels();
  }

  enableBtn.onclick = async () => {
    if (!supported) return;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        statusKey = perm === 'denied' ? 'pushStatusDenied' : 'pushStatusOff';
        refreshLabels();
        return;
      }
      const keyRes = await fetch('/push/public-key', { cache: 'no-store' });
      if (!keyRes.ok) throw Error('No public key');
      const { publicKey } = await keyRes.json();
      const reg = await navigator.serviceWorker.ready;
      currentSub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });
      await syncToServer(currentSub);
      statusKey = 'pushStatusOn';
    } catch {
      statusKey = 'pushStatusError';
    }
    refreshLabels();
  };

  disableBtn.onclick = async () => {
    if (!currentSub) return;
    try {
      const endpoint = currentSub.endpoint;
      await currentSub.unsubscribe();
      await fetch('/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint })
      }).catch(() => {});
      currentSub = null;
      statusKey = 'pushStatusOff';
    } catch {
      statusKey = 'pushStatusError';
    }
    refreshLabels();
  };

  const onPrefChange = () => {
    prefs.onChange = changeCheck.checked;
    prefs.beforeOutage = beforeCheck.checked;
    put('gl-push-prefs', prefs);
    if (currentSub) syncToServer(currentSub).catch(() => {});
  };
  changeCheck.onchange = onPrefChange;
  beforeCheck.onchange = onPrefChange;

  $('queue').addEventListener('change', () => {
    refreshLabels();
    if (currentSub) syncToServer(currentSub).catch(() => {});
  });
  $('lang').addEventListener('click', () => {
    refreshLabels();
    if (currentSub) syncToServer(currentSub).catch(() => {});
  });

  btn.onclick = () => { refreshLabels(); dialog.showModal(); };
  checkExisting();
})();

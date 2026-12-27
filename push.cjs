const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const DATA_FILE = process.env.PUSH_DATA_PATH || path.join(__dirname, 'push-data.json');
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:noreply@gridlight.local';
const MAX_SUBSCRIPTIONS = 2000;
const POLL_MS = 60_000;
const LEAD_MINUTES = 15;

function b64uEncode(buf) {
  return Buffer.from(buf).toString('base64url');
}

function b64uDecode(str) {
  return Buffer.from(String(str || ''), 'base64url');
}

function hkdf(salt, ikm, info, length) {
  return Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, length));
}

function generateVapidKeys() {
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = privateKey.export({ format: 'jwk' });
  const pubRaw = Buffer.concat([Buffer.from([4]), b64uDecode(jwk.x), b64uDecode(jwk.y)]);
  return {
    publicKey: b64uEncode(pubRaw),
    privateJwk: jwk
  };
}

function loadStore() {
  let store = { vapid: null, subscriptions: [] };
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (raw && typeof raw === 'object') {
      store.vapid = raw.vapid || null;
      store.subscriptions = Array.isArray(raw.subscriptions) ? raw.subscriptions : [];
    }
  } catch {
    // First start or missing file.
  }

  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    try {
      const pubRaw = b64uDecode(process.env.VAPID_PUBLIC_KEY);
      if (pubRaw.length === 65 && pubRaw[0] === 4) {
        store.vapid = {
          publicKey: b64uEncode(pubRaw),
          privateJwk: {
            kty: 'EC',
            crv: 'P-256',
            x: b64uEncode(pubRaw.subarray(1, 33)),
            y: b64uEncode(pubRaw.subarray(33, 65)),
            d: process.env.VAPID_PRIVATE_KEY
          }
        };
      }
    } catch {
      // Ignore malformed env keys and fall back to stored/generated.
    }
  }

  if (!store.vapid || !store.vapid.publicKey || !store.vapid.privateJwk) {
    store.vapid = generateVapidKeys();
    saveStore(store);
  }
  return store;
}

function saveStore(store) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to save push store:', err.message);
  }
}

function createVapidHeader(endpoint, vapid) {
  const origin = new URL(endpoint).origin;
  const header = b64uEncode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;
  const payload = b64uEncode(JSON.stringify({ aud: origin, exp, sub: VAPID_SUBJECT }));
  const unsigned = `${header}.${payload}`;
  const privateKey = crypto.createPrivateKey({ key: vapid.privateJwk, format: 'jwk' });
  const signature = crypto.sign('sha256', Buffer.from(unsigned), {
    key: privateKey,
    dsaEncoding: 'ieee-p1363'
  });
  return `vapid t=${unsigned}.${b64uEncode(signature)}, k=${vapid.publicKey}`;
}

function encryptPayload(subscription, dataObj) {
  const uaPublic = b64uDecode(subscription.keys.p256dh);
  const authSecret = b64uDecode(subscription.keys.auth);
  if (uaPublic.length !== 65 || authSecret.length !== 16) {
    throw Error('Invalid push subscription keys');
  }

  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const asPublic = ecdh.getPublicKey();
  const sharedSecret = ecdh.computeSecret(uaPublic);

  const salt = crypto.randomBytes(16);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = hkdf(authSecret, sharedSecret, keyInfo, 32);
  const cek = hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);

  const plaintext = Buffer.concat([Buffer.from(JSON.stringify(dataObj), 'utf8'), Buffer.from([2])]);
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);

  const header = Buffer.alloc(16 + 4 + 1 + asPublic.length);
  salt.copy(header, 0);
  header.writeUInt32BE(4096, 16);
  header.writeUInt8(asPublic.length, 20);
  asPublic.copy(header, 21);
  return Buffer.concat([header, encrypted]);
}

async function sendWebPush(subscription, payload, vapid) {
  const body = encryptPayload(subscription, payload);
  const authorization = createVapidHeader(subscription.endpoint, vapid);
  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': authorization,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'TTL': '86400',
      'Urgency': 'high'
    },
    body,
    signal: AbortSignal.timeout(15000)
  });
  return res.status;
}

function validSubscription(sub) {
  if (!sub || typeof sub !== 'object') return false;
  if (typeof sub.endpoint !== 'string') return false;
  try {
    const u = new URL(sub.endpoint);
    if (u.protocol !== 'https:') return false;
  } catch {
    return false;
  }
  return Boolean(
    sub.keys &&
    typeof sub.keys.p256dh === 'string' &&
    typeof sub.keys.auth === 'string'
  );
}

function kyivNowParts(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date).map(x => [x.type, x.value]));
  return {
    dateKey: `${p.year}-${p.month}-${p.day}`,
    hour: Number(p.hour),
    minute: Number(p.minute)
  };
}

function slotTime(slot) {
  const normalized = ((slot % 48) + 48) % 48;
  return String(Math.floor(normalized / 2)).padStart(2, '0') + ':' + (normalized % 2 ? '30' : '00');
}

function stateKind(state) {
  if (state === 'on') return 'on';
  if (['off', 'planned', 'additional', 'currentOff'].includes(state)) return 'off';
  if (['possible', 'switching'].includes(state)) return 'possible';
  return 'unknown';
}

function nextChangeMessage(sub, kind, timeStr) {
  const uk = sub.lang === 'uk';
  const q = sub.queue;
  if (kind === 'off') {
    return {
      title: uk ? `Черга ${q}: відключення о ${timeStr}` : `Очередь ${q}: отключение в ${timeStr}`,
      body: uk ? `Приблизно через ${LEAD_MINUTES} хв можливе відключення світла.` : `Примерно через ${LEAD_MINUTES} мин запланировано отключение света.`,
      url: '/'
    };
  }
  if (kind === 'on') {
    return {
      title: uk ? `Черга ${q}: світло о ${timeStr}` : `Очередь ${q}: свет в ${timeStr}`,
      body: uk ? `Приблизно через ${LEAD_MINUTES} хв очікується подача живлення.` : `Примерно через ${LEAD_MINUTES} мин ожидается подача питания.`,
      url: '/'
    };
  }
  return {
    title: uk ? `Черга ${q}: зміна графіка о ${timeStr}` : `Очередь ${q}: смена графика в ${timeStr}`,
    body: uk ? `Приблизно через ${LEAD_MINUTES} хв можливі перемикання або відключення.` : `Примерно через ${LEAD_MINUTES} мин возможны переключения или отключение.`,
    url: '/'
  };
}

function scheduleChangedMessage(sub) {
  const uk = sub.lang === 'uk';
  return {
    title: uk ? 'Gridlight: графік змінено' : 'Gridlight: график изменён',
    body: uk ? 'Обленерго оновило графік відключень. Перевірте свою чергу.' : 'Облэнерго обновило график отключений. Проверьте свою очередь.',
    url: '/'
  };
}

function createPushManager(getSchedule) {
  const store = loadStore();
  let lastSig = null;
  let lastChangedMarker = null;
  let checking = false;
  const sentTransitions = new Set();

  function pruneSent() {
    if (sentTransitions.size > 5000) sentTransitions.clear();
  }

  async function notifySub(sub, payload) {
    try {
      const status = await sendWebPush(sub.subscription, payload, store.vapid);
      if (status === 404 || status === 410) return 'gone';
      return status >= 200 && status < 300 ? 'ok' : 'error';
    } catch {
      return 'error';
    }
  }

  async function checkAndSend() {
    if (checking || !store.subscriptions.length) return;
    checking = true;
    try {
      const result = await getSchedule();
      if (!result || !result.days) return;
      const sig = JSON.stringify({
        days: result.days,
        alerts: result.alerts,
        activeQueues: result.activeQueues
      });
      const changed = (lastSig !== null && lastSig !== sig) ||
        (lastChangedMarker !== null && result.lastChanged && result.lastChanged !== lastChangedMarker);
      lastSig = sig;
      if (result.lastChanged) lastChangedMarker = result.lastChanged;

      const now = kyivNowParts();
      const minutesNow = now.hour * 60 + now.minute;
      const currentSlot = Math.floor(minutesNow / 30);
      const dayData = result.days[now.dateKey] || null;
      const goneEndpoints = new Set();

      for (const sub of store.subscriptions) {
        if (changed && sub.onChange) {
          const outcome = await notifySub(sub, scheduleChangedMessage(sub));
          if (outcome === 'gone') { goneEndpoints.add(sub.subscription.endpoint); continue; }
        }
        if (sub.beforeOutage && dayData && sub.queue && Array.isArray(dayData[sub.queue])) {
          const slots = dayData[sub.queue];
          const nextSlot = currentSlot + 1;
          if (nextSlot < 48) {
            const nextStart = nextSlot * 30;
            const minsUntil = nextStart - minutesNow;
            if (minsUntil >= 13 && minsUntil <= 16) {
              const curKind = stateKind(slots[currentSlot]);
              const nextKind = stateKind(slots[nextSlot]);
              if (curKind !== nextKind) {
                const key = `${sub.subscription.endpoint}|${now.dateKey}|${sub.queue}|${nextSlot}|${nextKind}`;
                if (!sentTransitions.has(key)) {
                  sentTransitions.add(key);
                  pruneSent();
                  const outcome = await notifySub(sub, nextChangeMessage(sub, nextKind, slotTime(nextSlot)));
                  if (outcome === 'gone') goneEndpoints.add(sub.subscription.endpoint);
                }
              }
            }
          }
        }
      }

      if (goneEndpoints.size) {
        store.subscriptions = store.subscriptions.filter(s => !goneEndpoints.has(s.subscription.endpoint));
        saveStore(store);
      }
    } catch {
      // Ignore transient upstream failures.
    } finally {
      checking = false;
    }
  }

  function start() {
    setInterval(checkAndSend, POLL_MS).unref();
  }

  return {
    getPublicKey: () => store.vapid.publicKey,
    subscribe(body) {
      if (!body || !validSubscription(body.subscription)) return { ok: false, error: 'Invalid subscription' };
      const endpoint = body.subscription.endpoint;
      const entry = {
        subscription: {
          endpoint,
          keys: { p256dh: body.subscription.keys.p256dh, auth: body.subscription.keys.auth }
        },
        queue: typeof body.queue === 'string' ? body.queue.slice(0, 16) : '',
        onChange: Boolean(body.onChange),
        beforeOutage: Boolean(body.beforeOutage),
        lang: body.lang === 'uk' ? 'uk' : 'ru',
        updatedAt: new Date().toISOString()
      };
      const idx = store.subscriptions.findIndex(s => s.subscription.endpoint === endpoint);
      if (idx >= 0) store.subscriptions[idx] = entry;
      else if (store.subscriptions.length < MAX_SUBSCRIPTIONS) store.subscriptions.push(entry);
      else return { ok: false, error: 'Too many subscriptions' };
      saveStore(store);
      return { ok: true };
    },
    unsubscribe(body) {
      const endpoint = body && typeof body.endpoint === 'string' ? body.endpoint : '';
      if (!endpoint) return { ok: false };
      const before = store.subscriptions.length;
      store.subscriptions = store.subscriptions.filter(s => s.subscription.endpoint !== endpoint);
      if (store.subscriptions.length !== before) saveStore(store);
      return { ok: true };
    },
    start,
    _crypto: { encryptPayload, createVapidHeader, generateVapidKeys }
  };
}

module.exports = { createPushManager };

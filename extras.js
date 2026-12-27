// Dynamic tab title/favicon indicator and optional experimental scroll wobble.
Object.assign(words.ru, {
  tabUntil: 'до',
  expWobble: 'Покачивание при прокрутке (эксп.)',
  expWobbleHint: 'При быстрой прокрутке карточки и текст слегка наклоняются и сдвигаются.'
});
Object.assign(words.uk, {
  tabUntil: 'до',
  expWobble: 'Похитування при прокручуванні (експ.)',
  expWobbleHint: 'При швидкому прокручуванні картки та текст злегка нахиляються та зсуваються.'
});

(function initTabIndicator() {
  const baseTitle = document.title;
  const faviconLink = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
  const originalHref = faviconLink ? faviconLink.getAttribute('href') : '/favicon.svg';
  let lastSvgColor = '';

  function stateDotColor(state) {
    if (state === 'on') return '#22c55e';
    if (['off', 'planned', 'additional', 'currentOff'].includes(state)) return '#ef4444';
    if (['possible', 'switching'].includes(state)) return '#f59e0b';
    return '#e9ad32';
  }

  function updateFavicon(color) {
    if (!faviconLink || color === lastSvgColor) return;
    lastSvgColor = color;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="#182536"/><g fill="none" stroke="#f3f5f8" stroke-width="2.2"><rect x="8" y="8" width="13" height="13" rx="2.2"/><rect x="27" y="8" width="13" height="13" rx="2.2"/><rect x="8" y="27" width="13" height="13" rx="2.2"/><rect x="27" y="27" width="13" height="13" rx="2.2"/></g><rect x="27" y="8" width="13" height="13" rx="2.2" fill="${color}" stroke="${color}" stroke-width="2.2"/></svg>`;
    faviconLink.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
  }

  function updateTabStatus() {
    if (!selected || !data.days || !Object.keys(data.days).length) {
      document.title = baseTitle;
      if (faviconLink && lastSvgColor) {
        lastSvgColor = '';
        faviconLink.href = originalHref;
      }
      return;
    }
    const dayKey = today();
    const qSlots = data.days[dayKey]?.[selected];
    if (!qSlots || !qSlots.length) {
      document.title = `${selected} — Gridlight`;
      return;
    }
    const p = kyivParts();
    const curSlot = +p.hour * 2 + (+p.minute >= 30 ? 1 : 0);
    const actual = typeof slotState === 'function' ? slotState(selected, curSlot, dayKey) : (qSlots[curSlot] || 'unknown');
    const isActiveOff = typeof officialActiveQueues !== 'undefined' && officialActiveQueues.has(selected);
    const displayState = isActiveOff ? 'currentOff' : actual;

    let next = -1;
    for (let i = curSlot + 1; i < 48; i++) {
      const s = typeof slotState === 'function' ? slotState(selected, i, dayKey) : (qSlots[i] || 'unknown');
      if (s !== actual) { next = i; break; }
    }
    const nextStr = next >= 0 && typeof slotTime === 'function'
      ? ` · ${t('tabUntil')} ${slotTime(next)}`
      : '';
    document.title = `${selected}${nextStr} — Gridlight`;
    updateFavicon(stateDotColor(displayState));
  }

  const prevRenderTime = renderTime;
  renderTime = function () {
    const res = prevRenderTime();
    updateTabStatus();
    return res;
  };
  $('lang').addEventListener('click', updateTabStatus);
  updateTabStatus();
})();

(function initScrollWobble() {
  const style = document.createElement('style');
  style.textContent = `
    .wobble-pref{display:inline-flex;flex-direction:row;align-items:center;gap:8px;font-size:12px;color:var(--muted);cursor:pointer;margin-right:auto;white-space:nowrap}
    .wobble-pref input[type="checkbox"]{margin:0;width:38px!important;min-width:38px!important;height:22px!important;flex:0 0 38px!important}
    .wobble-active main > section,
    .wobble-active main > .notice,
    .wobble-active main h1,
    .wobble-active main h2,
    .wobble-active main h3,
    .wobble-active .stat,
    .wobble-active .daysummary-item,
    .wobble-active .legend .pill,
    .wobble-active .searchbar button,
    .wobble-active #dayButtons button,
    .wobble-active #views button{
      will-change:transform;
    }
  `;
  document.head.append(style);

  let enabled = get('gl-wobble', false) === true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const footer = document.querySelector('.footer');
  if (footer) {
    footer.style.justifyContent = 'space-between';
    const label = node('label', 'wobble-pref');
    const check = node('input');
    check.type = 'checkbox';
    check.checked = enabled;
    const text = node('span', '', t('expWobble'));
    label.title = t('expWobbleHint');
    label.append(check, text);
    footer.prepend(label);

    check.onchange = () => {
      enabled = check.checked;
      put('gl-wobble', enabled);
      document.documentElement.classList.toggle('wobble-active', enabled);
      if (!enabled) resetTransforms();
    };
    $('lang').addEventListener('click', () => {
      text.textContent = t('expWobble');
      label.title = t('expWobbleHint');
    });
  }

  document.documentElement.classList.toggle('wobble-active', enabled);

  let lastY = window.scrollY;
  let lastX = window.scrollX;
  let lastScrollTime = performance.now();
  let velY = 0;
  let velX = 0;
  let curRot = 0;
  let curShiftY = 0;
  let curShiftX = 0;
  let rafId = 0;
  let activeScrollTarget = null;
  let lastTargetX = 0;

  const OUTER_SEL = 'main > section, main > .notice';
  const INNER_SEL = 'main h1, main h2, main h3, .clock, .gridform > label, .searchbar button, #queue, .stat, #timeline, #dayButtons button, #views button, .daysummary, .daysummary-item, .legend .pill, .official-alerts .pill, .queuecards .card';

  function allWobbleTargets() {
    return {
      outer: document.querySelectorAll(OUTER_SEL),
      inner: document.querySelectorAll(INNER_SEL)
    };
  }

  function resetTransforms() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    velY = velX = curRot = curShiftY = curShiftX = 0;
    const { outer, inner } = allWobbleTargets();
    outer.forEach(el => { el.style.transform = ''; });
    inner.forEach(el => { el.style.transform = ''; });
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function step() {
    const targetRot = clamp(velX * 0.65 + velY * 0.14, -2.2, 2.2);
    const targetY = clamp(-velY * 0.45, -10, 10);
    const targetX = clamp(-velX * 0.6, -12, 12);

    curRot += (targetRot - curRot) * 0.22;
    curShiftY += (targetY - curShiftY) * 0.22;
    curShiftX += (targetX - curShiftX) * 0.22;

    velY *= 0.82;
    velX *= 0.82;

    const settled =
      Math.abs(velY) < 0.04 &&
      Math.abs(velX) < 0.04 &&
      Math.abs(curRot) < 0.02 &&
      Math.abs(curShiftY) < 0.08 &&
      Math.abs(curShiftX) < 0.08;

    const { outer, inner } = allWobbleTargets();
    outer.forEach((el, i) => {
      if (settled) {
        el.style.transform = '';
      } else {
        const mult = i % 2 === 0 ? 0.9 : -0.7;
        const r = (curRot * mult).toFixed(2);
        const x = (curShiftX * 0.85).toFixed(2);
        const y = (curShiftY * 0.85).toFixed(2);
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${r}deg)`;
      }
    });
    inner.forEach((el, i) => {
      if (settled) {
        el.style.transform = '';
      } else {
        const sign = i % 2 === 0 ? 1 : -1;
        const wave = 0.75 + (i % 3) * 0.35;
        const isHeading = el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'H3';
        const rScale = (isHeading ? 1.15 : 1.05) * sign * wave;
        const shiftScale = (isHeading ? 0.95 : 0.75) * wave;
        const r = (curRot * rScale).toFixed(2);
        const x = (curShiftX * shiftScale * (i % 3 === 0 ? -1 : 1)).toFixed(2);
        const y = (curShiftY * shiftScale).toFixed(2);
        el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${r}deg)`;
      }
    });

    if (settled) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(step);
  }

  function deadzone(val, threshold) {
    const abs = Math.abs(val);
    if (abs <= threshold) return 0;
    return Math.sign(val) * (abs - threshold);
  }

  function kick(dx, dy) {
    if (!enabled || reduced) return;
    const ex = deadzone(dx, 20);
    const ey = deadzone(dy, 38);
    if (ex === 0 && ey === 0) return;
    velX = clamp(velX + ex * 0.09, -18, 18);
    velY = clamp(velY + ey * 0.06, -24, 24);
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  window.addEventListener('scroll', () => {
    const now = performance.now();
    const dt = Math.max(8, now - lastScrollTime);
    const dx = (window.scrollX - lastX) * (16 / dt);
    const dy = (window.scrollY - lastY) * (16 / dt);
    lastX = window.scrollX;
    lastY = window.scrollY;
    lastScrollTime = now;
    kick(dx, dy);
  }, { passive: true });

  // Also capture horizontal scrolling inside schedule tables.
  document.addEventListener('scroll', (e) => {
    if (e.target === document || e.target === window) return;
    const el = e.target;
    if (!el || typeof el.scrollLeft !== 'number') return;
    if (activeScrollTarget !== el) {
      activeScrollTarget = el;
      lastTargetX = el.scrollLeft;
      return;
    }
    const dx = el.scrollLeft - lastTargetX;
    lastTargetX = el.scrollLeft;
    if (Math.abs(dx) > 1) kick(dx * 1.4, 0);
  }, { passive: true, capture: true });
})();

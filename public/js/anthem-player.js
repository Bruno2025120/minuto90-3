/* =========================================================
   Minuto 90+3 — Controlo de Áudio Neon Vermelho (ao lado do FX)
   - Reprodução contínua ao navegar / avançar / voltar atrás
   - Loop automático quando a música termina
   - Recomeça do 0:00 apenas em F5 (reload) ou ao sair e voltar
   - Popup de volume fora do header (body, fixed) sem cortes
   ========================================================= */
(() => {
  if (window.__m90AnthemSingleton) {
    window.__m90AnthemSingleton.remount?.();
    return;
  }

  const AUDIO_SRC = '/audio/champions.mp3';
  const STORAGE_VOL = 'm90_anthem_vol';
  const STORAGE_MUTED = 'm90_anthem_muted';
  const SESSION_TIME = 'm90_anthem_time';
  const SESSION_TS = 'm90_anthem_ts';
  const SESSION_PAUSED = 'm90_anthem_paused';
  const SESSION_INTERNAL = 'm90_anthem_internal';
  const DEFAULT_VOL = 0.14;
  const STEP_BTN = 0.1;
  const STEP_WHEEL = 0.05;

  function loadInitialVol() {
    const raw = parseFloat(localStorage.getItem(STORAGE_VOL));
    if (Number.isFinite(raw) && raw >= 0 && raw <= 1) return raw;
    return DEFAULT_VOL;
  }

  function getNavType() {
    try {
      const entries = performance.getEntriesByType?.('navigation');
      if (entries && entries.length && entries[0].type) return entries[0].type;
      if (performance.navigation) {
        if (performance.navigation.type === 1) return 'reload';
        if (performance.navigation.type === 2) return 'back_forward';
      }
    } catch (_) {}
    return 'navigate';
  }

  function isSameOriginReferrer() {
    try {
      if (!document.referrer) return false;
      return new URL(document.referrer).origin === window.location.origin;
    } catch (_) {
      return false;
    }
  }

  function clearSessionState() {
    try {
      sessionStorage.removeItem(SESSION_TIME);
      sessionStorage.removeItem(SESSION_TS);
      sessionStorage.removeItem(SESSION_PAUSED);
      sessionStorage.removeItem(SESSION_INTERNAL);
    } catch (_) {}
  }

  const navType = getNavType();
  let savedTime = NaN;
  let savedTs = NaN;
  let savedWasPaused = false;
  let internalNav = false;

  try {
    savedTime = parseFloat(sessionStorage.getItem(SESSION_TIME));
    savedTs = parseInt(sessionStorage.getItem(SESSION_TS) || '', 10);
    savedWasPaused = sessionStorage.getItem(SESSION_PAUSED) === '1';
    internalNav = sessionStorage.getItem(SESSION_INTERNAL) === '1';
  } catch (_) {}

  const isRecentInternalClick =
    internalNav && Number.isFinite(savedTs) && (Date.now() - savedTs) >= 0 && (Date.now() - savedTs) < 15000;

  const shouldRestore =
    navType !== 'reload' &&
    Number.isFinite(savedTime) &&
    savedTime > 0 &&
    (
      navType === 'back_forward' ||
      (navType === 'navigate' && (isRecentInternalClick || isSameOriginReferrer()))
    );

  let pendingRestoreTime = null;
  let restoredFromNav = false;

  if (shouldRestore) {
    pendingRestoreTime = savedTime;
    restoredFromNav = true;
    try {
      sessionStorage.removeItem(SESSION_INTERNAL);
    } catch (_) {}

    if (!savedWasPaused && Number.isFinite(savedTs)) {
      const elapsed = (Date.now() - savedTs) / 1000;
      if (elapsed > 0 && elapsed < 10) {
        pendingRestoreTime += elapsed;
      }
    }
  } else {
    clearSessionState();
  }

  let targetVol = loadInitialVol();
  let isMuted = localStorage.getItem(STORAGE_MUTED) === '1' || targetVol <= 0;
  let isPlaying = false;
  let playPending = false; // m90AudioFix2
  let fileMissing = false;
  let fadeTimer = null;
  let popTimer = null;
  let tipTimer = null;
  let burstTimer = null;
  let gestureArmed = false;
  let widgetEl = null;
  let popEl = null;
  let tipEl = null;
  let liWrapEl = null;
  let lastSaveAt = 0;

  const audio = new Audio(AUDIO_SRC);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0;

  function applyPendingRestore() {
    if (pendingRestoreTime === null) return;
    const dur = audio.duration;
    if (Number.isFinite(dur) && dur > 0) {
      try {
        audio.currentTime = ((pendingRestoreTime % dur) + dur) % dur;
        pendingRestoreTime = null;
      } catch (_) {}
    }
  }

  function savePlaybackState() {
    if (fileMissing) return;
    const t = pendingRestoreTime !== null ? pendingRestoreTime : audio.currentTime;
    if (!Number.isFinite(t) || t < 0) return;
    try {
      sessionStorage.setItem(SESSION_TIME, String(t));
      sessionStorage.setItem(SESSION_TS, String(Date.now()));
      sessionStorage.setItem(SESSION_PAUSED, audio.paused ? '1' : '0');
    } catch (_) {}
  }

  function clearFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function fadeTo(goal, durationMs = 800, onDone = null) {
    clearFade();
    const startVol = audio.volume;
    const clampedGoal = Math.max(0, Math.min(1, goal));
    const steps = Math.max(1, Math.round(durationMs / 40));
    let currentStep = 0;

    fadeTimer = setInterval(() => {
      currentStep += 1;
      const ratio = currentStep / steps;
      audio.volume = startVol + (clampedGoal - startVol) * ratio;
      if (currentStep >= steps) {
        audio.volume = clampedGoal;
        clearFade();
        if (onDone) onDone();
      }
    }, 40);
  }

  function triggerBurst(btn) {
    if (!btn) return;
    btn.classList.remove('is-burst');
    void btn.offsetWidth;
    btn.classList.add('is-burst');
    clearTimeout(burstTimer);
    burstTimer = setTimeout(() => btn.classList.remove('is-burst'), 450);
  }

  function cleanText(el) {
    return String(el?.textContent || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isVisibleControl(el) {
    if (!el || el.closest('#m90AnthemWidget') || el.closest('#playerSpotlightModal')) return false;
    return el.getClientRects().length > 0;
  }

  function findFxTarget() {
    const controls = Array.from(document.querySelectorAll('button, a, [role="button"], label'));

    const exact = controls.find((el) => {
      if (!isVisibleControl(el)) return false;
      return /^fx(\s*(on|off))?$/i.test(cleanText(el));
    });
    if (exact) return exact;

    const headerControls = Array.from(
      document.querySelectorAll('header button, header a, nav button, nav a, [class*="topbar" i] button, [class*="header" i] button, [class*="actions" i] button')
    );
    const byAttr = headerControls.find((el) => {
      if (!isVisibleControl(el)) return false;
      const meta = `${el.id} ${el.className} ${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`;
      return /(\bfx\b|fx[-_]?toggle|fx[-_]?btn|toggle[-_]?fx|btn[-_]?fx)/i.test(meta);
    });
    if (byAttr) return byAttr;

    const shortMatch = controls.find((el) => {
      if (!isVisibleControl(el)) return false;
      const t = cleanText(el);
      return t.length <= 12 && /\bfx\b/i.test(t);
    });
    if (shortMatch) return shortMatch;

    return controls.find((el) => {
      if (!isVisibleControl(el)) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width > 140 || rect.height > 54) return false;
      const meta = `${el.id} ${el.className} ${el.getAttribute('title') || ''} ${el.getAttribute('aria-label') || ''}`;
      return /(\bfx\b|fx[-_]?toggle|fx[-_]?btn|toggle[-_]?fx|btn[-_]?fx)/i.test(meta);
    }) || null;
  }

  function ensurePopEl() {
    if (popEl && popEl.isConnected) return popEl;
    const existing = document.getElementById('m90VolPop');
    if (existing) {
      popEl = existing;
      return existing;
    }
    const el = document.createElement('span');
    el.id = 'm90VolPop';
    el.className = 'm90-vol-pop';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    popEl = el;
    return el;
  }

  function ensureTipEl() {
    if (tipEl && tipEl.isConnected) return tipEl;
    const existing = document.getElementById('m90AnthemTip');
    if (existing) {
      tipEl = existing;
      return existing;
    }
    const el = document.createElement('div');
    el.id = 'm90AnthemTip';
    el.className = 'm90-anthem-tip';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = 'Coloca <code>champions.mp3</code> em <code>public/audio/</code> e faz <strong>Ctrl + F5</strong>.';
    document.body.appendChild(el);
    tipEl = el;
    return el;
  }

  function getAnchorBarBottom(rect) {
    const bar = widgetEl?.closest('header, nav, [class*="topbar" i], [class*="navbar" i], [class*="header" i]');
    if (bar) {
      const br = bar.getBoundingClientRect();
      if (br.bottom >= rect.bottom && br.bottom - rect.bottom <= 48) {
        return br.bottom;
      }
    }
    return rect.bottom;
  }

  function positionVolPop(pop) {
    if (!widgetEl || !pop) return;
    const rect = widgetEl.getBoundingClientRect();
    const barBottom = getAnchorBarBottom(rect);
    const popWidth = Math.max(44, pop.offsetWidth || 44);
    const half = popWidth / 2;
    const centerX = Math.max(half + 8, Math.min(window.innerWidth - half - 8, rect.left + rect.width / 2));

    let top = Math.max(rect.bottom + 8, barBottom + 8);
    if (top + 30 > window.innerHeight) {
      top = Math.max(8, rect.top - 32);
    }

    pop.style.left = `${Math.round(centerX)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function positionTip(tip) {
    if (!widgetEl || !tip) return;
    const rect = widgetEl.getBoundingClientRect();
    const barBottom = getAnchorBarBottom(rect);
    const tipWidth = tip.offsetWidth || 245;
    const left = Math.max(8, Math.min(window.innerWidth - tipWidth - 8, rect.right - tipWidth));
    const top = Math.max(rect.bottom + 8, barBottom + 8);

    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function mountWidget(wrap) {
    const fxEl = findFxTarget();
    if (!fxEl || !fxEl.parentElement) {
      if (!wrap.parentElement) document.body.appendChild(wrap);
      wrap.classList.add('is-floating');
      wrap.style.height = '';
      wrap.style.marginLeft = '';
      return;
    }

    const parentIsLi = fxEl.parentElement.tagName === 'LI';
    const host = parentIsLi ? fxEl.parentElement : fxEl;
    const container = host.parentElement;
    if (!container) return;

    const nodeToPlace = parentIsLi ? (liWrapEl || (liWrapEl = document.createElement('li'))) : wrap;
    if (parentIsLi) {
      liWrapEl.className = 'm90-anthem-li';
      if (wrap.parentElement !== liWrapEl) liWrapEl.appendChild(wrap);
    }

    if (host.nextElementSibling !== nodeToPlace) {
      host.insertAdjacentElement('afterend', nodeToPlace);
    }

    if (!parentIsLi && liWrapEl && liWrapEl.parentElement) {
      liWrapEl.remove();
    }

    wrap.classList.remove('is-floating');

    const rect = fxEl.getBoundingClientRect();
    if (rect.height >= 28 && rect.height <= 46) {
      wrap.style.height = `${Math.round(rect.height)}px`;
    } else {
      wrap.style.height = '34px';
    }

    const cs = getComputedStyle(container);
    const gap = parseFloat(cs.columnGap || cs.gap || '0') || 0;
    wrap.style.marginLeft = gap >= 6 ? '0px' : '8px';
  }

  function buildWidget() {
    if (widgetEl) return widgetEl;
    const existing = document.getElementById('m90AnthemWidget');
    if (existing) {
      widgetEl = existing;
      return existing;
    }

    const wrap = document.createElement('div');
    wrap.id = 'm90AnthemWidget';
    wrap.className = 'm90-anthem is-floating';
    wrap.innerHTML = `
      <div class="m90-anthem-inner">
        <div class="m90-anthem-fx" aria-hidden="true">
          <div class="m90-sheen"></div>
          <div class="m90-vol-bar"></div>
        </div>
        <button type="button" class="m90-ctrl-btn m90-vol-step m90-vol-down" aria-label="Diminuir volume" title="Diminuir volume">
          <svg class="m90-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
            <line x1="6" y1="12" x2="18" y2="12"></line>
          </svg>
        </button>
        <button type="button" class="m90-ctrl-btn m90-mute-btn" aria-label="Som / Mudo" title="Som / Mudo">
          <span class="m90-pulse-ring" aria-hidden="true"></span>
          <svg class="m90-ico m90-ico-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.24"></polygon>
            <path class="m90-wave-1" d="M15.5 8.5a5 5 0 0 1 0 7"></path>
            <path class="m90-wave-2" d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"></path>
          </svg>
          <svg class="m90-ico m90-ico-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.14"></polygon>
            <line x1="21" y1="9" x2="16" y2="14"></line>
            <line x1="16" y1="9" x2="21" y2="14"></line>
          </svg>
        </button>
        <button type="button" class="m90-ctrl-btn m90-vol-step m90-vol-up" aria-label="Aumentar volume" title="Aumentar volume">
          <svg class="m90-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
            <line x1="12" y1="6" x2="12" y2="18"></line>
            <line x1="6" y1="12" x2="18" y2="12"></line>
          </svg>
        </button>
      </div>
    `;

    widgetEl = wrap;
    return wrap;
  }

  function showVolPop(pct) {
    const pop = ensurePopEl();
    pop.textContent = `${pct}%`;
    positionVolPop(pop);
    pop.classList.add('is-visible');
    clearTimeout(popTimer);
    popTimer = setTimeout(() => pop.classList.remove('is-visible'), 1000);
  }

  function showMissingTip() {
    const tip = ensureTipEl();
    positionTip(tip);
    tip.classList.add('is-visible');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => tip.classList.remove('is-visible'), 4600);
  }

  function updateUI() {
    if (!widgetEl) return;
    const muteBtn = widgetEl.querySelector('.m90-mute-btn');
    const downBtn = widgetEl.querySelector('.m90-vol-down');
    const upBtn = widgetEl.querySelector('.m90-vol-up');

    const active = isPlaying && !isMuted && !fileMissing;
    const pct = Math.round(targetVol * 100);

    widgetEl.classList.toggle('is-playing', active);
    widgetEl.classList.toggle('is-muted', isMuted && !fileMissing);
    widgetEl.classList.toggle('is-missing', fileMissing);
    widgetEl.style.setProperty('--vol-pct', `${isMuted ? 0 : pct}%`);

    if (muteBtn) {
      const label = fileMissing
        ? 'Sem ficheiro de áudio'
        : (active ? `Silenciar (${pct}%)` : `Ligar som (${pct}%)`);
      muteBtn.setAttribute('aria-label', label);
      muteBtn.setAttribute('aria-pressed', active ? 'false' : 'true');
      muteBtn.title = label;
    }

    downBtn?.classList.toggle('is-limit', isMuted || pct <= 0);
    upBtn?.classList.toggle('is-limit', !isMuted && pct >= 100);
  }

  function disarmGestures() {
    if (!gestureArmed) return;
    gestureArmed = false;
    document.removeEventListener('pointerdown', onFirstGesture);
    document.removeEventListener('keydown', onFirstGesture);
  }

  function onFirstGesture(e) {
    if (e.target && e.target.closest && e.target.closest('#m90AnthemWidget')) return;
    if (isMuted || fileMissing) {
      disarmGestures();
      return;
    }
    disarmGestures();
    startPlayback(true);
  }

  function armGestures() {
    if (gestureArmed || isMuted || fileMissing) return;
    gestureArmed = true;
    document.addEventListener('pointerdown', onFirstGesture, { passive: true });
    document.addEventListener('keydown', onFirstGesture, { passive: true });
  }

  function startPlayback(fromGesture = false) {
    if (fileMissing || isMuted || targetVol <= 0 || playPending || !audio.paused) return;
    applyPendingRestore();
    const introStart = ['/','/index.html'].includes(location.pathname) && !restoredFromNav;
    if (audio.paused) audio.volume = (restoredFromNav || introStart) ? targetVol : 0;
    playPending = true;

    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        playPending = false;
        // m90PendingGuard
        if (isMuted || targetVol <= 0) { clearFade(); audio.volume = 0; audio.pause(); isPlaying = false; updateUI(); return; }
        isPlaying = true;
        disarmGestures();
        const fadeMs = introStart ? 0 : (restoredFromNav ? 180 : (fromGesture ? 700 : 1000));
        restoredFromNav = false;
        if (fadeMs <= 200) {
          clearFade();
          audio.volume = targetVol;
        } else {
          fadeTo(targetVol, fadeMs);
        }
        updateUI();
      }).catch(() => {
        playPending = false;
        isPlaying = false;
        armGestures();
        updateUI();
      });
    }
  }

  function stopPlayback() {
    disarmGestures();
    isPlaying = false;
    updateUI();
    fadeTo(0, 220, () => {
      if (isMuted || targetVol <= 0) {
        audio.pause();
        savePlaybackState();
      }
    });
  }

  function changeVolume(delta) {
    // m90MuteGuard
    if (isMuted && delta <= 0) { showVolPop(0); return; }
    if (fileMissing) {
      showMissingTip();
      return;
    }

    const base = isMuted && delta > 0 ? 0 : targetVol;
    const next = Math.max(0, Math.min(1, Math.round((base + delta) * 100) / 100));
    targetVol = next;
    localStorage.setItem(STORAGE_VOL, String(targetVol));

    const pct = Math.round(next * 100);
    if (next <= 0) {
      isMuted = true;
      localStorage.setItem(STORAGE_MUTED, '1');
      stopPlayback();
      showVolPop(0);
    } else {
      isMuted = false;
      localStorage.setItem(STORAGE_MUTED, '0');
      if (audio.paused) {
        startPlayback(true);
      } else {
        clearFade();
        audio.volume = targetVol;
        isPlaying = true;
        updateUI();
      }
      showVolPop(pct);
    }
  }

  function repositionOpenOverlays() {
    if (popEl?.classList.contains('is-visible')) positionVolPop(popEl);
    if (tipEl?.classList.contains('is-visible')) positionTip(tipEl);
  }

  audio.addEventListener('loadedmetadata', applyPendingRestore);
  audio.addEventListener('canplay', applyPendingRestore);

  audio.addEventListener('timeupdate', () => {
    const now = Date.now();
    if (now - lastSaveAt >= 400) {
      lastSaveAt = now;
      savePlaybackState();
    }
  });

  audio.addEventListener('ended', () => {
    if (!isMuted && !fileMissing && targetVol > 0) {
      audio.currentTime = 0;
      startPlayback(false);
    }
  });

  audio.addEventListener('error', () => {
    fileMissing = true;
    isPlaying = false;
    disarmGestures();
    clearFade();
    updateUI();
  });

  audio.addEventListener('pause', () => {
    if (isPlaying) {
      isPlaying = false;
      updateUI();
    }
    savePlaybackState();
  });

  audio.addEventListener('play', () => {
    if (!isMuted) {
      isPlaying = true;
      updateUI();
    }
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target?.closest?.('a[href]');
    if (!a) return;
    const targetAttr = (a.getAttribute('target') || '').toLowerCase();
    if (targetAttr && targetAttr !== '_self') return;
    if (a.hasAttribute('download')) return;

    const rawHref = (a.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

    let dest;
    try {
      dest = new URL(a.href, window.location.href);
    } catch (_) {
      return;
    }

    if (dest.origin === window.location.origin) {
      if (dest.pathname !== window.location.pathname || dest.search !== window.location.search) {
        try {
          sessionStorage.setItem(SESSION_INTERNAL, '1');
        } catch (_) {}
        savePlaybackState();
      }
    } else {
      clearSessionState();
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.defaultPrevented) return;
    const form = e.target;
    if (!form || !form.getAttribute) return;
    const targetAttr = (form.getAttribute('target') || '').toLowerCase();
    if (targetAttr && targetAttr !== '_self') return;
    try {
      const dest = new URL(form.action || window.location.href, window.location.href);
      if (dest.origin === window.location.origin) {
        sessionStorage.setItem(SESSION_INTERNAL, '1');
        savePlaybackState();
      }
    } catch (_) {}
  });

  window.addEventListener('pagehide', savePlaybackState);
  window.addEventListener('beforeunload', savePlaybackState);
  window.addEventListener('scroll', repositionOpenOverlays, { passive: true });
  window.addEventListener('resize', repositionOpenOverlays, { passive: true });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted && !isMuted && !fileMissing && targetVol > 0) {
      if (audio.paused) startPlayback(false);
      else updateUI();
    }
  });

  window.addEventListener('popstate', () => {
    if (widgetEl && (widgetEl.classList.contains('is-floating') || !widgetEl.isConnected)) {
      mountWidget(widgetEl);
    }
    if (!isMuted && !fileMissing && targetVol > 0 && audio.paused) {
      startPlayback(false);
    }
  });

  function init() {
    const wrap = buildWidget();
    ensurePopEl();
    ensureTipEl();
    mountWidget(wrap);

    const muteBtn = wrap.querySelector('.m90-mute-btn');
    const downBtn = wrap.querySelector('.m90-vol-down');
    const upBtn = wrap.querySelector('.m90-vol-up');

    muteBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerBurst(muteBtn);
      if (fileMissing) {
        showMissingTip();
        return;
      }
      if (isPlaying && !isMuted) {
        isMuted = true;
        localStorage.setItem(STORAGE_MUTED, '1');
        stopPlayback();
      } else {
        isMuted = false;
        localStorage.setItem(STORAGE_MUTED, '0');
        if (targetVol <= 0) {
          targetVol = DEFAULT_VOL;
          localStorage.setItem(STORAGE_VOL, String(targetVol));
        }
        startPlayback(true);
      }
    });

    downBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      changeVolume(-STEP_BTN);
    });

    upBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      changeVolume(STEP_BTN);
    });

    wrap.addEventListener('wheel', (e) => {
      e.preventDefault();
      changeVolume(e.deltaY < 0 ? STEP_WHEEL : -STEP_WHEEL);
    }, { passive: false });

    const obs = new MutationObserver(() => {
      if (wrap.classList.contains('is-floating') || !wrap.isConnected) {
        mountWidget(wrap);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });

    updateUI();
    if (!isMuted) {
      startPlayback(false);
    }
  }

  window.__m90AnthemSingleton = {
    resume: () => startPlayback(true),
    remount: () => {
      if (widgetEl) mountWidget(widgetEl);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

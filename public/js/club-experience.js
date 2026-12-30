/* =========================================================
   Minuto 90+3 — Modo Claro/Escuro + Experiência por Clube
   - Rato / partículas = cor principal da equipa (ex: Chelsea -> Azul)
   - Relâmpagos / brasas = cor secundária da equipa
   ========================================================= */
(() => {
  const THEME_KEY = 'minuto90_color_theme';

  // cursor = cor principal luminosa do rato | bolt = cor secundária dos relâmpagos
  const CLUB_THEMES = {
    'fc porto':           { primary: '#0052a5', cursor: '#1e7bff', secondary: '#ffffff', bolt: '#ffffff', accent: '#f5c518', onPrimary: '#ffffff' },
    'sl benfica':         { primary: '#e30613', cursor: '#ff1e2d', secondary: '#ffffff', bolt: '#ffffff', accent: '#d4af37', onPrimary: '#ffffff' },
    'sporting cp':        { primary: '#008057', cursor: '#00c47a', secondary: '#ffffff', bolt: '#ffffff', accent: '#d4af37', onPrimary: '#ffffff' },
    'santa clara':        { primary: '#d81920', cursor: '#ff2830', secondary: '#ffffff', bolt: '#ffffff', accent: '#fbbf24', onPrimary: '#ffffff' },
    'sc braga':           { primary: '#d91224', cursor: '#ff1f33', secondary: '#ffffff', bolt: '#ffffff', accent: '#f5c518', onPrimary: '#ffffff' },
    'gil vicente': { primary: '#d71920', cursor: '#ff3038', secondary: '#00569c', bolt: '#267bdb', accent: '#ffffff', onPrimary: '#ffffff' },
    'fc barcelona':       { primary: '#a50044', cursor: '#d9045a', secondary: '#004d98', bolt: '#1e88ff', accent: '#edbb00', onPrimary: '#ffffff' },
    'real madrid':        { primary: '#f5c518', cursor: '#ffffff', secondary: '#f5c518', bolt: '#f5c518', accent: '#00529f', onPrimary: '#0f172a' },
    'atletico de madrid': { primary: '#cb3524', cursor: '#ff3b28', secondary: '#272e61', bolt: '#3b6dff', accent: '#ffffff', onPrimary: '#ffffff' },
    'real betis':         { primary: '#0bb363', cursor: '#10d476', secondary: '#ffffff', bolt: '#ffffff', accent: '#d4af37', onPrimary: '#ffffff' },
    'sevilla':            { primary: '#d40026', cursor: '#ff173d', secondary: '#ffffff', bolt: '#ffffff', accent: '#d4af37', onPrimary: '#ffffff' },
    'athletic club':      { primary: '#ee2523', cursor: '#ff2e2c', secondary: '#ffffff', bolt: '#ffffff', accent: '#94a3b8', onPrimary: '#ffffff' },
    'arsenal':            { primary: '#ef0107', cursor: '#ff1a20', secondary: '#ffffff', bolt: '#ffffff', accent: '#c8a951', onPrimary: '#ffffff' },
    'manchester city':    { primary: '#6cabdd', cursor: '#6cabdd', secondary: '#ffffff', bolt: '#ffffff', accent: '#ffc659', onPrimary: '#0f172a' },
    'liverpool':          { primary: '#c8102e', cursor: '#ff1e42', secondary: '#00b2a9', bolt: '#00e0d4', accent: '#f6eb61', onPrimary: '#ffffff' },
    'chelsea':            { primary: '#034694', cursor: '#1b72ff', secondary: '#ffffff', bolt: '#ffffff', accent: '#dba111', onPrimary: '#ffffff' },
    'tottenham hotspur':  { primary: '#3b82f6', cursor: '#f8fafc', secondary: '#1e40af', bolt: '#3b82f6', accent: '#93c5fd', onPrimary: '#ffffff' },
    'manchester united':  { primary: '#da291c', cursor: '#ff2e1f', secondary: '#fbe122', bolt: '#fbe122', accent: '#f59e0b', onPrimary: '#ffffff' },
  'rio ave': { primary: '#008c45', cursor: '#18b964', secondary: '#ffffff', bolt: '#38d383', accent: '#f5f7fb', onPrimary: '#ffffff' },
  'alverca': { primary: '#1e5aa8', cursor: '#3b82f6', secondary: '#e30613', bolt: '#ef4444', accent: '#93c5fd', onPrimary: '#ffffff' },
  'estrela': { primary: '#16a34a', cursor: '#22c55e', secondary: '#dc2626', bolt: '#ef4444', accent: '#f5f7fb', onPrimary: '#0b0b0e' },
  'nacional': { primary: '#e5e7eb', cursor: '#f8fafc', secondary: '#18181b', bolt: '#d4d4d8', accent: '#9ca3af', onPrimary: '#0f172a' },
  'estoril': { primary: '#f5c518', cursor: '#ffd43b', secondary: '#1d4ed8', bolt: '#3b82f6', accent: '#fde047', onPrimary: '#0f172a' },
  'vitoria guimaraes': { primary: '#e5e7eb', cursor: '#f8fafc', secondary: '#18181b', bolt: '#d4af37', accent: '#d4af37', onPrimary: '#0f172a' },
  'famalicao': { primary: '#1d4ed8', cursor: '#3b82f6', secondary: '#f8fafc', bolt: '#93c5fd', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'casa pia': { primary: '#e5e7eb', cursor: '#f8fafc', secondary: '#1f2937', bolt: '#a1a1aa', accent: '#d4d4d8', onPrimary: '#0f172a' },
  'moreirense': { primary: '#15803d', cursor: '#22c55e', secondary: '#f8fafc', bolt: '#86efac', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'arouca': { primary: '#eab308', cursor: '#facc15', secondary: '#1d4ed8', bolt: '#3b82f6', accent: '#fde047', onPrimary: '#0f172a' },
  'academico viseu': { primary: '#d4af37', cursor: '#f5d061', secondary: '#18181b', bolt: '#f5d061', accent: '#f3f4f6', onPrimary: '#0f172a' },
  'maritimo': { primary: '#0f8a4b', cursor: '#16a34a', secondary: '#c8102e', bolt: '#ef4444', accent: '#f5f7fb', onPrimary: '#ffffff' },
  'alaves': { primary: '#0056a3', cursor: '#2563eb', secondary: '#f8fafc', bolt: '#93c5fd', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'levante': { primary: '#a50044', cursor: '#e11d48', secondary: '#1d4ed8', bolt: '#3b82f6', accent: '#f5c518', onPrimary: '#ffffff' },
  'rayo vallecano': { primary: '#dc2626', cursor: '#f87171', secondary: '#f8fafc', bolt: '#f8fafc', accent: '#fca5a5', onPrimary: '#ffffff' },
  'espanyol': { primary: '#007fc8', cursor: '#38bdf8', secondary: '#f8fafc', bolt: '#bae6fd', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'osasuna': { primary: '#b91c1c', cursor: '#ef4444', secondary: '#1e3a8a', bolt: '#3b82f6', accent: '#d4af37', onPrimary: '#ffffff' },
  'getafe': { primary: '#005999', cursor: '#2563eb', secondary: '#f8fafc', bolt: '#60a5fa', accent: '#f5f7fb', onPrimary: '#ffffff' },
  'valencia': { primary: '#f97316', cursor: '#fb923c', secondary: '#f8fafc', bolt: '#fdba74', accent: '#e5e7eb', onPrimary: '#0f172a' },
  'celta de vigo': { primary: '#7dd3fc', cursor: '#38bdf8', secondary: '#c8102e', bolt: '#bae6fd', accent: '#f5f7fb', onPrimary: '#0f172a' },
  'elche': { primary: '#15803d', cursor: '#22c55e', secondary: '#f8fafc', bolt: '#86efac', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'real sociedad': { primary: '#0067b1', cursor: '#0ea5e9', secondary: '#f8fafc', bolt: '#7dd3fc', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'villarreal': { primary: '#facc15', cursor: '#fde047', secondary: '#1e3a8a', bolt: '#fde047', accent: '#fef08a', onPrimary: '#0f172a' },
  'deportivo de la coruna': { primary: '#0054a6', cursor: '#3b82f6', secondary: '#f8fafc', bolt: '#93c5fd', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'racing de santander': { primary: '#008c45', cursor: '#22c55e', secondary: '#f8fafc', bolt: '#86efac', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'malaga': { primary: '#0ea5e9', cursor: '#38bdf8', secondary: '#f8fafc', bolt: '#bae6fd', accent: '#e5e7eb', onPrimary: '#0f172a' },
  'fulham': { primary: '#f8fafc', cursor: '#ffffff', secondary: '#dc2626', bolt: '#ef4444', accent: '#d4d4d8', onPrimary: '#0f172a' },
  'newcastle united': { primary: '#f8fafc', cursor: '#ffffff', secondary: '#3f3f46', bolt: '#e5e7eb', accent: '#38bdf8', onPrimary: '#0f172a' },
  'leeds united': { primary: '#f8fafc', cursor: '#ffffff', secondary: '#facc15', bolt: '#3b82f6', accent: '#facc15', onPrimary: '#0f172a' },
  'sunderland': { primary: '#dc2626', cursor: '#ef4444', secondary: '#f8fafc', bolt: '#f8fafc', accent: '#fca5a5', onPrimary: '#ffffff' },
  'aston villa': { primary: '#7a0f32', cursor: '#a81e4b', secondary: '#67b7e1', bolt: '#7dd3fc', accent: '#67b7e1', onPrimary: '#ffffff' },
  'brentford': { primary: '#d20000', cursor: '#ef4444', secondary: '#f8fafc', bolt: '#facc15', accent: '#f5f7fb', onPrimary: '#ffffff' },
  'nottingham forest': { primary: '#dd0000', cursor: '#ef4444', secondary: '#f8fafc', bolt: '#f8fafc', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'afc bournemouth': { primary: '#b50e12', cursor: '#e11d48', secondary: '#18181b', bolt: '#d4af37', accent: '#d4af37', onPrimary: '#ffffff' },
  'everton': { primary: '#003399', cursor: '#2563eb', secondary: '#f8fafc', bolt: '#93c5fd', accent: '#e5e7eb', onPrimary: '#ffffff' },
  'brighton & hove albion': { primary: '#0057b8', cursor: '#3b82f6', secondary: '#f8fafc', bolt: '#7dd3fc', accent: '#facc15', onPrimary: '#ffffff' },
  'brighton hove albion': { primary: '#0057b8', cursor: '#3b82f6', secondary: '#f8fafc', bolt: '#7dd3fc', accent: '#facc15', onPrimary: '#ffffff' },
  'crystal palace': { primary: '#1b458f', cursor: '#3b82f6', secondary: '#c4122e', bolt: '#ef4444', accent: '#60a5fa', onPrimary: '#ffffff' },
  'coventry city': { primary: '#56b4e9', cursor: '#38bdf8', secondary: '#f8fafc', bolt: '#bae6fd', accent: '#e5e7eb', onPrimary: '#0f172a' },
  'hull city': { primary: '#f59e0b', cursor: '#fbbf24', secondary: '#18181b', bolt: '#fbbf24', accent: '#fde68a', onPrimary: '#0f172a' },
  'ipswich town': { primary: '#0054a6', cursor: '#2563eb', secondary: '#f8fafc', bolt: '#93c5fd', accent: '#ef4444', onPrimary: '#ffffff' }
  };

  function normalizeName(str) {
    return (str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#ff1737').replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) || 255;
    const g = parseInt(clean.slice(2, 4), 16) || 23;
    const b = parseInt(clean.slice(4, 6), 16) || 55;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function findClubTheme(name) {
    const key = normalizeName(name);
    if (CLUB_THEMES[key]) return CLUB_THEMES[key];
    const match = Object.keys(CLUB_THEMES).find((k) => key.includes(k) || k.includes(key));
    return match
      ? CLUB_THEMES[match]
      : { primary: '#ff1737', cursor: '#ff1737', secondary: '#ffffff', bolt: '#ffffff', accent: '#ff6b80', onPrimary: '#ffffff' };
  }

  function applyColorTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const btn = document.getElementById('btnToggleTheme');
    if (btn) {
      btn.textContent = theme === 'light' ? '🌙 Escuro' : '☀️ Claro';
      btn.title = theme === 'light' ? 'Mudar para modo escuro' : 'Mudar para modo claro';
    }
  }

  function initThemeToggle() {
    const saved = localStorage.getItem(THEME_KEY) || 'dark';
    const nav = document.querySelector('.nav-actions');
    if (nav && !document.getElementById('btnToggleTheme')) {
      const btn = document.createElement('button');
      btn.id = 'btnToggleTheme';
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-theme';
      btn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
        applyColorTheme(cur === 'light' ? 'dark' : 'light');
      });
      const fxBtn = document.getElementById('btnToggleFx');
      if (fxBtn) nav.insertBefore(btn, fxBtn);
      else nav.prepend(btn);
    }
    applyColorTheme(saved);
  }

  let activeClubName = '';
  let introTimer = null;

  function ensureLayers() {
    let stage = document.getElementById('clubStageLayer');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'clubStageLayer';
      stage.setAttribute('aria-hidden', 'true');
      document.body.prepend(stage);
    }
    let intro = document.getElementById('clubIntroOverlay');
    if (!intro) {
      intro = document.createElement('div');
      intro.id = 'clubIntroOverlay';
      intro.addEventListener('click', hideIntro);
      document.body.appendChild(intro);
    }
    return { stage, intro };
  }

  function hideIntro() {
    const intro = document.getElementById('clubIntroOverlay');
    if (intro) intro.classList.remove('show');
    if (introTimer) {
      clearTimeout(introTimer);
      introTimer = null;
    }
  }

  function activateClubExperience(clubName, subtitle, logoSrc, shortText) {
    const theme = findClubTheme(clubName);
    const root = document.documentElement.style;
    root.setProperty('--club-primary', theme.primary);
    root.setProperty('--club-cursor', theme.cursor || theme.primary);
    root.setProperty('--club-secondary', theme.secondary);
    root.setProperty('--club-bolt', theme.bolt || theme.secondary);
    root.setProperty('--club-accent', theme.accent);
    root.setProperty('--club-on-primary', theme.onPrimary || '#ffffff');
    root.setProperty('--club-glow', hexToRgba(theme.cursor || theme.primary, 0.34));
    root.setProperty('--club-glow-2', hexToRgba(theme.accent, 0.24));
    root.setProperty('--club-border', hexToRgba(theme.cursor || theme.primary, 0.45));

    document.body.classList.add('club-theme-active');

    // Sincronizar motor FX: rato na cor principal + relâmpagos na cor secundária
    const fxPayload = {
      cursor: theme.cursor || theme.primary,
      bolt: theme.bolt || theme.secondary,
      boltGlow: theme.accent || theme.bolt || theme.secondary,
    };
    if (window.Minuto90FX) {
      window.Minuto90FX.setPalette(fxPayload);
    } else {
      window.__pendingClubFx = fxPayload;
    }

    const { stage, intro } = ensureLayers();

    const crestPositions = [
      { top: '12%', left: '4%',  size: 76, dur: '11s', delay: '0s' },
      { top: '24%', left: '88%', size: 88, dur: '13s', delay: '-3s' },
      { top: '62%', left: '6%',  size: 92, dur: '14s', delay: '-5s' },
      { top: '76%', left: '84%', size: 72, dur: '10s', delay: '-2s' },
      { top: '44%', left: '92%', size: 60, dur: '12s', delay: '-7s' }
    ];

    const crestsHtml = crestPositions
      .map((p) => {
        if (logoSrc) {
          return `<img src="${logoSrc}" alt="" class="club-float-crest" style="top:${p.top};left:${p.left};width:${p.size}px;height:${p.size}px;--dur:${p.dur};--delay:${p.delay};object-fit:contain;" />`;
        }
        return `<div class="club-float-crest" style="top:${p.top};left:${p.left};font-size:2.4rem;font-weight:900;color:var(--club-primary);--dur:${p.dur};--delay:${p.delay};">${shortText || '⚽'}</div>`;
      })
      .join('');

    const ballsConfig = [
      { dir: 'ltr', top: '16%', size: '38px', dur: '7.5s', delay: '0.2s' },
      { dir: 'rtl', top: '34%', size: '46px', dur: '9.2s', delay: '1.8s' },
      { dir: 'ltr', top: '68%', size: '42px', dur: '8.4s', delay: '3.6s' },
      { dir: 'rtl', top: '84%', size: '34px', dur: '6.8s', delay: '5.1s' }
    ];

    const ballsHtml = ballsConfig
      .map(
        (b) =>
          `<div class="club-flying-ball ${b.dir}" style="top:${b.top};--ball-size:${b.size};--dur:${b.dur};--delay:${b.delay};">⚽</div>`
      )
      .join('');

    stage.innerHTML = `<div class="club-ambient-glow"></div>${crestsHtml}${ballsHtml}`;

    if (activeClubName !== clubName) {
      activeClubName = clubName;

      // Dispara logo um relâmpago com a cor secundária da equipa ao entrar
      if (window.Minuto90FX) {
        window.Minuto90FX.triggerBolt();
      }

      const crestInner = logoSrc
        ? `<img src="${logoSrc}" alt="${clubName}" class="intro-crest-img" />`
        : `<span class="intro-crest-fallback">${shortText || '⚽'}</span>`;

      intro.innerHTML = `
        <div class="intro-shockwave"></div>
        <div class="intro-shockwave wave-2"></div>
        <div class="intro-burst-ball from-left" style="top:28%;">⚽</div>
        <div class="intro-burst-ball from-right" style="top:68%;animation-delay:0.12s;">⚽</div>
        <div class="intro-burst-ball from-left" style="top:76%;animation-delay:0.22s;">⚽</div>
        <div class="intro-card">
          <div class="intro-crest-wrap">${crestInner}</div>
          <div class="intro-club-name">${clubName}</div>
          <div class="intro-club-sub">${subtitle || 'Ficha Oficial do Clube'}</div>
        </div>
      `;

      intro.classList.remove('show');
      void intro.offsetWidth;
      intro.classList.add('show');

      if (introTimer) clearTimeout(introTimer);
      introTimer = setTimeout(hideIntro, 1350);
    }
  }

  function clearClubExperience() {
    if (!document.body.classList.contains('club-theme-active')) return;
    document.body.classList.remove('club-theme-active');
    activeClubName = '';
    hideIntro();
    const stage = document.getElementById('clubStageLayer');
    if (stage) stage.innerHTML = '';
    if (window.Minuto90FX) {
      window.Minuto90FX.resetPalette();
    }
  }

  function syncClubDetailObserver() {
    const detailSec = document.getElementById('clubDetailSection');
    if (!detailSec) return;

    const inspect = () => {
      const visible = detailSec.style.display !== 'none';
      if (!visible) {
        clearClubExperience();
        return;
      }
      const header = detailSec.querySelector('.club-detail-header');
      if (!header) return;
      const nameEl = header.querySelector('h2');
      const subEl = header.querySelector('.club-subtitle');
      const imgEl = header.querySelector('img.club-logo-img');
      const badgeEl = header.querySelector('.club-badge');
      const clubName = nameEl ? nameEl.textContent.trim() : '';
      if (!clubName) return;

      activateClubExperience(
        clubName,
        subEl ? subEl.textContent.trim() : '',
        imgEl ? imgEl.getAttribute('src') : '',
        badgeEl ? badgeEl.textContent.trim() : ''
      );
    };

    const obs = new MutationObserver(inspect);
    obs.observe(detailSec, {
      attributes: true,
      attributeFilter: ['style'],
      childList: true,
      subtree: true
    });
    inspect();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    syncClubDetailObserver();
  });
})();


/* ----- Minuto 90+3: Efeito 3D subtil nos emblemas sem tapar infos ----- */
(() => {
  if (window.__m90Crest3DInit) return;
  window.__m90Crest3DInit = true;

  function tuneAmbientCrests() {
    const crests = document.querySelectorAll('.club-float-crest');
    crests.forEach((el, idx) => {
      const stage = el.parentElement;
      if (stage && stage !== document.body) {
        stage.style.zIndex = '0';
        stage.style.pointerEvents = 'none';
      }
      const leftRaw = el.style.left || '';
      if (leftRaw.endsWith('%')) {
        const pct = parseFloat(leftRaw);
        if (Number.isFinite(pct)) {
          if (pct >= 28 && pct <= 72) {
            el.classList.add('m90-crest-center');
          } else {
            el.classList.remove('m90-crest-center');
          }
          el.style.setProperty('--m90-ry', (pct < 50 ? 15 : -15) + 'deg');
          el.style.setProperty('--m90-rx', (idx % 2 === 0 ? 5 : -5) + 'deg');
        }
      }
    });
  }

  function scheduleTune() {
    setTimeout(tuneAmbientCrests, 60);
    setTimeout(tuneAmbientCrests, 260);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      scheduleTune();
      new MutationObserver(scheduleTune).observe(document.body, {
        attributes: true,
        attributeFilter: ['class'],
      });
    });
  } else {
    scheduleTune();
    new MutationObserver(scheduleTune).observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }

  // Tilt 3D suave ao passar o rato no emblema principal do clube
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch) {
    document.addEventListener('pointermove', (ev) => {
      const crest = ev.target && ev.target.closest ? ev.target.closest('.club-detail-header .club-logo-img.lg') : null;
      if (!crest) return;
      const r = crest.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const px = (ev.clientX - r.left) / r.width - 0.5;
      const py = (ev.clientY - r.top) / r.height - 0.5;
      const ry = (px * 22).toFixed(2);
      const rx = (-py * 18).toFixed(2);
      crest.classList.add('m90-crest-tilting');
      crest.style.transform = 'perspective(760px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateZ(16px) scale(1.05)';
    }, { passive: true });

    document.addEventListener('pointerout', (ev) => {
      const crest = ev.target && ev.target.closest ? ev.target.closest('.club-detail-header .club-logo-img.lg') : null;
      if (!crest) return;
      if (ev.relatedTarget && crest.contains(ev.relatedTarget)) return;
      crest.classList.remove('m90-crest-tilting');
      crest.style.transform = '';
    }, { passive: true });
  }
})();

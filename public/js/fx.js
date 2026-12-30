/* =========================================================
   Minuto 90+3 — Motor de Efeitos Futuristas (Dinâmico por Clube)
   - Cursor + rasto + faíscas: cor principal do clube
   - Relâmpagos + flash + brasas: cor secundária do clube
   ========================================================= */
(() => {
  const STORAGE_KEY = 'minuto90_fx_enabled';
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  let fxEnabled = localStorage.getItem(STORAGE_KEY) !== '0' && !prefersReduced;

  function hexToRgb(hex, fallback = { r: 255, g: 23, b: 55 }) {
    if (!hex || typeof hex !== 'string') return fallback;
    let c = hex.trim().replace('#', '');
    if (c.length === 3) c = c.split('').map((ch) => ch + ch).join('');
    if (c.length !== 6) return fallback;
    const num = parseInt(c, 16);
    if (Number.isNaN(num)) return fallback;
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbStr(rgb, alpha) {
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
  }

  function mixWhite(rgb, amount) {
    return {
      r: Math.round(rgb.r + (255 - rgb.r) * amount),
      g: Math.round(rgb.g + (255 - rgb.g) * amount),
      b: Math.round(rgb.b + (255 - rgb.b) * amount),
    };
  }

  function luminance(rgb) {
    return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
  }

  const DEFAULT_PALETTE = {
    cursorHex: '#ff1737',
    boltHex: '#ff1737',
    boltGlowHex: '#ffffff',
  };

  let palette = buildPalette(DEFAULT_PALETTE);

  function buildPalette({ cursorHex, boltHex, boltGlowHex }) {
    const cursorRgb = hexToRgb(cursorHex, { r: 255, g: 23, b: 55 });
    const boltRgb = hexToRgb(boltHex, { r: 255, g: 23, b: 55 });
    const boltGlowRgb = hexToRgb(boltGlowHex || boltHex, boltRgb);
    return {
      cursorHex: cursorHex || '#ff1737',
      cursorRgb,
      cursorHotRgb: mixWhite(cursorRgb, 0.72),
      boltHex: boltHex || '#ff1737',
      boltRgb,
      boltGlowHex: boltGlowHex || boltHex || '#ffffff',
      boltGlowRgb,
      boltCoreRgb: mixWhite(boltRgb, 0.82),
    };
  }

  function getActiveBoltColors() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    // Se o relâmpago for branco puro em modo claro, usa a cor de brilho para manter contraste
    if (isLight && luminance(palette.boltRgb) > 220) {
      return {
        outerRgb: palette.boltGlowRgb,
        outerHex: palette.boltGlowHex,
        coreRgb: mixWhite(palette.boltGlowRgb, 0.55),
        coreHex: palette.boltGlowHex,
      };
    }
    return {
      outerRgb: palette.boltRgb,
      outerHex: palette.boltHex,
      coreRgb: palette.boltCoreRgb,
      coreHex: palette.boltGlowHex,
    };
  }

  // Criar canvases de fundo (raios/brasas) e frente (partículas do rato)
  const bgCanvas = document.createElement('canvas');
  bgCanvas.id = 'fx-lightning-canvas';
  bgCanvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(bgCanvas);
  const bgCtx = bgCanvas.getContext('2d');

  const fgCanvas = document.createElement('canvas');
  fgCanvas.id = 'fx-cursor-canvas';
  fgCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fgCanvas);
  const fgCtx = fgCanvas.getContext('2d');

  let cursorDot = null;
  let cursorRing = null;
  if (hasFinePointer) {
    cursorRing = document.createElement('div');
    cursorRing.className = 'neon-cursor-ring';
    cursorRing.setAttribute('aria-hidden', 'true');

    cursorDot = document.createElement('div');
    cursorDot.className = 'neon-cursor-dot';
    cursorDot.setAttribute('aria-hidden', 'true');

    document.body.appendChild(cursorRing);
    document.body.appendChild(cursorDot);
  }

  function syncCursorVisuals() {
    if (!cursorDot || !cursorRing) return;
    const hex = palette.cursorHex;
    const rgb = palette.cursorRgb;
    cursorDot.style.background = `radial-gradient(circle, #ffffff 15%, ${hex} 68%, ${hex} 100%)`;
    cursorDot.style.boxShadow = `0 0 8px #ffffff, 0 0 18px ${hex}, 0 0 30px ${hex}`;
    cursorRing.style.borderColor = rgbStr(rgb, 0.9);
    cursorRing.style.boxShadow = `0 0 14px ${rgbStr(rgb, 0.7)}, inset 0 0 10px ${rgbStr(rgb, 0.28)}`;
  }

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const c of [bgCanvas, fgCanvas]) {
      c.width = Math.floor(width * dpr);
      c.height = Math.floor(height * dpr);
      c.style.width = width + 'px';
      c.style.height = height + 'px';
    }
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const mouse = {
    x: -999,
    y: -999,
    rx: -999,
    ry: -999,
    visible: false,
    down: false,
    hoverInteractive: false,
    lastSpawnX: -999,
    lastSpawnY: -999,
  };

  const particles = [];
  const clickBolts = [];
  const bgBolts = [];
  const embers = [];

  const MAX_PARTICLES = 150;
  const MAX_EMBERS = 32;

  function initEmbers() {
    embers.length = 0;
    for (let i = 0; i < MAX_EMBERS; i++) {
      embers.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.8 + 0.6,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(Math.random() * 0.45 + 0.15),
        alpha: Math.random() * 0.5 + 0.15,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
  initEmbers();

  function buildBoltSegments(x1, y1, x2, y2, displace, depth, out, branchChance) {
    if (depth <= 0) {
      out.push({ x1, y1, x2, y2 });
      return;
    }
    const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
    const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace;

    buildBoltSegments(x1, y1, mx, my, displace * 0.54, depth - 1, out, branchChance);
    buildBoltSegments(mx, my, x2, y2, displace * 0.54, depth - 1, out, branchChance);

    if (depth >= 2 && Math.random() < branchChance) {
      const angle = Math.atan2(y2 - y1, x2 - x1) + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.55);
      const len = Math.hypot(x2 - x1, y2 - y1) * (0.32 + Math.random() * 0.25);
      const bx = mx + Math.cos(angle) * len;
      const by = my + Math.sin(angle) * len;
      buildBoltSegments(mx, my, bx, by, displace * 0.36, depth - 2, out, branchChance * 0.45);
    }
  }

  let flashAlpha = 0;

  function spawnBackgroundLightning() {
    const fromTop = Math.random() < 0.68;
    let x1, y1, x2, y2;

    if (fromTop) {
      const side = Math.random();
      if (side < 0.42) {
        x1 = width * (0.04 + Math.random() * 0.22);
      } else if (side < 0.84) {
        x1 = width * (0.74 + Math.random() * 0.22);
      } else {
        x1 = width * (0.28 + Math.random() * 0.44);
      }
      y1 = -10;
      x2 = x1 + (Math.random() - 0.5) * 260;
      y2 = height * (0.38 + Math.random() * 0.48);
    } else {
      const leftEdge = Math.random() < 0.5;
      x1 = leftEdge ? -10 : width + 10;
      y1 = height * (0.1 + Math.random() * 0.55);
      x2 = leftEdge ? width * (0.18 + Math.random() * 0.22) : width * (0.6 + Math.random() * 0.22);
      y2 = y1 + (Math.random() - 0.5) * 260;
    }

    const segments = [];
    buildBoltSegments(x1, y1, x2, y2, 95, 5, segments, 0.34);

    bgBolts.push({
      segments,
      life: 1,
      decay: 0.032 + Math.random() * 0.022,
      lineWidth: 1.5 + Math.random() * 1.1,
    });

    flashAlpha = Math.min(0.11, flashAlpha + 0.075);
  }

  function spawnClickSparks(x, y) {
    for (let i = 0; i < 16; i++) {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
      const speed = 1.8 + Math.random() * 4.4;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 2.6 + 1.4,
        life: 1,
        decay: 0.03 + Math.random() * 0.025,
        hot: Math.random() < 0.38,
      });
    }

    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * Math.PI * 2;
      const len = 36 + Math.random() * 48;
      const segs = [];
      buildBoltSegments(x, y, x + Math.cos(angle) * len, y + Math.sin(angle) * len, 22, 3, segs, 0.2);
      clickBolts.push({
        segments: segs,
        life: 1,
        decay: 0.085,
        lineWidth: 1.4,
      });
    }
  }

  function spawnCursorParticles(x, y, vx, vy) {
    if (particles.length > MAX_PARTICLES) {
      particles.splice(0, particles.length - MAX_PARTICLES);
    }
    const speed = Math.hypot(vx, vy);
    const count = Math.min(4, Math.max(1, Math.floor(speed / 7)));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        vx: -vx * 0.08 + (Math.random() - 0.5) * 1.4,
        vy: -vy * 0.08 + (Math.random() - 0.5) * 1.4 - 0.25,
        size: Math.random() * 2.5 + 1.1,
        life: 1,
        decay: 0.028 + Math.random() * 0.025,
        hot: Math.random() < 0.28,
      });
    }
  }

  function drawBoltList(ctx, list, glowBlur, colors) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.life -= b.decay;
      if (b.life <= 0) {
        list.splice(i, 1);
        continue;
      }

      const flicker = 0.72 + Math.random() * 0.28;
      const alpha = Math.max(0, Math.min(1, b.life * flicker));

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      for (const s of b.segments) {
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
      }
      ctx.strokeStyle = rgbStr(colors.outerRgb, alpha * 0.68);
      ctx.lineWidth = b.lineWidth * 3.4;
      ctx.shadowColor = colors.outerHex;
      ctx.shadowBlur = glowBlur;
      ctx.stroke();

      ctx.strokeStyle = (!document.body || !document.body.classList.contains('club-theme-active')) ? ('rgba(255,255,255,' + (alpha * 0.96) + ')') : rgbStr(colors.coreRgb, alpha * 0.96);
      ctx.lineWidth = b.lineWidth * 0.9;
      ctx.shadowColor = (!document.body || !document.body.classList.contains('club-theme-active')) ? '#ff2a48' : colors.coreHex;
      ctx.shadowBlur = glowBlur * 0.5;
      ctx.stroke();

      ctx.restore();
    }
  }

  const INTERACTIVE_SELECTOR = 'a, button, select, input, textarea, .club-card, .match-row, .club-link, .tab, .pos-pill';

  if (hasFinePointer) {
    window.addEventListener('mousemove', (e) => {
      const prevX = mouse.x < 0 ? e.clientX : mouse.x;
      const prevY = mouse.y < 0 ? e.clientY : mouse.y;
      mouse.x = e.clientX;
      mouse.y = e.clientY;

      if (!mouse.visible) {
        mouse.rx = mouse.x;
        mouse.ry = mouse.y;
        mouse.visible = true;
        if (fxEnabled) {
          document.documentElement.classList.add('neon-cursor-active');
        }
      }

      const target = e.target;
      mouse.hoverInteractive = !!(target && target.closest && target.closest(INTERACTIVE_SELECTOR));

      if (fxEnabled) {
        const dist = Math.hypot(mouse.x - mouse.lastSpawnX, mouse.y - mouse.lastSpawnY);
        if (dist >= 5) {
          spawnCursorParticles(mouse.x, mouse.y, mouse.x - prevX, mouse.y - prevY);
          mouse.lastSpawnX = mouse.x;
          mouse.lastSpawnY = mouse.y;
        }
      }
    }, { passive: true });

    window.addEventListener('mousedown', (e) => {
      mouse.down = true;
      if (fxEnabled) {
        spawnClickSparks(e.clientX, e.clientY);
      }
    }, { passive: true });

    window.addEventListener('mouseup', () => {
      mouse.down = false;
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      mouse.visible = false;
      if (cursorDot) cursorDot.style.opacity = '0';
      if (cursorRing) cursorRing.style.opacity = '0';
    });
  }

  let nextBoltAt = performance.now() + 900;

  function applyFxState() {
    const btn = document.getElementById('btnToggleFx');
    if (btn) {
      btn.textContent = fxEnabled ? '⚡ FX: ON' : '⚡ FX: OFF';
      btn.classList.toggle('fx-active', fxEnabled);
    }
    if (!fxEnabled) {
      document.documentElement.classList.remove('neon-cursor-active');
      if (cursorDot) cursorDot.style.opacity = '0';
      if (cursorRing) cursorRing.style.opacity = '0';
      bgCtx.clearRect(0, 0, width, height);
      fgCtx.clearRect(0, 0, width, height);
      particles.length = 0;
      bgBolts.length = 0;
      clickBolts.length = 0;
    } else if (hasFinePointer && mouse.visible) {
      document.documentElement.classList.add('neon-cursor-active');
    }
  }

  const toggleBtn = document.getElementById('btnToggleFx');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      fxEnabled = !fxEnabled;
      localStorage.setItem(STORAGE_KEY, fxEnabled ? '1' : '0');
      applyFxState();
      if (fxEnabled) spawnBackgroundLightning();
    });
  }

  // API pública para o club-experience.js trocar cores em tempo real
  window.Minuto90FX = {
    setPalette({ cursor, bolt, boltGlow }) {
      palette = buildPalette({
        cursorHex: cursor || DEFAULT_PALETTE.cursorHex,
        boltHex: bolt || DEFAULT_PALETTE.boltHex,
        boltGlowHex: boltGlow || bolt || DEFAULT_PALETTE.boltGlowHex,
      });
      syncCursorVisuals();
    },
    resetPalette() {
      palette = buildPalette(DEFAULT_PALETTE);
      syncCursorVisuals();
    },
    triggerBolt() {
      if (fxEnabled && !document.hidden) {
        spawnBackgroundLightning();
      }
    },
  };

  if (window.__pendingClubFx) {
    window.Minuto90FX.setPalette(window.__pendingClubFx);
    window.__pendingClubFx = null;
  } else {
    syncCursorVisuals();
  }
  applyFxState();

  function tick(now) {
    requestAnimationFrame(tick);
    if (!fxEnabled || document.hidden) return;

    const boltColors = getActiveBoltColors();

    // 1) Fundo: brasas + flash + relâmpagos (COR SECUNDÁRIA DA EQUIPA)
    bgCtx.clearRect(0, 0, width, height);

    if (flashAlpha > 0.003) {
      bgCtx.fillStyle = rgbStr(boltColors.outerRgb, flashAlpha);
      bgCtx.fillRect(0, 0, width, height);
      flashAlpha *= 0.86;
    }

    for (const em of embers) {
      em.x += em.vx + Math.sin(now * 0.001 + em.phase) * 0.14;
      em.y += em.vy;
      if (em.y < -10) {
        em.y = height + 10;
        em.x = Math.random() * width;
      }
      if (em.x < -10) em.x = width + 10;
      if (em.x > width + 10) em.x = -10;

      const pulse = 0.65 + 0.35 * Math.sin(now * 0.003 + em.phase);
      bgCtx.beginPath();
      bgCtx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
      bgCtx.fillStyle = rgbStr(boltColors.outerRgb, em.alpha * pulse);
      bgCtx.fill();
    }

    if (now >= nextBoltAt) {
      spawnBackgroundLightning();
      if (Math.random() < 0.28) {
        setTimeout(() => {
          if (fxEnabled && !document.hidden) spawnBackgroundLightning();
        }, 120 + Math.random() * 140);
      }
      nextBoltAt = now + 2400 + Math.random() * 3200;
    }

    drawBoltList(bgCtx, bgBolts, 22, boltColors);

    // 2) Frente: partículas do rato + mini-raios de clique (COR PRINCIPAL DA EQUIPA)
    fgCtx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= p.decay;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      const radius = Math.max(0.4, p.size * p.life);
      fgCtx.save();
      fgCtx.beginPath();
      fgCtx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      if (p.hot) {
        fgCtx.fillStyle = rgbStr(palette.cursorHotRgb, p.life);
        fgCtx.shadowColor = palette.cursorHex;
        fgCtx.shadowBlur = 12;
      } else {
        fgCtx.fillStyle = rgbStr(palette.cursorRgb, p.life * 0.92);
        fgCtx.shadowColor = palette.cursorHex;
        fgCtx.shadowBlur = 14;
      }
      fgCtx.fill();
      fgCtx.restore();
    }

    drawBoltList(fgCtx, clickBolts, 14, {
      outerRgb: palette.cursorRgb,
      outerHex: palette.cursorHex,
      coreRgb: palette.cursorHotRgb,
      coreHex: palette.cursorHex,
    });

    // 3) Posicionamento suave do cursor
    if (hasFinePointer && cursorDot && cursorRing && mouse.visible) {
      mouse.rx += (mouse.x - mouse.rx) * 0.22;
      mouse.ry += (mouse.y - mouse.ry) * 0.22;

      cursorDot.style.opacity = '1';
      cursorRing.style.opacity = '1';
      cursorDot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0) translate(-50%, -50%) scale(${mouse.down ? 0.72 : 1})`;

      const ringScale = mouse.down ? 0.78 : mouse.hoverInteractive ? 1.48 : 1;
      cursorRing.style.transform = `translate3d(${mouse.rx}px, ${mouse.ry}px, 0) translate(-50%, -50%) scale(${ringScale})`;
      cursorRing.classList.toggle('is-hover', mouse.hoverInteractive);
      cursorRing.classList.toggle('is-down', mouse.down);
    }
  }

  requestAnimationFrame(tick);
})();

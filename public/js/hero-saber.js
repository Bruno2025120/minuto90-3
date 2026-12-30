
let __m90Hc = { ts: 0, p: '206, 210, 218', m: '238, 236, 230', c: '255, 255, 255' };
function __m90HexTrip(hex, fb) {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return fb;
  const h = m[1].length === 3 ? m[1].split('').map((x) => x + x).join('') : m[1];
  const n = parseInt(h, 16);
  return ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255);
}
function __m90HeroPalette() {
  const now = performance.now();
  if (now - __m90Hc.ts < 150) return __m90Hc;
  if (document.body && document.body.classList.contains('club-theme-active')) {
    const cs = getComputedStyle(document.documentElement);
    const prim = cs.getPropertyValue('--club-cursor').trim() || cs.getPropertyValue('--club-primary').trim();
    const acc = cs.getPropertyValue('--club-accent').trim() || cs.getPropertyValue('--club-bolt').trim() || '#ffffff';
    __m90Hc = { ts: now, p: __m90HexTrip(prim, '206, 210, 218'), m: __m90HexTrip(acc, '238, 236, 230'), c: '255, 255, 255' };
  } else {
    __m90Hc = { ts: now, p: '206, 210, 218', m: '238, 236, 230', c: '255, 255, 255' };
  }
  return __m90Hc;
}
﻿/* =========================================================
   Minuto 90+3 — Borda Soft Saber Wave (1 feixe suave)
   - Sem jitter, sem faíscas agressivas, brilho confortável
   ========================================================= */
(() => {
  const FX_KEY = 'minuto90_fx_enabled';

  function initHeroBorderSaber() {
    const hero = document.querySelector('.hero-banner');
    if (!hero || hero.querySelector('.hero-saber-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'hero-saber-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let radius = 16;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      const rect = hero.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      const cs = getComputedStyle(hero);
      radius = Math.max(0, parseFloat(cs.borderTopLeftRadius) || 16);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(hero);
    }

    function getRectMetrics(pad) {
      const x = pad;
      const y = pad;
      const bw = Math.max(2, w - pad * 2);
      const bh = Math.max(2, h - pad * 2);
      const r = Math.min(Math.max(0, radius - pad * 0.6), bw / 2, bh / 2);

      const topL = bw - 2 * r;
      const rightL = bh - 2 * r;
      const botL = bw - 2 * r;
      const leftL = bh - 2 * r;
      const arcL = (Math.PI / 2) * r;
      const total = topL + rightL + botL + leftL + 4 * arcL;

      function sample(dist) {
        let d = ((dist % total) + total) % total;

        if (d <= topL) return { x: x + r + d, y };
        d -= topL;

        if (d <= arcL && r > 0) {
          const a = -Math.PI / 2 + (d / arcL) * (Math.PI / 2);
          return { x: x + bw - r + Math.cos(a) * r, y: y + r + Math.sin(a) * r };
        }
        d -= arcL;

        if (d <= rightL) return { x: x + bw, y: y + r + d };
        d -= rightL;

        if (d <= arcL && r > 0) {
          const a = (d / arcL) * (Math.PI / 2);
          return { x: x + bw - r + Math.cos(a) * r, y: y + bh - r + Math.sin(a) * r };
        }
        d -= arcL;

        if (d <= botL) return { x: x + bw - r - d, y: y + bh };
        d -= botL;

        if (d <= arcL && r > 0) {
          const a = Math.PI / 2 + (d / arcL) * (Math.PI / 2);
          return { x: x + r + Math.cos(a) * r, y: y + bh - r + Math.sin(a) * r };
        }
        d -= arcL;

        if (d <= leftL) return { x, y: y + bh - r - d };
        d -= leftL;

        const a = Math.PI + (arcL > 0 ? (d / arcL) * (Math.PI / 2) : 0);
        return { x: x + r + Math.cos(a) * r, y: y + r + Math.sin(a) * r };
      }

      return { total, sample };
    }

    const LOOP_MS = 6800; // Volta calma e contínua à volta do retângulo

    function drawSoftSaber(metrics, headDist, waveLen, now) {
      const steps = 72;
      const pts = [];

      for (let i = 0; i <= steps; i++) {
        const t = i / steps; // 0 = fim da cauda, 1 = ponta
        const dist = headDist - (1 - t) * waveLen;
        pts.push(metrics.sample(dist));
      }

      // Respiração quase impercetível para dar vida sem incomodar
      const breathe = 0.88 + 0.12 * Math.sin(now * 0.0022);
      const chunks = 24;
      const perChunk = steps / chunks;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let c = 0; c < chunks; c++) {
        const i0 = Math.floor(c * perChunk);
        const i1 = Math.min(steps, Math.ceil((c + 1) * perChunk));
        const tMid = (i0 + i1) / (2 * steps);

        // Cauda longa e suave + ponta ligeiramente arredondada (sem corte brusco)
        const tailFade = Math.pow(tMid, 2.1);
        const tipSoft = tMid > 0.92 ? 1 - ((tMid - 0.92) / 0.08) * 0.35 : 1;
        const alpha = tailFade * tipSoft * breathe;

        // 1) Aura externa difusa (soft neon)
        ctx.beginPath();
        ctx.moveTo(pts[i0].x, pts[i0].y);
        for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = `rgba(${__m90HeroPalette().p}, ${alpha * 0.28})`;
        ctx.lineWidth = 4 + alpha * 4.5;
        ctx.shadowColor = `rgba(${__m90HeroPalette().p}, 0.72)`;
        ctx.shadowBlur = 16;
        ctx.stroke();

        // 2) Corpo principal do saber suave
        ctx.beginPath();
        ctx.moveTo(pts[i0].x, pts[i0].y);
        for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = `rgba(${__m90HeroPalette().m}, ${alpha * 0.62})`;
        ctx.lineWidth = 1.4 + alpha * 1.4;
        ctx.shadowColor = `rgba(${__m90HeroPalette().m}, 0.68)`;
        ctx.shadowBlur = 8;
        ctx.stroke();

        // 3) Núcleo acetinado rosa-claro (sem branco agressivo)
        ctx.beginPath();
        ctx.moveTo(pts[i0].x, pts[i0].y);
        for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.strokeStyle = `rgba(${__m90HeroPalette().c}, ${alpha * 0.78})`;
        ctx.lineWidth = 0.6 + alpha * 0.65;
        ctx.shadowBlur = 3;
        ctx.stroke();
      }

      ctx.restore();
    }

    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden) return;

      const fxOn = localStorage.getItem(FX_KEY) !== '0';
      ctx.clearRect(0, 0, w, h);
      if (!fxOn) return;

      const metrics = getRectMetrics(1.5);
      const progress = ((now % LOOP_MS) / LOOP_MS) * metrics.total;
      const waveLen = Math.min(520, metrics.total * 0.30);

      // Apenas 1 onda suave a deslizar pelo retângulo
      drawSoftSaber(metrics, progress, waveLen, now);
    }

    requestAnimationFrame(tick);
  }

  document.addEventListener('DOMContentLoaded', initHeroBorderSaber);
})();

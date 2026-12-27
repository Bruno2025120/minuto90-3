// MINUTO90_FLAGS_LOCAL_V1
function nationalityText(code) {
  code=String(code||'').trim().toUpperCase();
  const special={ENG:'Inglaterra',SCO:'Escócia',WAL:'País de Gales',NIR:'Irlanda do Norte'};
  if(special[code]) return special[code];
  if(!/^[A-Z]{2}$/.test(code)) return '';
  try {return new Intl.DisplayNames(['pt-PT'],{type:'region'}).of(code)||code;} catch(_){return code;}
}
function nationalityFlagHtml(code) {
  code=String(code||'').trim().toUpperCase();
  if(!["AO","AR","AU","BA","BE","BF","BR","CA","CH","CI","CL","CM","CO","CV","CZ","DE","DK","DO","DZ","EC","EG","ENG","ES","FR","GB","GE","GH","GR","GW","HR","HU","IE","IT","JP","KR","LU","MA","ML","MX","MZ","NG","NIR","NL","NO","PL","PT","RS","SCO","SE","SI","SK","SN","TN","TR","UA","US","UY","UZ","WAL"].includes(code)) return '';
  return '<img src="/uploads/nationality-flags/'+code.toLowerCase()+'.png" alt="" aria-hidden="true" style="display:inline-block;width:20px;height:15px;object-fit:contain;vertical-align:middle;margin-left:5px;flex-shrink:0">';
}

/* =========================================================
   Minuto 90+3 — Avatares Instagram + Palco Broadcast Premium
   - Normalização automática do tamanho real das fotos (.png)
   - Alinha todos pela mesma linha da cabeça e sem cortes em baixo
   - Oculta automaticamente campos sem valor ("Dados em falta")
   ========================================================= */
(() => {
  let latestClub = null;
  let modalPlayers = [];
  let modalIndex = -1;
  let resizeTimer = null;

  // Cache das medidas da silhueta visível de cada foto
  const metricsCache = new Map();

  const origFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const res = await origFetch(...args);
    try {
      const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      if (/\/api\/teams\/[^/?#]+$/.test(url) && res.ok) {
        const clone = res.clone();
        clone.json().then((data) => {
          if (data && Array.isArray(data.players)) {
            latestClub = data;
            setTimeout(enhanceClubView, 30);
          }
        }).catch(() => {});
      }
    } catch (_) {}
    return res;
  };

  function hasRealValue(val) {
    if (val === null || val === undefined) return false;
    const s = String(val).trim();
    if (!s) return false;
    return !/^(dados\s+em\s+falta|n\/d|nd|n\/a|desconhecido|sem\s+dados|-+|—)$/i.test(s);
  }

  function getInitials(name) {
    const parts = (name || '?').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function toFaceUrl(photoUrl) {
    if (!photoUrl) return '';
    return photoUrl.replace(/\.png(\?.*)?$/i, '-face.png?v=3');
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Analisa o canal alfa para encontrar o corpo real (ignora margens transparentes)
  function measureImageBounds(img) {
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    if (!natW || !natH) return null;

    const maxDim = 180;
    const ratio = Math.min(1, maxDim / Math.max(natW, natH));
    const cw = Math.max(1, Math.round(natW * ratio));
    const ch = Math.max(1, Math.round(natH * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, cw, ch);
    const { data } = ctx.getImageData(0, 0, cw, ch);

    const alphaThreshold = 32;
    const rowMinPixels = Math.max(2, Math.round(cw * 0.015));

    const rowCounts = new Int32Array(ch);
    const rowLefts = new Int32Array(ch);
    const rowRights = new Int32Array(ch);
    const colCounts = new Int32Array(cw);

    let totalOpaque = 0;

    for (let y = 0; y < ch; y++) {
      let count = 0;
      let firstX = -1;
      let lastX = -1;
      const rowOffset = y * cw * 4;
      for (let x = 0; x < cw; x++) {
        if (data[rowOffset + x * 4 + 3] > alphaThreshold) {
          count++;
          colCounts[x]++;
          if (firstX === -1) firstX = x;
          lastX = x;
        }
      }
      rowCounts[y] = count;
      rowLefts[y] = firstX;
      rowRights[y] = lastX;
      totalOpaque += count;
    }

    if (totalOpaque < cw * ch * 0.015) return null;

    let minY = -1;
    let maxY = -1;
    for (let y = 0; y < ch; y++) {
      if (rowCounts[y] >= rowMinPixels) {
        if (minY === -1) minY = y;
        maxY = y;
      }
    }
    if (minY === -1 || maxY <= minY) return null;

    let minX = -1;
    let maxX = -1;
    const colMinPixels = Math.max(2, Math.round(ch * 0.015));
    for (let x = 0; x < cw; x++) {
      if (colCounts[x] >= colMinPixels) {
        if (minX === -1) minX = x;
        maxX = x;
      }
    }
    if (minX === -1 || maxX <= minX) {
      minX = 0;
      maxX = cw - 1;
    }

    const visH = maxY - minY + 1;

    // Largura dos ombros/tronco (percentil 90 para ignorar pontas soltas)
    const spans = [];
    for (let y = minY; y <= maxY; y++) {
      if (rowCounts[y] >= rowMinPixels && rowRights[y] >= rowLefts[y]) {
        spans.push(rowRights[y] - rowLefts[y] + 1);
      }
    }
    spans.sort((a, b) => a - b);
    const bodySpanPx = spans.length
      ? spans[Math.min(spans.length - 1, Math.floor(spans.length * 0.9))]
      : (maxX - minX + 1);

    // Centro horizontal da cabeça (topo 18% da silhueta)
    const headEndY = Math.min(maxY, minY + Math.max(4, Math.round(visH * 0.18)));
    let headSumX = 0;
    let headCount = 0;
    for (let y = minY; y <= headEndY; y++) {
      const rowOffset = y * cw * 4;
      for (let x = 0; x < cw; x++) {
        if (data[rowOffset + x * 4 + 3] > alphaThreshold) {
          headSumX += x;
          headCount++;
        }
      }
    }
    const headCX = headCount > 0 ? (headSumX / headCount) / cw : ((minX + maxX) / 2) / cw;

    return {
      minX: minX / cw,
      maxX: (maxX + 1) / cw,
      minY: minY / ch,
      maxY: (maxY + 1) / ch,
      visWFrac: Math.max(0.05, bodySpanPx / cw),
      visHFrac: Math.max(0.05, visH / ch),
      headCX,
      opaqueRatio: totalOpaque / (cw * ch),
    };
  }

  // Aplica dimensões exatas para igualar todos os jogadores no palco
  function applyNormLayout(wrapper, img, stage, metrics) {
    if (!wrapper || !img || !stage) return;

    const isMobile = window.innerWidth <= 720;
    const stageW = stage.clientWidth || (isMobile ? Math.min(360, window.innerWidth - 40) : 370);
    const stageH = stage.clientHeight || (isMobile ? 315 : 468);
    const natW = img.naturalWidth || 512;
    const natH = img.naturalHeight || 512;

    // Fallback seguro caso seja foto retangular sem transparência
    if (!metrics || metrics.opaqueRatio > 0.95) {
      const fit = Math.max(stageW / natW, stageH / natH);
      const w = natW * fit;
      const h = natH * fit;
      wrapper.style.width = `${w.toFixed(1)}px`;
      wrapper.style.height = `${h.toFixed(1)}px`;
      wrapper.style.left = `${((stageW - w) / 2).toFixed(1)}px`;
      wrapper.style.top = `${Math.min(0, stageH - h).toFixed(1)}px`;
      wrapper.style.opacity = '1';
      return;
    }

    const fitScale = Math.min(stageW / natW, stageH / natH);
    const baseW = natW * fitScale;
    const baseH = natH * fitScale;

    const visW = Math.max(10, metrics.visWFrac * baseW);
    const visH = Math.max(10, metrics.visHFrac * baseH);

    // Todos com a cabeça na mesma linha + margem extra escondida em baixo
    const topTarget = Math.round(stageH * (isMobile ? 0.12 : 0.125));
    const bottomBleed = isMobile ? 24 : 28;
    const desiredVisH = stageH - topTarget + bottomBleed;

    let scale = desiredVisH / visH;

    // Se a foto estiver mais afastada (cintura / corpo inteiro), amplia suavemente
    // para a cabeça e os ombros ficarem parecidos com os planos mais próximos
    const visAspect = visW / visH;
    const targetAspect = 0.76;
    if (visAspect < targetAspect) {
      const boost = Math.min(1.62, Math.sqrt(targetAspect / Math.max(0.24, visAspect)));
      const maxWidthScale = (stageW * 0.94) / visW;
      if (maxWidthScale > scale) {
        scale = Math.min(scale * boost, maxWidthScale);
      }
    }

    scale = Math.max(0.85, Math.min(2.35, scale));

    // Garante que a base nunca fica curta dentro do palco
    const minNoCutScale = (stageH - topTarget + (isMobile ? 16 : 20)) / visH;
    if (scale < minNoCutScale && minNoCutScale <= 2.6) {
      scale = minNoCutScale;
    }

    const finalW = baseW * scale;
    const finalH = baseH * scale;
    const boxTop = topTarget - (metrics.minY * finalH);

    // Centra pela cabeça com limite suave para não desviar demasiado o tronco
    const visCenterXInBox = ((metrics.minX + metrics.maxX) / 2) * finalW;
    const headXInBox = metrics.headCX * finalW;
    const maxOffset = stageW * 0.12;
    const clampedHeadX = visCenterXInBox + Math.max(-maxOffset, Math.min(maxOffset, headXInBox - visCenterXInBox));
    const boxLeft = (stageW / 2) - clampedHeadX;

    wrapper.style.width = `${finalW.toFixed(1)}px`;
    wrapper.style.height = `${finalH.toFixed(1)}px`;
    wrapper.style.left = `${boxLeft.toFixed(1)}px`;
    wrapper.style.top = `${boxTop.toFixed(1)}px`;
    wrapper.style.opacity = '1';
  }

  function normalizeHeroPhoto(wrapper, img, stage, cacheKey) {
    if (!wrapper || !img || !stage) return;

    const run = () => {
      let metrics = metricsCache.get(cacheKey);
      if (metrics === undefined) {
        try {
          metrics = measureImageBounds(img);
        } catch (_) {
          metrics = null;
        }
        metricsCache.set(cacheKey, metrics);
      }
      applyNormLayout(wrapper, img, stage, metrics);
    };

    if (img.complete && img.naturalWidth > 0) {
      run();
    } else {
      img.addEventListener('load', run, { once: true });
    }
  }

  function ensureModal() {
    let modal = document.getElementById('playerSpotlightModal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'playerSpotlightModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    const dialog = document.createElement('div');
    dialog.className = 'ps-dialog';

    const inner = document.createElement('div');
    inner.className = 'ps-dialog-inner';
    dialog.appendChild(inner);
    modal.appendChild(dialog);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.body.appendChild(modal);

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('open')) return;
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowRight' && modalPlayers.length > 1) stepModal(1);
      if (e.key === 'ArrowLeft' && modalPlayers.length > 1) stepModal(-1);
    });

    window.addEventListener('resize', () => {
      if (!modal.classList.contains('open')) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const stage = modal.querySelector('.ps-stage');
        const wrapper = modal.querySelector('.ps-photo-norm');
        const img = wrapper?.querySelector('.ps-hero-photo');
        if (stage && wrapper && img && img.complete && img.naturalWidth > 0) {
          const key = img.dataset.cacheKey || img.getAttribute('src') || '';
          applyNormLayout(wrapper, img, stage, metricsCache.get(key) ?? null);
        }
      }, 90);
    });

    return modal;
  }

  function closeModal() {
    const modal = document.getElementById('playerSpotlightModal');
    if (!modal) return;
    modal.classList.remove('open');
  }

  function stepModal(delta) {
    if (!modalPlayers.length) return;
    modalIndex = (modalIndex + delta + modalPlayers.length) % modalPlayers.length;
    renderPlayerModal(modalPlayers[modalIndex], false, delta > 0 ? 'next' : 'prev');
  }

  function renderPlayerModal(person, isCoach = false, direction = 'open') {
    const modal = ensureModal();
    let inner = modal.querySelector('.ps-dialog-inner');
    if (!inner) {
      inner = document.createElement('div');
      inner.className = 'ps-dialog-inner';
      modal.querySelector('.ps-dialog')?.appendChild(inner);
    }

    const clubName = latestClub?.name || '';
    const clubLogo = latestClub?.logoUrl || '';
    const dirClass = direction === 'next' ? 'dir-next' : (direction === 'prev' ? 'dir-prev' : 'dir-open');
    const hasPhoto = Boolean(person.photoUrl);

    const photoHtml = hasPhoto
      ? `<div class="ps-photo-norm"><img src="${esc(person.photoUrl)}" data-cache-key="${esc(person.photoUrl)}" alt="${esc(person.name)}" class="ps-hero-photo" /></div>`
      : `<div class="ps-hero-fallback">${esc(getInitials(person.name))}</div>`;

    const bgNum = !isCoach && hasRealValue(person.number) && String(person.number).trim() !== '0'
      ? `#${person.number}`
      : (isCoach ? 'COACH' : '');
    const mainPos = isCoach ? 'Treinador Principal' : (hasRealValue(person.position) ? person.position : 'Jogador');
    const subPos = !isCoach && hasRealValue(person.detailedPosition) ? person.detailedPosition : '';

    // Monta apenas os campos que realmente têm dados (sem "Dados em falta")
    const statItems = [];
    if (nationalityText(person.nationality)) statItems.push({label:"Nacionalidade",value:nationalityText(person.nationality),nationalityCode:person.nationality});

    if (hasRealValue(person.age)) {
      const ageNum = Number(person.age);
      if (!Number.isFinite(ageNum) || ageNum > 0) {
        const ageTxt = /\banos?\b/i.test(String(person.age)) ? String(person.age) : `${person.age} anos`;
        statItems.push({ label: 'Idade', value: ageTxt });
      }
    }

    if (hasRealValue(person.height)) {
      const heightNum = Number(person.height);
      if (!Number.isFinite(heightNum) || heightNum > 0) {
        const heightTxt = /\b(cm|m)\b/i.test(String(person.height)) ? String(person.height) : `${person.height} cm`;
        statItems.push({ label: 'Altura', value: heightTxt });
      }
    }

    if (hasRealValue(person.marketValue)) {
      statItems.push({ label: 'Valor de Mercado', value: String(person.marketValue) });
    }

    if (isCoach) {
      if (hasRealValue(clubName)) {
        statItems.push({ label: 'Clube', value: clubName });
      }
    }

    const statsHtml = statItems.length
      ? `
        <div class="ps-stats" data-count="${statItems.length}">
          ${statItems.map((item) => `
            <div class="ps-stat">
              <span>${esc(item.label)}</span>
              <strong>${esc(item.value)}${item.nationalityCode ? nationalityFlagHtml(item.nationalityCode) : ''}</strong>
            </div>
          `).join('')}
        </div>
      `
      : '';

    const navHtml = !isCoach && modalPlayers.length > 1
      ? `
        <div class="ps-nav">
          <button type="button" class="ps-nav-btn" id="psPrevBtn">← Anterior</button>
          <span class="ps-counter">${modalIndex + 1} / ${modalPlayers.length}</span>
          <button type="button" class="ps-nav-btn" id="psNextBtn">Seguinte →</button>
        </div>
      `
      : '';

    const infoCompactClass = (!statsHtml && !navHtml) ? ' ps-info-compact' : '';

    inner.innerHTML = `
      <div class="ps-sheen" aria-hidden="true"></div>
      <button type="button" class="ps-close" id="psCloseBtn" aria-label="Fechar">✕</button>
      <div class="ps-grid">
        <div class="ps-stage">
          <div class="ps-stage-grid" aria-hidden="true"></div>
          <div class="ps-beam ps-beam-a" aria-hidden="true"></div>
          <div class="ps-beam ps-beam-b" aria-hidden="true"></div>
          <div class="ps-aura" aria-hidden="true"></div>
          <div class="ps-orbit-ring" aria-hidden="true"></div>
          <div class="ps-orbit-ring-2" aria-hidden="true"></div>
          <div class="ps-particles" aria-hidden="true">
            <span></span><span></span><span></span><span></span><span></span>
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          ${bgNum ? `<div class="ps-bg-number" aria-hidden="true">${esc(bgNum)}</div>` : ''}
          ${clubLogo ? `<div class="ps-bg-crest-wrap" aria-hidden="true"><img src="${esc(clubLogo)}" alt="" class="ps-bg-crest" /></div>` : ''}
          <div class="ps-photo-enter ${dirClass}${hasPhoto ? '' : ' is-fallback'}">
            ${photoHtml}
          </div>
          <div class="ps-floor-fade" aria-hidden="true"></div>
          <div class="ps-floor-line" aria-hidden="true"></div>
        </div>

        <div class="ps-info ${dirClass}${infoCompactClass}">
          <div class="ps-head-block">
            <div class="ps-club-line">
              ${clubLogo ? `<img src="${esc(clubLogo)}" alt="" />` : ''}
              <span>${esc(clubName)}</span>
            </div>
            <h2 class="ps-name">${esc(person.name)}</h2>
            <div class="ps-name-bar" aria-hidden="true"></div>
            <div class="ps-badges">
              <span class="ps-badge">${esc(mainPos)}</span>
              ${subPos ? `<span class="ps-badge outline">${esc(subPos)}</span>` : ''}
            </div>
          </div>

          <div class="ps-stat-scroll">${statsHtml}</div>
          ${navHtml}
        </div>
      </div>
    `;

    const stage = inner.querySelector('.ps-stage');
    const wrapper = inner.querySelector('.ps-photo-norm');
    const heroImg = inner.querySelector('.ps-hero-photo');
    if (heroImg && wrapper && stage) {
      heroImg.addEventListener('error', () => {
        const fb = document.createElement('div');
        fb.className = 'ps-hero-fallback';
        fb.textContent = getInitials(person.name);
        wrapper.parentElement?.classList.add('is-fallback');
        wrapper.replaceWith(fb);
      }, { once: true });

      normalizeHeroPhoto(wrapper, heroImg, stage, person.photoUrl);
    }

    inner.querySelector('#psCloseBtn')?.addEventListener('click', closeModal);
    inner.querySelector('#psPrevBtn')?.addEventListener('click', () => stepModal(-1));
    inner.querySelector('#psNextBtn')?.addEventListener('click', () => stepModal(1));

    if (direction === 'open') {
      requestAnimationFrame(() => modal.classList.add('open'));
    }
  }

  function createAvatarEl(person, isCoach = false) {
    const ring = document.createElement('div');
    ring.className = isCoach ? 'ig-avatar-ring coach-ring' : 'ig-avatar-ring';
    const inner = document.createElement('div');
    inner.className = 'ig-avatar-inner';

    if (person.photoUrl) {
      const img = document.createElement('img');
      img.className = 'ig-avatar-img';
      img.alt = person.name || '';
      // m90AvatarFix2: register failure handler before assigning src.
      img.loading = isCoach ? 'eager' : 'lazy';
      img.decoding = 'async';
      const full = person.photoUrl;
      const face = toFaceUrl(full);
      const retry = new URL(full, location.href);
      retry.searchParams.set('m90retry', String(Date.now()));
      const candidates = [...new Set([face, full, retry.href])];
      let attempt = 0;
      img.onerror = () => {
        attempt++;
        if (attempt < candidates.length) {
          img.src = candidates[attempt];
        } else {
          img.onerror = null;
          inner.innerHTML = `<span class="ig-avatar-initials">${esc(getInitials(person.name))}</span>`;
        }
      };
      img.src = candidates[0];
      inner.appendChild(img);
    } else {
      inner.innerHTML = `<span class="ig-avatar-initials">${esc(getInitials(person.name))}</span>`;
    }

    ring.appendChild(inner);
    return ring;
  }

  function cleanEmptyFields(detailSec) {
    detailSec.querySelectorAll('table').forEach((table) => {
      const ths = Array.from(table.querySelectorAll('thead th'));
      const rows = Array.from(table.querySelectorAll('tbody tr'));
      if (!ths.length || !rows.length) return;

      for (let colIdx = 1; colIdx < ths.length; colIdx++) {
        const colCells = rows
          .filter((tr) => tr.children.length === ths.length)
          .map((tr) => tr.children[colIdx]);

        if (!colCells.length) continue;

        const hasAny = colCells.some((td) => hasRealValue(td.textContent));
        const shouldHide = !hasAny;

        if (ths[colIdx].classList.contains('col-empty-hidden') !== shouldHide) {
          ths[colIdx].classList.toggle('col-empty-hidden', shouldHide);
        }

        colCells.forEach((td) => {
          if (td.classList.contains('col-empty-hidden') !== shouldHide) {
            td.classList.toggle('col-empty-hidden', shouldHide);
          }

          if (!shouldHide && !hasRealValue(td.textContent) && td.dataset.m90Dash !== '1') {
            td.dataset.m90Dash = '1';
            td.innerHTML = '<span class="cell-empty-dash">—</span>';
          }
        });
      }
    });

    detailSec.querySelectorAll('.club-header-stats .stat-pill').forEach((pill) => {
      if (pill.classList.contains('club-trophy-pill') || pill.classList.contains('club-value-pill')) return;
      const strong = pill.querySelector('strong');
      if (strong) {
        const empty = !hasRealValue(strong.textContent);
        if (pill.classList.contains('m90-empty-hidden') !== empty) {
          pill.classList.toggle('m90-empty-hidden', empty);
        }
      }
    });

    const missingLineRe = /^(idade|altura|valor(\s+de\s+mercado)?|nacionalidade|contrato|p[eé]|peso|sal[aá]rio)\s*:\s*(dados\s+em\s+falta|n\/d|nd|n\/a|desconhecido|sem\s+dados|-+|—)\s*$/i;
    detailSec.querySelectorAll('.coach-body p, .coach-body li, .coach-body span, .coach-body div').forEach((el) => {
      if (el.closest('.ig-avatar-ring')) return;
      if (el.children.length > 1) return;
      if (el.children.length === 1 && !el.querySelector('.missing-data')) return;
      const txt = el.textContent.trim();
      if (missingLineRe.test(txt) || /^dados\s+em\s+falta$/i.test(txt)) {
        if (!el.classList.contains('m90-empty-hidden')) {
          el.classList.add('m90-empty-hidden');
        }
      }
    });
  }

  function enhanceClubView() {
    const detailSec = document.getElementById('clubDetailSection');
    if (!detailSec || detailSec.style.display === 'none') return;

    if (latestClub) {
      const coachBody = detailSec.querySelector('.coach-body');
      if (coachBody && !coachBody.dataset.igEnhanced && latestClub.coach?.name) {
        coachBody.dataset.igEnhanced = '1';
        const oldPhoto = coachBody.querySelector('.person-photo');
        if (oldPhoto) oldPhoto.remove();
        const coachAvatar = createAvatarEl(latestClub.coach, true);
        coachAvatar.title = `Ver mais sobre ${latestClub.coach.name}`;
        coachAvatar.addEventListener('click', () => {
          modalPlayers = [];
          modalIndex = -1;
          renderPlayerModal(latestClub.coach, true, 'open');
        });
        coachBody.prepend(coachAvatar);
      }

      const playersByName = new Map(
        (latestClub.players || []).map((p) => [(p.name || '').trim().toLowerCase(), p])
      );

      const rows = detailSec.querySelectorAll('tbody tr');

      rows.forEach((tr) => {
        if (tr.dataset.igEnhanced) return;
        const cell = tr.querySelector('.player-name-cell');
        if (!cell) return;
        const strong = cell.querySelector('strong');
        if (!strong) return;

        const nameKey = strong.textContent.trim().toLowerCase();
        const player = playersByName.get(nameKey);
        if (!player) return;

        tr.dataset.igEnhanced = '1';
        tr.dataset.playerKey = nameKey;
        tr.classList.add('player-row-clickable');
        tr.title = `Ver mais sobre ${player.name}`;

        cell.innerHTML = '';
        cell.appendChild(createAvatarEl(player, false));

        const meta = document.createElement('div');
        meta.className = 'player-name-meta';

        const top = document.createElement('div');
        top.className = 'player-name-top';
        if (hasRealValue(player.number) && String(player.number).trim() !== '0') {
          const chip = document.createElement('span');
          chip.className = 'player-shirt-chip';
          chip.textContent = `#${player.number}`;
          top.appendChild(chip);
        }
        const nameStrong = document.createElement('strong');
        nameStrong.textContent = player.name;
        top.appendChild(nameStrong);

        const hint = document.createElement('span');
        hint.className = 'player-open-hint';
        hint.textContent = 'Ver mais ↗';
        top.appendChild(hint);

        meta.appendChild(top);

        if (hasRealValue(player.detailedPosition)) {
          const sub = document.createElement('span');
          sub.className = 'player-subpos-label';
          sub.textContent = player.detailedPosition;
          meta.appendChild(sub);
        }

        if (nationalityText(player.nationality)) { const nat = document.createElement("span"); nat.className = "player-subpos-label"; nat.textContent = nationalityText(player.nationality); nat.insertAdjacentHTML("beforeend", nationalityFlagHtml(player.nationality)); meta.appendChild(nat); }
        cell.appendChild(meta);

        tr.addEventListener('click', () => {
          tr.classList.remove('is-opening');
          void tr.offsetWidth;
          tr.classList.add('is-opening');
          setTimeout(() => tr.classList.remove('is-opening'), 360);

          const currentRows = Array.from(detailSec.querySelectorAll('tbody tr.player-row-clickable'));
          modalPlayers = currentRows
            .map((row) => playersByName.get(row.dataset.playerKey))
            .filter(Boolean);
          modalIndex = Math.max(
            0,
            modalPlayers.findIndex((p) => (p.name || '').trim().toLowerCase() === nameKey)
          );
          renderPlayerModal(player, false, 'open');
        });
      });
    }

    cleanEmptyFields(detailSec);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const detailSec = document.getElementById('clubDetailSection');
    if (!detailSec) return;
    const obs = new MutationObserver(() => enhanceClubView());
    obs.observe(detailSec, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  });
})();

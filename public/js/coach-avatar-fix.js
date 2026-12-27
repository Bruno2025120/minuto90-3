/* =========================================================
   Minuto 90+3 — Correção dos Ícones Pequenos dos Treinadores
   - Faz correspondência estritamente pelo NOME do treinador
   - Prioridade:
       1) Foto carregada na ficha grande (Treinador Principal)
       2) Ficheiros completos encontrados em public/ (FILE_MAP)
       3) Campos principais de imagem nas respostas JSON do site
   - Não altera treinadores que já estejam com a foto correta
   ========================================================= */
(() => {
  if (window.__m90CoachAvatarFixV1) return;
  window.__m90CoachAvatarFixV1 = true;

  const FILE_MAP = {"mauricio pochettino":"/uploads/coaches/manchester-united/mauricio-pochettino.png","enzo maresca":"/uploads/coaches/manchester-city/enzo-maresca.png","xabi alonso":"/uploads/coaches/chelsea/xabi-alonso.png","diego simeone":"/uploads/coaches/atletico-madrid/diego-simeone.png","mikel arteta":"/uploads/coaches/arsenal/mikel-arteta.png","roberto de zerbi":"/uploads/coaches/tottenham/roberto-de-zerbi.png","manuel pellegrini":"/uploads/coaches/real-betis/manuel-pellegrini.png","andoni iraola":"/uploads/coaches/liverpool/andoni-iraola.png"};
  const STORAGE_KEY = 'm90_coach_photo_map_v1';
  const FIXED_ATTR = 'data-m90-coach-fixed';
  const ORIG_ATTR = 'data-m90-coach-orig';
  const APPLIED_SRC_ATTR = 'data-m90-coach-applied-src';
  const APPLIED_NAME_ATTR = 'data-m90-coach-applied-name';

  const BAD_IMG_RE = /(?:\/leagues?\/|crest|logo|emblem|shield|badge|flag|placeholder|default[-_]?avatar|no[-_]?photo)/i;
  const SMALL_VARIANT_RE = /(?:^|[-_/\s])(face|avatar|small|mini|thumb|thumbnail|icon|sm|xs|old|bak)(?:[-_.\s?]|$)/i;
  const NON_NAME_RE = /^(?:treinador(?:\s+principal)?|dados\s+t[ée]cnicos(?:\s+do\s+treinador(?:\s+principal)?)?|coach|head\s+coach|manager|nome|name|idade|age|altura|height|peso|weight|clube|club|equipa|team|nacionalidade|pa[íi]s|valor(?:\s+de\s+mercado)?|market\s*value|contrato|est[áa]dio|sem\s+dados|n\/?a|—|-)$/i;

  const modalMap = loadStorageMap();
  const apiMap = {};
  const failedUrls = new Set();

  let timer = null;
  let isApplying = false;

  function loadStorageMap() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveStorageMap() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(modalMap));
    } catch (_) {}
  }

  function normName(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function isUsableUrl(url) {
    if (!url || typeof url !== 'string') return false;
    const u = url.trim();
    if (!u || /^data:image\/svg/i.test(u)) return false;
    if (failedUrls.has(u)) return false;
    if (BAD_IMG_RE.test(u)) return false;
    return /^(?:https?:\/\/|\/|data:image\/)/i.test(u);
  }

  function samePath(a, b) {
    if (!a || !b) return false;
    try {
      const ua = new URL(a, window.location.origin);
      const ub = new URL(b, window.location.origin);
      return ua.origin === ub.origin && ua.pathname === ub.pathname;
    } catch (_) {
      return a === b;
    }
  }

  function isValidCoachName(raw) {
    const t = String(raw || '').replace(/\s+/g, ' ').trim();
    if (t.length < 3 || t.length > 52) return false;
    if (/\d/.test(t)) return false;
    if (NON_NAME_RE.test(t)) return false;
    if (!/[a-záàâãéêíóôõúç]/i.test(t)) return false;
    if (/\b(?:anos?|cm|kg|eur|milh[õo]es?)\b/i.test(t)) return false;
    return true;
  }

  function lookupInMap(name, map) {
    const key = normName(name);
    if (!key) return null;

    if (map[key] && isUsableUrl(map[key])) return map[key];

    const tokens = key.split(' ').filter(Boolean);
    if (tokens.length === 0) return null;
    const sorted = [...tokens].sort().join(' ');
    const entries = Object.entries(map).filter(([, v]) => isUsableUrl(v));

    // Mesmas palavras noutra ordem (ex.: pochettino mauricio)
    for (const [k, v] of entries) {
      const kt = k.split(' ').filter(Boolean);
      if (kt.length === tokens.length && [...kt].sort().join(' ') === sorted) {
        return v;
      }
    }

    // Subconjunto único (ex.: "mauricio pochettino" vs "mauricio roberto pochettino")
    if (tokens.length >= 2) {
      const subsetHits = entries.filter(([k]) => {
        const kt = k.split(' ').filter(Boolean);
        if (kt.length < 2) return false;
        const setA = new Set(tokens);
        const setB = new Set(kt);
        return tokens.every((t) => setB.has(t)) || kt.every((t) => setA.has(t));
      });
      if (subsetHits.length === 1) return subsetHits[0][1];

      // Inicial + apelido (ex.: "m. pochettino" -> "mauricio pochettino")
      if (tokens[0].length === 1) {
        const last = tokens[tokens.length - 1];
        const initHits = entries.filter(([k]) => {
          const kt = k.split(' ').filter(Boolean);
          return kt.length >= 2 && kt[0][0] === tokens[0] && kt[kt.length - 1] === last;
        });
        if (initHits.length === 1) return initHits[0][1];
      }
    }

    // Apenas apelido único (>= 5 letras, para evitar colisões tipo silva/costa)
    const lastToken = tokens[tokens.length - 1];
    if (lastToken && lastToken.length >= 5) {
      const lastHits = entries.filter(([k]) => {
        const kt = k.split(' ').filter(Boolean);
        return kt[kt.length - 1] === lastToken || (kt.length === 1 && kt[0] === lastToken);
      });
      if (lastHits.length === 1) return lastHits[0][1];
    }

    return null;
  }

  function resolveBestPhoto(coachName) {
    return (
      lookupInMap(coachName, modalMap) ||
      lookupInMap(coachName, FILE_MAP) ||
      lookupInMap(coachName, apiMap) ||
      null
    );
  }

  function extractLabeledValue(container, labelRe) {
    const els = container.querySelectorAll('div, span, p, dt, th, label, small, strong');
    for (const el of els) {
      if (el.children.length > 0) continue;
      const t = String(el.textContent || '').trim();
      if (!labelRe.test(t)) continue;

      const next = el.nextElementSibling;
      if (next && next.textContent) {
        const v = String(next.textContent).replace(/\s+/g, ' ').trim();
        if (v) return v;
      }

      const parent = el.parentElement;
      if (parent && parent.children.length === 2) {
        const other = parent.children[0] === el ? parent.children[1] : parent.children[0];
        const v = String(other?.textContent || '').replace(/\s+/g, ' ').trim();
        if (v) return v;
      }
    }
    return '';
  }

  // 1) Lê respostas JSON (sem alterar nem atrasar) para recolher foto principal por nome
  function scoreImgKeyAndUrl(keyName, url) {
    if (!isUsableUrl(url)) return -999;
    let score = 0;
    const k = String(keyName || '').toLowerCase();
    if (/(logo|crest|emblem|flag|badge|shield|clublogo|teamlogo)/i.test(k)) return -999;
    if (/(spotlight|large|big|full|portrait|card|cutout|headshot)/i.test(k)) score += 6;
    if (/(photo|foto|image|img|pic|picture)/i.test(k)) score += 4;
    if (/(face|avatar|icon|thumb|thumbnail|small|mini)/i.test(k)) score -= 5;
    if (SMALL_VARIANT_RE.test(url)) score -= 5;
    if (/\.(png|jpg|jpeg|webp)(\?|$)/i.test(url)) score += 2;
    return score;
  }

  function inspectCoachObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
    const name = obj.name || obj.nome || obj.fullName || obj.nomeCompleto || '';
    if (!isValidCoachName(name)) return;

    let bestUrl = null;
    let bestScore = -1;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v !== 'string') continue;
      if (!/^(?:https?:\/\/|\/)/i.test(v)) continue;
      if (!/(?:photo|foto|img|image|pic|picture|portrait|avatar|face|headshot|spotlight|large|big|card|cutout)/i.test(k)) continue;
      const sc = scoreImgKeyAndUrl(k, v);
      if (sc > bestScore) {
        bestScore = sc;
        bestUrl = v.trim();
      }
    }

    if (bestUrl && bestScore > 0) {
      const key = normName(name);
      if (key) {
        const prev = apiMap[key];
        if (!prev || (SMALL_VARIANT_RE.test(prev) && !SMALL_VARIANT_RE.test(bestUrl))) {
          apiMap[key] = bestUrl;
        }
      }
    }
  }

  function walkJsonForCoaches(data, depth = 0, seen = null) {
    if (!data || typeof data !== 'object' || depth > 7) return;
    const visited = seen || new Set();
    if (visited.has(data)) return;
    visited.add(data);

    if (Array.isArray(data)) {
      for (const item of data.slice(0, 120)) {
        walkJsonForCoaches(item, depth + 1, visited);
      }
      return;
    }

    const role = String(data.role || data.position || data.cargo || data.title || data.job || '');
    if (/(?:treinador|coach|manager)/i.test(role)) {
      inspectCoachObject(data);
    }

    for (const [k, v] of Object.entries(data)) {
      if (!v || typeof v !== 'object') continue;
      if (/^(?:coach|treinador|manager|headcoach|head_coach)$/i.test(k)) {
        inspectCoachObject(v);
      } else if (/^(?:coaches|treinadores|managers|staff)$/i.test(k) && Array.isArray(v)) {
        for (const c of v) inspectCoachObject(c);
      } else {
        walkJsonForCoaches(v, depth + 1, visited);
      }
    }
  }

  if (typeof window.fetch === 'function' && !window.__m90CoachFetchWrapped) {
    window.__m90CoachFetchWrapped = true;
    const origFetch = window.fetch;
    window.fetch = function () {
      const promise = origFetch.apply(this, arguments);
      promise.then((res) => {
        try {
          const ct = res?.headers?.get?.('content-type') || '';
          if (res?.ok && /json/i.test(ct)) {
            res.clone().json().then((data) => {
              walkJsonForCoaches(data);
              schedule(40);
            }).catch(() => {});
          }
        } catch (_) {}
      }).catch(() => {});
      return promise;
    };
  }

  // 2) Captura a foto CORRETA sempre que a ficha grande (Treinador Principal) estiver aberta
  function isCoachLogoImg(img) {
    if (!img || img.classList.contains('m90-league-logo') || img.classList.contains('m90-league-logo-direct')) return true;
    const meta = `${img.className || ''} ${img.alt || ''} ${img.getAttribute('src') || ''}`;
    return BAD_IMG_RE.test(meta);
  }

  function learnFromSpotlightModals() {
    const candidates = Array.from(document.querySelectorAll('[role="dialog"], [class*="modal" i], [class*="spotlight" i], [class*="overlay" i], [class*="drawer" i]'));
    for (const root of candidates) {
      if (root.getClientRects().length === 0) continue;
      const txt = String(root.textContent || '');
      if (!/(?:treinador\s+principal|head\s+coach|\bcoach\b)/i.test(txt)) continue;
      if (!/(?:idade|altura|clube|nacionalidade|age|height|club)/i.test(txt)) continue;

      // Escolhe a maior foto visível dentro do modal (ignora emblemas pequenos)
      let bigImg = null;
      let maxArea = 0;
      for (const img of root.querySelectorAll('img')) {
        if (isCoachLogoImg(img)) continue;
        const r = img.getBoundingClientRect();
        if (r.width < 110 || r.height < 110) continue;
        const area = r.width * r.height;
        if (area > maxArea) {
          maxArea = area;
          bigImg = img;
        }
      }
      if (!bigImg) continue;

      const clubName = extractLabeledValue(root, /^(?:clube|club|equipa|team)$/i);
      const clubNorm = normName(clubName);

      // Primeiro tenta campo NOME explícito; caso contrário, escolhe o título de maior fonte
      let coachName = extractLabeledValue(root, /^(?:nome|name)$/i);
      if (!isValidCoachName(coachName) || normName(coachName) === clubNorm) {
        let bestScore = -1;
        for (const el of root.querySelectorAll('h1, h2, h3, h4, strong, div, span')) {
          if (el.children.length > 0) continue;
          const t = String(el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!isValidCoachName(t)) continue;
          if (clubNorm && normName(t) === clubNorm) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const fs = parseFloat(getComputedStyle(el).fontSize) || 14;
          const tagBonus = /^H[1-3]$/.test(el.tagName) ? 8 : 0;
          const wordBonus = t.split(' ').length >= 2 ? 4 : 0;
          const score = fs + tagBonus + wordBonus;
          if (score > bestScore) {
            bestScore = score;
            coachName = t;
          }
        }
      }

      if (!isValidCoachName(coachName)) continue;

      const captureSrc = () => {
        const src = bigImg.currentSrc || bigImg.getAttribute('src') || '';
        if (!isUsableUrl(src)) return;
        const key = normName(coachName);
        if (!key) return;
        if (modalMap[key] !== src) {
          modalMap[key] = src;
          saveStorageMap();
          syncSmallCoachAvatars();
        }
      };

      if (bigImg.complete && bigImg.naturalWidth >= 80) {
        captureSrc();
      } else if (!bigImg.dataset.m90HookedLoad) {
        bigImg.dataset.m90HookedLoad = '1';
        bigImg.addEventListener('load', captureSrc, { once: true });
      }
    }
  }

  // 3) Encontra o cartão pequeno "Treinador" e sincroniza o ícone circular pelo NOME
  function findCoachCardFromHeading(heading) {
    let cur = heading;
    for (let depth = 0; depth < 6 && cur && cur !== document.body && cur.tagName !== 'MAIN'; depth += 1) {
      if (cur.matches('[role="dialog"], [class*="modal" i], [class*="spotlight" i]')) return null;
      const imgs = Array.from(cur.querySelectorAll('img')).filter((img) => {
        if (isCoachLogoImg(img)) return false;
        const r = img.getBoundingClientRect();
        if (r.width < 28 || r.height < 28 || r.width > 135 || r.height > 135) return false;
        return Math.max(r.width, r.height) / Math.min(r.width, r.height) <= 1.65;
      });
      if (cur.querySelectorAll('img').length > 6) return null;

      if (imgs.length >= 1) {
        const name = extractLabeledValue(cur, /^(?:nome|name)$/i);
        if (isValidCoachName(name)) {
          return { card: cur, img: imgs[0], name };
        }
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function applyFixedSrc(img, coachName, targetUrl) {
    const currentRaw = img.getAttribute('src') || '';
    const prevName = img.getAttribute(APPLIED_NAME_ATTR) || '';
    const prevApplied = img.getAttribute(APPLIED_SRC_ATTR) || '';

    // Guarda o src original do site (só antes da nossa alteração ou se o site mudou o src)
    if (!img.hasAttribute(ORIG_ATTR) || (prevApplied && currentRaw && currentRaw !== prevApplied)) {
      img.setAttribute(ORIG_ATTR, currentRaw);
    }

    if (samePath(currentRaw, targetUrl)) {
      // Já está com a foto correta (ex.: Arsenal) — não mexe
      if (prevName && prevName !== normName(coachName)) {
        img.removeAttribute(APPLIED_NAME_ATTR);
        img.removeAttribute(APPLIED_SRC_ATTR);
      }
      return;
    }

    img.setAttribute(APPLIED_NAME_ATTR, normName(coachName));
    img.setAttribute(APPLIED_SRC_ATTR, targetUrl);
    img.setAttribute(FIXED_ATTR, '1');
    img.src = targetUrl;

    if (!img.dataset.m90ErrHooked) {
      img.dataset.m90ErrHooked = '1';
      img.addEventListener('error', () => {
        const failed = img.getAttribute(APPLIED_SRC_ATTR);
        if (!failed || !samePath(img.getAttribute('src') || '', failed)) return;
        failedUrls.add(failed);
        const k = img.getAttribute(APPLIED_NAME_ATTR);
        if (k && modalMap[k] && samePath(modalMap[k], failed)) {
          delete modalMap[k];
          saveStorageMap();
        }
        const orig = img.getAttribute(ORIG_ATTR) || '';
        img.removeAttribute(FIXED_ATTR);
        img.removeAttribute(APPLIED_SRC_ATTR);
        img.removeAttribute(APPLIED_NAME_ATTR);
        if (orig && !samePath(orig, failed)) {
          img.src = orig;
        }
      });
    }

    console.info(`[m90-coach-fix] ${coachName}: ${currentRaw} -> ${targetUrl}`);
  }

  function syncSmallCoachAvatars() {
    const matchedImgs = new Set();

    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, div, span, p');
    for (const h of headings) {
      if (h.children.length > 0) continue;
      if (h.getClientRects().length === 0) continue;
      const t = String(h.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^(?:treinador|dados\s+t[ée]cnicos\s+do\s+treinador(?:\s+principal)?)$/i.test(t)) continue;

      const found = findCoachCardFromHeading(h);
      if (!found || matchedImgs.has(found.img)) continue;
      matchedImgs.add(found.img);

      const best = resolveBestPhoto(found.name);
      if (best && isUsableUrl(best)) {
        applyFixedSrc(found.img, found.name, best);
      } else {
        // Se mudaste de clube e este treinador ainda não tem foto no mapa, não deixa presa a foto do anterior
        const prevName = found.img.getAttribute(APPLIED_NAME_ATTR) || '';
        const prevApplied = found.img.getAttribute(APPLIED_SRC_ATTR) || '';
        const curSrc = found.img.getAttribute('src') || '';
        if (prevName && prevName !== normName(found.name) && samePath(curSrc, prevApplied)) {
          const orig = found.img.getAttribute(ORIG_ATTR) || '';
          found.img.removeAttribute(FIXED_ATTR);
          found.img.removeAttribute(APPLIED_SRC_ATTR);
          found.img.removeAttribute(APPLIED_NAME_ATTR);
          if (orig) found.img.src = orig;
        }
      }
    }
  }

  function run() {
    if (isApplying) return;
    isApplying = true;
    try {
      learnFromSpotlightModals();
      syncSmallCoachAvatars();
    } catch (err) {
      console.warn('[m90-coach-fix]', err);
    } finally {
      isApplying = false;
    }
  }

  function schedule(delay = 60) {
    clearTimeout(timer);
    timer = setTimeout(run, delay);
  }

  function start() {
    run();
    setTimeout(run, 250);
    setTimeout(run, 750);

    const obs = new MutationObserver(() => {
      if (!isApplying) schedule(65);
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['src', 'class', 'hidden']
    });

    document.addEventListener('click', () => {
      schedule(120);
      setTimeout(run, 420);
    }, { passive: true });
    window.addEventListener('load', () => schedule(100));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
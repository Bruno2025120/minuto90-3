/* =========================================================
   Minuto 90+3 — Aplica Emblemas Oficiais das Ligas (v2)
   - Premier League / Liga Portugal Betclic / La Liga
   - Inclui formatos com país: "La Liga (Espanha)", etc.
   - Centra as barras de título das ligas no meio
   - Nunca toca em fotos de jogadores, treinadores ou clubes
   ========================================================= */
(() => {
  if (window.__m90LeagueLogosV2) return;
  window.__m90LeagueLogosV2 = true;

  const VER = Date.now();
  const DONE_ATTR = 'data-m90-league-done';
  const OLD_ATTR = 'data-m90-old-lg';
  const CENTER_CLASS = 'm90-league-header-centered';
  const HOST_CLASS = 'm90-league-header-host';

  const LEAGUES = [
    {
      key: 'premier-league',
      label: 'Premier League',
      src: `/img/leagues/premier-league.png?v=${VER}`,
      srcRe: /(?:premier[-_\s]?league|liga[-_\s]?inglesa)/i,
      textRe: /^(?:(?:barclays|english)\s+)?premier\s+league$|^liga\s+inglesa$/i
    },
    {
      key: 'liga-portugal',
      label: 'Liga Portugal Betclic',
      src: `/img/leagues/liga-portugal.png?v=${VER}`,
      srcRe: /(?:liga[-_\s]?portugal|lp[-_\s]?betclic|primeira[-_\s]?liga|liga[-_\s]?betclic)/i,
      textRe: /^(?:liga\s+portugal(?:\s+betclic)?|lp\s+betclic|primeira\s+liga|liga\s+betclic|liga\s+nos|liga\s+portuguesa)$/i
    },
    {
      key: 'la-liga',
      label: 'La Liga',
      src: `/img/leagues/la-liga.png?v=${VER}`,
      srcRe: /(?:la[-_\s]?liga|laliga|liga[-_\s]?espanhola)/i,
      textRe: /^(?:la\s*liga(?:\s+ea\s+sports)?|liga\s+espanhola|primera\s+divisi[oó]n)$/i
    }
  ];

  const SKIP_PATH_RE = /\/(?:players?|jogadores?|coach(?:es)?|treinador(?:es)?|managers?|squad|plantel|clubs?|clubes?|teams?|equipas?|crests?|avatars?)\//i;
  const SKIP_TAG_SET = new Set(['HTML', 'BODY', 'SCRIPT', 'STYLE', 'LINK', 'META', 'TITLE', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'CODE', 'PRE', 'SVG']);
  const BLOCK_HEADER_TAGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'DIV', 'P', 'SUMMARY', 'CAPTION', 'HEADER']);
  const LEADING_SYMBOL_RE = /^(?:[\s\u00a0\u200d\ufe0f]+|[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[\u{E0020}-\u{E007F}]*\u{E007F}|[\u{1F300}-\u{1FAFF}\u2600-\u27BF])+/u;
  const TRAILING_QUALIFIER_RE = /\s*(?:\(\s*(?:espanha|spain|esp|es|inglaterra|england|reino\s+unido|uk|gb|eng|en|portugal|por|pt|it[aá]lia|italy|alemanha|germany|fran[çc]a|france|\d{1,4}(?:\s*(?:clubes?|equipas?|teams?|jogos?))?|\d{2,4}\/\d{2,4})\s*\)|\[\s*(?:espanha|spain|es|inglaterra|england|uk|en|portugal|pt|\d{1,4})\s*\]|[•·|–—-]\s*(?:espanha|spain|inglaterra|england|uk|portugal|pt|\d{1,4}(?:\s*(?:clubes?|equipas?|teams?|jogos?))?|\d{2,4}\/\d{2,4})|\s\d{2,4}\/\d{2,4})\s*$/i;
  const ALL_SYMBOLS_RE = /[\u{1F1E6}-\u{1F1FF}\u{1F3F4}\u{E0020}-\u{E007F}\u{1F300}-\u{1FAFF}\u2600-\u27BF\u200d\ufe0f]/gu;

  let isApplying = false;
  let timer = null;

  function norm(s) {
    return String(s || '')
      .replace(/[\u00a0\u200b\u200c\u200d\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function stripSymbols(s) {
    return norm(String(s || '').replace(ALL_SYMBOLS_RE, ' '));
  }

  function stripQualifiers(s) {
    let cur = stripSymbols(s);
    for (let i = 0; i < 3; i += 1) {
      const next = cur.replace(TRAILING_QUALIFIER_RE, '').trim();
      if (next === cur) break;
      cur = next;
    }
    return cur;
  }

  function matchLeague(rawText) {
    const cleaned = stripQualifiers(rawText);
    if (!cleaned || cleaned.length > 48) return null;
    for (const lg of LEAGUES) {
      if (lg.textRe.test(cleaned)) return lg;
    }
    return null;
  }

  function matchLeagueBySrcOrAlt(img) {
    const src = img.getAttribute('src') || '';
    if (SKIP_PATH_RE.test(src)) return null;
    const alt = img.getAttribute('alt') || '';
    const title = img.getAttribute('title') || '';
    const byAlt = matchLeague(alt) || matchLeague(title);
    if (byAlt) return byAlt;

    const filePart = src.split('?')[0].split('#')[0].split('/').pop() || '';
    for (const lg of LEAGUES) {
      if (lg.srcRe.test(filePart) && !/club|team|player|coach/i.test(filePart)) {
        return lg;
      }
    }
    return null;
  }

  function isSmallEl(el, maxPx = 64) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return false;
    return r.width <= maxPx && r.height <= maxPx;
  }

  function isExcluded(el) {
    if (!el || el.nodeType !== 1) return true;
    if (SKIP_TAG_SET.has(el.tagName)) return true;
    if (el.closest('#m90AnthemWidget, #m90VolPop, #m90AnthemTip, svg')) return true;
    if (el.closest('.m90-league-badge')) return true;
    return false;
  }

  function isDecorativeBar(el) {
    if (!el || el.nodeType !== 1) return true;
    if (['SCRIPT', 'STYLE', 'TEMPLATE', 'BR'].includes(el.tagName)) return true;
    if (el.getAttribute(OLD_ATTR) === '1' || el.classList.contains('m90-old-lg-ico')) return true;
    const pos = getComputedStyle(el).position;
    if (pos === 'absolute' || pos === 'fixed') return true;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return true;
    if (!norm(el.textContent) && !el.querySelector('img, button, a, input, select') && (r.width <= 10 || r.height <= 10)) {
      return true;
    }
    return false;
  }

  function replaceExistingImages() {
    const imgs = document.querySelectorAll('img');
    for (const img of imgs) {
      if (img.classList.contains('m90-league-logo') || img.classList.contains('m90-league-logo-direct')) continue;
      if (isExcluded(img)) continue;

      const rawSrc = img.getAttribute('src') || '';
      if (SKIP_PATH_RE.test(rawSrc)) continue;

      let lg = matchLeagueBySrcOrAlt(img);

      if (!lg && isSmallEl(img, 58)) {
        const parent = img.parentElement;
        if (parent && ['BUTTON', 'A', 'SPAN', 'DIV', 'LI', 'H1', 'H2', 'H3', 'H4'].includes(parent.tagName)) {
          if (parent.querySelectorAll('img').length === 1 && !parent.querySelector('input, select, textarea, table')) {
            lg = matchLeague(parent.textContent);
          }
        }
      }

      if (!lg) continue;

      img.src = lg.src;
      img.classList.add('m90-league-logo-direct');
      if (img.parentElement && matchLeague(img.parentElement.textContent)?.key === lg.key) {
        img.parentElement.setAttribute(DONE_ATTR, lg.key);
      }
      img.setAttribute(DONE_ATTR, lg.key);
    }
  }

  function hideLeadingEmojiSiblings(el) {
    let prev = el.previousElementSibling;
    while (prev && !prev.classList.contains('m90-league-badge')) {
      if (prev.getAttribute(OLD_ATTR) === '1') {
        prev = prev.previousElementSibling;
        continue;
      }
      const pTxt = norm(prev.textContent);
      const onlySymbols = Boolean(pTxt) && !stripSymbols(pTxt);
      const tinySvgOnly = !pTxt && prev.tagName?.toLowerCase() === 'svg' && isSmallEl(prev, 32);
      const tinySvgWrap = !pTxt && prev.querySelector?.('svg') && !prev.querySelector('img, input, button, a') && isSmallEl(prev, 34);
      if (onlySymbols || tinySvgOnly || tinySvgWrap) {
        prev.setAttribute(OLD_ATTR, '1');
        prev = prev.previousElementSibling;
        continue;
      }
      break;
    }
  }

  function hideLeadingInsideElement(el) {
    for (const child of Array.from(el.children)) {
      if (child.classList.contains('m90-league-badge') || child.classList.contains('m90-old-lg-ico')) continue;
      const cTxt = norm(child.textContent);
      const onlySymbols = Boolean(cTxt) && !stripSymbols(cTxt);
      const tinySvg = !cTxt && (
        (child.tagName?.toLowerCase() === 'svg' && isSmallEl(child, 32)) ||
        (child.querySelector?.('svg') && !child.querySelector('img, input, button, a') && isSmallEl(child, 34))
      );
      if (onlySymbols || tinySvg) {
        child.setAttribute(OLD_ATTR, '1');
      } else {
        break;
      }
    }

    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (node.parentElement?.getAttribute(OLD_ATTR) !== '1' && node.nodeValue && node.nodeValue.trim()) {
        const m = node.nodeValue.match(LEADING_SYMBOL_RE);
        if (m && m[0].trim()) {
          const sym = m[0];
          const holder = document.createElement('span');
          holder.className = 'm90-old-lg-ico';
          holder.setAttribute('aria-hidden', 'true');
          holder.textContent = sym;
          node.nodeValue = node.nodeValue.slice(sym.length);
          node.parentNode.insertBefore(holder, node);
        }
        break;
      }
      node = walker.nextNode();
    }
  }

  function createBadge(lg, parentEl) {
    const badge = document.createElement('span');
    badge.className = 'm90-league-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.dataset.league = lg.key;

    const cs = getComputedStyle(parentEl);
    if ((cs.display === 'flex' || cs.display === 'inline-flex') && !cs.flexDirection.startsWith('column')) {
      const gap = parseFloat(cs.columnGap || cs.gap || '0') || 0;
      if (gap >= 4) badge.classList.add('is-flex-gap');
    }

    const img = document.createElement('img');
    img.className = 'm90-league-logo';
    img.src = lg.src;
    img.alt = '';
    img.decoding = 'async';
    img.addEventListener('error', () => badge.classList.add('is-missing'), { once: true });

    badge.appendChild(img);
    return badge;
  }

  function injectBadges() {
    const candidates = Array.from(document.querySelectorAll('button, a, h1, h2, h3, h4, h5, h6, span, div, p, li, label, th, td, caption, summary'));

    const withDepth = candidates.map((el) => {
      let d = 0, cur = el;
      while (cur) { d += 1; cur = cur.parentElement; }
      return { el, d };
    });
    withDepth.sort((a, b) => b.d - a.d);

    for (const { el } of withDepth) {
      if (isExcluded(el)) continue;
      if (el.hasAttribute(DONE_ATTR) || el.closest(`[${DONE_ATTR}]`)) continue;
      if (el.querySelector(`[${DONE_ATTR}], .m90-league-badge, .m90-league-logo-direct`)) continue;
      if (el.querySelector('img, input, select, textarea, table, ul, ol, canvas, video, audio')) continue;
      if (/\b(?:coach|player|treinador|jogador|avatar|portrait)\b/i.test(`${el.id} ${el.className || ''}`)) continue;

      const txt = el.textContent;
      const lg = matchLeague(txt);
      if (!lg) continue;

      const hasOnlyChildBlocks = el.children.length > 0 && Array.from(el.children).some((c) => ['BUTTON', 'A', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5'].includes(c.tagName) && matchLeague(c.textContent));
      if (hasOnlyChildBlocks) continue;

      hideLeadingEmojiSiblings(el);
      hideLeadingInsideElement(el);

      const badge = createBadge(lg, el);
      el.insertBefore(badge, el.firstChild);
      el.setAttribute(DONE_ATTR, lg.key);
    }
  }

  function isRowOfSiblingLeagues(parent) {
    if (!parent) return false;
    const kids = Array.from(parent.children).filter((c) => !isDecorativeBar(c));
    if (kids.length < 2) return false;
    let leagueSibs = 0;
    for (const k of kids) {
      if (matchLeague(k.textContent)) leagueSibs += 1;
    }
    return leagueSibs >= 2;
  }

  function centerLeagueHeaders() {
    const candidates = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6, div, p, summary, caption, header, button'));

    for (const el of candidates) {
      if (isExcluded(el)) continue;
      if (el.closest('header, nav, footer, table, [role="tablist"]')) continue;
      if (el.querySelector('input, select, textarea, table, ul, ol, canvas, video, audio')) continue;
      if (/\b(?:coach|player|treinador|jogador|avatar|portrait)\b/i.test(`${el.id} ${el.className || ''}`)) continue;

      const lg = matchLeague(el.textContent);
      if (!lg) continue;

      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.height > 120) continue;

      // Não altera a grelha/alinhamento se for um separador dentro de uma fila com várias ligas
      const parent = el.parentElement;
      if (parent && isRowOfSiblingLeagues(parent) && el.tagName === 'BUTTON' && r.width < 280) {
        el.classList.add(CENTER_CLASS);
        continue;
      }

      // Ignora wrappers grandes que já contêm um filho bloco de título da liga
      const hasInnerBlockMatch = Array.from(el.children).some(
        (c) => BLOCK_HEADER_TAGS.has(c.tagName) && matchLeague(c.textContent)
      );
      if (hasInnerBlockMatch) continue;

      const parentRect = parent ? parent.getBoundingClientRect() : null;
      const isCompactWideHeader = r.width >= 180 || (parentRect && parentRect.width >= 220 && parent && !isRowOfSiblingLeagues(parent));

      if (!isCompactWideHeader) continue;

      // Confirma que este bloco é só o cabeçalho da liga
      const nonHeaderBlock = el.querySelector('section, article, form');
      if (nonHeaderBlock) continue;

      el.classList.add(CENTER_CLASS);

      if (parent && ['DIV', 'HEADER', 'SUMMARY'].includes(parent.tagName) && !parent.closest('header, nav, footer')) {
        const pr = parent.getBoundingClientRect();
        const meaningfulSiblings = Array.from(parent.children).filter(
          (c) => c !== el && !isDecorativeBar(c)
        );

        if (meaningfulSiblings.length === 0 && pr.height <= 125 && pr.width >= 180) {
          parent.classList.add(HOST_CLASS);
          if (BLOCK_HEADER_TAGS.has(el.tagName)) {
            el.classList.add('is-full-bar');
          }
        } else if (meaningfulSiblings.length >= 1 && pr.height <= 115 && !isRowOfSiblingLeagues(parent)) {
          // Se houver apenas um badge/seta à direita, centra o título sem esmagar o irmão
          const hasBigContentSibling = meaningfulSiblings.some((s) => s.getBoundingClientRect().width > pr.width * 0.45);
          if (!hasBigContentSibling && BLOCK_HEADER_TAGS.has(el.tagName)) {
            el.classList.add('is-flex-fill');
          }
        }
      } else if (BLOCK_HEADER_TAGS.has(el.tagName) && r.width >= 180) {
        el.classList.add('is-full-bar');
      }
    }
  }

  function run() {
    if (isApplying) return;
    isApplying = true;
    try {
      replaceExistingImages();
      injectBadges();
      centerLeagueHeaders();
    } catch (err) {
      console.warn('[m90-league-logos]', err);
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

    const obs = new MutationObserver((mutations) => {
      if (isApplying) return;
      const relevant = mutations.some((m) => {
        const t = m.target;
        if (t?.nodeType === 1 && (t.closest('.m90-league-badge') || t.classList?.contains('m90-old-lg-ico'))) return false;
        return true;
      });
      if (relevant) schedule(70);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });

    window.addEventListener('load', () => schedule(80));
    document.addEventListener('click', () => {
      schedule(120);
      setTimeout(run, 420);
    }, { passive: true });
    window.addEventListener('resize', () => schedule(140), { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
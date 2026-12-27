/* =========================================================
   Minuto 90+3 — Esconde o Match Center dentro de Clubes
   - Mostra normalmente na tela inicial
   - Esconde assim que um clube é aberto (URL ou DOM)
   - Nunca esconde <header>, <nav> nem o perfil do clube
   ========================================================= */
(() => {
  if (window.__m90MatchCenterHomeV1) return;
  window.__m90MatchCenterHomeV1 = true;

  const HIDE_ATTR = 'data-m90-mc-hidden';
  const NEVER_HIDE_TAGS = new Set(['HTML', 'BODY', 'MAIN', 'HEADER', 'NAV', 'FOOTER', 'SCRIPT', 'STYLE']);
  const MC_ID_CLASS_RE = /(?:match[-_\s]?center|matchcenter|centro[-_\s]?(?:de[-_\s]?)?jogos)/i;
  const MC_TEXT_RE = /^(?:match\s*center|centro\s+de\s+jogos)(?:\s*[•·|–—-].{0,32})?$/i;

  let timer = null;
  let isApplying = false;

  function norm(s) {
    return String(s || '')
      .replace(/[\u00a0\u200b\u200c\u200d\ufeff]/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.hasAttribute('hidden')) return false;
    if (el.closest('#playerSpotlightModal')) return false;
    return el.getClientRects().length > 0;
  }

  function isClubViewUrl() {
    const path = window.location.pathname || '';
    const search = window.location.search || '';
    const hash = window.location.hash || '';
    if (/\/(?:club|clube|team|equipa)s?\/[^/]+/i.test(path)) return true;
    if (/[?&](?:club|clube|team|equipa|clubId|teamId|slug)=/i.test(search)) return true;
    if (/^#\/?(?:club|clube|team|equipa)(?:[/?=&-]|$)/i.test(hash)) return true;
    return false;
  }

  function getClubMarkerElements() {
    const markers = [];

    // 1) Pesquisa do plantel (visível apenas dentro de um clube)
    for (const inp of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
      const ph = inp.getAttribute('placeholder') || '';
      if (/(?:filtrar\s+jogador|pesquisar\s+no\s+plantel|jogador\s+no\s+plantel)/i.test(ph) && isVisible(inp)) {
        markers.push(inp);
      }
    }

    // 2) Secção de treinador principal do clube
    for (const el of document.querySelectorAll('div, span, p, small, h2, h3, h4')) {
      if (el.children.length > 0 || !isVisible(el)) continue;
      if (/dados\s+t[ée]cnicos\s+do\s+treinador\s+principal/i.test(norm(el.textContent))) {
        markers.push(el);
      }
    }

    // 3) Botões de filtro de posições do plantel (Guarda-Redes / Defesa / Médio / Avançado)
    let posHits = [];
    for (const btn of document.querySelectorAll('button, [role="tab"]')) {
      if (!isVisible(btn)) continue;
      const t = norm(btn.textContent);
      if (/^(?:guarda[-\s]?redes|defesa|m[ée]dio|avan[çc]ado)\b/i.test(t)) {
        posHits.push(btn);
      }
    }
    if (posHits.length >= 3) {
      markers.push(...posHits);
    }

    // 4) Contentor explícito de vista/detalhe/perfil de clube
    for (const el of document.querySelectorAll(
      '[id*="clubView" i], [id*="clubDetail" i], [id*="clubProfile" i], [id*="teamView" i], [id*="teamDetail" i], ' +
      '[class*="club-view" i], [class*="club-detail" i], [class*="club-profile" i], [class*="club-hero" i], ' +
      '[class*="club-page" i], [class*="team-detail" i], [class*="team-view" i]'
    )) {
      if (isVisible(el) && !el.closest('header, nav, footer')) {
        markers.push(el);
      }
    }

    return markers;
  }

  function containsAnyMarker(container, markers) {
    return markers.some((m) => container === m || container.contains(m) || m.contains(container));
  }

  function looksLikeMainShell(el) {
    if (!el || el.nodeType !== 1) return true;
    if (NEVER_HIDE_TAGS.has(el.tagName)) return true;
    if (el.querySelectorAll('section').length >= 3) return true;
    const txt = el.textContent || '';
    const hasPL = /premier\s+league/i.test(txt);
    const hasLP = /liga\s+portugal/i.test(txt);
    const hasLL = /la\s*liga/i.test(txt);
    if ((hasPL && hasLP && hasLL) && txt.length > 600) return true;
    return false;
  }

  function findMatchCenterTargets(clubMarkers) {
    const targets = new Set();

    // 1) Elementos com id/class/data indicando explicitamente Match Center
    const explicitEls = document.querySelectorAll(
      '[id*="match-center" i], [id*="matchcenter" i], [id*="match_center" i], ' +
      '[class*="match-center" i], [class*="matchcenter" i], [class*="match_center" i], ' +
      '[id*="centro-jogos" i], [class*="centro-jogos" i], ' +
      '[data-section*="match-center" i], [data-section*="matchcenter" i], ' +
      '[data-view*="match-center" i], [data-view*="matchcenter" i]'
    );

    for (const el of explicitEls) {
      if (el.closest('header, nav, footer, #m90AnthemWidget, #m90VolPop, #m90AnthemTip')) continue;
      if (NEVER_HIDE_TAGS.has(el.tagName)) continue;
      if (containsAnyMarker(el, clubMarkers)) continue;
      if (looksLikeMainShell(el)) continue;
      targets.add(el);
    }

    // 2) Títulos/secções com texto "Match Center" ou "Centro de Jogos"
    const headings = document.querySelectorAll('h1, h2, h3, h4, h5, div, span, p, summary');
    for (const h of headings) {
      if (h.closest('header, nav, footer, #m90AnthemWidget, #m90VolPop, #m90AnthemTip')) continue;
      if (h.children.length > 2) continue;
      if (!MC_TEXT_RE.test(norm(h.textContent))) continue;

      let chosen = h;
      let cur = h.parentElement;
      for (let depth = 0; depth < 6 && cur && !NEVER_HIDE_TAGS.has(cur.tagName); depth += 1) {
        if (cur.closest('header, nav, footer')) break;
        if (containsAnyMarker(cur, clubMarkers)) break;
        if (looksLikeMainShell(cur)) break;

        chosen = cur;
        if (cur.tagName === 'SECTION' || cur.tagName === 'ARTICLE' || cur.tagName === 'ASIDE' || MC_ID_CLASS_RE.test(`${cur.id} ${cur.className || ''}`)) {
          break;
        }
        cur = cur.parentElement;
      }

      if (!containsAnyMarker(chosen, clubMarkers) && !looksLikeMainShell(chosen)) {
        targets.add(chosen);
      }
    }

    return Array.from(targets);
  }

  function apply() {
    if (isApplying) return;
    isApplying = true;
    try {
      const clubMarkers = getClubMarkerElements();
      const inClub = isClubViewUrl() || clubMarkers.length > 0;

      // Restaura primeiro (se voltou à tela inicial, Match Center volta logo a aparecer)
      document.querySelectorAll(`[${HIDE_ATTR}="1"]`).forEach((el) => el.removeAttribute(HIDE_ATTR));

      if (inClub) {
        const mcTargets = findMatchCenterTargets(clubMarkers);
        for (const el of mcTargets) {
          el.setAttribute(HIDE_ATTR, '1');
        }
        document.documentElement.setAttribute('data-m90-club-view', '1');
      } else {
        document.documentElement.removeAttribute('data-m90-club-view');
      }
    } catch (err) {
      console.warn('[m90-match-center-home]', err);
    } finally {
      isApplying = false;
    }
  }

  function schedule(delay = 60) {
    clearTimeout(timer);
    timer = setTimeout(apply, delay);
  }

  function start() {
    apply();
    setTimeout(apply, 220);
    setTimeout(apply, 600);

    const obs = new MutationObserver((mutations) => {
      if (isApplying) return;
      const relevant = mutations.some((m) => {
        if (m.type === 'attributes') {
          return m.attributeName !== HIDE_ATTR && m.attributeName !== 'data-m90-club-view';
        }
        return true;
      });
      if (relevant) schedule(70);
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'hidden', 'style']
    });

    document.addEventListener('click', () => {
      schedule(60);
      setTimeout(apply, 220);
      setTimeout(apply, 520);
    }, { passive: true });
    window.addEventListener('popstate', () => schedule(60));
    window.addEventListener('hashchange', () => schedule(60));
    window.addEventListener('load', () => schedule(100));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
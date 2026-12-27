/* =========================================================
   Minuto 90+3 — Oculta automaticamente secções/campos de "Eventos"
   quando não existem eventos (reaparecem assim que houver dados)
   ========================================================= */
(() => {
  const HIDDEN_CLASS = 'm90-empty-events-hidden';

  const EMPTY_EXACT_RE = /^(sem\s+eventos?|nenhum\s+evento|n[aã]o\s+h[aá]\s+eventos?|ainda\s+sem\s+eventos?|sem\s+registos?|sem\s+dados|dados\s+em\s+falta|por\s+registar|no\s+events?|n\/d|nd|n\/a|-+|—|–|0+)$/i;
  const EMPTY_CONTAINS_RE = /(sem\s+eventos?|nenhum\s+evento|n[aã]o\s+h[aá]\s+eventos?|ainda\s+sem\s+eventos?|no\s+events?|0\s+eventos?)/i;
  const EVENTS_LABEL_RE = /^([uú]ltimos\s+)?eventos?(\s+(do\s+jogo|da\s+partida|recentes?|em\s+destaque|da\s+[eé]poca|do\s+clube|registados?|de\s+jogo|da\s+temporada|estat[ií]sticos?|nas\s+estat[ií]sticas?))?$/i;

  function ensureStyle() {
    if (document.getElementById('m90EmptyEventsStyle')) return;
    const st = document.createElement('style');
    st.id = 'm90EmptyEventsStyle';
    st.textContent = `.${HIDDEN_CLASS} { display: none !important; }`;
    document.head.appendChild(st);
  }

  function norm(str) {
    return String(str ?? '')
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '')
      .replace(/[:•|]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isEmptyOrZero(text) {
    const t = norm(text);
    if (!t) return true;
    return EMPTY_EXACT_RE.test(t) || /^0\s+eventos?$/i.test(t);
  }

  function setHidden(el, hide) {
    if (!el || !el.classList) return;
    if (el.id === 'm90AnthemWidget' || el.closest('#m90AnthemWidget')) return;
    if (el.classList.contains(HIDDEN_CLASS) !== hide) {
      el.classList.toggle(HIDDEN_CLASS, hide);
    }
  }

  function isSafeContainer(el) {
    if (!el) return false;
    const tag = el.tagName?.toLowerCase();
    if (['body', 'html', 'main', 'header', 'nav', 'footer'].includes(tag)) return false;
    if (el.matches('#app, #clubDetailSection, .modal, .modal-dialog, .modal-content, .container, .tabs')) return false;
    return true;
  }

  function hasRealEvents(container, headingEl = null) {
    if (!container) return false;

    // 1) Verifica listas ou linhas reais de eventos
    const candidates = container.querySelectorAll(
      'li, tbody tr, [class*="event-item" i], [class*="event-row" i], [class*="timeline-item" i], [class*="match-event" i], [class*="evento-item" i]'
    );
    for (const item of candidates) {
      if (item.closest('#m90AnthemWidget')) continue;
      const t = norm(item.textContent);
      if (t && !EMPTY_EXACT_RE.test(t) && !EMPTY_CONTAINS_RE.test(t)) {
        return true;
      }
    }

    // 2) Se for um container de texto/div simples, remove o título e avalia o que sobra
    const clone = container.cloneNode(true);
    if (headingEl) {
      const headingText = norm(headingEl.textContent);
      clone.querySelectorAll('h1, h2, h3, h4, h5, h6, .card-title, .section-title, .panel-title').forEach((h) => {
        if (norm(h.textContent) === headingText) h.remove();
      });
    }
    clone.querySelectorAll('script, style, svg, button.close, .btn-close').forEach((n) => n.remove());

    const bodyText = norm(clone.textContent);
    if (!bodyText) return false;
    if (EMPTY_EXACT_RE.test(bodyText)) return false;
    if (bodyText.length < 95 && EMPTY_CONTAINS_RE.test(bodyText)) return false;
    return true;
  }

  function sweepEmptyEvents() {
    // A) Colunas de tabela cujo título seja "Eventos" e estejam todas vazias/0
    document.querySelectorAll('table').forEach((table) => {
      const ths = Array.from(table.querySelectorAll('thead th'));
      const rows = Array.from(table.querySelectorAll('tbody tr'));
      if (!ths.length || !rows.length) return;

      ths.forEach((th, idx) => {
        if (!EVENTS_LABEL_RE.test(norm(th.textContent))) return;
        const cells = rows
          .filter((tr) => tr.children.length === ths.length)
          .map((tr) => tr.children[idx]);
        if (!cells.length) return;
        const allEmpty = cells.every((td) => isEmptyOrZero(td.textContent));
        setHidden(th, allEmpty);
        cells.forEach((td) => setHidden(td, allEmpty));
      });
    });

    // B) Linhas simples <tr><th>Eventos</th><td>0</td></tr> ou 2 colunas label/valor
    document.querySelectorAll('tbody tr').forEach((tr) => {
      if (tr.children.length !== 2) return;
      const label = norm(tr.children[0].textContent);
      if (!EVENTS_LABEL_RE.test(label)) return;
      setHidden(tr, isEmptyOrZero(tr.children[1].textContent));
    });

    // C) Caixas/pills de estatística ("Eventos" -> 0 / vazio / "Sem eventos")
    document.querySelectorAll('.stat-pill, .stat-card, .stat-box, .stat-item, .kpi, .club-metric-box, .metric-card').forEach((box) => {
      if (box.closest('#m90AnthemWidget')) return;
      const labelEl = box.querySelector('span, small, label, dt, .label, .stat-label');
      if (!labelEl) return;
      if (!EVENTS_LABEL_RE.test(norm(labelEl.textContent))) return;
      const valEl = box.querySelector('strong, dd, .value, .stat-value, b');
      if (!valEl) return;
      setHidden(box, isEmptyOrZero(valEl.textContent));
    });

    // D) Títulos de secção/cartão "Eventos"
    document.querySelectorAll('h2, h3, h4, h5, .card-title, .section-title, .panel-title, legend').forEach((heading) => {
      if (heading.closest('#m90AnthemWidget')) return;
      const hText = norm(heading.textContent);
      if (!hText || hText.length > 48 || !EVENTS_LABEL_RE.test(hText)) return;

      const wrapper = heading.closest('.card, section, article, [class*="events" i], [id*="events" i], [class*="panel" i]');
      const canHideWrapper = wrapper && isSafeContainer(wrapper) &&
        wrapper.querySelectorAll('h2, h3, h4, h5').length <= 1;

      if (canHideWrapper) {
        setHidden(wrapper, !hasRealEvents(wrapper, heading));
      } else {
        // Caso o título partilhe o mesmo cartão com outras secções, esconde só o bloco dos eventos
        const siblings = [];
        let cur = heading.nextElementSibling;
        while (cur && !/^H[1-6]$/.test(cur.tagName)) {
          siblings.push(cur);
          cur = cur.nextElementSibling;
        }
        const tempEmpty = siblings.length === 0 || siblings.every((el) => !hasRealEvents(el));
        setHidden(heading, tempEmpty);
        siblings.forEach((el) => setHidden(el, tempEmpty));
      }
    });

    // E) Containers diretos dedicados a eventos (ex.: #matchEvents, .events-list, .stats-events)
    document.querySelectorAll('[id*="events" i], [class*="events-list" i], [class*="events-section" i], [class*="events-box" i], [class*="events-card" i], [class*="match-events" i], [class*="stats-events" i]').forEach((box) => {
      if (box.closest('#m90AnthemWidget') || !isSafeContainer(box)) return;
      if (['BUTTON', 'A', 'INPUT', 'SCRIPT', 'STYLE'].includes(box.tagName)) return;
      if (box.getAttribute('role') === 'tab') return;

      // Não esconde se tiver outros títulos que não sejam de eventos
      const otherHeadings = Array.from(box.querySelectorAll('h2, h3, h4, h5')).some(
        (h) => !EVENTS_LABEL_RE.test(norm(h.textContent))
      );
      if (otherHeadings) return;

      setHidden(box, !hasRealEvents(box));
    });

    // F) Separadores (tabs) chamados "Eventos" cujo painel esteja vazio
    document.querySelectorAll('button, a, [role="tab"]').forEach((tab) => {
      if (tab.closest('#m90AnthemWidget')) return;
      if (!EVENTS_LABEL_RE.test(norm(tab.textContent))) return;

      const targetId =
        tab.getAttribute('aria-controls') ||
        tab.getAttribute('data-tab') ||
        tab.getAttribute('data-target')?.replace(/^#/, '') ||
        (tab.getAttribute('href')?.startsWith('#') ? tab.getAttribute('href').slice(1) : '');

      if (!targetId) return;
      const panel = document.getElementById(targetId);
      if (!panel) return;

      const empty = !hasRealEvents(panel);
      const wasActive = tab.classList.contains('active') || tab.getAttribute('aria-selected') === 'true';

      setHidden(tab, empty);
      setHidden(panel, empty);

      if (empty && wasActive && tab.parentElement) {
        const nextTab = Array.from(tab.parentElement.querySelectorAll('button, a, [role="tab"]'))
          .find((el) => el !== tab && !el.classList.contains(HIDDEN_CLASS));
        if (nextTab) nextTab.click();
      }
    });
  }

  let scheduled = false;
  function scheduleSweep() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      sweepEmptyEvents();
    }, 60);
  }

  function init() {
    ensureStyle();
    sweepEmptyEvents();

    const obs = new MutationObserver(scheduleSweep);
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style']
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

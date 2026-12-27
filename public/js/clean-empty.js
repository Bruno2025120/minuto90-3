/* =========================================================
   Minuto 90+3 — Limpeza Automática de Blocos Vazios (v2)
   - Nunca esconde imagens/avatares/fotos (treinadores, jogadores, emblemas)
   - Esconde VALOR DE MERCADO (e similares) sem número positivo
   - Esconde EVENTOS / ESTATÍSTICAS e respetivo título quando só têm
     "Sem eventos registados neste jogo." ou equivalente
   - Reversível: ao mudar de clube/jogo/jogador, dados voltam logo
   ========================================================= */
(() => {
  if (window.__m90CleanEmptyV2) return;
  window.__m90CleanEmptyV2 = true;

  const HIDE_ATTR = 'data-m90-empty-hidden';
  const ORIG_GTC_ATTR = 'data-m90-orig-gtc';
  const FIELD_FLAG_ATTR = 'data-m90-field-card';

  const NEVER_HIDE_TAGS = new Set([
    'HTML', 'BODY', 'MAIN', 'HEADER', 'NAV', 'FOOTER', 'SCRIPT', 'STYLE', 'LINK', 'META', 'FORM'
  ]);

  const MEDIA_OR_CTRL_SEL = 'img, picture, canvas, video, audio, iframe, input, select, textarea, button, a';
  const PHOTO_CLASS_RE = /\b(?:avatar|photo|foto|img|image|pic|portrait|face|thumb|thumbnail|logo|crest|emblem|shield|icon)\b/i;
  const MODAL_SHELL_RE = /\b(?:modal-content|modal-dialog|modal-body|dialog|drawer|backdrop|overlay|tab-?panel)\b/i;

  const EMPTY_EXACT_RE = /^(?:|(?:[-–—−]+\s*)+(?:€|eur|usd|£|cm|kg|m|anos?|%)?|n\/?a|n\/?d|na|nd|null|undefined|nan|\?+|s\/?\s*d\.?|s\/?\s*info\.?|sem\s+(?:dados?|informa[çc][ãa]o|valor(?:\s+de\s+mercado)?|registo|registos?|registro|registros?|eventos?|estat[íi]sticas?|t[íi]tulos?|trof[ée]us?)|n[ãa]o\s+(?:dispon[íi]vel|definid[oa]|informad[oa]|aplic[áa]vel|registad[oa]|registrad[oa])|por\s+(?:definir|indicar|anunciar|atualizar)|desconhecid[oa]|indispon[íi]vel|nenhum(?:a|\s+evento|\s+dado|\s+registo|\s+registro)?|vazio|tbd|tba|none|empty|€\s*[-–—]?|\$\s*[-–—]?)$/i;

  const EMPTY_MSG_RE = /^(?:sem\s+(?:eventos?|estat[íi]sticas?|dados?|informa[çc][ãa]o|info|registos?|registros?|ocorr[êe]ncias?|lances?|hist[óo]rico|jogos?|partidas?|resultados?|onze|equipa|forma[çc][ãa]o|t[íi]tulos?|trof[ée]us?|valor(?:\s+de\s+mercado)?)|nenhum[a]?\s+(?:evento|estat[íi]stica|dado|registo|registro|ocorr[êe]ncia|lance|resultado|jogo|t[íi]tulo|trof[ée]u)|n[ãa]o\s+(?:existem|h[áa]|tem|foram?\s+(?:registad[oa]s?|registrad[oa]s?|encontrad[oa]s?)|foi\s+poss[íi]vel\s+obter)|ainda\s+sem\s+(?:eventos?|estat[íi]sticas?|dados?|registos?|registros?|jogos?|resultados?)|por\s+(?:atualizar|definir|anunciar|indicar)|indispon[íi]vel|n[ãa]o\s+dispon[íi]vel)\b/i;

  const ZERO_AS_EMPTY_LABEL_RE = /(valor|mercado|market|pre[çc]o|sal[áa]rio|cl[áa]usula|cota[çc][ãa]o|remunera[çc][ãa]o)/i;
  const ZERO_BIO_LABEL_RE = /(idade|age|altura|height|peso|weight)/i;

  const KNOWN_FIELD_LABEL_RE = /^(?:valor(?:\s+de\s+mercado|\s+total|\s+m[ée]dio)?|market\s*value|altura|height|idade|age|peso|weight|nome|name|nacionalidade|pa[íi]s|naturalidade|nascimento|data\s+de\s+nascimento|contrato|fim\s+de\s+contrato|sal[áa]rio|cl[áa]usula|p[ée]\s+preferido|p[ée]\s+dominante|posi[çc][ãa]o|n[úu]mero|camisola|dorsal|est[áa]dio|recinto|capacidade|lota[çc][ãa]o|funda[çc][ãa]o|fundado|cidade|sede|presidente|treinador|t[ée]cnico|alcunha|cores|site|website|golos?|assist[êe]ncias?|jogos?|partidas?|minutos?|remates?|posse(?:\s+de\s+bola)?|faltas?|cart[õo]es?(?:\s+amarelos?|\s+vermelhos?)?|amarelos?|vermelhos?|cantos?|foras?\s+de\s+jogo|defesas?|passes?|cortes?|desarmes?|dribles?|cruza(?:mentos?)?|ataques?|duelos?|rating|avalia[çc][ãa]o|nota|m[ée]dia|pontos?|vit[óo]rias?|empates?|derrotas?|forma|ranking|pos\.?|saldo|liga|competi[çc][ãa]o|[ée]poca)$/i;

  const SECTION_TITLE_RE = /^(?:eventos?|estat[íi]sticas?(?:\s+da\s+partida|\s+do\s+jogo|\s+da\s+[ée]poca|\s+gerais)?|stats?|cronologia|ocorr[êe]ncias?|lances?|incidentes?|resumo(?:\s+do\s+jogo|\s+da\s+partida)?|desempenho|m[ée]tricas?|forma[çc][õo]es?|onze\s+inicial|equipas?|alinhamento|suplentes|indispon[íi]veis|les[õo]es|lesionados|suspens[õo]es|suspensos|disciplina|confrontos?(?:\s+diretos?)?|h2h|hist[óo]rico|classifica[çc][ãa]o|detalhes(?:\s+da\s+partida|\s+do\s+jogo)?|informa[çc][ãa]o|informa[çc][õo]es|dados(?:\s+t[ée]cnicos)?|ficha\s+t[ée]cnica|trof[ée]us?|t[íi]tulos?|palmar[ée]s|treinador)$/i;

  const SKIP_CLASS_FIELD_RE = /\b(?:grid|row|list|wrapper|wrap|container|body|content|panel|modal|dialog|overlay|table|tabs|tab-list|tablist|toolbar|filters?|search|header|footer|nav|navbar|sidebar|badge|chip|pill|tag|btn|button|anthem|m90)\b/i;

  const EXPLICIT_FIELD_SEL = [
    '[class*="coach-stat" i]', '[class*="coach-field" i]', '[class*="coach-meta" i]',
    '[class*="stat-card" i]', '[class*="stat-box" i]', '[class*="stat-item" i]', '[class*="stat-tile" i]', '[class*="stat-cell" i]', '[class*="stat-field" i]', '[class*="stat-kpi" i]', '[class*="stat-row" i]',
    '[class*="kpi-card" i]', '[class*="kpi-box" i]', '[class*="kpi-item" i]',
    '[class*="metric-card" i]', '[class*="metric-box" i]', '[class*="metric-item" i]',
    '[class*="info-card" i]', '[class*="info-box" i]', '[class*="info-item" i]', '[class*="info-tile" i]', '[class*="info-field" i]',
    '[class*="meta-card" i]', '[class*="meta-box" i]', '[class*="meta-item" i]', '[class*="meta-field" i]',
    '[class*="detail-card" i]', '[class*="detail-box" i]', '[class*="detail-item" i]', '[class*="detail-field" i]',
    '[class*="profile-stat" i]', '[class*="profile-field" i]', '[class*="profile-item" i]',
    '[class*="bio-item" i]', '[class*="bio-field" i]', '[class*="fact-item" i]', '[class*="fact-card" i]',
    '[class*="spotlight-stat" i]', '[class*="player-stat" i]', '[class*="club-stat" i]'
  ].join(',');

  let isApplying = false;
  let debounceTimer = null;

  function norm(s) {
    return String(s || '')
      .replace(/[\u00a0\u200b\u200c\u200d\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function hasProtectedMediaOrCtrl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches(MEDIA_OR_CTRL_SEL)) return true;
    return Boolean(el.querySelector(MEDIA_OR_CTRL_SEL));
  }

  function isProtected(el) {
    if (!el || el.nodeType !== 1) return true;
    if (NEVER_HIDE_TAGS.has(el.tagName)) return true;
    if (el.closest('#m90AnthemWidget, #m90VolPop, #m90AnthemTip, header, nav, footer')) return true;
    if (el.matches('[role="dialog"], [role="tab"], [role="tablist"], [role="button"]')) return true;
    if (PHOTO_CLASS_RE.test(`${el.id} ${el.className || ''}`)) return true;
    if (hasProtectedMediaOrCtrl(el)) return true;
    return false;
  }

  function hideEl(el) {
    if (!el || isProtected(el)) return;
    el.setAttribute(HIDE_ATTR, '1');
  }

  function isHiddenBySite(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.hasAttribute('hidden')) return true;
    if (el.getAttribute(HIDE_ATTR) === '1') return false;
    return el.getClientRects().length === 0;
  }

  function isTinySvg(el) {
    if (!el || el.tagName?.toLowerCase() !== 'svg') return false;
    const r = el.getBoundingClientRect();
    const w = parseFloat(el.getAttribute('width') || '') || r.width || 0;
    const h = parseFloat(el.getAttribute('height') || '') || r.height || 0;
    return w <= 32 && h <= 32;
  }

  function isDividerEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.tagName === 'HR') return true;
    if (el.children.length > 0 || norm(el.textContent)) return false;
    if (hasProtectedMediaOrCtrl(el)) return false;
    const r = el.getBoundingClientRect();
    return r.height <= 6 && r.width > 16;
  }

  function isOverlayEl(el) {
    if (!el || el.nodeType !== 1) return true;
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(el.tagName)) return true;
    const pos = getComputedStyle(el).position;
    return pos === 'absolute' || pos === 'fixed';
  }

  function isSectionHeadingEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (NEVER_HIDE_TAGS.has(el.tagName) || ['LI', 'TABLE', 'UL', 'OL'].includes(el.tagName)) return false;
    if (hasProtectedMediaOrCtrl(el)) return false;
    if (el.matches('[role="tab"], [role="button"]')) return false;
    const t = norm(el.textContent);
    if (!t || t.length > 48) return false;
    if (SECTION_TITLE_RE.test(t)) return true;
    if (/^H[2-6]$/.test(el.tagName) && el.children.length <= 2) return true;
    return false;
  }

  function isEmptyValueText(raw, labelText = '') {
    const t = norm(raw);
    if (!t) return true;
    if (EMPTY_EXACT_RE.test(t)) return true;

    const lbl = norm(labelText);
    if (ZERO_AS_EMPTY_LABEL_RE.test(lbl)) {
      const digits = t.match(/\d+/g);
      if (!digits) return true;
      if (digits.every((d) => /^0+$/.test(d))) return true;
    }
    if (ZERO_BIO_LABEL_RE.test(lbl)) {
      if (/^0+(?:[.,]0+)?\s*(?:anos?|yrs?|cm|m|kg)?$/i.test(t)) return true;
    }
    return false;
  }

  function isEmptyNoticeText(raw) {
    const t = norm(raw);
    if (!t || t.length > 95) return false;
    return EMPTY_MSG_RE.test(t);
  }

  function isLeafLike(el) {
    if (!el) return true;
    if (hasProtectedMediaOrCtrl(el)) return false;
    if (el.querySelector('table, ul, ol')) return false;
    const nested = Array.from(el.querySelectorAll('div, article, section, li')).filter((d) => !isTinySvg(d));
    return nested.length <= 2;
  }

  function getLogicalChildren(el) {
    return Array.from(el.children).filter((c) => {
      if (['SCRIPT', 'STYLE', 'TEMPLATE', 'BR', 'HR'].includes(c.tagName)) return false;
      if (isTinySvg(c)) return false;
      if (c.getAttribute('aria-hidden') === 'true' && !norm(c.textContent)) return false;
      return true;
    });
  }

  function getVisualBox(el) {
    const cs = getComputedStyle(el);
    const hasBorder = (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && !/rgba?\([^)]*,\s*0\)/.test(cs.borderTopColor))
      || (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none' && !/rgba?\([^)]*,\s*0\)/.test(cs.borderBottomColor));
    const hasBg = cs.backgroundColor && !/rgba?\([^)]*,\s*0\)|transparent/.test(cs.backgroundColor);
    return { hasBorder, hasBg, cs };
  }

  function looksLikeLabelNode(node) {
    const t = norm(node?.textContent);
    if (!t || t.length > 44) return false;
    if (!/[a-záàâãéêíóôõúç]/i.test(t)) return false;
    const cs = getComputedStyle(node);
    const isUpper = cs.textTransform === 'uppercase' || (t.length >= 2 && t === t.toUpperCase());
    const fs = parseFloat(cs.fontSize) || 14;
    return isUpper || fs <= 13 || KNOWN_FIELD_LABEL_RE.test(t);
  }

  function evaluateLabelValuePair(a, b) {
    const aText = norm(a.textContent);
    const bText = norm(b.textContent);
    if (!isLeafLike(a) || !isLeafLike(b)) return null;

    const aFs = parseFloat(getComputedStyle(a).fontSize) || 14;
    const bFs = parseFloat(getComputedStyle(b).fontSize) || 14;
    const aLblScore = (looksLikeLabelNode(a) ? 2 : 0) + (aFs < bFs ? 1 : 0) + (KNOWN_FIELD_LABEL_RE.test(aText) ? 2 : 0) + (aText && !bText ? 2 : 0);
    const bLblScore = (looksLikeLabelNode(b) ? 2 : 0) + (bFs < aFs ? 1 : 0) + (KNOWN_FIELD_LABEL_RE.test(bText) ? 2 : 0) + (bText && !aText ? 2 : 0);

    if (bLblScore > aLblScore && bText) {
      return { isField: true, isEmpty: isEmptyValueText(aText, bText) };
    }
    if (aText && aText.length <= 44 && /[a-záàâãéêíóôõúç]/i.test(aText)) {
      if (looksLikeLabelNode(a) || KNOWN_FIELD_LABEL_RE.test(aText) || !bText) {
        return { isField: true, isEmpty: isEmptyValueText(bText, aText) };
      }
    }
    return null;
  }

  function isFieldCandidate(el) {
    if (isProtected(el)) return false;
    if (['TR', 'TD', 'TH', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'UL', 'OL', 'SELECT', 'OPTION'].includes(el.tagName)) return false;
    if (el.querySelector('table, ul, ol, h1, h2, h3')) return false;
    return true;
  }

  function checkFieldTile(el) {
    if (!isFieldCandidate(el) || isHiddenBySite(el)) return null;
    const meta = `${el.id} ${el.className || ''}`;
    const isExplicit = el.matches(EXPLICIT_FIELD_SEL);
    if (!isExplicit && SKIP_CLASS_FIELD_RE.test(meta)) return null;

    const kids = getLogicalChildren(el);
    if (kids.length === 0) return null;

    // Linha de comparação em estatísticas: (valor esq | rótulo | valor dir)
    if (kids.length === 3 && isLeafLike(kids[0]) && isLeafLike(kids[1]) && isLeafLike(kids[2])) {
      const l = norm(kids[0].textContent);
      const mid = norm(kids[1].textContent);
      const r = norm(kids[2].textContent);
      if (mid && mid.length <= 42 && /[a-záàâãéêíóôõúç]/i.test(mid) && (isExplicit || /(stat|compare|comp|metric|row)/i.test(meta) || KNOWN_FIELD_LABEL_RE.test(mid))) {
        return { isField: true, isEmpty: isEmptyValueText(l, mid) && isEmptyValueText(r, mid) };
      }
      return null;
    }

    // Caixa rótulo + valor
    if (kids.length === 2) {
      const pair = evaluateLabelValuePair(kids[0], kids[1]);
      if (!pair) return null;
      if (!isExplicit) {
        const { hasBorder, hasBg, cs } = getVisualBox(el);
        const parent = el.parentElement;
        const sibCount = parent ? Array.from(parent.children).filter((c) => c.tagName === el.tagName).length : 0;
        const isPairFlex = ['flex', 'inline-flex', 'grid'].includes(cs.display);
        if (!hasBorder && !hasBg && sibCount < 2 && !isPairFlex) return null;
      }
      return pair;
    }

    // Caixa só com o rótulo (ex.: VALOR DE MERCADO sem nó de valor)
    if (kids.length === 1 && isLeafLike(kids[0])) {
      const t = norm(kids[0].textContent);
      if (!t || t.length > 42 || !/[a-záàâãéêíóôõúç]/i.test(t)) return null;
      const { hasBorder, hasBg } = getVisualBox(el);
      if (!hasBorder && !hasBg && !isExplicit) return null;

      const parent = el.parentElement;
      const hasFieldSib = parent
        ? Array.from(parent.children).some((s) => s !== el && s.getAttribute(FIELD_FLAG_ATTR) === '1')
        : false;
      if (hasFieldSib || KNOWN_FIELD_LABEL_RE.test(t) || (isExplicit && looksLikeLabelNode(kids[0]))) {
        return { isField: true, isEmpty: true };
      }
    }

    return null;
  }

  function evaluateFieldTiles() {
    const all = Array.from(document.querySelectorAll('div, li, article'));
    const singles = [];

    for (const el of all) {
      if (el.closest('header, nav, footer, #m90AnthemWidget, table')) continue;
      if (!isFieldCandidate(el) || isHiddenBySite(el)) continue;

      const kids = getLogicalChildren(el);
      if (kids.length === 1) {
        singles.push(el);
        continue;
      }
      const res = checkFieldTile(el);
      if (res && res.isField) {
        el.setAttribute(FIELD_FLAG_ATTR, '1');
        if (res.isEmpty) hideEl(el);
      }
    }

    for (const el of singles) {
      const res = checkFieldTile(el);
      if (res && res.isField) {
        el.setAttribute(FIELD_FLAG_ATTR, '1');
        if (res.isEmpty) hideEl(el);
      }
    }

    for (const dl of document.querySelectorAll('dl')) {
      if (dl.closest('header, nav, footer, #m90AnthemWidget')) continue;
      const kids = Array.from(dl.children);
      for (let i = 0; i < kids.length; i += 1) {
        const cur = kids[i];
        if (cur.tagName === 'DT') {
          const next = kids[i + 1];
          if (next && next.tagName === 'DD' && !hasProtectedMediaOrCtrl(next) && isEmptyValueText(next.textContent, cur.textContent)) {
            hideEl(cur);
            hideEl(next);
          }
        } else if (cur.querySelector('dt') && cur.querySelector('dd') && !hasProtectedMediaOrCtrl(cur)) {
          const dt = cur.querySelector('dt');
          const dd = cur.querySelector('dd');
          if (isEmptyValueText(dd.textContent, dt.textContent)) hideEl(cur);
        }
      }
    }
  }

  function evaluateTables() {
    for (const table of document.querySelectorAll('table')) {
      if (table.closest('header, nav, footer, #m90AnthemWidget')) continue;
      if (isHiddenBySite(table)) continue;

      const tbody = table.tBodies && table.tBodies[0];
      if (!tbody) continue;
      const rows = Array.from(tbody.rows);
      if (rows.length === 0) {
        hideEl(table);
        continue;
      }

      const theadRow = table.tHead?.rows?.[0] || null;
      const headerCells = theadRow ? Array.from(theadRow.cells) : [];
      const colCount = headerCells.length || rows[0].cells.length;
      const simple = colCount >= 2 &&
        headerCells.every((c) => (c.colSpan || 1) === 1 && (c.rowSpan || 1) === 1) &&
        rows.every((r) => r.cells.length === colCount && Array.from(r.cells).every((c) => (c.colSpan || 1) === 1 && (c.rowSpan || 1) === 1));
      if (!simple) continue;

      const rowEmptyMap = [];
      const visRows = [];
      for (let r = 0; r < rows.length; r += 1) {
        const cells = Array.from(rows[r].cells);
        const cellEmpty = cells.map((cell, c) => {
          if (hasProtectedMediaOrCtrl(cell)) return false;
          return isEmptyValueText(cell.textContent, headerCells[c]?.textContent || '');
        });
        rowEmptyMap.push(cellEmpty);
        const allEmpty = cellEmpty.every(Boolean);
        const noticeRow = isEmptyNoticeText(rows[r].textContent);
        const dataEmpty = cellEmpty.length >= 3 && cellEmpty.slice(1).every(Boolean) && !hasProtectedMediaOrCtrl(rows[r].cells[0]);
        if (allEmpty || noticeRow || dataEmpty) {
          rows[r].setAttribute(HIDE_ATTR, '1');
        } else {
          visRows.push(r);
        }
      }

      if (visRows.length === 0) {
        if (!hasProtectedMediaOrCtrl(table)) table.setAttribute(HIDE_ATTR, '1');
        continue;
      }

      let hiddenCols = 0;
      for (let c = 0; c < colCount; c += 1) {
        if (visRows.every((r) => rowEmptyMap[r][c]) && colCount - hiddenCols > 1) {
          hiddenCols += 1;
          if (headerCells[c]) headerCells[c].setAttribute(HIDE_ATTR, '1');
          for (const r of visRows) rows[r].cells[c]?.setAttribute(HIDE_ATTR, '1');
        }
      }
    }
  }

  function hasMeaningfulVisibleSibling(container, skipSet) {
    return Array.from(container.children).some((c) => {
      if (skipSet.has(c)) return false;
      if (['SCRIPT', 'STYLE', 'TEMPLATE', 'BR'].includes(c.tagName)) return false;
      if (c.getAttribute(HIDE_ATTR) === '1' || isHiddenBySite(c)) return false;
      if (isDividerEl(c) || isTinySvg(c)) return false;
      if (hasProtectedMediaOrCtrl(c)) return true;
      return Boolean(norm(c.textContent));
    });
  }

  function evaluateEmptyNoticesAndHeadings() {
    // 1) Apanha qualquer mensagem explícita ("Sem eventos registados neste jogo.", "Sem estatísticas...", etc.)
    const textEls = Array.from(document.querySelectorAll('p, span, div, li, em, i, small, dd'));
    const leaves = textEls.filter((el) => {
      if (el.closest('header, nav, footer, #m90AnthemWidget')) return false;
      if (el.getAttribute(HIDE_ATTR) === '1' || isHiddenBySite(el)) return false;
      if (isProtected(el)) return false;
      if (el.children.length > 1) return false;
      if (el.children.length === 1 && !['EM', 'I', 'SPAN', 'SMALL', 'STRONG', 'B'].includes(el.children[0].tagName)) return false;
      return isEmptyNoticeText(el.textContent);
    });

    for (const msg of leaves) {
      let block = msg;
      while (block.parentElement && !NEVER_HIDE_TAGS.has(block.parentElement.tagName)) {
        const p = block.parentElement;
        if (isProtected(p) || MODAL_SHELL_RE.test(`${p.id} ${p.className || ''}`)) break;
        if (isSectionHeadingEl(p)) break;
        const skip = new Set([block]);
        if (hasMeaningfulVisibleSibling(p, skip)) break;
        block = p;
      }

      hideEl(block);

      // Tenta esconder o contentor da secção inteira se só tiver título + aviso vazio
      const parent = block.parentElement;
      if (parent && !NEVER_HIDE_TAGS.has(parent.tagName) && !isProtected(parent) && !MODAL_SHELL_RE.test(`${parent.id} ${parent.className || ''}`)) {
        const nonEmptyKids = Array.from(parent.children).filter((c) => {
          if (c === block) return false;
          if (['SCRIPT', 'STYLE', 'TEMPLATE', 'BR'].includes(c.tagName)) return false;
          if (c.getAttribute(HIDE_ATTR) === '1' || isHiddenBySite(c)) return false;
          if (isDividerEl(c) || isTinySvg(c)) return false;
          return true;
        });
        if (nonEmptyKids.length === 1 && isSectionHeadingEl(nonEmptyKids[0])) {
          hideEl(parent);
          continue;
        }
      }

      // Caso contrário (ex.: EVENTOS e ESTATÍSTICAS DA PARTIDA no mesmo bloco): esconde título e linha acima
      const dividers = [];
      let prev = block.previousElementSibling;
      while (prev) {
        if (['SCRIPT', 'STYLE', 'TEMPLATE', 'BR'].includes(prev.tagName) || prev.getAttribute(HIDE_ATTR) === '1' || isHiddenBySite(prev)) {
          prev = prev.previousElementSibling;
          continue;
        }
        if (isDividerEl(prev)) {
          dividers.push(prev);
          prev = prev.previousElementSibling;
          continue;
        }
        if (isSectionHeadingEl(prev)) {
          hideEl(prev);
          dividers.forEach((d) => hideEl(d));
        }
        break;
      }
    }

    // 2) Se um título de secção (ex.: ESTATÍSTICAS DA PARTIDA / EVENTOS) ficou sem nada visível por baixo
    const headings = Array.from(document.querySelectorAll('h2, h3, h4, h5, h6, div, p, span'));
    for (const h of headings) {
      if (h.closest('header, nav, footer, #m90AnthemWidget')) continue;
      if (h.getAttribute(HIDE_ATTR) === '1' || isHiddenBySite(h)) continue;
      if (!isSectionHeadingEl(h)) continue;
      if (!SECTION_TITLE_RE.test(norm(h.textContent))) continue;

      const divs = [];
      let hasBody = false;
      let next = h.nextElementSibling;
      while (next) {
        if (['SCRIPT', 'STYLE', 'TEMPLATE', 'BR'].includes(next.tagName) || next.getAttribute(HIDE_ATTR) === '1' || isHiddenBySite(next)) {
          next = next.nextElementSibling;
          continue;
        }
        if (isDividerEl(next)) {
          divs.push(next);
          next = next.nextElementSibling;
          continue;
        }
        if (isSectionHeadingEl(next)) break;
        hasBody = true;
        break;
      }

      if (!hasBody) {
        const parent = h.parentElement;
        if (parent && !NEVER_HIDE_TAGS.has(parent.tagName) && !isProtected(parent) && !MODAL_SHELL_RE.test(`${parent.id} ${parent.className || ''}`)) {
          const skip = new Set([h, ...divs]);
          if (!hasMeaningfulVisibleSibling(parent, skip)) {
            hideEl(parent);
            continue;
          }
        }
        hideEl(h);
        divs.forEach((d) => hideEl(d));
      }
    }
  }

  function reflowGrids() {
    for (const grid of document.querySelectorAll(`[${ORIG_GTC_ATTR}]`)) {
      const orig = grid.getAttribute(ORIG_GTC_ATTR);
      if (orig === '__NONE__') grid.style.removeProperty('grid-template-columns');
      else grid.style.gridTemplateColumns = orig;
      grid.removeAttribute(ORIG_GTC_ATTR);
    }

    const touched = new Set();
    for (const el of document.querySelectorAll(`[${HIDE_ATTR}="1"]`)) {
      if (el.parentElement) touched.add(el.parentElement);
    }

    for (const grid of touched) {
      if (NEVER_HIDE_TAGS.has(grid.tagName) || isHiddenBySite(grid)) continue;
      if (grid.closest('#m90AnthemWidget, header, nav, footer')) continue;

      const kids = Array.from(grid.children).filter((c) => !isOverlayEl(c));
      const vis = kids.filter((c) => c.getAttribute(HIDE_ATTR) !== '1');
      const hid = kids.filter((c) => c.getAttribute(HIDE_ATTR) === '1');
      if (hid.length === 0 || vis.length === 0) continue;

      const cs = getComputedStyle(grid);
      if (cs.display !== 'grid' && cs.display !== 'inline-grid') continue;

      const tracks = (cs.gridTemplateColumns || '').trim().split(/\s+/).filter(Boolean);
      const px = tracks.map((t) => parseFloat(t));
      if (tracks.length < 2 || px.some((n) => !Number.isFinite(n) || n <= 0)) continue;

      grid.setAttribute(ORIG_GTC_ATTR, grid.style.gridTemplateColumns || '__NONE__');

      const maxPx = Math.max(...px);
      const minPx = Math.min(...px);
      if (maxPx / minPx <= 1.38) {
        const cols = Math.max(1, Math.min(vis.length, tracks.length));
        grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      } else if (px[0] < px[px.length - 1] * 0.65 && px.length >= 3) {
        const rest = px.slice(1);
        if (Math.max(...rest) / Math.min(...rest) <= 1.38) {
          const restCols = Math.max(1, Math.min(vis.length - 1, rest.length));
          grid.style.gridTemplateColumns = `${Math.round(px[0])}px repeat(${restCols}, minmax(0, 1fr))`;
        }
      }
    }
  }

  function runCleanup() {
    if (isApplying) return;
    isApplying = true;
    try {
      // Repõe tudo antes de recalcular (garante fotos e dados sempre de volta)
      document.querySelectorAll(`[${HIDE_ATTR}="1"]`).forEach((el) => el.removeAttribute(HIDE_ATTR));
      document.querySelectorAll(`[${FIELD_FLAG_ATTR}="1"]`).forEach((el) => el.removeAttribute(FIELD_FLAG_ATTR));

      evaluateFieldTiles();
      evaluateTables();
      evaluateEmptyNoticesAndHeadings();
      reflowGrids();
    } catch (err) {
      console.warn('[m90-clean-empty]', err);
    } finally {
      isApplying = false;
    }
  }

  function scheduleCleanup(delay = 70) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runCleanup, delay);
  }

  function start() {
    runCleanup();
    setTimeout(runCleanup, 250);
    setTimeout(runCleanup, 750);

    const obs = new MutationObserver(() => {
      if (!isApplying) scheduleCleanup(70);
    });
    obs.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'hidden', 'aria-selected']
    });

    document.addEventListener('click', () => {
      scheduleCleanup(120);
      setTimeout(runCleanup, 450);
    }, { passive: true });

    window.addEventListener('popstate', () => scheduleCleanup(120));
    window.addEventListener('resize', () => scheduleCleanup(150), { passive: true });
    window.addEventListener('load', () => scheduleCleanup(120));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

const MATCH_STAT_FIELDS = [
  { key: 'shots', label: 'Remates', isPercent: false },
  { key: 'shotsOnTarget', label: 'Remates à baliza', isPercent: false },
  { key: 'possession', label: 'Posse de bola', isPercent: true },
  { key: 'passes', label: 'Passes', isPercent: false },
  { key: 'passAccuracy', label: 'Precisão de passe', isPercent: true },
  { key: 'fouls', label: 'Faltas', isPercent: false, lowerIsBetter: true },
  { key: 'yellowCards', label: 'Cartões amarelos', isPercent: false, lowerIsBetter: true },
  { key: 'redCards', label: 'Cartões vermelhos', isPercent: false, lowerIsBetter: true },
  { key: 'offsides', label: 'Foras de jogo', isPercent: false, lowerIsBetter: true },
  { key: 'corners', label: 'Cantos', isPercent: false },
];

function renderFlashscoreStats(stats) {
  if (!stats) {
    return '<div class="fs-stats-empty"><span class="missing-data">Estatísticas: Dados em falta</span></div>';
  }
  const rows = MATCH_STAT_FIELDS.map(({ key, label, isPercent, lowerIsBetter }) => {
    const pair = stats[key];
    if (!pair || pair.home === null || pair.home === undefined || pair.away === null || pair.away === undefined) {
      return '';
    }
    const h = Number(pair.home);
    const a = Number(pair.away);
    const total = h + a;
    const homePct = total > 0 ? Math.round((h / total) * 100) : 0;
    const awayPct = total > 0 ? 100 - homePct : 0;
    const homeWins = lowerIsBetter ? h < a : h > a;
    const awayWins = lowerIsBetter ? a < h : a > h;
    const suffix = isPercent ? '%' : '';
    return `
      <div class="fs-stat-row">
        <div class="fs-stat-header">
          <span class="fs-val ${homeWins ? 'fs-lead' : ''}">${h}${suffix}</span>
          <span class="fs-label">${label}</span>
          <span class="fs-val ${awayWins ? 'fs-lead' : ''}">${a}${suffix}</span>
        </div>
        <div class="fs-bars">
          <div class="fs-bar-track fs-bar-left">
            <div class="fs-bar-fill ${homeWins ? 'fs-fill-lead' : ''}" style="width:${homePct}%"></div>
          </div>
          <div class="fs-bar-track fs-bar-right">
            <div class="fs-bar-fill ${awayWins ? 'fs-fill-lead' : ''}" style="width:${awayPct}%"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
  return rows
    ? `<div class="fs-stats">${rows}</div>`
    : '<div class="fs-stats-empty"><span class="missing-data">Estatísticas: Dados em falta</span></div>';
}

const state = {
  leagues: [],
  selectedLeague: '',
  status: '',
  search: '',
  view: 'clubs',
  previousView: 'clubs',
  currentClub: null,
  squadPosFilter: 'Todos',
  squadSearch: '',
};

const leagueTabsEl = document.getElementById('leagueTabs');
const statusFilterEl = document.getElementById('statusFilter');
const searchInputEl = document.getElementById('searchInput');
const clubsSection = document.getElementById('clubsSection');
const clubDetailSection = document.getElementById('clubDetailSection');
const matchesSection = document.getElementById('matchesSection');
const standingsSection = document.getElementById('standingsSection');
const scorersSection = document.getElementById('scorersSection');
const newsSection = document.getElementById('newsSection');
const tickerContentEl = document.getElementById('tickerContent');
let cachedNews = null;

const POSITIONS = ['Guarda-Redes', 'Defesa', 'Médio', 'Avançado'];

const statusLabels = {
  live: { text: 'AO VIVO', cls: 'status-live' },
  finished: { text: 'TERMINADO', cls: 'status-finished' },
  scheduled: { text: 'AGENDADO', cls: 'status-scheduled' },
};

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatField(value, suffix = '') {
  if (value === null || value === undefined || String(value).trim() === '') {
    return '<span class="missing-data">Dados em falta</span>';
  }
  return `${escapeHtml(value)}${suffix}`;
}

function formatHeight(height) {
  if (height === null || height === undefined || height === '') {
    return '<span class="missing-data">Dados em falta</span>';
  }
  return `${escapeHtml(height)} cm`;
}

function formatAge(age) {
  if (age === null || age === undefined || age === '') {
    return '<span class="missing-data">Dados em falta</span>';
  }
  return `${escapeHtml(age)} anos`;
}

function renderClubLogo(team, size = 'sm') {
  if (!team) return '';
  const shortText = escapeHtml(
    team.shortName || (team.name ? team.name.slice(0, 3).toUpperCase() : '?')
  );
  if (team.logoUrl) {
    const imgCls = size === 'modal' ? 'club-logo-img modal-logo' : 'inline-club-logo';
    return `<img src="${escapeHtml(team.logoUrl)}" alt="${shortText}" class="${imgCls}" />`;
  }
  const badgeCls = size === 'modal' ? 'club-badge modal-badge' : 'inline-club-badge';
  return `<span class="${badgeCls}">${shortText}</span>`;
}

async function init() {
  await loadLeagues();
  loadNewsTicker();
  await renderCurrentView();
}

async function loadLeagues() {
  const res = await fetch('/api/leagues');
  state.leagues = await res.json();

  leagueTabsEl.innerHTML = `<button class="tab active" data-league="">Todas as Ligas</button>`;
  state.leagues.forEach((l) => {
    const btn = document.createElement('button');
    btn.className = 'tab';
    btn.dataset.league = l._id;
    btn.textContent = l.name;
    leagueTabsEl.appendChild(btn);
  });

  leagueTabsEl.addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#leagueTabs .tab').forEach((t) => t.classList.remove('active'));
    e.target.classList.add('active');
    state.selectedLeague = e.target.dataset.league;
    if (state.view === 'clubDetail') {
      state.view = state.previousView || 'clubs';
      syncViewButtons();
    }
    renderCurrentView();
  });
}

function syncViewButtons() {
  const map = {
    clubs: 'btnViewClubs',
    matches: 'btnViewMatches',
    standings: 'btnViewStandings',
    scorers: 'btnViewScorers',
    news: 'btnViewNews',
  };
  Object.entries(map).forEach(([viewKey, btnId]) => {
    const el = document.getElementById(btnId);
    if (el) el.classList.toggle('btn-primary', state.view === viewKey);
  });
}

async function renderCurrentView() {
  clubsSection.style.display = state.view === 'clubs' ? 'block' : 'none';
  clubDetailSection.style.display = state.view === 'clubDetail' ? 'block' : 'none';
  matchesSection.style.display = state.view === 'matches' ? 'block' : 'none';
  standingsSection.style.display = state.view === 'standings' ? 'block' : 'none';
  scorersSection.style.display = state.view === 'scorers' ? 'block' : 'none';
  if (newsSection) newsSection.style.display = state.view === 'news' ? 'block' : 'none';

  statusFilterEl.style.display = state.view === 'matches' ? 'inline-block' : 'none';

  if (state.view === 'clubs') await loadClubs();
  if (state.view === 'matches') await loadMatches();
  if (state.view === 'standings') await loadStandings();
  if (state.view === 'scorers') await loadScorers();
  if (state.view === 'news') await loadNews();
}

async function loadClubs() {
  const params = new URLSearchParams();
  if (state.selectedLeague) params.append('league', state.selectedLeague);
  if (state.search) params.append('search', state.search);

  const res = await fetch(`/api/teams?${params.toString()}`);
  const teams = await res.json();

  if (!teams.length) {
    clubsSection.innerHTML = `<div class="empty">Nenhum clube encontrado.</div>`;
    return;
  }

  const grouped = {};
  teams.forEach((team) => {
    const leagueTitle = team.leagueId
      ? `${team.leagueId.name} (${team.leagueId.country})`
      : 'Outras Ligas';
    if (!grouped[leagueTitle]) grouped[leagueTitle] = [];
    grouped[leagueTitle].push(team);
  });

  clubsSection.innerHTML = Object.entries(grouped)
    .map(([leagueTitle, list]) => {
      const cards = list
        .map((team) => {
          const coachName = team.coach?.name?.trim()
            ? escapeHtml(team.coach.name)
            : '<span class="missing-data">Dados em falta</span>';
          const squadInfo =
            team.playerCount > 0
              ? `${team.playerCount} jogadores`
              : '<span class="missing-data">Dados em falta</span>';
          const badgeHtml = team.logoUrl
            ? `<img src="${escapeHtml(team.logoUrl)}" alt="${escapeHtml(team.shortName)}" class="club-logo-img" />`
            : `<div class="club-badge">${escapeHtml(team.shortName)}</div>`;

          return `
            <div class="club-card" onclick="openClubDetail('${team._id}')">
              <div class="club-card-top">
                ${badgeHtml}
                <div class="club-card-title">
                  <h3>${escapeHtml(team.name)}</h3>
                  <small>${escapeHtml(team.stadium || 'Estádio N/D')}</small>
                </div>
              </div>
              <div class="club-card-meta">
                <div><span>Treinador:</span> ${coachName}</div>
                <div><span>Plantel:</span> ${squadInfo}</div>
              </div>
              <div class="club-card-cta">Ver plantel e treinador →</div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="league-group">
          <div class="league-header">
            <span>${escapeHtml(leagueTitle)}</span>
            <small>${list.length} clube(s)</small>
          </div>
          <div class="clubs-grid">${cards}</div>
        </div>
      `;
    })
    .join('');
}

window.openClubDetail = async (teamId, ev) => {
  if (ev) ev.stopPropagation();
  if (state.view !== 'clubDetail') {
    state.previousView = state.view;
  }
  state.view = 'clubDetail';
  state.squadPosFilter = 'Todos';
  state.squadSearch = '';
  syncViewButtons();

  clubsSection.style.display = 'none';
  matchesSection.style.display = 'none';
  standingsSection.style.display = 'none';
  scorersSection.style.display = 'none';
  if (newsSection) newsSection.style.display = 'none';
  statusFilterEl.style.display = 'none';
  clubDetailSection.style.display = 'block';
  clubDetailSection.innerHTML = `<div class="empty">A carregar ficha do clube...</div>`;

  try {
    const res = await fetch(`/api/teams/${teamId}`);
    if (!res.ok) throw new Error('Erro ao carregar clube.');
    state.currentClub = await res.json();
    renderClubDetail();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    clubDetailSection.innerHTML = `<div class="empty">Não foi possível carregar os dados do clube.</div>`;
  }
};

window.closeClubDetail = () => {
  state.view = state.previousView || 'clubs';
  syncViewButtons();
  renderCurrentView();
};

window.setSquadPosFilter = (pos) => {
  state.squadPosFilter = pos;
  renderClubDetail();
};

function renderClubDetail() {
  const club = state.currentClub;
  if (!club) return;

  const coach = club.coach || {};
  const players = club.players || [];

  const badgeHtml = club.logoUrl
    ? `<img src="${escapeHtml(club.logoUrl)}" alt="${escapeHtml(club.shortName)}" class="club-logo-img lg" />`
    : `<div class="club-badge lg">${escapeHtml(club.shortName)}</div>`;

  const coachPhotoHtml = coach.photoUrl
    ? `<img src="${escapeHtml(coach.photoUrl)}" alt="${escapeHtml(coach.name || 'Treinador')}" class="person-photo" />`
    : '';

  const filteredPlayers = players.filter((p) => {
    const matchPos = state.squadPosFilter === 'Todos' || p.position === state.squadPosFilter;
    const matchText =
      !state.squadSearch ||
      p.name.toLowerCase().includes(state.squadSearch.toLowerCase());
    return matchPos && matchText;
  });

  const posPillsHtml = ['Todos', ...POSITIONS]
    .map((pos) => {
      const count =
        pos === 'Todos'
          ? players.length
          : players.filter((p) => p.position === pos).length;
      const activeCls = state.squadPosFilter === pos ? 'active' : '';
      return `<button class="pos-pill ${activeCls}" onclick="setSquadPosFilter('${pos}')">${pos} (${count})</button>`;
    })
    .join('');

  let squadContentHtml = '';
  if (!players.length) {
    squadContentHtml = `
      <div class="card empty-squad">
        <p><strong>Plantel:</strong> <span class="missing-data">Dados em falta</span></p>
        <small>Ainda não existem jogadores registados para este clube. Pode adicioná-los no Painel Admin.</small>
      </div>
    `;
  } else if (!filteredPlayers.length) {
    squadContentHtml = `<div class="empty">Nenhum jogador encontrado com este filtro.</div>`;
  } else {
    const positionsToRender =
      state.squadPosFilter === 'Todos' ? POSITIONS : [state.squadPosFilter];

    squadContentHtml = positionsToRender
      .map((pos) => {
        const group = filteredPlayers.filter((p) => p.position === pos);
        if (!group.length) return '';

        const rows = group
          .map((p) => {
            const photoHtml = p.photoUrl
              ? `<img src="${escapeHtml(p.photoUrl)}" alt="${escapeHtml(p.name)}" class="player-thumb" />`
              : '';
            return `
              <tr>
                <td>
                  <div class="player-name-cell">
                    ${photoHtml}
                    <strong>${escapeHtml(p.name)}</strong>
                  </div>
                </td>
                <td><span class="pos-badge">${escapeHtml(p.position)}</span></td>
                <td class="num">${formatAge(p.age)}</td>
                <td class="num">${formatHeight(p.height)}</td>
                <td class="num">${formatField(p.marketValue)}</td>
              </tr>
            `;
          })
          .join('');

        return `
          <div class="league-group">
            <div class="league-header">
              <span>${pos}</span>
              <small>${group.length} jogador(es)</small>
            </div>
            <div class="table-wrap" style="border:none;border-radius:0;">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Posição</th>
                    <th class="num">Idade</th>
                    <th class="num">Altura</th>
                    <th class="num">Valor de Mercado</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
          </div>
        `;
      })
      .join('');
  }

  clubDetailSection.innerHTML = `
    <div class="club-detail-nav">
      <button class="btn btn-sm" onclick="closeClubDetail()">← Voltar</button>
    </div>

    <div class="card club-detail-header">
      <div class="club-header-left">
        ${badgeHtml}
        <div>
          <h2>${escapeHtml(club.name)}</h2>
          <p class="club-subtitle">
            ${escapeHtml(club.leagueId?.name || '')} • ${escapeHtml(club.leagueId?.season || '2026/2027')} • Estádio: ${escapeHtml(club.stadium || 'N/D')}
          </p>
        </div>
      </div>
      <div class="club-header-stats">
        <div class="stat-pill">
          <span>Jogadores</span>
          <strong>${players.length > 0 ? players.length : '<span class="missing-data">Dados em falta</span>'}</strong>
        </div>
      </div>
    </div>

    <div class="card coach-card">
      <div class="coach-card-head">
        <h3>Treinador</h3>
        <small>Dados técnicos do treinador principal</small>
      </div>
      <div class="coach-body">
        ${coachPhotoHtml}
        <div class="coach-grid">
          <div class="coach-field">
            <span>Nome</span>
            <strong>${formatField(coach.name)}</strong>
          </div>
          ${coach.nationality && typeof nationalityText === "function" && nationalityText(coach.nationality) ? `<div class="coach-field"><span>Nacionalidade</span><strong>${escapeHtml(nationalityText(coach.nationality))}${nationalityFlagHtml(coach.nationality)}</strong></div>` : ""}
          <div class="coach-field">
            <span>Idade</span>
            <strong>${formatAge(coach.age)}</strong>
          </div>
          <div class="coach-field">
            <span>Altura</span>
            <strong>${formatHeight(coach.height)}</strong>
          </div>
          <div class="coach-field">
            <span>Valor de Mercado</span>
            <strong>${formatField(coach.marketValue)}</strong>
          </div>
        </div>
      </div>
    </div>

    <div class="squad-toolbar">
      <div class="pos-pills">${posPillsHtml}</div>
      <input
        type="text"
        id="squadSearchInput"
        placeholder="Filtrar jogador no plantel..."
        value="${escapeHtml(state.squadSearch)}"
      />
    </div>

    ${squadContentHtml}
  `;

  const squadInput = document.getElementById('squadSearchInput');
  if (squadInput) {
    squadInput.addEventListener('input', (e) => {
      state.squadSearch = e.target.value;
      const pos = squadInput.selectionStart;
      renderClubDetail();
      const refreshed = document.getElementById('squadSearchInput');
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });
  }
}

async function loadMatches() {
  const params = new URLSearchParams();
  if (state.selectedLeague) params.append('league', state.selectedLeague);
  if (state.status) params.append('status', state.status);
  if (state.search) params.append('search', state.search);

  const res = await fetch(`/api/matches?${params.toString()}`);
  const payload = await res.json();
  const matches = payload.data || [];

  if (!matches.length) {
    matchesSection.innerHTML = `<div class="empty">Nenhum jogo encontrado com os filtros selecionados.</div>`;
    return;
  }

  const grouped = {};
  matches.forEach((m) => {
    const leagueName = m.leagueId ? `${m.leagueId.name} (${m.leagueId.country})` : 'Outras';
    if (!grouped[leagueName]) grouped[leagueName] = [];
    grouped[leagueName].push(m);
  });

  matchesSection.innerHTML = Object.entries(grouped)
    .map(([leagueTitle, list]) => {
      const rows = list
        .map((m) => {
          const st = statusLabels[m.status] || statusLabels.scheduled;
          const scoreText = m.status === 'scheduled' ? 'vs' : `${m.homeScore} - ${m.awayScore}`;
          const homeClick = m.homeTeam?._id
            ? `onclick="openClubDetail('${m.homeTeam._id}', event)"`
            : '';
          const awayClick = m.awayTeam?._id
            ? `onclick="openClubDetail('${m.awayTeam._id}', event)"`
            : '';
          const legLabel = m.leg === 2 ? '2.ª V' : m.leg === 1 ? '1.ª V' : '';
          const dateShort = m.dateLabel
            ? escapeHtml(m.dateLabel)
            : m.date
              ? new Date(m.date).toLocaleDateString('pt-PT', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  timeZone: 'Europe/Lisbon',
                })
              : '';
          const timeInfo = m.timeLabel ? escapeHtml(m.timeLabel) : '';
          const metaRight = [
            `J${m.round}`,
            legLabel ? `<span class="leg-pill">${legLabel}</span>` : '',
          ].filter(Boolean).join(' ');
          return `
            <div class="match-row" onclick="openMatchDetail('${m._id}')">
              <div class="match-status-col">
                <span class="match-status ${st.cls}">${st.text}</span>
                ${dateShort ? `<small class="match-date-label">${dateShort}</small>` : ''}
                ${timeInfo ? `<small class="match-time-label">${timeInfo}</small>` : ''}
              </div>
              <div class="team-home">
                <span class="match-team-cell home club-link" title="Ver plantel" ${homeClick}>
                  <span>${escapeHtml(m.homeTeam?.name || 'Casa')}</span>
                  ${renderClubLogo(m.homeTeam)}
                </span>
              </div>
              <div class="score-box ${m.status === 'live' ? 'live' : ''}">${scoreText}</div>
              <div class="team-away">
                <span class="match-team-cell away club-link" title="Ver plantel" ${awayClick}>
                  ${renderClubLogo(m.awayTeam)}
                  <span>${escapeHtml(m.awayTeam?.name || 'Fora')}</span>
                </span>
              </div>
              <span class="round-tag">${metaRight}</span>
            </div>
          `;
        })
        .join('');

      return `
        <div class="league-group">
          <div class="league-header">
            <span>${escapeHtml(leagueTitle)}</span>
            <small>${list.length} jogo(s)</small>
          </div>
          ${rows}
        </div>
      `;
    })
    .join('');
}

async function loadStandings() {
  const targetLeagues = state.selectedLeague
    ? state.leagues.filter((l) => l._id === state.selectedLeague)
    : state.leagues;

  if (!targetLeagues.length) {
    standingsSection.innerHTML = `<div class="empty">Sem ligas disponíveis.</div>`;
    return;
  }

  const blocks = await Promise.all(
    targetLeagues.map(async (league) => {
      const res = await fetch(`/api/leagues/${league._id}/standings`);
      const { standings } = await res.json();

      const filtered = state.search
        ? standings.filter((r) => r.name.toLowerCase().includes(state.search.toLowerCase()))
        : standings;

      const rows = filtered
        .map(
          (row, idx) => `
          <tr>
            <td class="num">${idx + 1}</td>
            <td>
              <span class="table-club-cell club-link" onclick="openClubDetail('${row.teamId}')">
                ${renderClubLogo(row)}
                <strong>${escapeHtml(row.name)}</strong>
              </span>
            </td>
            <td class="num">${row.played}</td>
            <td class="num">${row.won}</td>
            <td class="num">${row.drawn}</td>
            <td class="num">${row.lost}</td>
            <td class="num">${row.goalsFor}:${row.goalsAgainst}</td>
            <td class="num">${row.goalDiff > 0 ? '+' + row.goalDiff : row.goalDiff}</td>
            <td class="num pts">${row.points}</td>
          </tr>
        `
        )
        .join('');

      return `
        <div class="league-group">
          <div class="league-header">
            <span>${escapeHtml(league.name)} — Classificação</span>
            <small>${escapeHtml(league.season)} • Clique num clube para ver o plantel</small>
          </div>
          <div class="table-wrap" style="border:none;border-radius:0;">
            <table>
              <thead>
                <tr>
                  <th class="num">#</th>
                  <th>Equipa</th>
                  <th class="num">J</th>
                  <th class="num">V</th>
                  <th class="num">E</th>
                  <th class="num">D</th>
                  <th class="num">Golos</th>
                  <th class="num">DG</th>
                  <th class="num">Pts</th>
                </tr>
              </thead>
              <tbody>${rows || '<tr><td colspan="9" class="empty">Nenhuma equipa encontrada.</td></tr>'}</tbody>
            </table>
          </div>
        </div>
      `;
    })
  );

  standingsSection.innerHTML = blocks.join('');
}

async function loadScorers() {
  const res = await fetch('/api/players?sort=goals');
  let players = await res.json();

  if (state.selectedLeague) {
    players = players.filter((p) => p.teamId?.leagueId?._id === state.selectedLeague);
  }
  if (state.search) {
    const q = state.search.toLowerCase();
    players = players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.teamId?.name || '').toLowerCase().includes(q)
    );
  }

  const withGoals = players.filter((p) => (p.goals || 0) > 0);
  const list = withGoals.length ? withGoals : players.slice(0, 20);

  if (!list.length) {
    scorersSection.innerHTML = `<div class="empty">Sem jogadores registados.</div>`;
    return;
  }

  const rows = list
    .map(
      (p, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td><strong>${escapeHtml(p.name)}</strong></td>
        <td>
          ${
            p.teamId?._id
              ? `<span class="table-club-cell club-link" onclick="openClubDetail('${p.teamId._id}')">${renderClubLogo(p.teamId)}<span>${escapeHtml(p.teamId.name)}</span></span>`
              : '-'
          }
        </td>
        <td>${escapeHtml(p.position)}</td>
        <td class="num pts">${p.goals || 0}</td>
      </tr>
    `
    )
    .join('');

  scorersSection.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th class="num">#</th>
            <th>Jogador</th>
            <th>Equipa</th>
            <th>Posição</th>
            <th class="num">Golos</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

const eventIcons = {
  goal: '⚽',
  yellow_card: '🟨',
  red_card: '🟥',
};

window.openMatchDetail = async (id) => {
  const res = await fetch(`/api/matches/${id}`);
  if (!res.ok) return;
  const m = await res.json();
  const dateStr = m.dateLabel
    ? escapeHtml(m.dateLabel)
    : m.date
      ? (m.timeLabel || m.status === 'finished'
          ? new Date(m.date).toLocaleDateString('pt-PT', { timeZone: 'Europe/Lisbon' })
          : new Date(m.date).toLocaleString('pt-PT', { timeZone: 'Europe/Lisbon' }))
      : '';
  const legText = m.leg === 2 ? '2.ª Volta' : m.leg === 1 ? '1.ª Volta' : '';
  const scoreDisplay = m.status === 'scheduled' ? 'vs' : `${m.homeScore} - ${m.awayScore}`;
  const st = statusLabels[m.status] || statusLabels.scheduled;

  const eventsHtml = m.events?.length
    ? `<ul class="event-list">${m.events
        .map((ev) => {
          const icon = eventIcons[ev.type] || '⚽';
          return `<li><span>${icon} ${ev.minute}' — ${escapeHtml(
            ev.player?.name || ev.playerName || 'Jogador'
          )}</span><small>${escapeHtml(ev.team?.shortName || '')}</small></li>`;
        })
        .join('')}</ul>`
    : `<p class="missing-data" style="margin-top:0.5rem;">Sem eventos registados neste jogo.</p>`;

  const metaParts = [
    escapeHtml(m.leagueId?.name || ''),
    `Jornada ${m.round}`,
    legText,
    m.timeLabel ? escapeHtml(m.timeLabel) : '',
    dateStr,
  ].filter(Boolean);

  document.getElementById('modalTitle').textContent = `${m.homeTeam?.name || 'Casa'} vs ${m.awayTeam?.name || 'Fora'}`;
  document.getElementById('modalBody').innerHTML = `
    <div class="modal-scoreboard">
      <div class="modal-team">
        ${renderClubLogo(m.homeTeam, 'modal')}
        <span class="modal-team-name">${escapeHtml(m.homeTeam?.name || 'Casa')}</span>
      </div>
      <div class="modal-score-wrap">
        <div class="modal-score ${m.status === 'live' ? 'live' : ''}">${scoreDisplay}</div>
        <span class="match-status ${st.cls}">${st.text}</span>
      </div>
      <div class="modal-team">
        ${renderClubLogo(m.awayTeam, 'modal')}
        <span class="modal-team-name">${escapeHtml(m.awayTeam?.name || 'Fora')}</span>
      </div>
    </div>
    <p class="modal-meta">
      ${metaParts.join(' • ')}<br/>
      Estádio: ${escapeHtml(m.homeTeam?.stadium || 'N/D')}
    </p>
    <div class="modal-section-title">Eventos</div>
    ${eventsHtml}
    <div class="modal-section-title">Estatísticas da Partida</div>
    ${renderFlashscoreStats(m.stats)}
  `;
  document.getElementById('matchModal').classList.add('open');
};

const matchModalEl = document.getElementById('matchModal');
document.getElementById('closeModal').addEventListener('click', () => {
  matchModalEl.classList.remove('open');
});
matchModalEl.addEventListener('click', (e) => {
  if (e.target === matchModalEl) {
    matchModalEl.classList.remove('open');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && matchModalEl.classList.contains('open')) {
    matchModalEl.classList.remove('open');
  }
});

statusFilterEl.addEventListener('change', (e) => {
  state.status = e.target.value;
  renderCurrentView();
});

searchInputEl.addEventListener('input', (e) => {
  state.search = e.target.value.trim();
  if (state.view !== 'clubDetail') renderCurrentView();
});

const setView = (viewName) => {
  state.view = viewName;
  state.previousView = viewName;
  syncViewButtons();
  renderCurrentView();
};

document.getElementById('btnViewClubs').addEventListener('click', () => setView('clubs'));
document.getElementById('btnViewMatches').addEventListener('click', () => setView('matches'));
document.getElementById('btnViewStandings').addEventListener('click', () => setView('standings'));
document.getElementById('btnViewScorers').addEventListener('click', () => setView('scorers'));

// ===== 90+3 NOTÍCIAS =====
async function fetchNewsData() {
  if (cachedNews) return cachedNews;
  const res = await fetch('/data/news.json');
  if (!res.ok) return [];
  cachedNews = await res.json();
  return cachedNews;
}

function renderNewsCard(n) {
  const primaryLogo = n.logoUrl
    ? '<img src="' + escapeHtml(n.logoUrl) + '" alt="' + escapeHtml(n.clubCode) + '" class="news-club-img" />'
    : '';
  const secondaryLogo = n.secondaryLogoUrl
    ? '<img src="' + escapeHtml(n.secondaryLogoUrl) + '" alt="" class="news-club-img secondary" />'
    : '';
  return (
    '<article class="news-card">' +
      '<div class="news-card-body">' +
        '<div class="news-meta">' +
          '<span class="news-tag">' + escapeHtml(n.tag) + '</span>' +
          '<span class="news-date">' + escapeHtml(n.date) + '</span>' +
        '</div>' +
        '<div class="news-club-pill">' +
          '<div class="news-club-logos">' + primaryLogo + secondaryLogo + '</div>' +
          '<span class="news-club-code">' + escapeHtml(n.clubCode) + '</span>' +
          '<span class="news-club-name">' + escapeHtml(n.clubName) + '</span>' +
        '</div>' +
        '<h4>' + escapeHtml(n.title) + '</h4>' +
        '<p>' + escapeHtml(n.summary) + '</p>' +
      '</div>' +
      '<div class="news-footer">' +
        '<span class="news-source">' + escapeHtml(n.source) + '</span>' +
        '<a class="news-link" href="' + escapeHtml(n.url) + '" target="_blank" rel="noopener noreferrer">Ler notícia <span>→</span></a>' +
      '</div>' +
    '</article>'
  );
}

async function loadNewsTicker() {
  if (!tickerContentEl) return;
  try {
    const items = await fetchNewsData();
    if (!items.length) return;
    const html = items
      .map(function (n) {
        return (
          '<a class="ticker-item" href="' + escapeHtml(n.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="ticker-tag">' + escapeHtml(n.clubCode) + '</span>' +
            '<span class="ticker-title">' + escapeHtml(n.title) + '</span>' +
          '</a>'
        );
      })
      .join('');
    tickerContentEl.innerHTML = html + html;
  } catch (err) {
    console.error('Erro ao carregar ticker 90+3:', err);
  }
}

async function loadNews() {
  if (!newsSection) return;
  try {
    let items = await fetchNewsData();

    if (state.selectedLeague) {
      const selectedObj = state.leagues.find((l) => l._id === state.selectedLeague);
      if (selectedObj) {
        const targetLeague = selectedObj.name.toLowerCase();
        items = items.filter((n) => (n.leagueName || '').toLowerCase() === targetLeague);
      }
    }

    if (state.search) {
      const q = state.search.toLowerCase();
      items = items.filter(
        (n) =>
          (n.title || '').toLowerCase().includes(q) ||
          (n.summary || '').toLowerCase().includes(q) ||
          (n.clubName || '').toLowerCase().includes(q) ||
          (n.clubCode || '').toLowerCase().includes(q) ||
          (n.leagueName || '').toLowerCase().includes(q)
      );
    }

    if (!items.length) {
      newsSection.innerHTML = '<div class="empty">Nenhuma notícia 90+3 encontrada para este filtro.</div>';
      return;
    }

    const grouped = {};
    items.forEach((n) => {
      const key = n.leagueName || 'Destaques';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(n);
    });

    const blocksHtml = Object.entries(grouped)
      .map(function (entry) {
        const leagueName = entry[0];
        const list = entry[1];
        return (
          '<div class="news-league-block">' +
            '<div class="news-league-title">' +
              '<h3>' + escapeHtml(leagueName) + '</h3>' +
              '<span class="news-league-count">' + list.length + ' últimas</span>' +
            '</div>' +
            '<div class="news-grid">' + list.map(renderNewsCard).join('') + '</div>' +
          '</div>'
        );
      })
      .join('');

    newsSection.innerHTML =
      '<div class="news-hero">' +
        '<div>' +
          '<h2><span class="neon-903">90+3</span> Notícias dos Clubes</h2>' +
          '<p class="news-hero-sub">As últimas notícias selecionadas exclusivamente dos clubes presentes nas 3 ligas.</p>' +
        '</div>' +
        '<span class="news-league-count">' + items.length + ' notícias · Dez 2026</span>' +
      '</div>' +
      blocksHtml;
  } catch (err) {
    newsSection.innerHTML = '<div class="empty">Não foi possível carregar as 90+3 Notícias.</div>';
  }
}

document.getElementById('btnViewNews')?.addEventListener('click', () => setView('news'));
document.getElementById('tickerOpenNews')?.addEventListener('click', () => {
  setView('news');
  newsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.getElementById('heroBtnNews')?.addEventListener('click', () => {
  setView('news');
  newsSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.getElementById('heroBtnMatches')?.addEventListener('click', () => {
  setView('matches');
  matchesSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

init();

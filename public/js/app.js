const state = {
  leagues: [],
  selectedLeague: '',
  status: '',
  search: '',
  view: 'matches',
};

const leagueTabsEl = document.getElementById('leagueTabs');
const statusFilterEl = document.getElementById('statusFilter');
const searchInputEl = document.getElementById('searchInput');
const matchesSection = document.getElementById('matchesSection');
const standingsSection = document.getElementById('standingsSection');
const scorersSection = document.getElementById('scorersSection');

const statusLabels = {
  live: { text: 'AO VIVO', cls: 'status-live' },
  finished: { text: 'TERMINADO', cls: 'status-finished' },
  scheduled: { text: 'AGENDADO', cls: 'status-scheduled' },
};

async function init() {
  await loadLeagues();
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
    btn.textContent = `${l.name}`;
    leagueTabsEl.appendChild(btn);
  });

  leagueTabsEl.addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#leagueTabs .tab').forEach((t) => t.classList.remove('active'));
    e.target.classList.add('active');
    state.selectedLeague = e.target.dataset.league;
    renderCurrentView();
  });
}

async function renderCurrentView() {
  matchesSection.style.display = state.view === 'matches' ? 'block' : 'none';
  standingsSection.style.display = state.view === 'standings' ? 'block' : 'none';
  scorersSection.style.display = state.view === 'scorers' ? 'block' : 'none';

  if (state.view === 'matches') await loadMatches();
  if (state.view === 'standings') await loadStandings();
  if (state.view === 'scorers') await loadScorers();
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

  // Agrupar jogos por liga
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
          return `
            <div class="match-row" onclick="openMatchDetail('${m._id}')">
              <span class="match-status ${st.cls}">${st.text}</span>
              <div class="team-home">${m.homeTeam?.name || 'Casa'}</div>
              <div class="score-box ${m.status === 'live' ? 'live' : ''}">${scoreText}</div>
              <div class="team-away">${m.awayTeam?.name || 'Fora'}</div>
              <span class="round-tag">J${m.round}</span>
            </div>
          `;
        })
        .join('');

      return `
        <div class="league-group">
          <div class="league-header">
            <span>${leagueTitle}</span>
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

      const rows = standings
        .map(
          (row, idx) => `
          <tr>
            <td class="num">${idx + 1}</td>
            <td><strong>${row.name}</strong></td>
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
            <span>${league.name} — Classificação</span>
            <small>${league.season}</small>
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
              <tbody>${rows}</tbody>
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

  if (!players.length) {
    scorersSection.innerHTML = `<div class="empty">Sem jogadores registados.</div>`;
    return;
  }

  const rows = players
    .map(
      (p, idx) => `
      <tr>
        <td class="num">${idx + 1}</td>
        <td><strong>${p.name}</strong></td>
        <td>${p.teamId?.name || '-'}</td>
        <td>${p.position}</td>
        <td class="num pts">${p.goals}</td>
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

window.openMatchDetail = async (id) => {
  const res = await fetch(`/api/matches/${id}`);
  const m = await res.json();
  const dateStr = new Date(m.date).toLocaleString('pt-PT');
  const eventsHtml = m.events?.length
    ? `<ul class="event-list">${m.events
        .map(
          (ev) =>
            `<li><span>⚽ ${ev.minute}' — ${ev.player?.name || ev.playerName || 'Jogador'}</span><small>${
              ev.team?.shortName || ''
            }</small></li>`
        )
        .join('')}</ul>`
    : `<p style="color:var(--muted);margin-top:0.75rem;">Sem eventos registados neste jogo.</p>`;

  document.getElementById('modalTitle').textContent = `${m.homeTeam?.name} ${m.homeScore} - ${m.awayScore} ${m.awayTeam?.name}`;
  document.getElementById('modalBody').innerHTML = `
    <p style="color:var(--muted);font-size:0.9rem;">
      ${m.leagueId?.name} • Jornada ${m.round} • ${dateStr}<br/>
      Estádio: ${m.homeTeam?.stadium || 'N/D'}
    </p>
    ${eventsHtml}
  `;
  document.getElementById('matchModal').classList.add('open');
};

document.getElementById('closeModal').addEventListener('click', () => {
  document.getElementById('matchModal').classList.remove('open');
});

statusFilterEl.addEventListener('change', (e) => {
  state.status = e.target.value;
  renderCurrentView();
});

searchInputEl.addEventListener('input', (e) => {
  state.search = e.target.value.trim();
  if (state.view === 'matches') renderCurrentView();
});

const setView = (viewName, activeBtnId) => {
  state.view = viewName;
  ['btnViewMatches', 'btnViewStandings', 'btnViewScorers'].forEach((id) => {
    document.getElementById(id).classList.toggle('btn-primary', id === activeBtnId);
  });
  renderCurrentView();
};

document.getElementById('btnViewMatches').addEventListener('click', () => setView('matches', 'btnViewMatches'));
document.getElementById('btnViewStandings').addEventListener('click', () => setView('standings', 'btnViewStandings'));
document.getElementById('btnViewScorers').addEventListener('click', () => setView('scorers', 'btnViewScorers'));

init();

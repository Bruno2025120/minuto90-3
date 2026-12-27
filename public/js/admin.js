const loginSection = document.getElementById('loginSection');
const adminPanel = document.getElementById('adminPanel');
const btnLogout = document.getElementById('btnLogout');
const toastEl = document.getElementById('toast');

let token = localStorage.getItem('minuto90_token') || '';
let allTeams = [];

function showToast(msg, isError = false) {
  toastEl.textContent = msg;
  toastEl.className = isError ? 'toast error' : 'toast';
  toastEl.style.display = 'block';
  setTimeout(() => (toastEl.style.display = 'none'), 3000);
}

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${token}`, ...extra };
}

function escapeAttr(val) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function checkSession() {
  if (!token) return showLogin();
  const res = await fetch('/api/auth/me', { headers: authHeaders() });
  if (!res.ok) return showLogin();
  const { user } = await res.json();
  if (user.role !== 'admin') {
    showToast('Esta conta não tem permissões de administrador.', true);
    return showLogin();
  }
  showPanel();
}

function showLogin() {
  loginSection.style.display = 'block';
  adminPanel.style.display = 'none';
  btnLogout.style.display = 'none';
}

async function showPanel() {
  loginSection.style.display = 'none';
  adminPanel.style.display = 'block';
  btnLogout.style.display = 'inline-block';
  await loadFormOptions();
  await loadAdminMatches();
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Erro no login.', true);
  if (data.user.role !== 'admin') return showToast('Apenas administradores podem aceder.', true);

  token = data.token;
  localStorage.setItem('minuto90_token', token);
  showToast('Sessão iniciada com sucesso!');
  showPanel();
});

btnLogout.addEventListener('click', () => {
  token = '';
  localStorage.removeItem('minuto90_token');
  showLogin();
});

async function loadFormOptions() {
  const [leaguesRes, teamsRes] = await Promise.all([fetch('/api/leagues'), fetch('/api/teams')]);
  const leagues = await leaguesRes.json();
  allTeams = await teamsRes.json();

  const leagueOpts = leagues.map((l) => `<option value="${l._id}">${l.name}</option>`).join('');
  document.getElementById('matchLeague').innerHTML = leagueOpts;
  document.getElementById('teamLeague').innerHTML = leagueOpts;

  const allTeamOpts = allTeams
    .map((t) => `<option value="${t._id}">${t.name} (${t.leagueId?.name || ''})</option>`)
    .join('');
  document.getElementById('coachTeamSelect').innerHTML = allTeamOpts;
  document.getElementById('squadTeamSelect').innerHTML = allTeamOpts;

  updateTeamDropdowns();
  loadCoachFields();
  loadAdminSquad();
}

function updateTeamDropdowns() {
  const leagueId = document.getElementById('matchLeague').value;
  const filtered = allTeams.filter((t) => (t.leagueId?._id || t.leagueId) === leagueId);
  const opts = filtered.map((t) => `<option value="${t._id}">${t.name}</option>`).join('');
  document.getElementById('matchHome').innerHTML = opts;
  document.getElementById('matchAway').innerHTML = opts;
}

function loadCoachFields() {
  const teamId = document.getElementById('coachTeamSelect').value;
  const team = allTeams.find((t) => t._id === teamId);
  const coach = team?.coach || {};
  document.getElementById('coachName').value = coach.name || '';
  document.getElementById('coachAge').value = coach.age ?? '';
  document.getElementById('coachHeight').value = coach.height ?? '';
  document.getElementById('coachMarketValue').value = coach.marketValue || '';
  document.getElementById('coachNationality').value = coach.nationality || '';
}

document.getElementById('matchLeague').addEventListener('change', updateTeamDropdowns);
document.getElementById('coachTeamSelect').addEventListener('change', loadCoachFields);
document.getElementById('squadTeamSelect').addEventListener('change', loadAdminSquad);

// Guardar Treinador
document.getElementById('coachForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const teamId = document.getElementById('coachTeamSelect').value;
  const body = {
    coach: {
      name: document.getElementById('coachName').value.trim(),
      age: document.getElementById('coachAge').value,
      height: document.getElementById('coachHeight').value,
      marketValue: document.getElementById('coachMarketValue').value.trim(),
      nationality: document.getElementById('coachNationality').value.trim().toUpperCase(),
      photoUrl: allTeams.find(t => t._id === teamId)?.coach?.photoUrl || '',
    },
  };

  const res = await fetch(`/api/teams/${teamId}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Erro ao guardar treinador.', true);

  const idx = allTeams.findIndex((t) => t._id === teamId);
  if (idx !== -1) allTeams[idx].coach = data.coach;
  showToast('Dados do treinador atualizados!');
});

// Listar plantel do clube selecionado
async function loadAdminSquad() {
  const teamId = document.getElementById('squadTeamSelect').value;
  const tbody = document.getElementById('adminSquadBody');
  if (!teamId) {
    tbody.innerHTML = '';
    return;
  }

  const res = await fetch(`/api/teams/${teamId}`);
  const team = await res.json();
  const players = team.players || [];

  if (!players.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="empty">Dados em falta — sem jogadores neste clube.</td></tr>`;
    return;
  }

  tbody.innerHTML = players
    .map(
      (p) => `
      <tr>
        <td><strong>${escapeAttr(p.name)}</strong></td>
        <td>
          <select id="ppos-${p._id}">
            ${['Guarda-Redes', 'Defesa', 'Médio', 'Avançado']
              .map((pos) => `<option value="${pos}" ${p.position === pos ? 'selected' : ''}>${pos}</option>`)
              .join('')}
          </select>
        </td>
        <td><input type="text" maxlength="3" id="pnat-${p._id}" value="${escapeAttr(p.nationality)}" placeholder="PT" style="width:65px" /></td>
        <td class="num"><input type="number" min="14" max="60" id="page-${p._id}" value="${p.age ?? ''}" placeholder="—" style="width:68px;text-align:center;" /></td>
        <td class="num"><input type="number" min="130" max="240" id="ph-${p._id}" value="${p.height ?? ''}" placeholder="—" style="width:78px;text-align:center;" /></td>
        <td><input type="text" id="pmv-${p._id}" value="${escapeAttr(p.marketValue)}" placeholder="Dados em falta" style="width:130px;" /></td>
        <td class="num"><input type="number" min="0" id="pg-${p._id}" value="${p.goals ?? 0}" style="width:62px;text-align:center;" /></td>
        <td style="display:flex;gap:0.4rem;">
          <button class="btn btn-primary btn-sm" onclick="updatePlayer('${p._id}')">Guardar</button>
          <button class="btn btn-danger btn-sm" onclick="deletePlayer('${p._id}')">Apagar</button>
        </td>
      </tr>
    `
    )
    .join('');
}

// Adicionar Jogador
document.getElementById('playerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    teamId: document.getElementById('squadTeamSelect').value,
    name: document.getElementById('playerName').value.trim(),
    position: document.getElementById('playerPosition').value,
    nationality: document.getElementById('playerNationality').value.trim().toUpperCase(),
    age: document.getElementById('playerAge').value,
    height: document.getElementById('playerHeight').value,
    marketValue: document.getElementById('playerMarketValue').value.trim(),
    goals: document.getElementById('playerGoals').value,
  };

  const res = await fetch('/api/players', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Erro ao adicionar jogador.', true);
  showToast('Jogador adicionado ao plantel!');
  e.target.reset();
  document.getElementById('playerGoals').value = 0;
  loadAdminSquad();
});

window.updatePlayer = async (id) => {
  const body = {
    position: document.getElementById(`ppos-${id}`).value,
    nationality: document.getElementById(`pnat-${id}`).value.trim().toUpperCase(),
    age: document.getElementById(`page-${id}`).value,
    height: document.getElementById(`ph-${id}`).value,
    marketValue: document.getElementById(`pmv-${id}`).value.trim(),
    goals: document.getElementById(`pg-${id}`).value,
  };
  const res = await fetch(`/api/players/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  if (!res.ok) return showToast('Erro ao atualizar jogador.', true);
  showToast('Jogador atualizado!');
};

window.deletePlayer = async (id) => {
  if (!confirm('Tem a certeza que pretende remover este jogador?')) return;
  const res = await fetch(`/api/players/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) return showToast('Erro ao remover jogador.', true);
  showToast('Jogador removido.');
  loadAdminSquad();
};

// Criar Jogo
document.getElementById('matchForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    leagueId: document.getElementById('matchLeague').value,
    homeTeam: document.getElementById('matchHome').value,
    awayTeam: document.getElementById('matchAway').value,
    round: Number(document.getElementById('matchRound').value),
    date: document.getElementById('matchDate').value,
    status: document.getElementById('matchStatus').value,
  };

  const res = await fetch('/api/matches', {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Erro ao criar jogo.', true);
  showToast('Jogo criado com sucesso!');
  loadAdminMatches();
});

// Criar Equipa com Upload
document.getElementById('teamForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData();
  fd.append('leagueId', document.getElementById('teamLeague').value);
  fd.append('name', document.getElementById('teamName').value);
  fd.append('shortName', document.getElementById('teamShort').value);
  fd.append('stadium', document.getElementById('teamStadium').value);
  const logoFile = document.getElementById('teamLogo').files[0];
  if (logoFile) fd.append('logo', logoFile);

  const res = await fetch('/api/teams', {
    method: 'POST',
    headers: authHeaders(),
    body: fd,
  });
  const data = await res.json();
  if (!res.ok) return showToast(data.message || 'Erro ao criar equipa.', true);
  showToast('Equipa criada com sucesso!');
  e.target.reset();
  loadFormOptions();
});

// Listar jogos para edição rápida
async function loadAdminMatches() {
  const res = await fetch('/api/matches?limit=200');
  const { data } = await res.json();
  const tbody = document.getElementById('adminMatchesBody');

  tbody.innerHTML = (data || [])
    .map(
      (m) => `
      <tr>
        <td>${m.leagueId?.name || '-'}</td>
        <td><strong>${m.homeTeam?.shortName}</strong> vs <strong>${m.awayTeam?.shortName}</strong></td>
        <td class="num"><input type="number" min="0" id="hs-${m._id}" value="${m.homeScore}" style="width:62px;text-align:center;" /></td>
        <td class="num"><input type="number" min="0" id="as-${m._id}" value="${m.awayScore}" style="width:62px;text-align:center;" /></td>
        <td>
          <select id="st-${m._id}">
            <option value="scheduled" ${m.status === 'scheduled' ? 'selected' : ''}>Agendado</option>
            <option value="live" ${m.status === 'live' ? 'selected' : ''}>Ao Vivo</option>
            <option value="finished" ${m.status === 'finished' ? 'selected' : ''}>Terminado</option>
          </select>
        </td>
        <td style="display:flex;gap:0.4rem;">
          <button class="btn btn-primary btn-sm" onclick="updateMatch('${m._id}')">Guardar</button>
          <button class="btn btn-danger btn-sm" onclick="deleteMatch('${m._id}')">Apagar</button>
        </td>
      </tr>
    `
    )
    .join('');
}

window.updateMatch = async (id) => {
  const body = {
    homeScore: Number(document.getElementById(`hs-${id}`).value),
    awayScore: Number(document.getElementById(`as-${id}`).value),
    status: document.getElementById(`st-${id}`).value,
  };
  const res = await fetch(`/api/matches/${id}`, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  });
  if (!res.ok) return showToast('Erro ao atualizar jogo.', true);
  showToast('Resultado atualizado!');
};

window.deleteMatch = async (id) => {
  if (!confirm('Tem a certeza que pretende apagar este jogo?')) return;
  const res = await fetch(`/api/matches/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) return showToast('Erro ao apagar jogo.', true);
  showToast('Jogo removido.');
  loadAdminMatches();
};

checkSession();

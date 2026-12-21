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

  updateTeamDropdowns();
}

function updateTeamDropdowns() {
  const leagueId = document.getElementById('matchLeague').value;
  const filtered = allTeams.filter((t) => (t.leagueId?._id || t.leagueId) === leagueId);
  const opts = filtered.map((t) => `<option value="${t._id}">${t.name}</option>`).join('');
  document.getElementById('matchHome').innerHTML = opts;
  document.getElementById('matchAway').innerHTML = opts;
}

document.getElementById('matchLeague').addEventListener('change', updateTeamDropdowns);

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
  const res = await fetch('/api/matches?limit=50');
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

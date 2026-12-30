const League = require('../models/League');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Match = require('../models/Match');

const BASE_URL = 'https://api.goal-api.com/v1';

const TARGET_LEAGUES = [
  {
    externalId: 'cmr77dvun00adrx06xz20yfxe',
    defaultName: 'Liga Portugal',
    country: 'Portugal',
    aliases: ['primeira liga', 'liga portugal', 'liga portugal betclic', 'liga nos'],
    countryAliases: ['portugal'],
    halfRounds: 17,
  },
  {
    externalId: 'cmr77dvnt006nrx063v3w622e',
    defaultName: 'La Liga',
    country: 'Espanha',
    aliases: ['la liga', 'laliga', 'laliga ea sports', 'primera division'],
    countryAliases: ['espanha', 'spain'],
    halfRounds: 19,
  },
  {
    externalId: 'cmr77dvkr005nrx06lp7rvp49',
    defaultName: 'Premier League',
    country: 'Inglaterra',
    aliases: ['premier league', 'english premier league'],
    countryAliases: ['inglaterra', 'england'],
    halfRounds: 19,
  },
];

const TEAM_ALIASES = {
  'sl benfica': 'benfica',
  'benfica': 'benfica',
  'sporting cp': 'sporting',
  'sporting lisbon': 'sporting',
  'sporting clube de portugal': 'sporting',
  'sporting': 'sporting',
  'fc porto': 'porto',
  'porto': 'porto',
  'sc braga': 'braga',
  'sporting braga': 'braga',
  'braga': 'braga',
  'gil vicente fc': 'gil vicente',
  'gil vicente': 'gil vicente',
  'cd santa clara': 'santa clara',
  'santa clara': 'santa clara',
  'athletic club': 'athletic club',
  'athletic bilbao': 'athletic club',
  'athletic club bilbao': 'athletic club',
  'atletico madrid': 'atletico madrid',
  'atletico de madrid': 'atletico madrid',
  'club atletico de madrid': 'atletico madrid',
  'fc barcelona': 'barcelona',
  'barcelona': 'barcelona',
  'real madrid cf': 'real madrid',
  'real madrid': 'real madrid',
  'real betis balompie': 'real betis',
  'real betis': 'real betis',
  'sevilla fc': 'sevilla',
  'sevilla': 'sevilla',
  'arsenal fc': 'arsenal',
  'arsenal': 'arsenal',
  'chelsea fc': 'chelsea',
  'chelsea': 'chelsea',
  'liverpool fc': 'liverpool',
  'liverpool': 'liverpool',
  'manchester city fc': 'manchester city',
  'manchester city': 'manchester city',
  'man city': 'manchester city',
  'manchester united fc': 'manchester united',
  'manchester united': 'manchester united',
  'man united': 'manchester united',
  'man utd': 'manchester united',
  'tottenham hotspur': 'tottenham',
  'tottenham hotspur fc': 'tottenham',
  'tottenham': 'tottenham',
};

const syncState = {
  isRunningFull: false,
  isRunningLive: false,
  lastFullSyncAt: null,
  lastLiveSyncAt: null,
  lastError: null,
  lastLiveCount: 0,
  schedulerActive: false,
};

function getApiKey() {
  return (process.env.GOAL_API_KEY || '').trim();
}

function isLocalAsset(url) {
  return typeof url === 'string' && /^\/?(uploads|img)\//i.test(url.trim());
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalTeamKey(name) {
  const norm = normalizeText(name);
  if (TEAM_ALIASES[norm]) return TEAM_ALIASES[norm];
  const stripped = norm
    .replace(/\b(fc|cf|sc|cd|ud|rcd|rc|ca|ac|sl|cp|sad|afc|club|clube)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return TEAM_ALIASES[stripped] || stripped || norm;
}

function makeShortName(name) {
  const cleaned = normalizeText(name)
    .replace(/\b(fc|cf|sc|cd|ud|rcd|rc|ca|ac|sl|cp|sad|afc|club|clube|de|do|da|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').filter(Boolean);
  if (words.length >= 2) {
    const code = (words[0].slice(0, 2) + words[1].slice(0, 1)).toUpperCase();
    return code.slice(0, 3);
  }
  const single = (words[0] || 'CLB').toUpperCase();
  return single.slice(0, 3).padEnd(3, 'X');
}

function mapPosition(type) {
  const t = normalizeText(type);
  if (t.includes('goal') || t.includes('keeper') || t === 'gk') return 'Guarda-Redes';
  if (t.includes('defend') || t.includes('back') || t === 'df') return 'Defesa';
  if (t.includes('midfield') || t === 'mf') return 'Médio';
  return 'Avançado';
}

function mapMatchStatus(f) {
  const st = String(f.matchStatus || '').toUpperCase();
  const per = String(f.matchPeriod || '').toUpperCase();
  if (
    st === 'FINISHED' ||
    st === 'FT' ||
    st === 'AET' ||
    st === 'PEN' ||
    st === 'AFTER_EXTRA_TIME' ||
    st === 'AFTER_PENALTIES' ||
    per === 'FINISHED'
  ) {
    return 'finished';
  }
  if (
    st === 'LIVE' ||
    st === 'IN_PLAY' ||
    st === 'FIRST_HALF' ||
    st === 'SECOND_HALF' ||
    st === 'HALF_TIME' ||
    st === 'HT' ||
    st === 'EXTRA_TIME' ||
    st === 'PENALTIES' ||
    (String(f.matchLive) === '1' && st !== 'SCHEDULED' && st !== 'POSTPONED' && st !== 'CANCELLED')
  ) {
    return 'live';
  }
  return 'scheduled';
}

function buildTimeLabel(f, status) {
  if (status === 'live') {
    const per = String(f.matchPeriod || '').toUpperCase();
    if (per === 'HALF_TIME' || String(f.matchMinute || '').toUpperCase() === 'HT') return 'INT';
    if (f.matchElapsed != null && !Number.isNaN(Number(f.matchElapsed))) {
      const extra = f.matchExtra ? `+${f.matchExtra}` : '';
      return `${f.matchElapsed}${extra}'`;
    }
    return f.matchMinute || 'LIVE';
  }
  return f.matchTime || '';
}

function formatDateLabel(matchDate, dateObj) {
  if (typeof matchDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
    const [y, m, d] = matchDate.split('-');
    return `${d}/${m}/${y}`;
  }
  if (dateObj instanceof Date && !Number.isNaN(dateObj.getTime())) {
    const d = String(dateObj.getUTCDate()).padStart(2, '0');
    const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${dateObj.getUTCFullYear()}`;
  }
  return '';
}

function parseFixtureDate(f) {
  if (f.kickoffUtc) {
    const d = new Date(f.kickoffUtc);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (f.matchDate) {
    const time = f.matchTime && /^\d{2}:\d{2}/.test(f.matchTime) ? f.matchTime : '15:00';
    const d = new Date(`${f.matchDate}T${time}:00Z`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}

function isCurrentSeasonFixture(f, dateObj) {
  if (f.leagueYear) {
    return String(f.leagueYear).includes('2026/2027') || String(f.leagueYear).includes('2026-2027');
  }
  const ts = dateObj.getTime();
  return ts >= Date.parse('2026-07-01T00:00:00Z') && ts <= Date.parse('2027-07-31T23:59:59Z');
}

function parseStatNum(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseFloat(String(val).replace('%', '').trim());
  if (Number.isNaN(n) || n < 0) return null;
  return Math.round(n);
}

function clampMinute(val) {
  const n = parseInt(String(val || '1'), 10);
  if (Number.isNaN(n) || n < 1) return 1;
  if (n > 120) return 120;
  return n;
}

async function fetchGoalApi(endpoint) {
  const key = getApiKey();
  if (!key) throw new Error('GOAL_API_KEY não configurada no ambiente.');

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GOAL API ${res.status} em ${endpoint}: ${body.slice(0, 180)}`);
  }

  return res.json();
}

async function findOrSyncLeague(cfg) {
  const apiRes = await fetchGoalApi(`/leagues/${cfg.externalId}`);
  const apiLeague = apiRes.data || {};

  let league = await League.findOne({ externalId: cfg.externalId });
  if (!league) {
    const allLeagues = await League.find();
    league = allLeagues.find((l) => {
      const n = normalizeText(l.name);
      const c = normalizeText(l.country);
      return cfg.aliases.includes(n) || cfg.countryAliases.includes(c);
    });
  }

  if (league) {
    league.externalId = cfg.externalId;
    if (apiLeague.season) league.season = apiLeague.season;
    if (!isLocalAsset(league.logoUrl) && apiLeague.logo) {
      league.logoUrl = apiLeague.logo;
    }
    await league.save();
    return league;
  }

  return League.create({
    externalId: cfg.externalId,
    name: cfg.defaultName,
    country: cfg.country,
    season: apiLeague.season || '2026/2027',
    logoUrl: apiLeague.logo || '',
  });
}

async function upsertTeam(league, apiTeam, existingTeams) {
  const extId = apiTeam.id;
  const rawName = (apiTeam.name || '').trim();
  if (!extId || !rawName) return null;

  let team = existingTeams.find((t) => t.externalId === extId);
  if (!team) {
    const key = canonicalTeamKey(rawName);
    team = existingTeams.find((t) => canonicalTeamKey(t.name) === key);
  }

  if (team) {
    team.externalId = extId;
    team.leagueId = league._id;
    if (!isLocalAsset(team.logoUrl) && apiTeam.badge) {
      team.logoUrl = apiTeam.badge;
    }
    if (apiTeam.venueName && (!team.stadium || team.stadium === 'Estádio Municipal')) {
      team.stadium = apiTeam.venueName;
    }
    await team.save();
    return team;
  }

  const created = await Team.create({
    externalId: extId,
    name: rawName,
    shortName: makeShortName(rawName),
    stadium: apiTeam.venueName || 'Estádio Municipal',
    logoUrl: apiTeam.badge || '',
    leagueId: league._id,
  });
  existingTeams.push(created);
  return created;
}

async function syncTeamSquadAndCoach(team) {
  let playersSynced = 0;

  try {
    const res = await fetchGoalApi(`/teams/${team.externalId}/players?limit=100`);
    const apiPlayers = Array.isArray(res.data) ? res.data : [];
    const existingPlayers = await Player.find({ teamId: team._id });

    for (const p of apiPlayers) {
      if (!p.name) continue;
      let player =
        existingPlayers.find((ep) => p.id && ep.externalId === p.id) ||
        existingPlayers.find((ep) => p.apiId && ep.apiId === String(p.apiId)) ||
        existingPlayers.find((ep) => normalizeText(ep.name) === normalizeText(p.name));

      const num = parseInt(p.number, 10);
      const validNumber = !Number.isNaN(num) && num >= 1 && num <= 99 ? num : null;
      const age = parseInt(p.age, 10);
      const validAge = !Number.isNaN(age) && age >= 14 && age <= 60 ? age : null;
      const goals = parseInt(p.goals, 10);
      const validGoals = !Number.isNaN(goals) && goals >= 0 ? goals : 0;

      if (player) {
        if (p.id) player.externalId = p.id;
        if (p.apiId) player.apiId = String(p.apiId);
        player.position = mapPosition(p.type);
        if (validAge !== null) player.age = validAge;
        if (validNumber !== null) player.number = validNumber;
        player.goals = validGoals;
        if (!isLocalAsset(player.photoUrl) && p.image) {
          player.photoUrl = p.image;
        }
        await player.save();
      } else {
        const created = await Player.create({
          externalId: p.id || undefined,
          apiId: p.apiId ? String(p.apiId) : undefined,
          name: p.name.trim(),
          nationality: '',
          position: mapPosition(p.type),
          age: validAge,
          photoUrl: p.image || '',
          number: validNumber,
          goals: validGoals,
          teamId: team._id,
        });
        existingPlayers.push(created);
      }
      playersSynced += 1;
    }
  } catch (err) {
    console.warn(`[GOAL API] Aviso plantel ${team.name}: ${err.message}`);
  }

  try {
    const coachRes = await fetchGoalApi(`/coaches/team/${team.externalId}`);
    const list = Array.isArray(coachRes.data) ? coachRes.data : coachRes.data ? [coachRes.data] : [];
    const coach = list.find((c) => c && c.name);
    if (coach && coach.name) {
      team.coach = team.coach || {};
      if (!team.coach.name || !isLocalAsset(team.coach.photoUrl)) {
        team.coach.name = coach.name.trim();
        await team.save();
      }
    }
  } catch (_) {
    // Endpoint de treinador opcional
  }

  return playersSynced;
}

async function syncMatchDetails(matchOrId) {
  const match = typeof matchOrId === 'string' ? await Match.findById(matchOrId) : matchOrId;
  if (!match || !match.externalId) return match;

  // 1) Eventos (golos e cartões)
  try {
    const evRes = await fetchGoalApi(`/fixtures/${match.externalId}/events`);
    const grouped = evRes.grouped || {};
    const goalsList = Array.isArray(grouped.goals)
      ? grouped.goals
      : Array.isArray(evRes.data)
        ? evRes.data.filter((e) => String(e.type || '').toUpperCase() === 'GOAL')
        : [];
    const cardsList = Array.isArray(grouped.cards) ? grouped.cards : [];

    const apiIds = new Set();
    goalsList.forEach((g) => {
      if (g.homeScorerId) apiIds.add(String(g.homeScorerId));
      if (g.awayScorerId) apiIds.add(String(g.awayScorerId));
    });
    cardsList.forEach((c) => {
      if (c.homePlayerId) apiIds.add(String(c.homePlayerId));
      if (c.awayPlayerId) apiIds.add(String(c.awayPlayerId));
    });

    const playerMap = new Map();
    if (apiIds.size > 0) {
      const players = await Player.find({ apiId: { $in: Array.from(apiIds) } }).select('_id apiId');
      players.forEach((p) => playerMap.set(String(p.apiId), p._id));
    }

    const mappedEvents = [];

    for (const g of goalsList) {
      const isHome = Boolean(g.homeScorer);
      const playerName = (g.homeScorer || g.awayScorer || '').trim();
      if (!playerName) continue;
      const pApiId = g.homeScorerId || g.awayScorerId;
      mappedEvents.push({
        minute: clampMinute(g.timeNum ?? g.time),
        type: 'goal',
        team: isHome ? match.homeTeam : match.awayTeam,
        player: pApiId ? playerMap.get(String(pApiId)) : undefined,
        playerName,
      });
    }

    for (const c of cardsList) {
      const isHome = Boolean(c.homeFault);
      const playerName = (c.homeFault || c.awayFault || '').trim();
      if (!playerName) continue;
      const pApiId = c.homePlayerId || c.awayPlayerId;
      const cardStr = String(c.card || '').toLowerCase();
      mappedEvents.push({
        minute: clampMinute(c.timeNum ?? c.time),
        type: cardStr.includes('red') ? 'red_card' : 'yellow_card',
        team: isHome ? match.homeTeam : match.awayTeam,
        player: pApiId ? playerMap.get(String(pApiId)) : undefined,
        playerName,
      });
    }

    mappedEvents.sort((a, b) => a.minute - b.minute);
    match.events = mappedEvents;
  } catch (err) {
    console.warn(`[GOAL API] Aviso eventos jogo ${match.externalId}: ${err.message}`);
  }

  // 2) Estatísticas
  try {
    const stRes = await fetchGoalApi(`/fixtures/${match.externalId}/statistics`);
    const rows = stRes?.data?.match?.fullTime;
    if (Array.isArray(rows) && rows.length > 0) {
      const stats = {
        shots: { home: null, away: null },
        shotsOnTarget: { home: null, away: null },
        possession: { home: null, away: null },
        passes: { home: null, away: null },
        passAccuracy: { home: null, away: null },
        fouls: { home: null, away: null },
        yellowCards: { home: null, away: null },
        redCards: { home: null, away: null },
        offsides: { home: null, away: null },
        corners: { home: null, away: null },
      };

      let accuratePasses = null;

      for (const row of rows) {
        const label = normalizeText(row.type);
        const home = parseStatNum(row.home);
        const away = parseStatNum(row.away);
        if (home === null && away === null) continue;

        if (label === 'shots total' || label === 'total shots') {
          stats.shots = { home, away };
        } else if (label === 'shots on goal' || label === 'shots on target') {
          stats.shotsOnTarget = { home, away };
        } else if (label === 'on target' && stats.shotsOnTarget.home === null) {
          stats.shotsOnTarget = { home, away };
        } else if (label === 'ball possession' || label === 'possession') {
          if (stats.possession.home === null) stats.possession = { home, away };
        } else if (label === 'passes total' || label === 'total passes' || label === 'passes') {
          stats.passes = { home, away };
        } else if (label === 'pass accuracy' || label === 'passes %') {
          stats.passAccuracy = { home, away };
        } else if (label === 'passes accurate' || label === 'accurate passes') {
          accuratePasses = { home, away };
        } else if (label === 'fouls') {
          stats.fouls = { home, away };
        } else if (label === 'yellow cards') {
          stats.yellowCards = { home, away };
        } else if (label === 'red cards') {
          stats.redCards = { home, away };
        } else if (label === 'offsides') {
          stats.offsides = { home, away };
        } else if (label === 'corners' || label === 'corner kicks') {
          stats.corners = { home, away };
        }
      }

      if (
        stats.passAccuracy.home === null &&
        accuratePasses &&
        stats.passes.home > 0 &&
        stats.passes.away > 0
      ) {
        stats.passAccuracy = {
          home: Math.min(100, Math.round((accuratePasses.home / stats.passes.home) * 100)),
          away: Math.min(100, Math.round((accuratePasses.away / stats.passes.away) * 100)),
        };
      }

      match.stats = stats;
    }
  } catch (err) {
    console.warn(`[GOAL API] Aviso estatísticas jogo ${match.externalId}: ${err.message}`);
  }

  match.lastDetailsSyncAt = new Date();
  await match.save();
  return match;
}

async function upsertFixture(f, league, halfRounds, teamByExtId, existingTeams) {
  const dateObj = parseFixtureDate(f);
  if (!isCurrentSeasonFixture(f, dateObj)) return null;

  let homeTeam = teamByExtId.get(f.homeTeamId);
  if (!homeTeam && f.homeTeamId) {
    homeTeam = await upsertTeam(
      league,
      {
        id: f.homeTeamId,
        name: f.homeTeam?.name || f.homeTeamName,
        badge: f.homeTeam?.badge || f.teamHomeBadge || '',
      },
      existingTeams
    );
    if (homeTeam) teamByExtId.set(f.homeTeamId, homeTeam);
  }

  let awayTeam = teamByExtId.get(f.awayTeamId);
  if (!awayTeam && f.awayTeamId) {
    awayTeam = await upsertTeam(
      league,
      {
        id: f.awayTeamId,
        name: f.awayTeam?.name || f.awayTeamName,
        badge: f.awayTeam?.badge || f.teamAwayBadge || '',
      },
      existingTeams
    );
    if (awayTeam) teamByExtId.set(f.awayTeamId, awayTeam);
  }

  if (!homeTeam || !awayTeam || homeTeam._id.equals(awayTeam._id)) return null;

  const status = mapMatchStatus(f);
  const roundNum = Math.max(1, parseInt(f.matchRound, 10) || 1);
  const leg = roundNum > halfRounds ? 2 : 1;
  const homeScore = f.homeTeamScore !== null && f.homeTeamScore !== '' ? Math.max(0, parseInt(f.homeTeamScore, 10) || 0) : 0;
  const awayScore = f.awayTeamScore !== null && f.awayTeamScore !== '' ? Math.max(0, parseInt(f.awayTeamScore, 10) || 0) : 0;

  const payload = {
    externalId: f.id,
    leagueId: league._id,
    homeTeam: homeTeam._id,
    awayTeam: awayTeam._id,
    homeScore,
    awayScore,
    round: roundNum,
    leg,
    timeLabel: buildTimeLabel(f, status),
    dateLabel: formatDateLabel(f.matchDate, dateObj),
    date: dateObj,
    status,
  };

  return Match.findOneAndUpdate(
    { externalId: f.id },
    { $set: payload },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function syncAll({ includeSquads = true, includeRecentDetails = true } = {}) {
  if (!getApiKey()) {
    throw new Error('GOAL_API_KEY não está definida no .env.');
  }
  if (syncState.isRunningFull) {
    return { skipped: true, message: 'Sincronização completa já em curso.' };
  }

  syncState.isRunningFull = true;
  syncState.lastError = null;
  const summary = { leagues: 0, teams: 0, players: 0, matches: 0, details: 0 };

  try {
    for (const cfg of TARGET_LEAGUES) {
      const league = await findOrSyncLeague(cfg);
      summary.leagues += 1;

      const existingTeams = await Team.find({ leagueId: league._id });
      const teamsRes = await fetchGoalApi(`/leagues/${cfg.externalId}/teams?limit=100`);
      const apiTeams = Array.isArray(teamsRes.data) ? teamsRes.data : [];
      const apiTeamsById = new Map(apiTeams.map((t) => [t.id, t]));

      // Buscar jogos 2026/2027 primeiro para identificar apenas as equipas ativas
      let offset = 0;
      const limit = 100;
      const seasonFixtures = [];
      const activeTeamExtIds = new Set();

      while (offset < 1000) {
        const fixRes = await fetchGoalApi(`/leagues/${cfg.externalId}/fixtures?limit=${limit}&offset=${offset}`);
        const fixtures = Array.isArray(fixRes.data) ? fixRes.data : [];
        if (fixtures.length === 0) break;

        for (const f of fixtures) {
          const d = parseFixtureDate(f);
          if (isCurrentSeasonFixture(f, d)) {
            seasonFixtures.push(f);
            if (f.homeTeamId) activeTeamExtIds.add(f.homeTeamId);
            if (f.awayTeamId) activeTeamExtIds.add(f.awayTeamId);
          }
        }

        const allOlder =
          seasonFixtures.length > 0 &&
          fixtures.every((f) => parseFixtureDate(f).getTime() < Date.parse('2026-07-01T00:00:00Z'));
        if (allOlder || !fixRes.pagination?.hasMore || fixtures.length < limit) break;
        offset += limit;
      }

      const teamByExtId = new Map();
      for (const extId of activeTeamExtIds) {
        const apiTeam = apiTeamsById.get(extId);
        if (!apiTeam) continue;
        const team = await upsertTeam(league, apiTeam, existingTeams);
        if (team) {
          teamByExtId.set(extId, team);
          summary.teams += 1;
          if (includeSquads) {
            summary.players += await syncTeamSquadAndCoach(team);
          }
        }
      }

      let syncedInLeague = 0;
      const recentToDetail = [];
      for (const f of seasonFixtures) {
        const saved = await upsertFixture(f, league, cfg.halfRounds, teamByExtId, existingTeams);
        if (saved) {
          syncedInLeague += 1;
          summary.matches += 1;
          if (saved.status === 'live' || saved.status === 'finished') {
            recentToDetail.push(saved);
          }
        }
      }

      // Limpar jogos manuais antigos (sem externalId) desta liga apenas depois de os reais entrarem
      if (syncedInLeague > 0) {
        await Match.deleteMany({
          leagueId: league._id,
          $or: [{ externalId: { $exists: false } }, { externalId: null }, { externalId: '' }],
        });
      }

      if (includeRecentDetails && recentToDetail.length > 0) {
        recentToDetail.sort((a, b) => b.date.getTime() - a.date.getTime());
        const latest = recentToDetail.slice(0, 6);
        for (const m of latest) {
          await syncMatchDetails(m);
          summary.details += 1;
        }
      }
    }

    syncState.lastFullSyncAt = new Date();
    return summary;
  } catch (err) {
    syncState.lastError = err.message;
    throw err;
  } finally {
    syncState.isRunningFull = false;
  }
}

async function syncLiveMatches() {
  if (!getApiKey() || syncState.isRunningLive || syncState.isRunningFull) {
    return { skipped: true };
  }

  syncState.isRunningLive = true;
  try {
    const targetExtIds = new Set(TARGET_LEAGUES.map((l) => l.externalId));
    const liveRes = await fetchGoalApi('/fixtures/live');
    const liveFixtures = (Array.isArray(liveRes.data) ? liveRes.data : []).filter((f) =>
      targetExtIds.has(f.leagueId)
    );

    const leagues = await League.find({ externalId: { $in: Array.from(targetExtIds) } });
    const leagueByExtId = new Map(leagues.map((l) => [l.externalId, l]));

    const activeExtIds = new Set();
    let updated = 0;

    for (const f of liveFixtures) {
      const league = leagueByExtId.get(f.leagueId);
      const cfg = TARGET_LEAGUES.find((c) => c.externalId === f.leagueId);
      if (!league || !cfg) continue;

      const existingTeams = await Team.find({ leagueId: league._id });
      const teamByExtId = new Map(existingTeams.filter((t) => t.externalId).map((t) => [t.externalId, t]));

      const saved = await upsertFixture(f, league, cfg.halfRounds, teamByExtId, existingTeams);
      if (saved) {
        activeExtIds.add(f.id);
        updated += 1;
        const stale = !saved.lastDetailsSyncAt || Date.now() - saved.lastDetailsSyncAt.getTime() > 90 * 1000;
        if (stale) {
          await syncMatchDetails(saved);
        }
      }
    }

    // Fechar jogos que estavam 'live' ou já deviam ter começado e saíram de /fixtures/live
    const now = new Date();
    const pendingMatches = await Match.find({
      externalId: { $exists: true, $ne: null },
      $or: [
        { status: 'live' },
        {
          status: 'scheduled',
          date: {
            $lte: new Date(now.getTime() - 10 * 60 * 1000),
            $gte: new Date(now.getTime() - 4 * 60 * 60 * 1000),
          },
        },
      ],
    }).limit(15);

    for (const m of pendingMatches) {
      if (activeExtIds.has(m.externalId)) continue;
      try {
        const singleRes = await fetchGoalApi(`/fixtures/${m.externalId}`);
        const f = singleRes.data;
        if (!f) continue;

        const league = await League.findById(m.leagueId);
        const cfg = TARGET_LEAGUES.find((c) => c.externalId === league?.externalId);
        if (!league || !cfg) continue;

        const existingTeams = await Team.find({ leagueId: league._id });
        const teamByExtId = new Map(existingTeams.filter((t) => t.externalId).map((t) => [t.externalId, t]));

        const saved = await upsertFixture(f, league, cfg.halfRounds, teamByExtId, existingTeams);
        if (saved && saved.status === 'finished') {
          await syncMatchDetails(saved);
          updated += 1;
        }
      } catch (err) {
        console.warn(`[GOAL API] Aviso fechar jogo ${m.externalId}: ${err.message}`);
      }
    }

    syncState.lastLiveSyncAt = new Date();
    syncState.lastLiveCount = activeExtIds.size;
    return { liveCount: activeExtIds.size, updated };
  } catch (err) {
    syncState.lastError = err.message;
    console.warn(`[GOAL API] Erro syncLiveMatches: ${err.message}`);
    return { error: err.message };
  } finally {
    syncState.isRunningLive = false;
  }
}

function startRealtimeSync() {
  if (syncState.schedulerActive) return;
  if (!getApiKey()) {
    console.log('[GOAL API] GOAL_API_KEY não configurada — sincronização em tempo real desativada.');
    return;
  }

  syncState.schedulerActive = true;
  console.log('[GOAL API] Motor de tempo real ativo (60s durante jogos / 15m em espera).');

  let lastIdleLiveCheck = 0;

  // Tick a cada 60 segundos — só chama a API se houver jogos ativos/iminentes ou de 15 em 15 minutos
  setInterval(async () => {
    try {
      const now = Date.now();
      const activeWindow = await Match.countDocuments({
        externalId: { $exists: true, $ne: null },
        $or: [
          { status: 'live' },
          {
            status: 'scheduled',
            date: {
              $gte: new Date(now - 3.5 * 60 * 60 * 1000),
              $lte: new Date(now + 15 * 60 * 1000),
            },
          },
        ],
      });

      if (activeWindow > 0 || now - lastIdleLiveCheck >= 15 * 60 * 1000) {
        lastIdleLiveCheck = now;
        await syncLiveMatches();
      }
    } catch (err) {
      console.warn(`[GOAL API] Erro no ciclo live: ${err.message}`);
    }
  }, 60 * 1000);

  // Atualização de calendários e resultados de 6 em 6 horas (sem repetir plantéis todos os dias)
  setInterval(async () => {
    try {
      await syncAll({ includeSquads: false, includeRecentDetails: false });
    } catch (err) {
      console.warn(`[GOAL API] Erro na atualização periódica: ${err.message}`);
    }
  }, 6 * 60 * 60 * 1000);
}

function getSyncStatus() {
  return {
    configured: Boolean(getApiKey()),
    ...syncState,
  };
}

module.exports = {
  TARGET_LEAGUES,
  syncAll,
  syncLiveMatches,
  syncMatchDetails,
  startRealtimeSync,
  getSyncStatus,
};

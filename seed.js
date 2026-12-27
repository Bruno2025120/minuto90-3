require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const League = require('./models/League');
const Team = require('./models/Team');
const Player = require('./models/Player');
const Match = require('./models/Match');
const User = require('./models/User');
const squadsByShort = require('./data/squadsData');
const laligaStatsData = require('./data/laligaStats.json');
const ligaPtStatsData = require('./data/ligaPtStats.json');
const premierLeagueStatsData = require('./data/premierLeagueStats.json');

// Desconta das baseStats os jogos que são inseridos abaixo com status 'finished'.
// Assim, a soma (baseStats + jogos terminados em Match) mantém a tabela coerente
// e qualquer edição/novo jogo no painel admin atualiza a classificação automaticamente.
const subtractFinishedMatchesFromBase = (teamDocs, matches) => {
  const byId = new Map(teamDocs.map((doc) => [doc._id.toString(), doc]));
  const modified = new Set();

  matches
    .filter((m) => m.status === 'finished')
    .forEach((m) => {
      const home = byId.get(m.homeTeam.toString());
      const away = byId.get(m.awayTeam.toString());
      if (!home || !away) return;
      modified.add(home);
      modified.add(away);

      home.baseStats.played = Math.max(0, home.baseStats.played - 1);
      away.baseStats.played = Math.max(0, away.baseStats.played - 1);
      home.baseStats.goalsFor = Math.max(0, home.baseStats.goalsFor - m.homeScore);
      home.baseStats.goalsAgainst = Math.max(0, home.baseStats.goalsAgainst - m.awayScore);
      away.baseStats.goalsFor = Math.max(0, away.baseStats.goalsFor - m.awayScore);
      away.baseStats.goalsAgainst = Math.max(0, away.baseStats.goalsAgainst - m.homeScore);

      if (m.homeScore > m.awayScore) {
        home.baseStats.won = Math.max(0, home.baseStats.won - 1);
        home.baseStats.points = Math.max(0, home.baseStats.points - 3);
        away.baseStats.lost = Math.max(0, away.baseStats.lost - 1);
      } else if (m.homeScore < m.awayScore) {
        away.baseStats.won = Math.max(0, away.baseStats.won - 1);
        away.baseStats.points = Math.max(0, away.baseStats.points - 3);
        home.baseStats.lost = Math.max(0, home.baseStats.lost - 1);
      } else {
        home.baseStats.drawn = Math.max(0, home.baseStats.drawn - 1);
        away.baseStats.drawn = Math.max(0, away.baseStats.drawn - 1);
        home.baseStats.points = Math.max(0, home.baseStats.points - 1);
        away.baseStats.points = Math.max(0, away.baseStats.points - 1);
      }
    });

  return [...modified];
};

const emptyCoach = () => ({
  name: '',
  age: null,
  height: null,
  marketValue: '',
  photoUrl: '',
});

const seedData = async () => {
  try {
    await connectDB();

    console.log('[Seed] A limpar coleções antigas...');
    await Promise.all([
      League.deleteMany(),
      Team.deleteMany(),
      Player.deleteMany(),
      Match.deleteMany(),
      User.deleteMany(),
    ]);

    // 1. Utilizadores (Admin + User)
    const adminHash = await bcrypt.hash('admin123', 10);
    const userHash = await bcrypt.hash('user123', 10);
    await User.insertMany([
      { name: 'Administrador Minuto90+3', email: 'admin@minuto90.pt', passwordHash: adminHash, role: 'admin' },
      { name: 'Adepto Demo', email: 'user@minuto90.pt', passwordHash: userHash, role: 'user' },
    ]);

    // 2. As 3 Ligas (época 2026/2027)
    const [ligaPT, laLiga, premier] = await League.insertMany([
      { name: 'Liga Portugal', country: 'Portugal', season: '2026/2027' },
      { name: 'La Liga', country: 'Espanha', season: '2026/2027' },
      { name: 'Premier League', country: 'Inglaterra', season: '2026/2027' },
    ]);

    // 3. Apenas os 18 Clubes selecionados (6 por liga)
    // Treinadores ficam vazios (aparecem como 'Dados em falta' até serem preenchidos no Painel Admin)
    const teamInputs = [
      // Liga Portugal (6 clubes)
      { name: 'FC Porto', shortName: 'FCP', stadium: 'Estádio do Dragão', logoUrl: '/uploads/fc-porto.png', leagueId: ligaPT._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'SL Benfica', shortName: 'SLB', stadium: 'Estádio da Luz', logoUrl: '/uploads/benfica.png', leagueId: ligaPT._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Sporting CP', shortName: 'SCP', stadium: 'Estádio José Alvalade', logoUrl: '/uploads/sporting-cp.png', leagueId: ligaPT._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Santa Clara', shortName: 'STA', stadium: 'Estádio de São Miguel', logoUrl: '/uploads/santa-clara.png', leagueId: ligaPT._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'SC Braga', shortName: 'SCB', stadium: 'Estádio Municipal de Braga', logoUrl: '/uploads/braga.png', leagueId: ligaPT._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Gil Vicente', shortName: 'GIL', stadium: 'Estádio Cidade de Barcelos', logoUrl: '/uploads/gil-vicente.png', leagueId: ligaPT._id, coach: {"name":"Luís Pinto","age":37,"height":null,"marketValue":""}, baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },

      // La Liga (6 clubes)
      { name: 'FC Barcelona', shortName: 'BAR', stadium: 'Spotify Camp Nou', logoUrl: '/uploads/barcelona.png', leagueId: laLiga._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Real Madrid', shortName: 'RMA', stadium: 'Santiago Bernabéu', logoUrl: '/uploads/real-madrid.png', leagueId: laLiga._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Atlético de Madrid', shortName: 'ATM', stadium: 'Riyadh Air Metropolitano', logoUrl: '/uploads/atletico-madrid.png', leagueId: laLiga._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Real Betis', shortName: 'BET', stadium: 'Estadio Benito Villamarín', logoUrl: '/uploads/real-betis.png', leagueId: laLiga._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Sevilla', shortName: 'SEV', stadium: 'Estadio Ramón Sánchez-Pizjuán', logoUrl: '/uploads/sevilla.png', leagueId: laLiga._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Athletic Club', shortName: 'ATH', stadium: 'San Mamés', logoUrl: '/uploads/athletic-club.png', leagueId: laLiga._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },

      // Premier League — Big 6 (6 clubes)
      { name: 'Arsenal', shortName: 'ARS', stadium: 'Emirates Stadium', logoUrl: '/uploads/arsenal.png', leagueId: premier._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Manchester City', shortName: 'MCI', stadium: 'Etihad Stadium', logoUrl: '/uploads/manchester-city.png', leagueId: premier._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Liverpool', shortName: 'LIV', stadium: 'Anfield', logoUrl: '/uploads/liverpool.png', leagueId: premier._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Chelsea', shortName: 'CHE', stadium: 'Stamford Bridge', logoUrl: '/uploads/chelsea.png', leagueId: premier._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Tottenham Hotspur', shortName: 'TOT', stadium: 'Tottenham Hotspur Stadium', logoUrl: '/uploads/tottenham.png', leagueId: premier._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
      { name: 'Manchester United', shortName: 'MUN', stadium: 'Old Trafford', logoUrl: '/uploads/manchester-united.png', leagueId: premier._id, coach: emptyCoach(), baseStats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 } },
    ];

    const teams = await Team.insertMany(teamInputs);
    const t = Object.fromEntries(teams.map((team) => [team.shortName, team]));

    // 4. Plantéis completos (552 jogadores do documento Word; Athletic Club fica sem plantel -> 'Dados em falta')
    const featuredGoals = {
      'ARS:Saka Bukayo': 10,
      'ARS:Bukayo Saka': 10,
      'LIV:Isak Alexander': 13,
      'LIV:Alexander Isak': 13,
      'MCI:Haaland Erling': 15,
      'MCI:Erling Haaland': 15,
      'CHE:Palmer Cole': 11,
      'CHE:Cole Palmer': 11,
    };

    const playerDocsToInsert = [];
    for (const [shortName, squad] of Object.entries(squadsByShort)) {
      const team = t[shortName];
      if (!team || !Array.isArray(squad)) continue;
      for (const pl of squad) {
        const key = `${shortName}:${pl.name}`;
        playerDocsToInsert.push({
          name: pl.name,
          position: pl.position,
          age: pl.age ?? null,
          height: pl.height ?? null,
          marketValue: pl.marketValue || '',
          photoUrl: '',
          number: null,
          goals: featuredGoals[key] || 0,
          teamId: team._id,
        });
      }
    }

    const insertedPlayers = await Player.insertMany(playerDocsToInsert);
    const findPlayer = (shortName, name) => {
      const teamId = t[shortName]._id.toString();
      return insertedPlayers.find(
        (pl) => pl.teamId.toString() === teamId && pl.name === name
      );
    };

    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000);
    const daysAhead = (d) => new Date(now.getTime() + d * 86400000);

    const makeGoalEvent = (minute, shortName, playerName) => {
      const pl = findPlayer(shortName, playerName);
      return {
        minute,
        type: 'goal',
        team: t[shortName]._id,
        ...(pl ? { player: pl._id } : {}),
        playerName,
      };
    };

    // Mapa das 16 estatísticas confirmadas da La Liga (chave: "HOME-AWAY")
    const laligaStatsMap = new Map(
      (laligaStatsData.matches || []).map((entry) => [
        `${entry.home}-${entry.away}`,
        entry.stats,
      ])
    );

    // 12:00 UTC evita desvios de dia na conversão para Europe/Lisbon (WET/WEST)
    const utcDate = (isoDate) => new Date(`${isoDate}T12:00:00Z`);

    const makeLaLigaMatch = ({ date, home, away, homeScore = 0, awayScore = 0, round, leg, status, timeLabel = '' }) => ({
      leagueId: laLiga._id,
      homeTeam: t[home]._id,
      awayTeam: t[away]._id,
      homeScore,
      awayScore,
      round,
      leg,
      timeLabel,
      date: utcDate(date),
      status,
      events: [],
      stats: status === 'finished' ? (laligaStatsMap.get(`${home}-${away}`) || null) : null,
    });

    // Mapa das 12 estatísticas confirmadas da Liga Portugal (chave: "HOME-AWAY")
    const ligaPtStatsMap = new Map(
      (ligaPtStatsData.matches || []).map((entry) => [
        `${entry.home}-${entry.away}`,
        entry.stats,
      ])
    );

    const makeLigaPtMatch = ({ date, time = '', home, away, homeScore = 0, awayScore = 0, round, leg, status, timeLabel = '' }) => ({
      leagueId: ligaPT._id,
      homeTeam: t[home]._id,
      awayTeam: t[away]._id,
      homeScore,
      awayScore,
      round,
      leg,
      timeLabel,
      date: time ? new Date(`${date}T${time}:00Z`) : utcDate(date),
      status,
      events: [],
      stats: status === 'finished' ? (ligaPtStatsMap.get(`${home}-${away}`) || null) : null,
    });

    // Mapa das 14 estatísticas confirmadas da Premier League (chave: "HOME-AWAY")
    const premierStatsMap = new Map(
      (premierLeagueStatsData.matches || []).map((entry) => [
        `${entry.home}-${entry.away}`,
        entry.stats,
      ])
    );

    const makePremierMatch = ({ date, time = '', home, away, homeScore = 0, awayScore = 0, round, leg, status, timeLabel = '', dateLabel = '' }) => ({
      leagueId: premier._id,
      homeTeam: t[home]._id,
      awayTeam: t[away]._id,
      homeScore,
      awayScore,
      round,
      leg,
      timeLabel,
      dateLabel,
      date: time ? new Date(`${date}T${time}:00Z`) : utcDate(date),
      status,
      events: [],
      stats: status === 'finished' ? (premierStatsMap.get(`${home}-${away}`) || null) : null,
    });

    // 5. Jogos (30 reais da Liga Portugal + 30 reais da La Liga + 30 reais da Premier League)
    const matchInputs = [
      // Liga Portugal — 1.ª Volta (12 terminados em 2026 com estatísticas + 3 agendados)
      makeLigaPtMatch({ date: '2026-11-29', home: 'FCP', away: 'SCP', homeScore: 2, awayScore: 0, round: 1, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2026-10-26', home: 'STA', away: 'SLB', homeScore: 1, awayScore: 2, round: 1, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2026-09-20', home: 'FCP', away: 'SLB', homeScore: 3, awayScore: 1, round: 2, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2026-09-20', home: 'STA', away: 'SCB', homeScore: 0, awayScore: 0, round: 2, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2026-12-05', home: 'STA', away: 'FCP', homeScore: 2, awayScore: 2, round: 3, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2026-10-09', home: 'SCB', away: 'SCP', homeScore: 1, awayScore: 3, round: 3, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2026-12-14', home: 'SLB', away: 'SCB', homeScore: 3, awayScore: 2, round: 4, leg: 1, status: 'finished' }),
      makeLigaPtMatch({ date: '2027-01-02', time: '20:30', home: 'SCP', away: 'STA', round: 4, leg: 1, status: 'scheduled', timeLabel: '20:30' }),
      makeLigaPtMatch({ date: '2027-01-10', time: '20:30', home: 'SCB', away: 'FCP', round: 5, leg: 1, status: 'scheduled', timeLabel: '20:30' }),
      makeLigaPtMatch({ date: '2026-12-29', time: '20:45', home: 'SLB', away: 'SCP', round: 5, leg: 1, status: 'scheduled', timeLabel: '20:45' }),

      // Liga Portugal — 2.ª Volta (15 jogos agendados em 2027)
      makeLigaPtMatch({ date: '2027-04-10', home: 'SCP', away: 'FCP', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-03-14', home: 'SLB', away: 'STA', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-02-28', home: 'SLB', away: 'FCP', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-02-28', home: 'SCB', away: 'STA', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-04-17', home: 'FCP', away: 'STA', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-03-07', home: 'SCP', away: 'SCB', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-04-24', home: 'SCB', away: 'SLB', round: 9, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-05-15', home: 'STA', away: 'SCP', round: 9, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-05-15', home: 'FCP', away: 'SCB', round: 10, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLigaPtMatch({ date: '2027-05-08', home: 'SCP', away: 'SLB', round: 10, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),

      // La Liga — 1.ª Volta (15 jogos terminados em 2026, com estatísticas)
      makeLaLigaMatch({ date: '2026-08-22', home: 'ATH', away: 'SEV', homeScore: 1, awayScore: 3, round: 4, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-08-27', home: 'BAR', away: 'ATH', homeScore: 2, awayScore: 0, round: 1, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-08-29', home: 'SEV', away: 'ATM', homeScore: 1, awayScore: 3, round: 1, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-09-04', home: 'BET', away: 'RMA', homeScore: 1, awayScore: 0, round: 1, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-09-05', home: 'ATH', away: 'ATM', homeScore: 3, awayScore: 0, round: 3, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-09-19', home: 'SEV', away: 'BAR', homeScore: 1, awayScore: 3, round: 2, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-09-20', home: 'ATM', away: 'RMA', homeScore: 2, awayScore: 1, round: 2, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-10-17', home: 'BET', away: 'BAR', homeScore: 2, awayScore: 5, round: 3, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-10-18', home: 'RMA', away: 'SEV', homeScore: 4, awayScore: 1, round: 3, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-10-25', home: 'BAR', away: 'RMA', homeScore: 1, awayScore: 2, round: 4, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-11-08', home: 'ATM', away: 'BAR', homeScore: 1, awayScore: 2, round: 5, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-11-21', home: 'SEV', away: 'BET', homeScore: 1, awayScore: 1, round: 5, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-12-06', home: 'ATH', away: 'RMA', homeScore: 1, awayScore: 1, round: 5, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-12-06', home: 'ATM', away: 'BET', homeScore: 5, awayScore: 6, round: 4, leg: 1, status: 'finished' }),
      makeLaLigaMatch({ date: '2026-12-21', home: 'ATH', away: 'BET', homeScore: 2, awayScore: 1, round: 2, leg: 1, status: 'finished' }),

      // La Liga — 2.ª Volta (1 jogo terminado antecipado em 02/12/2026 + 14 agendados em 2027)
      makeLaLigaMatch({ date: '2026-12-02', home: 'BAR', away: 'ATM', homeScore: 2, awayScore: 1, round: 10, leg: 2, status: 'finished' }),
      makeLaLigaMatch({ date: '2027-01-24', home: 'RMA', away: 'BET', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-01-31', home: 'SEV', away: 'ATH', round: 9, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-02-07', home: 'BET', away: 'SEV', round: 10, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-02-14', home: 'RMA', away: 'ATH', round: 10, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-02-21', home: 'SEV', away: 'RMA', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-02-28', home: 'ATH', away: 'BAR', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-03-07', home: 'BAR', away: 'BET', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-04-04', home: 'BAR', away: 'SEV', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-04-04', home: 'RMA', away: 'ATM', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-04-18', home: 'ATM', away: 'SEV', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-04-18', home: 'BET', away: 'ATH', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-05-09', home: 'RMA', away: 'BAR', round: 9, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-05-23', home: 'ATM', away: 'ATH', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makeLaLigaMatch({ date: '2027-05-30', home: 'BET', away: 'ATM', round: 9, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),

      // Premier League — 1.ª Volta (14 terminados em 2026 com estatísticas + 1 agendado)
      makePremierMatch({ date: '2026-11-29', home: 'ARS', away: 'MCI', homeScore: 2, awayScore: 2, round: 3, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-11-01', home: 'LIV', away: 'ARS', homeScore: 0, awayScore: 1, round: 4, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-09-06', home: 'ARS', away: 'CHE', homeScore: 2, awayScore: 1, round: 1, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-12-20', home: 'ARS', away: 'MUN', homeScore: 3, awayScore: 2, round: 2, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-12-06', home: 'TOT', away: 'ARS', homeScore: 1, awayScore: 1, round: 5, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-10-11', home: 'LIV', away: 'MCI', homeScore: 0, awayScore: 3, round: 2, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-12-12', home: 'MCI', away: 'CHE', homeScore: 3, awayScore: 3, round: 5, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-09-13', home: 'MUN', away: 'MCI', homeScore: 0, awayScore: 1, round: 1, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2027-01-03', time: '16:30', home: 'MCI', away: 'TOT', round: 4, leg: 1, status: 'scheduled', timeLabel: '16:30' }),
      makePremierMatch({ date: '2026-12-05', home: 'CHE', away: 'LIV', homeScore: 3, awayScore: 0, round: 3, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-11-22', home: 'LIV', away: 'MUN', homeScore: 4, awayScore: 0, round: 5, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-12-19', home: 'LIV', away: 'TOT', homeScore: 2, awayScore: 1, round: 1, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-10-31', home: 'CHE', away: 'MUN', homeScore: 2, awayScore: 0, round: 4, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-10-24', home: 'CHE', away: 'TOT', homeScore: 0, awayScore: 2, round: 2, leg: 1, status: 'finished' }),
      makePremierMatch({ date: '2026-10-10', home: 'MUN', away: 'TOT', homeScore: 1, awayScore: 1, round: 3, leg: 1, status: 'finished' }),

      // Premier League — 2.ª Volta (15 jogos agendados em 2027)
      makePremierMatch({ date: '2027-01-31', time: '16:30', home: 'MCI', away: 'ARS', round: 8, leg: 2, status: 'scheduled', timeLabel: '16:30' }),
      makePremierMatch({ date: '2027-02-07', time: '16:30', home: 'ARS', away: 'LIV', round: 9, leg: 2, status: 'scheduled', timeLabel: '16:30' }),
      makePremierMatch({ date: '2027-03-13', home: 'CHE', away: 'ARS', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-02-28', time: '16:30', home: 'MUN', away: 'ARS', round: 7, leg: 2, status: 'scheduled', timeLabel: '16:30' }),
      makePremierMatch({ date: '2027-05-01', home: 'ARS', away: 'TOT', round: 10, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-05-08', home: 'MCI', away: 'LIV', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-04-24', home: 'CHE', away: 'MCI', round: 10, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-03-20', home: 'MCI', away: 'MUN', round: 6, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-05-24', home: 'TOT', away: 'MCI', round: 9, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir', dateLabel: 'A definir' }),
      makePremierMatch({ date: '2027-05-01', home: 'LIV', away: 'CHE', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-01-24', time: '16:30', home: 'MUN', away: 'LIV', round: 10, leg: 2, status: 'scheduled', timeLabel: '16:30' }),
      makePremierMatch({ date: '2027-02-27', time: '17:30', home: 'TOT', away: 'LIV', round: 6, leg: 2, status: 'scheduled', timeLabel: '17:30' }),
      makePremierMatch({ date: '2027-02-06', time: '16:30', home: 'MUN', away: 'CHE', round: 9, leg: 2, status: 'scheduled', timeLabel: '16:30' }),
      makePremierMatch({ date: '2027-05-08', home: 'TOT', away: 'CHE', round: 7, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
      makePremierMatch({ date: '2027-05-23', home: 'TOT', away: 'MUN', round: 8, leg: 2, status: 'scheduled', timeLabel: 'Hora a definir' }),
    ];

    // Ajusta baseStats das equipas dos jogos já terminados acima para não contar a dobrar
    const modifiedTeams = subtractFinishedMatchesFromBase(teams, matchInputs);
    await Promise.all(modifiedTeams.map((team) => team.save()));
    await Match.insertMany(matchInputs);

    console.log(
      `[Seed] Base de dados populada com sucesso! (3 ligas, ${teams.length} equipas, ${insertedPlayers.length} jogadores, ${matchInputs.length} jogos)`
    );
    const ligaPtWithStats = matchInputs.filter(
      (m) => m.leagueId.toString() === ligaPT._id.toString() && m.stats
    ).length;
    const laligaWithStats = matchInputs.filter(
      (m) => m.leagueId.toString() === laLiga._id.toString() && m.stats
    ).length;
    console.log(` -> Liga Portugal: 30 jogos (12 terminados, ${ligaPtWithStats} com estatísticas, 18 agendados)`);
    const premierWithStats = matchInputs.filter(
      (m) => m.leagueId.toString() === premier._id.toString() && m.stats
    ).length;
    console.log(` -> La Liga: 30 jogos (16 terminados, ${laligaWithStats} com estatísticas, 14 agendados)`);
    console.log(` -> Premier League: 30 jogos (14 terminados, ${premierWithStats} com estatísticas, 16 agendados)`);
    console.log(' -> Admin: admin@minuto90.pt / admin123');
    console.log(' -> User:  user@minuto90.pt  / user123');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Erro:', error.message);
    process.exit(1);
  }
};

seedData();

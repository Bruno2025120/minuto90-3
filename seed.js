require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const League = require('./models/League');
const Team = require('./models/Team');
const Player = require('./models/Player');
const Match = require('./models/Match');
const User = require('./models/User');

// Desconta das baseStats os jogos que são inseridos abaixo com status 'finished'.
// Assim, a soma (baseStats + jogos terminados em Match) reproduz exatamente a tabela
// real à data de 21/12/2026 — e qualquer edição/remoção/novo jogo no painel admin
// continua a atualizar a classificação automaticamente.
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

    // 3. Equipas completas — 58 clubes (18 Liga Portugal + 20 La Liga + 20 Premier League)
    // Estatísticas base correspondentes às classificações de 21/12/2026
    const teamInputs = [
      // Liga Portugal Betclic (18 clubes)
      { name: 'FC Porto', shortName: 'FCP', stadium: 'Estádio do Dragão', leagueId: ligaPT._id, baseStats: { played: 14, won: 13, drawn: 1, lost: 0, goalsFor: 34, goalsAgainst: 9, points: 40 } },
      { name: 'SL Benfica', shortName: 'SLB', stadium: 'Estádio da Luz', leagueId: ligaPT._id, baseStats: { played: 14, won: 12, drawn: 1, lost: 1, goalsFor: 41, goalsAgainst: 12, points: 37 } },
      { name: 'Sporting CP', shortName: 'SCP', stadium: 'Estádio José Alvalade', leagueId: ligaPT._id, baseStats: { played: 14, won: 9, drawn: 3, lost: 2, goalsFor: 31, goalsAgainst: 15, points: 30 } },
      { name: 'Santa Clara', shortName: 'STA', stadium: 'Estádio de São Miguel', leagueId: ligaPT._id, baseStats: { played: 15, won: 7, drawn: 5, lost: 3, goalsFor: 21, goalsAgainst: 13, points: 26 } },
      { name: 'Gil Vicente FC', shortName: 'GVC', stadium: 'Estádio Cidade de Barcelos', leagueId: ligaPT._id, baseStats: { played: 15, won: 7, drawn: 3, lost: 5, goalsFor: 15, goalsAgainst: 14, points: 24 } },
      { name: 'FC Arouca', shortName: 'FCA', stadium: 'Estádio Municipal de Arouca', leagueId: ligaPT._id, baseStats: { played: 15, won: 6, drawn: 5, lost: 4, goalsFor: 17, goalsAgainst: 13, points: 23 } },
      { name: 'SC Braga', shortName: 'SCB', stadium: 'Estádio Municipal de Braga', leagueId: ligaPT._id, baseStats: { played: 14, won: 6, drawn: 3, lost: 5, goalsFor: 19, goalsAgainst: 17, points: 21 } },
      { name: 'Académico de Viseu', shortName: 'ACV', stadium: 'Estádio do Fontelo', leagueId: ligaPT._id, baseStats: { played: 14, won: 6, drawn: 3, lost: 5, goalsFor: 18, goalsAgainst: 19, points: 21 } },
      { name: 'FC Alverca', shortName: 'ALV', stadium: 'Complexo Desportivo FC Alverca', leagueId: ligaPT._id, baseStats: { played: 15, won: 5, drawn: 3, lost: 7, goalsFor: 21, goalsAgainst: 21, points: 18 } },
      { name: 'FC Famalicão', shortName: 'FAM', stadium: 'Estádio Municipal de Famalicão', leagueId: ligaPT._id, baseStats: { played: 14, won: 4, drawn: 5, lost: 5, goalsFor: 20, goalsAgainst: 21, points: 17 } },
      { name: 'CD Nacional', shortName: 'CDN', stadium: 'Estádio da Madeira', leagueId: ligaPT._id, baseStats: { played: 15, won: 5, drawn: 2, lost: 8, goalsFor: 15, goalsAgainst: 25, points: 17 } },
      { name: 'Moreirense FC', shortName: 'MFC', stadium: 'Parque Joaquim de Almeida Freitas', leagueId: ligaPT._id, baseStats: { played: 15, won: 4, drawn: 4, lost: 7, goalsFor: 18, goalsAgainst: 27, points: 16 } },
      { name: 'Vitória SC', shortName: 'VSC', stadium: 'Estádio D. Afonso Henriques', leagueId: ligaPT._id, baseStats: { played: 15, won: 3, drawn: 6, lost: 6, goalsFor: 15, goalsAgainst: 15, points: 15 } },
      { name: 'Estrela Amadora', shortName: 'CFE', stadium: 'Estádio José Gomes', leagueId: ligaPT._id, baseStats: { played: 15, won: 3, drawn: 6, lost: 6, goalsFor: 22, goalsAgainst: 27, points: 15 } },
      { name: 'Rio Ave FC', shortName: 'RAF', stadium: 'Estádio dos Arcos', leagueId: ligaPT._id, baseStats: { played: 14, won: 3, drawn: 3, lost: 8, goalsFor: 13, goalsAgainst: 27, points: 12 } },
      { name: 'Casa Pia AC', shortName: 'CPA', stadium: 'Estádio Municipal de Rio Maior', leagueId: ligaPT._id, baseStats: { played: 15, won: 2, drawn: 5, lost: 8, goalsFor: 10, goalsAgainst: 25, points: 11 } },
      { name: 'Marítimo', shortName: 'MAR', stadium: 'Estádio do Marítimo', leagueId: ligaPT._id, baseStats: { played: 14, won: 2, drawn: 3, lost: 9, goalsFor: 14, goalsAgainst: 29, points: 9 } },
      { name: 'Estoril Praia', shortName: 'EST', stadium: 'Estádio António Coimbra da Mota', leagueId: ligaPT._id, baseStats: { played: 13, won: 1, drawn: 3, lost: 9, goalsFor: 8, goalsAgainst: 23, points: 6 } },

      // La Liga (20 clubes)
      { name: 'FC Barcelona', shortName: 'BAR', stadium: 'Spotify Camp Nou', leagueId: laLiga._id, baseStats: { played: 18, won: 17, drawn: 0, lost: 1, goalsFor: 71, goalsAgainst: 18, points: 51 } },
      { name: 'Real Madrid', shortName: 'RMA', stadium: 'Santiago Bernabéu', leagueId: laLiga._id, baseStats: { played: 18, won: 14, drawn: 1, lost: 3, goalsFor: 47, goalsAgainst: 14, points: 43 } },
      { name: 'Atlético de Madrid', shortName: 'ATM', stadium: 'Riyadh Air Metropolitano', leagueId: laLiga._id, baseStats: { played: 18, won: 12, drawn: 2, lost: 4, goalsFor: 39, goalsAgainst: 22, points: 38 } },
      { name: 'Real Betis', shortName: 'BET', stadium: 'Estadio Benito Villamarín', leagueId: laLiga._id, baseStats: { played: 16, won: 9, drawn: 4, lost: 3, goalsFor: 28, goalsAgainst: 23, points: 31 } },
      { name: 'Sevilla', shortName: 'SEV', stadium: 'Estadio Ramón Sánchez-Pizjuán', leagueId: laLiga._id, baseStats: { played: 17, won: 8, drawn: 5, lost: 4, goalsFor: 32, goalsAgainst: 23, points: 29 } },
      { name: 'Villarreal', shortName: 'VIL', stadium: 'Estadio de la Cerámica', leagueId: laLiga._id, baseStats: { played: 17, won: 8, drawn: 3, lost: 6, goalsFor: 29, goalsAgainst: 21, points: 27 } },
      { name: 'Real Sociedad', shortName: 'RSO', stadium: 'Reale Arena', leagueId: laLiga._id, baseStats: { played: 18, won: 8, drawn: 1, lost: 9, goalsFor: 28, goalsAgainst: 37, points: 25 } },
      { name: 'Athletic Club', shortName: 'ATH', stadium: 'San Mamés', leagueId: laLiga._id, baseStats: { played: 16, won: 6, drawn: 6, lost: 4, goalsFor: 26, goalsAgainst: 17, points: 24 } },
      { name: 'Deportivo Alavés', shortName: 'ALA', stadium: 'Estadio de Mendizorroza', leagueId: laLiga._id, baseStats: { played: 17, won: 6, drawn: 6, lost: 5, goalsFor: 27, goalsAgainst: 24, points: 24 } },
      { name: 'Espanyol', shortName: 'ESP', stadium: 'RCDE Stadium', leagueId: laLiga._id, baseStats: { played: 17, won: 5, drawn: 6, lost: 6, goalsFor: 19, goalsAgainst: 17, points: 21 } },
      { name: 'Rayo Vallecano', shortName: 'RAY', stadium: 'Estadio de Vallecas', leagueId: laLiga._id, baseStats: { played: 17, won: 6, drawn: 3, lost: 8, goalsFor: 21, goalsAgainst: 32, points: 21 } },
      { name: 'Racing Santander', shortName: 'RAC', stadium: 'Campos de Sport de El Sardinero', leagueId: laLiga._id, baseStats: { played: 17, won: 6, drawn: 3, lost: 8, goalsFor: 25, goalsAgainst: 40, points: 21 } },
      { name: 'Deportivo de A Coruña', shortName: 'DEP', stadium: 'Estadio Abanca-Riazor', leagueId: laLiga._id, baseStats: { played: 17, won: 4, drawn: 7, lost: 6, goalsFor: 20, goalsAgainst: 27, points: 19 } },
      { name: 'Osasuna', shortName: 'OSA', stadium: 'Estadio El Sadar', leagueId: laLiga._id, baseStats: { played: 17, won: 5, drawn: 4, lost: 8, goalsFor: 17, goalsAgainst: 32, points: 19 } },
      { name: 'Valencia', shortName: 'VAL', stadium: 'Mestalla', leagueId: laLiga._id, baseStats: { played: 17, won: 4, drawn: 5, lost: 8, goalsFor: 15, goalsAgainst: 25, points: 17 } },
      { name: 'Getafe', shortName: 'GET', stadium: 'Coliseum', leagueId: laLiga._id, baseStats: { played: 17, won: 4, drawn: 4, lost: 9, goalsFor: 9, goalsAgainst: 26, points: 16 } },
      { name: 'Celta de Vigo', shortName: 'CEL', stadium: 'Abanca-Balaídos', leagueId: laLiga._id, baseStats: { played: 17, won: 2, drawn: 8, lost: 7, goalsFor: 14, goalsAgainst: 21, points: 14 } },
      { name: 'Levante', shortName: 'LEV', stadium: 'Estadio Ciutat de València', leagueId: laLiga._id, baseStats: { played: 17, won: 2, drawn: 7, lost: 8, goalsFor: 22, goalsAgainst: 31, points: 13 } },
      { name: 'Elche', shortName: 'ELC', stadium: 'Estadio Martínez Valero', leagueId: laLiga._id, baseStats: { played: 17, won: 2, drawn: 6, lost: 9, goalsFor: 17, goalsAgainst: 28, points: 12 } },
      { name: 'Málaga', shortName: 'MAL', stadium: 'Estadio La Rosaleda', leagueId: laLiga._id, baseStats: { played: 17, won: 0, drawn: 5, lost: 12, goalsFor: 15, goalsAgainst: 43, points: 5 } },

      // Premier League (20 clubes)
      { name: 'Arsenal', shortName: 'ARS', stadium: 'Emirates Stadium', leagueId: premier._id, baseStats: { played: 16, won: 11, drawn: 4, lost: 1, goalsFor: 28, goalsAgainst: 14, points: 37 } },
      { name: 'Manchester City', shortName: 'MCI', stadium: 'Etihad Stadium', leagueId: premier._id, baseStats: { played: 16, won: 9, drawn: 4, lost: 3, goalsFor: 32, goalsAgainst: 21, points: 31 } },
      { name: 'Brighton & Hove Albion', shortName: 'BHA', stadium: 'Amex Stadium', leagueId: premier._id, baseStats: { played: 16, won: 9, drawn: 3, lost: 4, goalsFor: 32, goalsAgainst: 11, points: 30 } },
      { name: 'Liverpool', shortName: 'LIV', stadium: 'Anfield', leagueId: premier._id, baseStats: { played: 16, won: 8, drawn: 5, lost: 3, goalsFor: 23, goalsAgainst: 16, points: 29 } },
      { name: 'Leeds United', shortName: 'LEE', stadium: 'Elland Road', leagueId: premier._id, baseStats: { played: 16, won: 7, drawn: 6, lost: 3, goalsFor: 22, goalsAgainst: 12, points: 27 } },
      { name: 'Brentford', shortName: 'BRE', stadium: 'Gtech Community Stadium', leagueId: premier._id, baseStats: { played: 16, won: 6, drawn: 7, lost: 3, goalsFor: 29, goalsAgainst: 17, points: 25 } },
      { name: 'Newcastle United', shortName: 'NEW', stadium: 'St James\' Park', leagueId: premier._id, baseStats: { played: 16, won: 7, drawn: 4, lost: 5, goalsFor: 25, goalsAgainst: 21, points: 25 } },
      { name: 'Hull City', shortName: 'HUL', stadium: 'MKM Stadium', leagueId: premier._id, baseStats: { played: 16, won: 6, drawn: 6, lost: 4, goalsFor: 22, goalsAgainst: 16, points: 24 } },
      { name: 'Chelsea', shortName: 'CHE', stadium: 'Stamford Bridge', leagueId: premier._id, baseStats: { played: 15, won: 7, drawn: 2, lost: 6, goalsFor: 30, goalsAgainst: 27, points: 23 } },
      { name: 'Bournemouth', shortName: 'BOU', stadium: 'Vitality Stadium', leagueId: premier._id, baseStats: { played: 16, won: 6, drawn: 5, lost: 5, goalsFor: 22, goalsAgainst: 22, points: 23 } },
      { name: 'Aston Villa', shortName: 'AVL', stadium: 'Villa Park', leagueId: premier._id, baseStats: { played: 15, won: 5, drawn: 7, lost: 3, goalsFor: 27, goalsAgainst: 23, points: 22 } },
      { name: 'Tottenham Hotspur', shortName: 'TOT', stadium: 'Tottenham Hotspur Stadium', leagueId: premier._id, baseStats: { played: 16, won: 5, drawn: 5, lost: 6, goalsFor: 17, goalsAgainst: 17, points: 20 } },
      { name: 'Nottingham Forest', shortName: 'NFO', stadium: 'City Ground', leagueId: premier._id, baseStats: { played: 16, won: 4, drawn: 6, lost: 6, goalsFor: 17, goalsAgainst: 21, points: 18 } },
      { name: 'Everton', shortName: 'EVE', stadium: 'Everton Stadium', leagueId: premier._id, baseStats: { played: 16, won: 4, drawn: 6, lost: 6, goalsFor: 18, goalsAgainst: 23, points: 18 } },
      { name: 'Coventry City', shortName: 'COV', stadium: 'Coventry Building Society Arena', leagueId: premier._id, baseStats: { played: 16, won: 5, drawn: 1, lost: 10, goalsFor: 17, goalsAgainst: 34, points: 16 } },
      { name: 'Sunderland', shortName: 'SUN', stadium: 'Stadium of Light', leagueId: premier._id, baseStats: { played: 16, won: 3, drawn: 5, lost: 8, goalsFor: 14, goalsAgainst: 25, points: 14 } },
      { name: 'Fulham', shortName: 'FUL', stadium: 'Craven Cottage', leagueId: premier._id, baseStats: { played: 16, won: 2, drawn: 7, lost: 7, goalsFor: 15, goalsAgainst: 23, points: 13 } },
      { name: 'Crystal Palace', shortName: 'CRY', stadium: 'Selhurst Park', leagueId: premier._id, baseStats: { played: 16, won: 3, drawn: 3, lost: 10, goalsFor: 22, goalsAgainst: 38, points: 12 } },
      { name: 'Ipswich Town', shortName: 'IPS', stadium: 'Portman Road', leagueId: premier._id, baseStats: { played: 16, won: 3, drawn: 3, lost: 10, goalsFor: 18, goalsAgainst: 35, points: 12 } },
      { name: 'Manchester United', shortName: 'MUN', stadium: 'Old Trafford', leagueId: premier._id, baseStats: { played: 16, won: 2, drawn: 5, lost: 9, goalsFor: 21, goalsAgainst: 35, points: 11 } },
    ];

    const teams = await Team.insertMany(teamInputs);
    const t = Object.fromEntries(teams.map((team) => [team.shortName, team]));

    // 4. Jogadores de destaque
    const players = await Player.insertMany([
      { name: 'Samu Aghehowa', position: 'Avançado', number: 9, goals: 11, teamId: t.FCP._id },
      { name: 'Vangelis Pavlidis', position: 'Avançado', number: 14, goals: 10, teamId: t.SLB._id },
      { name: 'Pedro Gonçalves', position: 'Médio', number: 8, goals: 9, teamId: t.SCP._id },
      { name: 'Ricardo Horta', position: 'Avançado', number: 21, goals: 7, teamId: t.SCB._id },
      { name: 'Kylian Mbappé', position: 'Avançado', number: 9, goals: 14, teamId: t.RMA._id },
      { name: 'Lamine Yamal', position: 'Avançado', number: 19, goals: 8, teamId: t.BAR._id },
      { name: 'Julián Álvarez', position: 'Avançado', number: 19, goals: 9, teamId: t.ATM._id },
      { name: 'Nico Williams', position: 'Avançado', number: 10, goals: 6, teamId: t.ATH._id },
      { name: 'Bukayo Saka', position: 'Avançado', number: 7, goals: 10, teamId: t.ARS._id },
      { name: 'Mohamed Salah', position: 'Avançado', number: 11, goals: 13, teamId: t.LIV._id },
      { name: 'Erling Haaland', position: 'Avançado', number: 9, goals: 15, teamId: t.MCI._id },
      { name: 'Cole Palmer', position: 'Médio', number: 20, goals: 11, teamId: t.CHE._id },
    ]);

    const p = Object.fromEntries(players.map((pl) => [pl.name, pl]));
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 86400000);
    const daysAhead = (d) => new Date(now.getTime() + d * 86400000);

    // 5. Jogos de demonstração (Terminados, Ao Vivo e Agendados)
    const matchInputs = [
      // Liga Portugal
      {
        leagueId: ligaPT._id, homeTeam: t.FCP._id, awayTeam: t.SLB._id,
        homeScore: 2, awayScore: 1, round: 14, date: daysAgo(2), status: 'finished',
        events: [
          { minute: 23, type: 'goal', team: t.FCP._id, player: p['Samu Aghehowa']._id, playerName: 'Samu Aghehowa' },
          { minute: 58, type: 'goal', team: t.SLB._id, player: p['Vangelis Pavlidis']._id, playerName: 'Vangelis Pavlidis' },
          { minute: 81, type: 'goal', team: t.FCP._id, player: p['Samu Aghehowa']._id, playerName: 'Samu Aghehowa' },
        ],
      },
      {
        leagueId: ligaPT._id, homeTeam: t.SCP._id, awayTeam: t.SCB._id,
        homeScore: 1, awayScore: 1, round: 15, date: now, status: 'live',
        events: [
          { minute: 19, type: 'goal', team: t.SCP._id, player: p['Pedro Gonçalves']._id, playerName: 'Pedro Gonçalves' },
          { minute: 64, type: 'goal', team: t.SCB._id, player: p['Ricardo Horta']._id, playerName: 'Ricardo Horta' },
        ],
      },
      {
        leagueId: ligaPT._id, homeTeam: t.SLB._id, awayTeam: t.SCP._id,
        homeScore: 0, awayScore: 0, round: 16, date: daysAhead(4), status: 'scheduled',
      },

      // La Liga
      {
        leagueId: laLiga._id, homeTeam: t.RMA._id, awayTeam: t.BAR._id,
        homeScore: 3, awayScore: 2, round: 18, date: daysAgo(1), status: 'finished',
        events: [
          { minute: 14, type: 'goal', team: t.RMA._id, player: p['Kylian Mbappé']._id, playerName: 'Kylian Mbappé' },
          { minute: 37, type: 'goal', team: t.BAR._id, player: p['Lamine Yamal']._id, playerName: 'Lamine Yamal' },
          { minute: 76, type: 'goal', team: t.RMA._id, player: p['Kylian Mbappé']._id, playerName: 'Kylian Mbappé' },
        ],
      },
      {
        leagueId: laLiga._id, homeTeam: t.ATM._id, awayTeam: t.ATH._id,
        homeScore: 2, awayScore: 0, round: 19, date: now, status: 'live',
        events: [
          { minute: 31, type: 'goal', team: t.ATM._id, player: p['Julián Álvarez']._id, playerName: 'Julián Álvarez' },
        ],
      },
      {
        leagueId: laLiga._id, homeTeam: t.BAR._id, awayTeam: t.ATM._id,
        homeScore: 0, awayScore: 0, round: 19, date: daysAhead(5), status: 'scheduled',
      },

      // Premier League
      {
        leagueId: premier._id, homeTeam: t.LIV._id, awayTeam: t.MCI._id,
        homeScore: 2, awayScore: 2, round: 16, date: daysAgo(1), status: 'finished',
        events: [
          { minute: 12, type: 'goal', team: t.LIV._id, player: p['Mohamed Salah']._id, playerName: 'Mohamed Salah' },
          { minute: 49, type: 'goal', team: t.MCI._id, player: p['Erling Haaland']._id, playerName: 'Erling Haaland' },
        ],
      },
      {
        leagueId: premier._id, homeTeam: t.ARS._id, awayTeam: t.CHE._id,
        homeScore: 3, awayScore: 1, round: 15, date: daysAgo(2), status: 'finished',
        events: [
          { minute: 28, type: 'goal', team: t.ARS._id, player: p['Bukayo Saka']._id, playerName: 'Bukayo Saka' },
          { minute: 55, type: 'goal', team: t.CHE._id, player: p['Cole Palmer']._id, playerName: 'Cole Palmer' },
        ],
      },
      {
        leagueId: premier._id, homeTeam: t.MCI._id, awayTeam: t.ARS._id,
        homeScore: 0, awayScore: 0, round: 17, date: daysAhead(3), status: 'scheduled',
      },
    ];

    // Ajusta baseStats das equipas dos jogos já terminados acima para não contar a dobrar
    const modifiedTeams = subtractFinishedMatchesFromBase(teams, matchInputs);
    await Promise.all(modifiedTeams.map((team) => team.save()));
    await Match.insertMany(matchInputs);

    console.log('[Seed] Base de dados populada com sucesso! (3 ligas, 58 equipas, 12 jogadores, 9 jogos)');
    console.log(' -> Admin: admin@minuto90.pt / admin123');
    console.log(' -> User:  user@minuto90.pt  / user123');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Erro:', error.message);
    process.exit(1);
  }
};

seedData();

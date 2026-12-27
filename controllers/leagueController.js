const League = require('../models/League');
const Team = require('../models/Team');
const Match = require('../models/Match');

// GET /api/leagues
exports.getLeagues = async (req, res, next) => {
  try {
    const leagues = await League.find().sort({ name: 1 });
    res.json(leagues);
  } catch (error) {
    next(error);
  }
};

// GET /api/leagues/:id
exports.getLeagueById = async (req, res, next) => {
  try {
    const league = await League.findById(req.params.id);
    if (!league) return res.status(404).json({ message: 'Liga não encontrada.' });
    res.json(league);
  } catch (error) {
    next(error);
  }
};

// GET /api/leagues/:id/standings
exports.getLeagueStandings = async (req, res, next) => {
  try {
    const league = await League.findById(req.params.id);
    if (!league) return res.status(404).json({ message: 'Liga não encontrada.' });

    const teams = await Team.find({ leagueId: league._id });
    const finishedMatches = await Match.find({ leagueId: league._id, status: 'finished' });

    // Classificação calculada exclusivamente a partir dos jogos terminados entre os 6 clubes
    const tableMap = {};
    teams.forEach((t) => {
      tableMap[t._id.toString()] = {
        teamId: t._id,
        name: t.name,
        shortName: t.shortName,
        logoUrl: t.logoUrl,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDiff: 0,
        points: 0,
      };
    });

    // Somar pontos e golos de todos os jogos terminados na base de dados
    finishedMatches.forEach((m) => {
      const home = tableMap[m.homeTeam.toString()];
      const away = tableMap[m.awayTeam.toString()];
      if (!home || !away) return;

      home.played += 1;
      away.played += 1;
      home.goalsFor += m.homeScore;
      home.goalsAgainst += m.awayScore;
      away.goalsFor += m.awayScore;
      away.goalsAgainst += m.homeScore;

      if (m.homeScore > m.awayScore) {
        home.won += 1;
        home.points += 3;
        away.lost += 1;
      } else if (m.homeScore < m.awayScore) {
        away.won += 1;
        away.points += 3;
        home.lost += 1;
      } else {
        home.drawn += 1;
        away.drawn += 1;
        home.points += 1;
        away.points += 1;
      }
    });

    const standings = Object.values(tableMap)
      .map((row) => ({ ...row, goalDiff: row.goalsFor - row.goalsAgainst }))
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
        if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
        return a.name.localeCompare(b.name);
      });

    res.json({ league, standings });
  } catch (error) {
    next(error);
  }
};

// POST /api/leagues (Admin)
exports.createLeague = async (req, res, next) => {
  try {
    const league = await League.create(req.body);
    res.status(201).json(league);
  } catch (error) {
    next(error);
  }
};

// PUT /api/leagues/:id (Admin)
exports.updateLeague = async (req, res, next) => {
  try {
    const league = await League.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!league) return res.status(404).json({ message: 'Liga não encontrada.' });
    res.json(league);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/leagues/:id (Admin)
exports.deleteLeague = async (req, res, next) => {
  try {
    const league = await League.findByIdAndDelete(req.params.id);
    if (!league) return res.status(404).json({ message: 'Liga não encontrada.' });
    res.json({ message: 'Liga removida com sucesso.' });
  } catch (error) {
    next(error);
  }
};

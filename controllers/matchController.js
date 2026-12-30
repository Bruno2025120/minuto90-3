const Match = require('../models/Match');
const Team = require('../models/Team');
const { syncMatchDetails } = require('../services/goalApiService');

// GET /api/matches?league=&status=&round=&search=&page=&limit=
exports.getMatches = async (req, res, next) => {
  try {
    const { league, status, round, search, page = 1, limit = 200 } = req.query;
    const filter = {};

    if (league) filter.leagueId = league;
    if (status) filter.status = status;
    if (round) filter.round = Number(round);

    if (search) {
      const matchingTeams = await Team.find({
        name: { $regex: search, $options: 'i' },
      }).select('_id');
      const teamIds = matchingTeams.map((t) => t._id);
      filter.$or = [{ homeTeam: { $in: teamIds } }, { awayTeam: { $in: teamIds } }];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [matches, total] = await Promise.all([
      Match.find(filter)
        .populate('leagueId', 'name country season')
        .populate('homeTeam', 'name shortName logoUrl stadium')
        .populate('awayTeam', 'name shortName logoUrl stadium')
        .sort({ date: -1, round: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Match.countDocuments(filter),
    ]);

    res.json({
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: matches,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/matches/:id
exports.getMatchById = async (req, res, next) => {
  try {
    let rawMatch = await Match.findById(req.params.id);
    if (!rawMatch) return res.status(404).json({ message: 'Jogo não encontrado.' });

    // Carregar eventos e estatísticas sob demanda da GOAL API (com cache no MongoDB)
    if (rawMatch.externalId && process.env.GOAL_API_KEY) {
      const needsFinishedDetails = rawMatch.status === 'finished' && !rawMatch.lastDetailsSyncAt;
      const needsLiveRefresh =
        rawMatch.status === 'live' &&
        (!rawMatch.lastDetailsSyncAt || Date.now() - rawMatch.lastDetailsSyncAt.getTime() > 60 * 1000);

      if (needsFinishedDetails || needsLiveRefresh) {
        try {
          await syncMatchDetails(rawMatch);
        } catch (err) {
          console.warn(`[GOAL API] Detalhes sob demanda falharam: ${err.message}`);
        }
      }
    }

    const match = await Match.findById(req.params.id)
      .populate('leagueId', 'name country season')
      .populate('homeTeam', 'name shortName logoUrl stadium')
      .populate('awayTeam', 'name shortName logoUrl stadium')
      .populate('events.team', 'name shortName')
      .populate('events.player', 'name number position');

    res.json(match);
  } catch (error) {
    next(error);
  }
};

// POST /api/matches (Admin)
exports.createMatch = async (req, res, next) => {
  try {
    if (req.body.homeTeam === req.body.awayTeam) {
      return res.status(400).json({ message: 'A equipa da casa e a visitante não podem ser iguais.' });
    }
    const match = await Match.create(req.body);
    const populated = await Match.findById(match._id)
      .populate('leagueId', 'name country')
      .populate('homeTeam', 'name shortName logoUrl')
      .populate('awayTeam', 'name shortName logoUrl');
    res.status(201).json(populated);
  } catch (error) {
    next(error);
  }
};

// PUT /api/matches/:id (Admin)
exports.updateMatch = async (req, res, next) => {
  try {
    const match = await Match.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })
      .populate('leagueId', 'name country')
      .populate('homeTeam', 'name shortName logoUrl')
      .populate('awayTeam', 'name shortName logoUrl');

    if (!match) return res.status(404).json({ message: 'Jogo não encontrado.' });
    res.json(match);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/matches/:id (Admin)
exports.deleteMatch = async (req, res, next) => {
  try {
    const match = await Match.findByIdAndDelete(req.params.id);
    if (!match) return res.status(404).json({ message: 'Jogo não encontrado.' });
    res.json({ message: 'Jogo removido com sucesso.' });
  } catch (error) {
    next(error);
  }
};

const Team = require('../models/Team');
const Player = require('../models/Player');

const POSITION_ORDER = {
  'Guarda-Redes': 1,
  Defesa: 2,
  Médio: 3,
  Avançado: 4,
};

const parseNullableNumber = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
};

const extractCoachFromBody = (body) => {
  if (body.coach && typeof body.coach === 'object') {
    return {
      name: (body.coach.name || '').trim(),
      age: parseNullableNumber(body.coach.age),
      height: parseNullableNumber(body.coach.height),
      marketValue: (body.coach.marketValue || '').trim(),
      ...(body.coach.nationality !== undefined ? {nationality: String(body.coach.nationality || '').trim().toUpperCase()} : {}),
      ...(body.coach.photoUrl !== undefined ? {photoUrl: body.coach.photoUrl || ''} : {}),
    };
  }
  if (
    body.coachName !== undefined ||
    body.coachAge !== undefined ||
    body.coachHeight !== undefined ||
    body.coachMarketValue !== undefined
  ) {
    return {
      name: (body.coachName || '').trim(),
      age: parseNullableNumber(body.coachAge),
      height: parseNullableNumber(body.coachHeight),
      marketValue: (body.coachMarketValue || '').trim(),
      ...(body.coachNationality !== undefined ? {nationality: String(body.coachNationality || '').trim().toUpperCase()} : {}),
      ...(body.coachPhotoUrl !== undefined ? {photoUrl: body.coachPhotoUrl || ''} : {}),
    };
  }
  return undefined;
};

// GET /api/teams?league=&search=
exports.getTeams = async (req, res, next) => {
  try {
    const { league, search } = req.query;
    const filter = {};
    if (league) filter.leagueId = league;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const [teams, counts] = await Promise.all([
      Team.find(filter)
        .populate('leagueId', 'name country season')
        .sort({ name: 1 })
        .lean(),
      Player.aggregate([{ $group: { _id: '$teamId', count: { $sum: 1 } } }]),
    ]);

    const countMap = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));
    const result = teams.map((team) => ({
      ...team,
      playerCount: countMap[team._id.toString()] || 0,
    }));

    res.json(result);
  } catch (error) {
    next(error);
  }
};

// GET /api/teams/:id (devolve clube + treinador + plantel ordenado por posição)
exports.getTeamById = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('leagueId', 'name country season')
      .lean();
    if (!team) return res.status(404).json({ message: 'Equipa não encontrada.' });

    const players = await Player.find({ teamId: team._id }).lean();
    players.sort((a, b) => {
      const posDiff = (POSITION_ORDER[a.position] || 99) - (POSITION_ORDER[b.position] || 99);
      if (posDiff !== 0) return posDiff;
      return a.name.localeCompare(b.name, 'pt');
    });

    res.json({ ...team, players });
  } catch (error) {
    next(error);
  }
};

// POST /api/teams (Admin + Multer opcional)
exports.createTeam = async (req, res, next) => {
  try {
    const data = { ...req.body };
    const coach = extractCoachFromBody(req.body);
    if (coach) data.coach = coach;
    if (req.file) {
      data.logoUrl = `/uploads/${req.file.filename}`;
    }
    const team = await Team.create(data);
    res.status(201).json(team);
  } catch (error) {
    next(error);
  }
};

// PUT /api/teams/:id (Admin + Multer opcional)
exports.updateTeam = async (req, res, next) => {
  try {
    const data = { ...req.body };
    const coach = extractCoachFromBody(req.body);
    if (coach) { delete data.coach; for (const [k,v] of Object.entries(coach)) data['coach.'+k]=v; }
    if (req.file) {
      data.logoUrl = `/uploads/${req.file.filename}`;
    }
    const team = await Team.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    });
    if (!team) return res.status(404).json({ message: 'Equipa não encontrada.' });
    res.json(team);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/teams/:id (Admin)
exports.deleteTeam = async (req, res, next) => {
  try {
    const team = await Team.findByIdAndDelete(req.params.id);
    if (!team) return res.status(404).json({ message: 'Equipa não encontrada.' });
    await Player.deleteMany({ teamId: team._id });
    res.json({ message: 'Equipa e plantel removidos com sucesso.' });
  } catch (error) {
    next(error);
  }
};

const Player = require('../models/Player');

// GET /api/players?team=&search=&sort=goals
exports.getPlayers = async (req, res, next) => {
  try {
    const { team, search, sort } = req.query;
    const filter = {};
    if (team) filter.teamId = team;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const sortOption = sort === 'goals' ? { goals: -1, name: 1 } : { name: 1 };

    const players = await Player.find(filter)
      .populate({
        path: 'teamId',
        select: 'name shortName leagueId',
        populate: { path: 'leagueId', select: 'name' },
      })
      .sort(sortOption);

    res.json(players);
  } catch (error) {
    next(error);
  }
};

// POST /api/players (Admin)
exports.createPlayer = async (req, res, next) => {
  try {
    const player = await Player.create(req.body);
    res.status(201).json(player);
  } catch (error) {
    next(error);
  }
};

// PUT /api/players/:id (Admin)
exports.updatePlayer = async (req, res, next) => {
  try {
    const player = await Player.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!player) return res.status(404).json({ message: 'Jogador não encontrado.' });
    res.json(player);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/players/:id (Admin)
exports.deletePlayer = async (req, res, next) => {
  try {
    const player = await Player.findByIdAndDelete(req.params.id);
    if (!player) return res.status(404).json({ message: 'Jogador não encontrado.' });
    res.json({ message: 'Jogador removido com sucesso.' });
  } catch (error) {
    next(error);
  }
};

const Player = require('../models/Player');

const parseNullableNumber = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
};

const normalizePlayerPayload = (body, file) => {
  const data = { ...body };
  if ('age' in data) data.age = parseNullableNumber(data.age);
  if ('height' in data) data.height = parseNullableNumber(data.height);
  if ('number' in data) data.number = parseNullableNumber(data.number);
  if ('goals' in data) data.goals = data.goals === '' ? 0 : Number(data.goals) || 0;
  if ('marketValue' in data) data.marketValue = (data.marketValue || '').trim();
  if (file) data.photoUrl = `/uploads/${file.filename}`;
  return data;
};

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
        select: 'name shortName logoUrl leagueId',
        populate: { path: 'leagueId', select: 'name' },
      })
      .sort(sortOption);

    res.json(players);
  } catch (error) {
    next(error);
  }
};

// POST /api/players (Admin + Multer opcional para fotos futuras)
exports.createPlayer = async (req, res, next) => {
  try {
    const data = normalizePlayerPayload(req.body, req.file);
    const player = await Player.create(data);
    res.status(201).json(player);
  } catch (error) {
    next(error);
  }
};

// PUT /api/players/:id (Admin + Multer opcional para fotos futuras)
exports.updatePlayer = async (req, res, next) => {
  try {
    const data = normalizePlayerPayload(req.body, req.file);
    const player = await Player.findByIdAndUpdate(req.params.id, data, {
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

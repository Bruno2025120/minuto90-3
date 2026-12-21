const Team = require('../models/Team');

// GET /api/teams?league=&search=
exports.getTeams = async (req, res, next) => {
  try {
    const { league, search } = req.query;
    const filter = {};
    if (league) filter.leagueId = league;
    if (search) filter.name = { $regex: search, $options: 'i' };

    const teams = await Team.find(filter)
      .populate('leagueId', 'name country')
      .sort({ name: 1 });
    res.json(teams);
  } catch (error) {
    next(error);
  }
};

// GET /api/teams/:id
exports.getTeamById = async (req, res, next) => {
  try {
    const team = await Team.findById(req.params.id).populate('leagueId', 'name country');
    if (!team) return res.status(404).json({ message: 'Equipa não encontrada.' });
    res.json(team);
  } catch (error) {
    next(error);
  }
};

// POST /api/teams (Admin + Multer opcional)
exports.createTeam = async (req, res, next) => {
  try {
    const data = { ...req.body };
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
    res.json({ message: 'Equipa removida com sucesso.' });
  } catch (error) {
    next(error);
  }
};
